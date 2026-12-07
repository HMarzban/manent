// Series metadata, broadcast rundowns, live prompter sends and folder wiring for declarative locale bundles.
import {
  insertRows,
  jsonMap,
  readRundown,
  scriptBody,
  setCell,
  setRowUnnumbered,
} from "@manent/crdt";
import type { CrdtDoc, EpisodeEntry, NewRow } from "@manent/crdt";
import { blocksOf } from "@manent/schema";
import type { FlatBlock, IdSource } from "@manent/schema";
import { indexDocId, projectHome } from "@manent/sync-protocol";
import type { SeedBoardCard, SeedFact } from "../seed/capabilities/series.ts";
import type { SeedDriver } from "../seed/driver.ts";
import {
  drainUntil,
  settleScriptRows,
} from "../seed/steps/the-late-desk-rundowns.ts";
import { DAY_MS } from "../seed/time.ts";
import type { SeedTime } from "../seed/time.ts";
import { localeDocId, localeFolderId, localeProjectId } from "./meta.ts";
import { anchorForQuote, replaceSubstringInDoc } from "./seeder-blocks.ts";
import type {
  LocaleProjectSpec,
  LocaleRundownRowSpec,
  LocaleRundownSpec,
  LocaleSeedBundle,
} from "./types.ts";

const MINUTE_MS = 60_000;
const DURATION_SETTLE_MS = 500;
const PROMPTER_SEND_LEAD_MS = 55 * MINUTE_MS;
const CORRECTION_STAGE_LEAD_MS = 59 * MINUTE_MS;

export interface LocaleSeederEnv {
  readonly driver: SeedDriver;
  readonly bundle: LocaleSeedBundle;
  readonly time: SeedTime;
  readonly ids: IdSource;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Seeds project names, seasons, episodes, continuity facts and 2D Board cards for `project`. */
export async function seedSeriesMeta(
  env: LocaleSeederEnv,
  project: LocaleProjectSpec,
  blocksBySuffix: ReadonlyMap<string, readonly FlatBlock[]>,
): Promise<void> {
  const { driver, bundle, time } = env;
  if (driver.series === null) return;
  const projectId = localeProjectId(bundle.locale, project.slug);
  const projectRef = { projectId, workspaceId: bundle.workspace.id };

  if (project.names !== undefined && project.names.length > 0) {
    await driver.setTime(time.at(project.createdAt));
    await driver.series.setNames(
      project.createdByUserId,
      projectRef,
      project.names,
    );
  }
  const series = project.series;
  if (series === undefined) return;

  await driver.setTime(time.at(project.createdAt));
  if (series.settings !== undefined)
    await driver.series.setSettings(
      project.createdByUserId,
      projectRef,
      series.settings,
    );
  await driver.series.setSeasons(
    project.createdByUserId,
    projectRef,
    series.seasons,
  );
  const episodes: EpisodeEntry[] = series.episodes.map((ep) => ({
    id: ep.id,
    seasonId: ep.seasonId,
    number: ep.number,
    title: ep.title,
    writerUserId: ep.writerUserId,
    stage: ep.stage,
    dueAt: ep.dueAt === null ? null : time.at(ep.dueAt),
    pages: ep.pages,
    openCount: null,
    locked: ep.locked ?? false,
    docIds: {
      script:
        ep.docSuffixes.script === null
          ? null
          : localeDocId(bundle.locale, project.slug, ep.docSuffixes.script),
      outline:
        ep.docSuffixes.outline === null
          ? null
          : localeDocId(bundle.locale, project.slug, ep.docSuffixes.outline),
      roomLog:
        ep.docSuffixes.roomLog === null
          ? null
          : localeDocId(bundle.locale, project.slug, ep.docSuffixes.roomLog),
    },
  }));
  await driver.series.setEpisodes(
    project.createdByUserId,
    projectRef,
    episodes,
  );

  if (series.facts.length > 0) {
    const facts: SeedFact[] = series.facts.map((fact) => {
      const blocks = blocksBySuffix.get(fact.docSuffix);
      if (blocks === undefined)
        throw new RangeError(
          `series fact references unknown doc suffix ${fact.docSuffix}`,
        );
      const match = anchorForQuote(
        blocks,
        fact.quote,
        `${project.slug}/${fact.docSuffix}`,
      );
      return {
        docId: localeDocId(bundle.locale, project.slug, fact.docSuffix),
        episodeId: fact.episodeId,
        sceneHeadingId: match.sceneHeadingId,
        sceneLabel: fact.sceneLabel,
        anchor: match.anchor,
        byUserId: fact.byUserId,
        at: time.at(fact.at),
      };
    });
    const latestFactAt = Math.max(...facts.map((f) => f.at));
    await driver.setTime(latestFactAt);
    await driver.series.setFacts(project.createdByUserId, projectRef, facts);
  }

  const episodeScriptSuffix = new Map(
    series.episodes.map((ep) => [ep.id, ep.docSuffixes.script]),
  );
  const cards: SeedBoardCard[] = series.board.cards.map((card) => {
    let linkBlockId: string | null = null;
    if (card.scene !== null) {
      const suffix = episodeScriptSuffix.get(card.episodeId);
      const blocks = suffix ? blocksBySuffix.get(suffix) : undefined;
      const headings =
        blocks?.filter((b) => b.attrs.type === "scene_heading") ?? [];
      const target = headings[card.scene - 1];
      if (target?.attrs.id === null || target?.attrs.id === undefined)
        throw new RangeError(
          `board card ${card.id} references missing scene ${card.scene} of ${card.episodeId}`,
        );
      linkBlockId = target.attrs.id;
    }
    return {
      id: card.id,
      storylineId: card.storylineId,
      episodeId: card.episodeId,
      text: card.text,
      linkBlockId,
    };
  });
  await driver.series.setBoard(project.createdByUserId, projectRef, {
    storylines: series.board.storylines,
    cards,
  });
}

function writeNewsCells(
  doc: CrdtDoc,
  rows: readonly { readonly id: string; readonly spec: LocaleRundownRowSpec }[],
  createdAt: number,
): void {
  const by = { userId: "ana", now: () => createdAt };
  for (const { id, spec } of rows) {
    if (spec.kind === "header") {
      setCell(doc, id, "story", spec.title, by);
      continue;
    }
    setCell(doc, id, "story", spec.story, by);
    if (spec.presenter !== null)
      setCell(doc, id, "presenter", spec.presenter, by);
    setCell(doc, id, "type", spec.type, by);
    if (spec.kind === "item") {
      setCell(doc, id, "dur", spec.durMs, by);
      if (spec.unnumbered) setRowUnnumbered(doc, id, true);
    }
  }
}

/** Creates, links, settles durations and pre-sends live Prompter rows for `project`'s broadcast rundown. */
export async function seedProjectRundown(
  env: LocaleSeederEnv,
  project: LocaleProjectSpec,
  rundown: LocaleRundownSpec,
): Promise<void> {
  const { driver, bundle, time, ids } = env;
  if (driver.rundowns === null) return;
  const projectId = localeProjectId(bundle.locale, project.slug);
  const home = projectHome(projectId);
  const docId = localeDocId(bundle.locale, project.slug, rundown.docSuffix);
  const createdAt = time.at(rundown.createdAt);
  const airAt = time.at("N") + rundown.airDayOffset * DAY_MS;
  const airDate = time.day(time.nowAt + rundown.airDayOffset * DAY_MS);

  await driver.setTime(createdAt);
  await driver.rundowns.create("ana", {
    docId,
    workspaceId: bundle.workspace.id,
    home,
    airDate,
    airAt,
    targetMs: rundown.targetMs,
  });
  const planned = rundown.rows.map((spec) => ({ id: ids(), spec }));
  const storyDocIds = planned.flatMap(({ spec }) =>
    spec.kind === "script"
      ? [localeDocId(bundle.locale, project.slug, spec.docSuffix)]
      : [],
  );
  if (storyDocIds.length > 0)
    await driver.rundowns.link("ana", bundle.workspace.id, {
      rundownId: docId,
      storyDocIds,
    });
  const newRows: NewRow[] = planned.map(({ id, spec }) => ({
    id,
    kind: spec.kind,
    docId:
      spec.kind === "script"
        ? localeDocId(bundle.locale, project.slug, spec.docSuffix)
        : null,
    blockId: null,
  }));
  const session = await driver.open("ana", docId);
  try {
    await session.change((doc) => {
      insertRows(doc, newRows, null);
      writeNewsCells(doc, planned, createdAt);
    });
    if (storyDocIds.length > 0)
      await settleScriptRows(driver, session, createdAt, {
        expectAutoSend: driver.prompter !== null,
      });
  } finally {
    await session.close();
  }

  const rowIdByKey = new Map<string, string>();
  const suffixByKey = new Map<string, string>();
  for (const { id, spec } of planned) {
    if (spec.kind === "script") {
      rowIdByKey.set(spec.rowKey, id);
      suffixByKey.set(spec.rowKey, spec.docSuffix);
    }
  }
  if (driver.prompter === null) return;
  const correctedKeys = new Set(
    (rundown.corrections ?? []).map((c) => c.rowKey),
  );
  const directSends = rundown.prompterSendRowKeys.filter(
    (key) => !correctedKeys.has(key),
  );
  if (directSends.length > 0) {
    await driver.setTime(airAt - PROMPTER_SEND_LEAD_MS);
    for (const rowKey of directSends) {
      const rowId = rowIdByKey.get(rowKey);
      if (rowId === undefined)
        throw new RangeError(`rundown lacks prompter rowKey ${rowKey}`);
      await driver.prompter.send("ana", docId, rowId);
    }
  }
  const corrections = rundown.corrections ?? [];
  if (corrections.length === 0) return;

  await driver.setTime(airAt - CORRECTION_STAGE_LEAD_MS);
  for (const correction of corrections) {
    const suffix = suffixByKey.get(correction.rowKey);
    if (suffix === undefined)
      throw new RangeError(`rundown correction lacks row ${correction.rowKey}`);
    const storyDocId = localeDocId(bundle.locale, project.slug, suffix);
    const storySession = await driver.open("ana", storyDocId);
    try {
      const blocks = blocksOf(scriptBody(storySession.doc).materialize());
      await storySession.change((doc) => {
        replaceSubstringInDoc(
          doc,
          blocks,
          correction.finalPhrase,
          correction.earlierPhrase,
          `${project.slug}/${suffix}`,
        );
      });
    } finally {
      await storySession.close();
    }
  }
  for (const correction of corrections) {
    const rowId = rowIdByKey.get(correction.rowKey)!;
    await driver.setTime(time.at(correction.sentAt));
    await driver.prompter.send("ana", docId, rowId);
  }
  const watcher = await driver.open("ana", docId);
  try {
    for (const correction of corrections) {
      const rowId = rowIdByKey.get(correction.rowKey)!;
      const suffix = suffixByKey.get(correction.rowKey)!;
      const storyDocId = localeDocId(bundle.locale, project.slug, suffix);
      const changedAt = time.at(correction.changedAt);
      await driver.setTime(changedAt);
      const storySession = await driver.open("ana", storyDocId);
      try {
        const blocks = blocksOf(scriptBody(storySession.doc).materialize());
        await storySession.change((doc) => {
          replaceSubstringInDoc(
            doc,
            blocks,
            correction.earlierPhrase,
            correction.finalPhrase,
            `${project.slug}/${suffix}`,
          );
        });
      } finally {
        await storySession.close();
      }
      await driver.setTime(changedAt + DURATION_SETTLE_MS);
      await drainUntil(
        watcher.doc,
        (doc) =>
          readRundown(doc).rows.find((row) => row.id === rowId)?.prompter
            ?.state === "changed",
      );
    }
  } finally {
    await watcher.close();
  }
}

/** Creates localised workspace folders and assigns projects inside the workspace index. */
export async function seedFolders(
  env: LocaleSeederEnv,
  baseAt: number,
): Promise<void> {
  const { driver, bundle } = env;
  if (bundle.folders.length === 0) return;
  await driver.setTime(baseAt + bundle.folders.length * MINUTE_MS);
  const indexId = indexDocId("workspace", bundle.workspace.id);
  const session = await driver.open(bundle.workspace.ownerUserId, indexId);
  try {
    await session.change((doc) => {
      const folders = jsonMap(doc, "folders");
      const projects = jsonMap(doc, "projects");
      for (const [index, folder] of bundle.folders.entries()) {
        const folderId = localeFolderId(bundle.locale, folder.slug);
        folders.set(folderId, {
          name: folder.name,
          parentId:
            folder.parentSlug === null
              ? null
              : localeFolderId(bundle.locale, folder.parentSlug),
          createdAt: baseAt + index * MINUTE_MS,
          createdByUserId: bundle.workspace.ownerUserId,
        });
        for (const projectSlug of folder.projectSlugs) {
          const projectId = localeProjectId(bundle.locale, projectSlug);
          const existing = projects.get(projectId);
          if (isRecord(existing))
            projects.set(projectId, { ...existing, folderId });
        }
      }
    });
  } finally {
    await session.close();
  }
}

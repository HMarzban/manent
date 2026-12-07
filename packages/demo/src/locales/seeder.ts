// Declarative locale studio seeder: builds a full non-English workspace through the real SeedDriver seam.
import {
  ORIGIN_TITLE_PAGE,
  bookMatter,
  scriptBody,
  titlePage,
} from "@manent/crdt";
import {
  BOOK_MATTER_FIELDS,
  TITLE_PAGE_FIELDS,
  blocksOf,
} from "@manent/schema";
import type { FlatBlock, IdSource } from "@manent/schema";
import { projectHome } from "@manent/sync-protocol";
import { demoPersonName } from "../people.ts";
import { SeedDriverError } from "../seed/driver.ts";
import type { SeedDriver } from "../seed/driver.ts";
import { createRng, seededIdSource } from "../seed/rng.ts";
import { createSeedTime } from "../seed/time.ts";
import type { SeedTime } from "../seed/time.ts";
import { localeDocId, localeProjectId, localeProjectKey } from "./meta.ts";
import {
  anchorForQuote,
  localeBlockToJSON,
  replaceSubstringInDoc,
} from "./seeder-blocks.ts";
import {
  seedFolders,
  seedProjectRundown,
  seedSeriesMeta,
} from "./seeder-extras.ts";
import type { LocaleSeederEnv } from "./seeder-extras.ts";
import type {
  LocaleDocSpec,
  LocaleProjectSpec,
  LocaleSeedBundle,
} from "./types.ts";

const MINUTE_MS = 60_000;
const DEFAULT_WORKSPACE_AT = "D−20 09:00";

export interface SeedLocaleBundleOptions {
  readonly time?: SeedTime;
  readonly ids?: IdSource;
}

async function applyDocSettings(
  env: LocaleSeederEnv,
  docSpec: LocaleDocSpec,
  session: Awaited<ReturnType<SeedDriver["open"]>>,
  label: string,
): Promise<void> {
  if (!env.driver.capabilities.has("settings")) return;
  if (docSpec.format !== "screenplay") {
    if ((await session.set("script.format", docSpec.format)) === "refused")
      throw new SeedDriverError(
        "refused",
        `the ${docSpec.format} format of ${label}`,
      );
  }
  // Ink documents accept only `script.format` (appliesToFormat); never write paper or direction on Ink.
  if (docSpec.format === "ink") return;
  if (
    (await session.set("script.paper", env.bundle.workspace.defaultPaper)) ===
    "refused"
  )
    throw new SeedDriverError("refused", `script.paper of ${label}`);
  const effectiveDir = docSpec.direction ?? env.bundle.workspace.dir;
  if (effectiveDir === "rtl" || docSpec.direction !== undefined) {
    if ((await session.set("script.direction", effectiveDir)) === "refused")
      throw new SeedDriverError("refused", `script.direction of ${label}`);
  }
}

async function readDocBlocks(
  driver: SeedDriver,
  userId: string,
  docId: string,
): Promise<readonly FlatBlock[]> {
  const session = await driver.open(userId, docId);
  try {
    return blocksOf(scriptBody(session.doc).materialize());
  } finally {
    await session.close();
  }
}

async function seedDocument(
  env: LocaleSeederEnv,
  project: LocaleProjectSpec,
  docSpec: LocaleDocSpec,
): Promise<readonly FlatBlock[]> {
  const { driver, bundle, time, ids } = env;
  const docId = localeDocId(bundle.locale, project.slug, docSpec.suffix);
  const label = `${bundle.workspace.id}/${project.slug}/${docSpec.suffix}`;

  await driver.setTime(time.at(docSpec.createdAt));
  const initial = await driver.open(docSpec.authorUserId, docId);
  try {
    await applyDocSettings(env, docSpec, initial, label);
    const jsonBlocks = docSpec.blocks.map((block) =>
      localeBlockToJSON(block, ids()),
    );
    await initial.change((doc) => {
      if (docSpec.titlePage !== undefined) {
        const tp = titlePage(doc);
        for (const key of TITLE_PAGE_FIELDS) {
          const val = docSpec.titlePage[key];
          if (val !== undefined) tp.set(key, val, ORIGIN_TITLE_PAGE);
        }
      }
      if (docSpec.bookMatter !== undefined) {
        const bm = bookMatter(doc);
        for (const key of BOOK_MATTER_FIELDS) {
          const val = docSpec.bookMatter[key];
          if (val !== undefined) bm.set(key, val, ORIGIN_TITLE_PAGE);
        }
      }
      if (jsonBlocks.length > 0) {
        scriptBody(doc).write((writer) => {
          if (!writer.insertBlocks(null, jsonBlocks))
            throw new RangeError(`could not insert blocks in ${label}`);
        });
      }
    });
  } finally {
    await initial.close();
  }

  type TimelineEvent =
    | {
        readonly at: number;
        readonly order: number;
        readonly kind: "draft";
        readonly userId: string;
        readonly name: string;
      }
    | {
        readonly at: number;
        readonly order: number;
        readonly kind: "edit";
        readonly userId: string;
        readonly find: string;
        readonly replace: string;
      };

  const timeline: TimelineEvent[] = [
    ...(docSpec.drafts ?? []).map((draft, order) => ({
      at: time.at(draft.at),
      order,
      kind: "draft" as const,
      userId: draft.userId,
      name: draft.name,
    })),
    ...(docSpec.revisionEdits ?? []).map((edit, idx) => ({
      at: time.at(edit.at),
      order: (docSpec.drafts?.length ?? 0) + idx,
      kind: "edit" as const,
      userId: edit.userId,
      find: edit.find,
      replace: edit.replace,
    })),
  ].toSorted((a, b) => a.at - b.at || a.order - b.order);

  for (const event of timeline) {
    await driver.setTime(event.at);
    if (event.kind === "draft") {
      if (driver.capabilities.has("history"))
        await driver.nameDraft(event.userId, docId, event.name);
      continue;
    }
    const editSession = await driver.open(event.userId, docId);
    try {
      const current = blocksOf(scriptBody(editSession.doc).materialize());
      await editSession.change((doc) => {
        replaceSubstringInDoc(doc, current, event.find, event.replace, label);
      });
    } finally {
      await editSession.close();
    }
  }

  const finalBlocks = await readDocBlocks(driver, docSpec.authorUserId, docId);

  if (driver.comments !== null) {
    for (const comment of docSpec.comments ?? []) {
      await driver.setTime(time.at(comment.at));
      const anchor =
        comment.quote === null
          ? null
          : anchorForQuote(finalBlocks, comment.quote, label).anchor;
      const { threadId } = await driver.comments.startThread(
        comment.userId,
        docId,
        { anchor, roundId: null, body: comment.body },
      );
      for (const reply of comment.replies ?? []) {
        await driver.setTime(time.at(reply.at));
        await driver.comments.reply(reply.userId, docId, {
          threadId,
          body: reply.body,
        });
      }
    }
  }

  if (driver.writersMaterial !== null) {
    for (const note of docSpec.notes ?? []) {
      await driver.setTime(time.at(note.at));
      const anchor =
        note.quote === null
          ? null
          : anchorForQuote(finalBlocks, note.quote, label).anchor;
      await driver.writersMaterial.addNotes(note.userId, docId, [
        { anchor, text: note.text, writerName: demoPersonName(note.userId) },
      ]);
    }
    for (const alt of docSpec.alternates ?? []) {
      await driver.setTime(time.at(alt.at));
      const { blockId } = anchorForQuote(finalBlocks, alt.quote, label);
      await driver.writersMaterial.addAlternate(alt.userId, docId, {
        blockId,
        text: alt.text,
        pitched: alt.pitched,
      });
    }
  }

  return finalBlocks;
}

/** Seeds a complete non-English studio bundle deterministically through `driver`. */
export async function seedLocaleBundle(
  driver: SeedDriver,
  bundle: LocaleSeedBundle,
  options?: SeedLocaleBundleOptions,
): Promise<void> {
  const time = options?.time ?? createSeedTime({ seedAt: 0, zoneOffsetMs: 0 });
  const ids =
    options?.ids ?? seededIdSource(createRng(bundle.workspace.prngSeed));
  const env: LocaleSeederEnv = { driver, bundle, time, ids };
  const { workspace } = bundle;

  const projectTimes = bundle.projects.map((p) => time.at(p.createdAt));
  const workspaceAt =
    projectTimes.length > 0
      ? Math.min(...projectTimes) - MINUTE_MS
      : time.at(DEFAULT_WORKSPACE_AT);

  await driver.setTime(workspaceAt);
  const nonOwnerRoles = workspace.memberRoles.filter(
    (member) => member.userId !== workspace.ownerUserId,
  );
  await driver.workspace(workspace.ownerUserId, workspace.id, nonOwnerRoles);

  for (const project of bundle.projects) {
    const projectKey = localeProjectKey(bundle.locale, project.slug);
    const projectId = localeProjectId(bundle.locale, project.slug);
    const home = projectHome(projectId);
    const createdAt = time.at(project.createdAt);
    const nonRundownDocs = project.docs.filter((d) => d.kind !== "rundown");

    await driver.setTime(createdAt);
    for (const docSpec of nonRundownDocs) {
      await driver.create(project.createdByUserId, {
        docId: localeDocId(bundle.locale, project.slug, docSpec.suffix),
        kind: docSpec.kind,
        home,
        workspaceId: workspace.id,
      });
    }
    await driver.index(project.createdByUserId, workspace.id, {
      projects: [
        {
          key: projectKey,
          projectId,
          title: project.title,
          kind: project.kind,
        },
      ],
      documents: nonRundownDocs.map((d) => ({
        docId: localeDocId(bundle.locale, project.slug, d.suffix),
        projectKey,
        title: d.title,
        kind: d.kind,
      })),
      at: createdAt,
    });

    const blocksBySuffix = new Map<string, readonly FlatBlock[]>();
    for (const docSpec of nonRundownDocs) {
      const blocks = await seedDocument(env, project, docSpec);
      blocksBySuffix.set(docSpec.suffix, blocks);
    }

    await seedSeriesMeta(env, project, blocksBySuffix);
    if (project.rundown !== undefined)
      await seedProjectRundown(env, project, project.rundown);
  }

  await seedFolders(env, workspaceAt);
}

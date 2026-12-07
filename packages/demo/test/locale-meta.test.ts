import {
  CAPABILITIES,
  indexDocId,
  isDocId,
  seedDocId,
} from "@manent/sync-protocol";
import { expect, test } from "bun:test";
import {
  DEMO_LOCALE_IDS,
  DEMO_SEED,
  DEMO_WORKSPACES,
  LOCALE_DEMO_WORKSPACES,
  LOCALE_WORKSPACE_IDS,
  SEED_DOCS,
  SEED_PROJECTS,
  isDemoLocaleId,
  isLocaleWorkspaceId,
  loadLocaleSeedBundle,
  localeDocId,
  localeDocKey,
  localeFolderId,
  localeForWorkspaceId,
  localeProjectId,
  localeProjectKey,
  localeWorkspaceId,
  localeWorkspaceMeta,
} from "../src/index.ts";
import type { LocaleMemberRole } from "../src/index.ts";

test("locale workspace ids and canonical studio metadata match ADR 0098", () => {
  expect(DEMO_LOCALE_IDS).toEqual(["ar", "fa", "fr", "es"]);
  expect(LOCALE_WORKSPACE_IDS).toEqual([
    "demo-ws-ar",
    "demo-ws-fa",
    "demo-ws-fr",
    "demo-ws-es",
  ]);
  expect(
    LOCALE_DEMO_WORKSPACES.map((ws) => ({
      id: ws.id,
      locale: ws.locale,
      name: ws.name,
      autonym: ws.autonym,
      dir: ws.dir,
      defaultPaper: ws.defaultPaper,
      prngSeed: ws.prngSeed,
      ownerUserId: ws.ownerUserId,
      memberUserIds: ws.memberUserIds,
    })),
  ).toEqual([
    {
      id: "demo-ws-ar",
      locale: "ar",
      name: "استوديو الخليج",
      autonym: "العربية",
      dir: "rtl",
      defaultPaper: "a4",
      prngSeed: 4748,
      ownerUserId: "dana",
      memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
    },
    {
      id: "demo-ws-fa",
      locale: "fa",
      name: "استودیو نگارش",
      autonym: "فارسی",
      dir: "rtl",
      defaultPaper: "a4",
      prngSeed: 4749,
      ownerUserId: "dana",
      memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
    },
    {
      id: "demo-ws-fr",
      locale: "fr",
      name: "Atelier Scénario",
      autonym: "Français",
      dir: "ltr",
      defaultPaper: "a4",
      prngSeed: 4750,
      ownerUserId: "dana",
      memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
    },
    {
      id: "demo-ws-es",
      locale: "es",
      name: "Estudio Guion",
      autonym: "Español",
      dir: "ltr",
      defaultPaper: "a4",
      prngSeed: 4751,
      ownerUserId: "dana",
      memberUserIds: ["dana", "sam", "priya", "leo", "ana"],
    },
  ]);

  const seeds = new Set(LOCALE_DEMO_WORKSPACES.map((ws) => ws.prngSeed));
  expect(seeds.size).toBe(4);
  expect(seeds.has(DEMO_SEED)).toBe(false);
});

test("every locale studio grants the exact medium persona capability matrix and excludes you", () => {
  const expectedRoles: readonly LocaleMemberRole[] = [
    { userId: "dana", role: "owner", capabilities: [...CAPABILITIES] },
    { userId: "sam", role: "edit", capabilities: [] },
    {
      userId: "priya",
      role: "edit",
      capabilities: ["issue_revisions", "lock_page_numbers"],
    },
    { userId: "leo", role: "comment", capabilities: [] },
    {
      userId: "ana",
      role: "edit",
      capabilities: ["send_to_prompter", "edit_rundowns"],
    },
  ];
  for (const ws of LOCALE_DEMO_WORKSPACES) {
    expect(ws.memberRoles).toEqual(expectedRoles);
    expect(ws.memberUserIds.includes("you" as never)).toBe(false);
  }
});

test("locale type guards and workspace lookups resolve cleanly", () => {
  for (const locale of DEMO_LOCALE_IDS) {
    const wsId = localeWorkspaceId(locale);
    expect(isDemoLocaleId(locale)).toBe(true);
    expect(isLocaleWorkspaceId(wsId)).toBe(true);
    expect(localeForWorkspaceId(wsId)).toBe(locale);
    expect(localeWorkspaceMeta(locale).id).toBe(wsId);
  }

  for (const invalid of ["en", "de", "", "medium", "studio-ar", null, 42]) {
    expect(isDemoLocaleId(invalid)).toBe(false);
    expect(isLocaleWorkspaceId(invalid)).toBe(false);
  }
  expect(localeForWorkspaceId("medium")).toBeNull();
  expect(localeForWorkspaceId("small")).toBeNull();
  expect(localeForWorkspaceId("heavy")).toBeNull();
  expect(localeForWorkspaceId("you")).toBeNull();
  expect(localeForWorkspaceId("studio-ar")).toBeNull();
});

test("deterministic locale ID helpers repeat identically and never overlap English seed IDs", () => {
  const englishWorkspaceIds = new Set<string>(DEMO_WORKSPACES.map((w) => w.id));
  const englishWorkspaceIndexIds = new Set<string>(
    DEMO_WORKSPACES.map((w) => indexDocId("workspace", w.id)),
  );
  const englishProjectIds = new Set<string>(
    SEED_PROJECTS.map((p) => p.projectId),
  );
  const englishDocIds = new Set<string>(SEED_DOCS.map((d) => d.docId));

  expect(DEMO_WORKSPACES.map((w) => w.id)).toEqual([
    "small",
    "medium",
    "heavy",
    "you",
  ]);

  const seenProjectIds = new Set<string>();
  const seenDocIds = new Set<string>();
  const seenFolderIds = new Set<string>();

  for (const locale of DEMO_LOCALE_IDS) {
    const wsId = localeWorkspaceId(locale);
    expect(englishWorkspaceIds.has(wsId)).toBe(false);
    const wsIndexId = indexDocId("workspace", wsId);
    expect(isDocId(wsIndexId)).toBe(true);
    expect(englishWorkspaceIndexIds.has(wsIndexId)).toBe(false);

    const projectKey = localeProjectKey(locale, "sample-film");
    expect(projectKey).toBe(`${wsId}/sample-film`);
    const projectId = localeProjectId(locale, "sample-film");
    expect(projectId).toBe(seedDocId(`project:${wsId}/sample-film`));
    expect(localeProjectId(locale, "sample-film")).toBe(projectId);
    expect(isDocId(projectId)).toBe(true);
    expect(englishProjectIds.has(projectId)).toBe(false);
    expect(seenProjectIds.has(projectId)).toBe(false);
    seenProjectIds.add(projectId);

    const docKey = localeDocKey(locale, "sample-film", "stories/01");
    expect(docKey).toBe(`${wsId}/sample-film/stories/01`);
    const docId = localeDocId(locale, "sample-film", "stories/01");
    expect(docId).toBe(seedDocId(`${wsId}/sample-film/stories/01`));
    expect(localeDocId(locale, "sample-film", "stories/01")).toBe(docId);
    expect(isDocId(docId)).toBe(true);
    expect(englishDocIds.has(docId)).toBe(false);
    expect(seenDocIds.has(docId)).toBe(false);
    seenDocIds.add(docId);

    const folderId = localeFolderId(locale, "scripted");
    expect(folderId).toBe(seedDocId(`folder:${wsId}/scripted`));
    expect(localeFolderId(locale, "scripted")).toBe(folderId);
    expect(isDocId(folderId)).toBe(true);
    expect(seenFolderIds.has(folderId)).toBe(false);
    seenFolderIds.add(folderId);
  }

  expect(() => localeProjectId("ar", "Invalid Uppercase")).toThrow(RangeError);
  expect(() => localeDocId("fa", "film", "غیرلاتین")).toThrow(RangeError);
  expect(() => localeFolderId("fr", "Équipe")).toThrow(RangeError);
});

test("loadLocaleSeedBundle loads every locale stub cleanly with matching metadata", async () => {
  for (const locale of DEMO_LOCALE_IDS) {
    const bundle = await loadLocaleSeedBundle(locale);
    expect(bundle.locale).toBe(locale);
    expect(bundle.workspace).toEqual(localeWorkspaceMeta(locale));
    expect(bundle.workspace.id).toBe(localeWorkspaceId(locale));
    expect(Array.isArray(bundle.folders)).toBe(true);
    expect(Array.isArray(bundle.projects)).toBe(true);
    expect(Array.isArray(bundle.writerLines)).toBe(true);
    expect(Object.keys(bundle.folio.personas).toSorted()).toEqual([
      "ana",
      "dana",
      "leo",
      "priya",
      "sam",
      "you",
    ]);
  }
});

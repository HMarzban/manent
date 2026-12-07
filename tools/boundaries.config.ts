// Which workspace may import which, one row per workspace. Given to tools/check-boundaries.ts.

export interface WorkspaceRule {
  layer: 0 | 1 | 2 | 3 | 4 | "tooling";
  runtime: "pure" | "browser" | "bun";
  /** product: by any workspace whose row lists it. tests: by test code and tooling only. never: apps, bench, e2e, tools. */
  importable: "product" | "tests" | "never";
  internal: readonly string[] | "*";
  /** A subset of `internal`: only `import type` may cross. */
  typesOnly: readonly string[];
  /** A list for a pure row; "declared" (whatever the manifest declares) otherwise. */
  external: readonly string[] | "declared";
  /** Globals a pure row forbids beyond the shared list. */
  forbiddenGlobals: readonly string[];
}

export interface Zone {
  workspace: string;
  /** Workspace-relative path prefixes, such as "src/http/", that are exempt. */
  only: readonly string[];
  /** Globals no product file outside `only` may name. */
  globals: readonly string[];
  /** Packages no product file outside `only` may import other than with `import type`. */
  values: readonly string[];
}

export interface BoundaryRules {
  workspaces: Readonly<Record<string, WorkspaceRule>>;
  /** An external or built-in module, and the only workspaces whose product code may import it. */
  restrictedExternal: Readonly<Record<string, readonly string[]>>;
  forbiddenGlobals: readonly string[];
  zones: readonly Zone[];
}

const pure = (
  layer: 0 | 1 | 2 | 3,
  internal: readonly string[],
  external: readonly string[] = [],
  options: {
    readonly typesOnly?: readonly string[];
    readonly forbiddenGlobals?: readonly string[];
  } = {},
): WorkspaceRule => ({
  layer,
  runtime: "pure",
  importable: "product",
  internal,
  typesOnly: options.typesOnly ?? [],
  external,
  forbiddenGlobals: options.forbiddenGlobals ?? [],
});

const pkg = (
  layer: 2 | 3 | 4,
  runtime: "browser" | "bun",
  internal: readonly string[],
  typesOnly: readonly string[] = [],
): WorkspaceRule => ({
  layer,
  runtime,
  importable: "product",
  internal,
  typesOnly,
  external: "declared",
  forbiddenGlobals: [],
});

const app = (
  runtime: "browser" | "bun",
  internal: readonly string[],
): WorkspaceRule => ({
  layer: 4,
  runtime,
  importable: "never",
  internal,
  typesOnly: [],
  external: "declared",
  forbiddenGlobals: [],
});

const tooling = (importable: "tests" | "never"): WorkspaceRule => ({
  layer: "tooling",
  runtime: "bun",
  importable,
  internal: "*",
  typesOnly: [],
  external: "declared",
  forbiddenGlobals: [],
});

export const RULES: BoundaryRules = {
  workspaces: {
    schema: pure(0, [], ["prosemirror-model"]),
    settings: pure(0, []),
    "sync-protocol": pure(0, [], ["lib0"]),
    perf: pure(0, []),
    i18n: pure(0, []),
    pagination: pure(1, ["schema"], [], { typesOnly: ["schema"] }),
    revisions: pure(
      1,
      ["schema", "pagination"],
      ["prosemirror-changeset", "prosemirror-model", "prosemirror-transform"],
    ),
    crdt: pure(1, ["schema"], ["yjs", "y-protocols", "lib0"]),
    formats: pure(
      1,
      ["schema", "pagination", "revisions"],
      ["pdfkit", "inkjs", "pdfjs-dist", "fflate"],
    ),
    "sync-client": pure(
      2,
      ["sync-protocol", "crdt", "revisions", "schema", "perf"],
      [],
      {
        forbiddenGlobals: [
          "WebSocket",
          "BroadcastChannel",
          "fetch",
          "setTimeout",
          "setInterval",
          "Date",
        ],
      },
    ),
    "client-web": pkg(2, "browser", ["sync-client", "sync-protocol", "perf"]),
    storage: pkg(2, "bun", ["perf"]),
    "server-core": pkg(
      2,
      "bun",
      [
        "storage",
        "sync-protocol",
        "crdt",
        "schema",
        "revisions",
        "pagination",
        "formats",
        "settings",
        "perf",
      ],
      ["storage"],
    ),
    "local-node": pkg(2, "bun", [
      "server-core",
      "sync-client",
      "storage",
      "sync-protocol",
      "crdt",
      "schema",
      "perf",
    ]),
    "crdt-binding": pkg(3, "browser", ["crdt", "editor", "schema"], ["editor"]),
    editor: pkg(
      3,
      "browser",
      ["schema", "pagination", "revisions", "settings", "perf"],
      ["settings"],
    ),
    commands: pure(3, ["settings", "i18n"]),
    ui: pkg(4, "browser", ["commands", "settings", "perf", "i18n"]),
    demo: pkg(
      4,
      "browser",
      ["schema", "crdt", "sync-protocol", "sync-client", "server-core"],
      ["server-core"],
    ),
    web: app("browser", [
      "ui",
      "commands",
      "settings",
      "editor",
      "crdt-binding",
      "crdt",
      "client-web",
      "sync-client",
      "sync-protocol",
      "schema",
      "pagination",
      "revisions",
      "formats",
      "perf",
      "i18n",
      "demo",
    ]),
    server: app("bun", [
      "server-core",
      "storage",
      "demo",
      "crdt",
      "sync-client",
      "sync-protocol",
      "schema",
      "pagination",
      "revisions",
      "settings",
      "formats",
      "perf",
    ]),
    desktop: app("bun", [
      "local-node",
      "server-core",
      "storage",
      "demo",
      "sync-protocol",
      "perf",
      "i18n",
    ]),
    testkit: tooling("tests"),
    bench: tooling("never"),
    e2e: tooling("never"),
    tools: tooling("never"),
  },
  restrictedExternal: {
    yjs: ["crdt"],
    "y-protocols": ["crdt"],
    "y-prosemirror": ["crdt-binding"],
    electrobun: ["desktop"],
    "bun:sqlite": ["storage", "local-node"],
    "prosemirror-model": [
      "schema",
      "revisions",
      "editor",
      "crdt-binding",
      "e2e",
      "bench",
    ],
    "prosemirror-state": ["editor", "crdt-binding", "e2e", "bench"],
    "prosemirror-view": ["editor", "crdt-binding", "e2e"],
    "prosemirror-transform": ["revisions", "editor", "bench"],
    "prosemirror-keymap": ["editor"],
    "prosemirror-commands": ["editor"],
    "prosemirror-inputrules": ["editor"],
    "prosemirror-gapcursor": ["editor"],
    "prosemirror-search": ["editor"],
    "prosemirror-changeset": ["revisions"],
  },
  forbiddenGlobals: [
    "Bun",
    "process",
    "window",
    "document",
    "navigator",
    "localStorage",
    "sessionStorage",
    "indexedDB",
    "requestAnimationFrame",
    "HTMLElement",
  ],
  zones: [
    {
      workspace: "server-core",
      only: ["src/http/"],
      globals: ["Bun"],
      values: [],
    },
    {
      workspace: "web",
      only: ["src/editor-host/"],
      globals: [],
      values: ["@manent/editor", "@manent/crdt-binding"],
    },
    {
      workspace: "web",
      only: ["src/demo/", "src/screens/states/"],
      globals: [],
      values: ["@manent/demo"],
    },
  ],
};

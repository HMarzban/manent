// Deterministic self-hosted vendor builder for site/index.html.
// Bundles tree-shaken animejs v4 and lenis (both MIT) into site/assets/landing-vendor.js
// and writes their combined licence notices to site/assets/vendor-LICENSE.txt.
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VENDOR_PACKAGES = ["animejs", "lenis"] as const;
const MAX_BUNDLE_BYTES = 128 * 1024;
const CSP_FORBIDDEN: readonly { label: string; pattern: RegExp }[] = [
  {
    label: "setAttribute style",
    pattern: new RegExp("setAttribute\\s*\\(\\s*['\"]style['\"]"),
  },
  {
    label: "createElement style",
    pattern: new RegExp("createElement\\s*\\(\\s*['\"]style['\"]"),
  },
  { label: "new Function", pattern: new RegExp("\\bnew\\s+Function\\s*\\(") },
  { label: "eval call", pattern: new RegExp("\\beval\\s*\\(") },
];

export interface VendorBuildResult {
  changed: string[];
  bundleBytes: number;
  gzipBytes: number;
  versions: Record<(typeof VENDOR_PACKAGES)[number], string>;
}

interface PackageMeta {
  name: (typeof VENDOR_PACKAGES)[number];
  version: string;
  licence: string;
  licenceText: string;
}

async function readPackageMeta(
  name: (typeof VENDOR_PACKAGES)[number],
): Promise<PackageMeta> {
  const pkgJsonPath = fileURLToPath(
    import.meta.resolve(`${name}/package.json`),
  );
  const pkgDir = dirname(pkgJsonPath);
  const manifest = JSON.parse(await readFile(pkgJsonPath, "utf8")) as {
    version: string;
    license: string;
  };
  const candidates = ["LICENSE", "LICENSE.md", "LICENSE.txt"];
  for (const file of candidates) {
    const candidate = Bun.file(join(pkgDir, file));
    if (await candidate.exists()) {
      const licenceText = (await candidate.text())
        .replaceAll(/\r\n?/g, "\n")
        .trimEnd();
      return {
        name,
        version: manifest.version,
        licence: manifest.license,
        licenceText,
      };
    }
  }
  throw new Error(`No licence file found for ${name} in ${pkgDir}`);
}

function renderLicences(packages: readonly PackageMeta[]): string {
  const header =
    "Third-party libraries bundled into site/assets/landing-vendor.js.\n" +
    "Each library is listed below with its version and full licence text.";
  const sections = packages.map(
    (pkg) =>
      `==== ${pkg.name} ${pkg.version} (${pkg.licence}) ====\n\n${pkg.licenceText}`,
  );
  return `${[header, ...sections].join("\n\n")}\n`;
}

export function assertCspSafe(code: string): void {
  for (const { label, pattern } of CSP_FORBIDDEN) {
    if (pattern.test(code)) {
      throw new Error(
        `landing-vendor.js contains forbidden CSP pattern: ${label}`,
      );
    }
  }
}

export async function buildSiteVendor(
  options: { root?: string; check?: boolean } = {},
): Promise<VendorBuildResult> {
  const root = resolve(options.root ?? join(import.meta.dir, ".."));
  const check = options.check ?? false;
  const entry = join(import.meta.dir, "site", "landing-vendor-entry.ts");

  const packages = await Promise.all(VENDOR_PACKAGES.map(readPackageMeta));
  const versions = Object.fromEntries(
    packages.map((p) => [p.name, p.version]),
  ) as Record<(typeof VENDOR_PACKAGES)[number], string>;

  const built = await Bun.build({
    entrypoints: [entry],
    format: "iife",
    target: "browser",
    minify: true,
  });
  if (!built.success || built.outputs.length === 0) {
    const details = built.logs.map((l) => l.message).join("; ");
    throw new Error(`Could not bundle landing-vendor.js: ${details}`);
  }

  const rawCode = (await built.outputs[0]!.text()).trim();
  const banner =
    `/* Self-hosted landing motion bundle: ` +
    packages.map((p) => `${p.name}@${p.version} (${p.licence})`).join(" + ") +
    `. Full notices in vendor-LICENSE.txt. */\n`;
  const bundleText = `${banner}${rawCode}\n`;

  assertCspSafe(bundleText);
  const bundleBytes = Buffer.byteLength(bundleText, "utf8");
  if (bundleBytes > MAX_BUNDLE_BYTES) {
    throw new Error(
      `landing-vendor.js is ${bundleBytes} bytes, exceeding ${MAX_BUNDLE_BYTES}-byte ceiling`,
    );
  }
  const gzipBytes = Bun.gzipSync(
    new TextEncoder().encode(bundleText),
  ).byteLength;

  const licenceText = renderLicences(packages);
  const outputs: [string, string][] = [
    ["site/assets/landing-vendor.js", bundleText],
    ["site/assets/vendor-LICENSE.txt", licenceText],
  ];

  const changed: string[] = [];
  for (const [rel, next] of outputs) {
    const full = join(root, rel);
    const file = Bun.file(full);
    const current = (await file.exists()) ? await file.text() : null;
    if (current !== next) {
      changed.push(rel);
      if (!check) await Bun.write(full, next);
    }
  }

  return { changed, bundleBytes, gzipBytes, versions };
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const result = await buildSiteVendor({ check });
  if (check && result.changed.length > 0) {
    console.log(
      `build-site-vendor: stale artifact(s): ${result.changed.join(", ")}`,
    );
    process.exit(1);
  }
  console.log(
    `build-site-vendor: animejs@${result.versions.animejs} + lenis@${result.versions.lenis} -> ${result.bundleBytes} B (${result.gzipBytes} B gzip), updated ${result.changed.length}`,
  );
}

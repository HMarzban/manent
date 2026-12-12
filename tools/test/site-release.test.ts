import { expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSiteLocales } from "../build-site-locales.ts";
import { SITE_LOCALES, SITE_PAGES } from "../site/locale-seo.ts";
import {
  FIRST_LOCALIZED_RELEASE,
  promoteRelease,
} from "../site/promote-release.ts";
import { stampSite } from "../stamp-site.ts";

const tag = FIRST_LOCALIZED_RELEASE;
const published = {
  tag_name: tag,
  draft: false,
  prerelease: false,
  published_at: "2026-12-14T08:00:00Z",
  assets: [
    "Manent-macos-arm64.dmg",
    "Manent-windows-x64-setup.zip",
    "Manent-linux-x64.tar.gz",
    "SHA256SUMS.txt",
  ].map((name) => ({ name, state: "uploaded", size: 10 })),
};

test("a draft, canary, different latest release or incomplete upload leaves the site untouched", async () => {
  const dir = await mkdtemp(join(tmpdir(), "manent-site-guard-"));
  try {
    for (const record of [
      null,
      { ...published, published_at: 1 },
      { ...published, assets: {} },
      { ...published, assets: [null] },
      {
        ...published,
        assets: published.assets.map((entry) => ({ ...entry, size: "10" })),
      },
      { ...published, draft: true },
      { ...published, prerelease: true },
      { ...published, tag_name: "v0.0.9" },
      { ...published, published_at: null },
      ...published.assets.map((asset) => ({
        ...published,
        assets: published.assets.filter((entry) => entry !== asset),
      })),
    ]) {
      await expect(promoteRelease(dir, tag, record)).rejects.toThrow(
        "not ready",
      );
    }
    const canary = `${tag}-canary`;
    await expect(
      promoteRelease(dir, canary, { ...published, tag_name: canary }),
    ).rejects.toThrow("not ready");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a published multilingual release updates the download, preview limits and metadata together, including all static pages", async () => {
  const dir = await mkdtemp(join(tmpdir(), "manent-site-release-"));
  try {
    await cp(join(import.meta.dir, "../../site"), dir, { recursive: true });
    await promoteRelease(dir, tag, published);
    for (const loc of SITE_LOCALES) {
      for (const spec of SITE_PAGES) {
        const file = join(dir, loc === "en" ? "" : loc, spec.sourceFile);
        const html = await Bun.file(file).text();
        const versions = [
          ...html.matchAll(/<bdi data-release>([^<]+)<\/bdi>/g),
        ].map((m) => m[1]);
        expect(versions, file).toEqual(
          spec.id === "design-system" ? [tag] : [tag, tag],
        );
        expect(
          /source\s+preview|préversion|versión preliminar|پیش‌نمایش کد منبع|نسخة المصدر/i.test(
            html,
          ),
          file,
        ).toBe(false);
        const data = JSON.parse(
          html
            .split('<script type="application/ld+json">')[1]!
            .split("</script>")[0]!,
        );
        const app = data["@graph"].find(
          (node: Record<string, string>) =>
            node["@type"] === "SoftwareApplication",
        );
        expect(app.softwareVersion, file).toBe(tag.slice(1));
        expect(app.inLanguage, file).toEqual([
          "en-GB",
          "ar",
          "fa-IR",
          "fr-FR",
          "es-ES",
        ]);
      }
    }
    expect((await stampSite(dir, { check: true })).changed).toEqual([]);
    expect(
      (await buildSiteLocales({ siteDir: dir, check: true })).stale,
    ).toEqual([]);
    const original = await Bun.file(join(dir, "index.html")).text();
    expect(original).toContain("The installers are unsigned.");
    await promoteRelease(dir, tag, published);
    expect((await Bun.file(join(dir, "index.html")).text()) === original).toBe(
      true,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}, 30000);

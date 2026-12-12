// One local cutover after the stable release and its fresh-profile checks.
// The site deploys from main independently of the desktop release workflow.
import { join, resolve } from "node:path";
import { buildSiteLocales } from "../build-site-locales.ts";
import { stampSite } from "../stamp-site.ts";
import {
  LOCALE_META,
  SITE_LOCALES,
  SITE_PAGES,
  STATIC_LOCALES,
} from "./locale-seo.ts";

export const FIRST_LOCALIZED_RELEASE = "v0.1.2";
const FILES = [
  "Manent-macos-arm64.dmg",
  "Manent-windows-x64-setup.zip",
  "Manent-linux-x64.tar.gz",
  "SHA256SUMS.txt",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasDownloads(assets: unknown): boolean {
  return (
    Array.isArray(assets) &&
    FILES.every((file) =>
      assets.some(
        (entry: unknown) =>
          isRecord(entry) &&
          entry.name === file &&
          entry.state === "uploaded" &&
          typeof entry.size === "number" &&
          Number.isSafeInteger(entry.size) &&
          entry.size > 0,
      ),
    )
  );
}

// Only the preview qualifiers for features in this release change. Preserve
// backup exclusions, RTL output limits and the unsigned-installer warning.
const copy: readonly [string, string][] = [
  [
    "The first-run language picker and localised demo studios are available only in the source preview.",
    "Choose your language on first launch and try a localised demo studio.",
  ],
  [
    "Source preview only for language-first onboarding and localised demos. ",
    "",
  ],
  ["Source preview script project backups.", "Script project backups."],
  ["5 languages in source preview", "5 languages"],
  ["The source preview includes", "Manent includes"],
  ["Source preview · Studio Desk", "Studio Desk"],
  ["In the source preview, open", "Open"],
  ["In the source preview, backups", "Backups"],
  ["In the source preview, Arabic", "Arabic"],
  ["Source preview only.", "Choose your language."],
  [
    "اختيار اللغة عند أول تشغيل والاستوديوهات التجريبية بلغتك متاحان فقط في النسخة التجريبية المبنية من المصدر.",
    "اختر لغتك عند أول تشغيل وجرّب استوديو بلغتك.",
  ],
  ["في نسخة المصدر فقط.", "اختر لغتك."],
  ["في تفضيلات نسخة المصدر", "في التفضيلات"],
  ["في نسخة المصدر ", ""],
  ["5 لغات في نسخة المصدر", "5 لغات"],
  ["تدعم نسخة المصدر", "يدعم Manent"],
  ["نسخة المصدر · ", ""],
  [
    "انتخاب زبان در اولین اجرا و استودیوهای نمایشی بومی فقط در پیش‌نمایش ساخته‌شده از کد منبع در دسترس‌اند.",
    "در اولین اجرا زبانتان را انتخاب کنید و یک استودیوی نمایشی را به زبان خودتان امتحان کنید.",
  ],
  ["فقط پیش‌نمایش کد منبع.", "زبانتان را انتخاب کنید."],
  ["تنظیمات پیش‌نمایش کد منبع", "تنظیمات"],
  ["در پیش‌نمایش کد منبع ", ""],
  ["۵ زبان در پیش‌نمایش", "۵ زبان"],
  ["پیش‌نمایش کد منبع از", "Manent از"],
  ["پیش‌نمایش کد منبع · ", ""],
  [
    "Seule la préversion compilée depuis les sources propose le choix de langue au démarrage et les studios de démo localisés.",
    "Choisissez votre langue au premier démarrage et explorez un studio de démo dans votre langue.",
  ],
  ["Préversion depuis les sources uniquement.", "Choisissez votre langue."],
  ["les préférences de la préversion depuis les sources", "les préférences"],
  ["Dans la préversion depuis les sources, écrivez", "Écrivez"],
  ["Dans la préversion depuis les sources, la sauvegarde", "La sauvegarde"],
  ["5 langues dans la préversion", "5 langues"],
  ["La préversion depuis les sources inclut", "Manent inclut"],
  ["Préversion depuis les sources · ", ""],
  [
    "El selector de idioma inicial y los estudios de prueba localizados solo están en la versión preliminar compilada desde el código fuente.",
    "Elige tu idioma al iniciar la aplicación por primera vez y prueba un estudio en tu idioma.",
  ],
  ["Solo en la versión preliminar desde el código fuente.", "Elige tu idioma."],
  [
    "las preferencias de la versión preliminar desde el código fuente",
    "las preferencias",
  ],
  ["En la versión preliminar desde el código fuente usa", "Usa"],
  ["En la versión preliminar desde el código fuente, cada", "Cada"],
  ["5 idiomas en la versión preliminar", "5 idiomas"],
  ["La versión preliminar desde el código fuente incluye", "Manent incluye"],
  ["Versión preliminar desde el código fuente · ", ""],
];

function updateCopy(source: string) {
  for (const [oldText, newText] of copy) {
    const pattern = oldText.replaceAll(".", "\\.").replaceAll(" ", "\\s+");
    source = source.replaceAll(new RegExp(pattern, "g"), newText);
  }
  if (
    /source\s+preview|préversion|versión preliminar|پیش‌نمایش کد منبع|نسخة المصدر/i.test(
      source,
    )
  ) {
    throw new Error(
      "Preview wording changed. Review the site copy before switching the download.",
    );
  }
  return source;
}

export async function promoteRelease(
  siteDir: string,
  tag: string,
  latest: unknown,
): Promise<void> {
  if (
    tag !== FIRST_LOCALIZED_RELEASE ||
    !isRecord(latest) ||
    tag !== latest.tag_name ||
    latest.prerelease !== false ||
    latest.draft !== false ||
    typeof latest.published_at !== "string" ||
    !Number.isFinite(Date.parse(latest.published_at)) ||
    !hasDownloads(latest.assets)
  ) {
    throw new Error(
      `${tag} is not ready. Check the latest stable release, installers and checksums.`,
    );
  }

  const edits = new Map<string, string>();
  const languages = SITE_LOCALES.map((loc) =>
    JSON.stringify(LOCALE_META[loc].bcp47),
  ).join(", ");
  const version = tag.slice(1);
  for (const { sourceFile } of SITE_PAGES) {
    const path = join(siteDir, sourceFile);
    const source = await Bun.file(path).text();
    const release = new RegExp(
      '"softwareVersion": "(\\d+\\.\\d+\\.\\d+)",\\s+"inLanguage": \\[[^\\]]+\\]',
    );
    const current = source.match(release)?.[1];
    if (!current || Bun.semver.order(current, version) > 0)
      throw new Error(`Check the version in ${sourceFile}`);
    if (current === version) continue;
    const next = updateCopy(source)
      .replace(
        release,
        `"softwareVersion": "${version}",\n            "inLanguage": [${languages}]`,
      )
      .replaceAll(
        `<bdi data-release>v${current}</bdi>`,
        `<bdi data-release>${tag}</bdi>`,
      )
      .replaceAll(
        new RegExp('"dateModified": "\\d{4}-\\d{2}-\\d{2}"', "g"),
        `"dateModified": "${latest.published_at.slice(0, 10)}"`,
      );
    edits.set(path, next);
  }
  for (const loc of STATIC_LOCALES) {
    for (const prefix of ["i18n-", "i18n-compare-"]) {
      const path = join(siteDir, "assets", `${prefix}${loc}.js`);
      const source = await Bun.file(path).text();
      const next = updateCopy(source);
      if (source !== next) edits.set(path, next);
    }
  }

  if (edits.size) {
    for (const [path, text] of edits) await Bun.write(path, text);
    const fmt = Bun.spawn(["bun", "fmt", ...edits.keys()], {
      cwd: siteDir,
      stdout: "ignore",
      stderr: "inherit",
    });
    if ((await fmt.exited) !== 0)
      throw new Error("Check the formatting of the updated site");
  }
  await stampSite(siteDir);
  await buildSiteLocales({ siteDir });
}

if (import.meta.main) {
  const tag = Bun.argv[2];
  if (tag !== FIRST_LOCALIZED_RELEASE)
    throw new Error(
      `Usage: bun tools/site/promote-release.ts ${FIRST_LOCALIZED_RELEASE}`,
    );
  const response = await fetch(
    "https://api.github.com/repos/HMarzban/manent/releases/latest",
    {
      headers: { accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok)
    throw new Error(
      `Could not confirm the public release (HTTP ${response.status})`,
    );
  await promoteRelease(
    resolve(import.meta.dir, "../../site"),
    tag,
    await response.json(),
  );
  console.log(
    `The local site reflects ${tag}. Review the diff and run bun run verify.`,
  );
}

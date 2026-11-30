// Canonical 11-chapter live Demo Tour manifest: composed from three focused chapter modules.
import { SHOWCASE_CHAPTERS_CRAFT } from "./showcase-chapters-craft.ts";
import { SHOWCASE_CHAPTERS_PRODUCTION } from "./showcase-chapters-production.ts";
import { SHOWCASE_CHAPTERS_SCALE } from "./showcase-chapters-scale.ts";
import type { ShowcaseChapter } from "./showcase-types.ts";

export const DEMO_SHOWCASE_CHAPTERS: readonly ShowcaseChapter[] = Object.freeze(
  [
    ...SHOWCASE_CHAPTERS_CRAFT,
    ...SHOWCASE_CHAPTERS_PRODUCTION,
    ...SHOWCASE_CHAPTERS_SCALE,
  ],
);

/** Finds a showcase chapter by id; returns null when unknown. */
export function findShowcaseChapter(id: string | null): ShowcaseChapter | null {
  if (id === null) return null;
  return DEMO_SHOWCASE_CHAPTERS.find((chapter) => chapter.id === id) ?? null;
}

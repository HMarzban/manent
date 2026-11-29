// Browser entry bundled into site/assets/landing-vendor.js by tools/build-site-vendor.ts.
// Exposes tree-shaken Anime.js v4 primitives and Lenis smooth scroll on window.ManentVendor.
import { animate } from "animejs/animation";
import { createSpring, spring } from "animejs/easings/spring";
import { engine } from "animejs/engine";
import { onScroll } from "animejs/events";
import { createDrawable, createMotionPath, morphTo } from "animejs/svg";
import { splitText } from "animejs/text";
import { createTimeline } from "animejs/timeline";
import * as utils from "animejs/utils";
import { waapi } from "animejs/waapi";
import Lenis from "lenis";

const svg = Object.freeze({
  createDrawable,
  createMotionPath,
  morphTo,
});

const anime = Object.freeze({
  animate,
  createTimeline,
  onScroll,
  stagger: utils.stagger,
  spring,
  createSpring,
  svg,
  waapi,
  utils,
  splitText,
  engine,
});

const vendor = Object.freeze({
  anime,
  Lenis,
});

const scope = globalThis as Record<string, unknown>;
scope.ManentVendor = vendor;
scope.ManentAnime = anime;

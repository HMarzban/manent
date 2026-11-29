// Manent landing footer: zero-G 3D-projected hand-sketched S-Foil vs. Twin-Hex dogfight
// & living matte-painting overlay over site/media/footer-battle-{dark,light}.webp.
// Features weightless zero-G drift physics, dramatic 3D perspective depth (z: 0.36..1.58)
// with atmospheric haze cueing, drifting valley mist ribbons, fluttering observer cloak,
// distant orbital cruiser & planetary ring dust shimmer. Zero external deps, strict CSP,
// zero-GC pools, locked 60 fps, 0% idle CPU offscreen, curated still frame when paused.
(() => {
  const doc = document;
  const root = doc.documentElement;
  const canvas = doc.querySelector("canvas.lp-sketch-canvas");
  if (!canvas) return;
  const footer = canvas.closest(".lp-footer") || canvas.parentElement;
  if (!footer) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const artEls = [...footer.querySelectorAll(".lp-footer-art")];
  const ART_NAT_W = 1376;
  const ART_NAT_H = 768;
  const TAU = Math.PI * 2;
  const STEP = 1 / 60;
  const MAX_DPR = 2;
  const CAM_D = 7.6;
  const Z_MIN = 0.36;
  const Z_MAX = 1.56;
  const TRAIL_LEN = 30;
  const MAX_BOLTS = 34;
  const MAX_SPARKS = 16;
  const MAX_SMOKE = 44;
  const STILL_STEPS = 240;

  const reduceMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedMedia = matchMedia("(forced-colors: active)");

  const isReduced = () =>
    reduceMedia.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";
  const isHiddenMode = () => forcedMedia.matches;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  // Seeded mulberry32 PRNG so frozen reduced-motion frames stay curated & deterministic.
  let rngState = 0x5a7f31c9;
  const seedRng = (s) => {
    rngState = s >>> 0;
  };
  const rand = () => {
    rngState = (rngState + 0x6d2b79f5) >>> 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const parseRgb = (cssColor, fallback) => {
    if (!cssColor) return fallback;
    const s = cssColor.trim();
    if (s.startsWith("#")) {
      const h = s.slice(1);
      if (h.length === 3) {
        return [
          parseInt(h[0] + h[0], 16),
          parseInt(h[1] + h[1], 16),
          parseInt(h[2] + h[2], 16),
        ];
      }
      if (h.length >= 6) {
        return [
          parseInt(h.slice(0, 2), 16),
          parseInt(h.slice(2, 4), 16),
          parseInt(h.slice(4, 6), 16),
        ];
      }
    }
    const m = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    return m ? [+m[1], +m[2], +m[3]] : fallback;
  };

  const rgba = (rgb, alpha) =>
    `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
  const mixRgba = (a, b, t, alpha) => {
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgba(${r}, ${g}, ${bl}, ${clamp(alpha, 0, 1).toFixed(3)})`;
  };
  const luminance = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  // ---------- Pre-Baked Offscreen Glow & Mist Sprites (0 Per-Frame Gradients) ----------

  const makeGlowSprite = (innerRgb, outerRgb, innerA, midA) => {
    const sz = 32;
    const el = doc.createElement("canvas");
    el.width = sz;
    el.height = sz;
    const gctx = el.getContext("2d");
    const c = sz * 0.5;
    const g = gctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, rgba(innerRgb, innerA));
    g.addColorStop(0.38, rgba(outerRgb, midA));
    g.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, sz, sz);
    return el;
  };

  const makeMistSprite = (rgb, coreA) => {
    const w = 128;
    const h = 36;
    const el = doc.createElement("canvas");
    el.width = w;
    el.height = h;
    const mctx = el.getContext("2d");
    mctx.save();
    mctx.translate(w * 0.5, h * 0.5);
    mctx.scale(1, h / w);
    const g = mctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.5);
    g.addColorStop(0, rgba(rgb, coreA));
    g.addColorStop(0.5, rgba(rgb, coreA * 0.45));
    g.addColorStop(1, "rgba(0,0,0,0)");
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(0, 0, w * 0.5, 0, TAU);
    mctx.fill();
    mctx.restore();
    return el;
  };

  let palette = null;
  let sprites = null;

  const readPalette = () => {
    const cs = getComputedStyle(root);
    const deskDeep = parseRgb(cs.getPropertyValue("--desk-deep"), [8, 9, 10]);
    const fg = parseRgb(cs.getPropertyValue("--fg"), [236, 238, 242]);
    const accent = parseRgb(cs.getPropertyValue("--accent"), [255, 140, 56]);
    const isLight =
      root.dataset.siteTheme === "light" ||
      root.dataset.dsTheme === "light" ||
      luminance(deskDeep) > 0.5;

    palette = {
      deskDeep,
      fg,
      accent,
      isLight,
      // Atmospheric canyon haze used for far-distance depth perspective cueing.
      haze: isLight ? [222, 224, 226] : [56, 36, 28],
      mistRgb: isLight ? [216, 152, 112] : [255, 118, 52],
      capeRgb: isLight ? [24, 26, 30] : [10, 11, 13],
      capeRim: isLight ? [146, 90, 58] : [245, 142, 68],
      cruiserInk: isLight ? [82, 86, 94] : [156, 154, 150],
      cruiserFill: isLight ? [208, 211, 216] : [18, 20, 25],
      // Etched technical pen & matte hull tones calibrated to both WebP artworks.
      craftInk: isLight ? [26, 29, 34] : [206, 196, 180],
      rimWarm: isLight ? [136, 76, 48] : [242, 162, 108],
      sfoilFill: isLight ? [226, 223, 216] : [20, 21, 25],
      sfoilNose: isLight ? [168, 165, 158] : [36, 35, 38],
      sfoilStripe: isLight ? [168, 42, 24] : [208, 68, 44],
      canopyFill: isLight ? [52, 58, 66] : [8, 10, 14],
      hexBallFill: isLight ? [196, 200, 206] : [28, 31, 37],
      hexPanelFill: isLight ? [44, 48, 56] : [12, 14, 18],
      hexLouver: isLight ? [96, 102, 112] : [68, 74, 84],
      trailSfoil: isLight ? [136, 86, 62] : [214, 158, 118],
      trailHex: isLight ? [76, 88, 98] : [136, 174, 178],
      smoke: isLight ? [56, 58, 64] : [108, 98, 92],
      // Vivid faction laser hues: crimson-red vs. emerald-green.
      redBolt: isLight ? [192, 34, 18] : [255, 76, 48],
      greenBolt: isLight ? [20, 128, 62] : [72, 242, 136],
      shieldGold: isLight ? [176, 108, 16] : [255, 196, 82],
      core: [255, 252, 244],
      emberHot: isLight ? [168, 72, 28] : [255, 212, 140],
      emberWarm: isLight ? [144, 44, 6] : [255, 112, 42],
    };

    sprites = {
      emberHot: makeGlowSprite(
        palette.emberHot,
        palette.emberWarm,
        isLight ? 0.48 : 0.86,
        isLight ? 0.18 : 0.42,
      ),
      emberWarm: makeGlowSprite(
        palette.emberWarm,
        palette.accent,
        isLight ? 0.4 : 0.76,
        isLight ? 0.14 : 0.34,
      ),
      thruster: makeGlowSprite(
        palette.core,
        palette.redBolt,
        isLight ? 0.72 : 0.96,
        isLight ? 0.42 : 0.68,
      ),
      redGlow: makeGlowSprite(
        palette.core,
        palette.redBolt,
        isLight ? 0.78 : 0.95,
        isLight ? 0.45 : 0.72,
      ),
      greenGlow: makeGlowSprite(
        palette.core,
        palette.greenBolt,
        isLight ? 0.76 : 0.95,
        isLight ? 0.44 : 0.72,
      ),
      shield: makeGlowSprite(palette.core, palette.shieldGold, 0.55, 0.48),
      mist: makeMistSprite(palette.mistRgb, isLight ? 0.18 : 0.24),
      ledgeGlow: makeMistSprite(palette.capeRim, isLight ? 0.12 : 0.2),
    };
  };

  // ---------- Exact Artwork Landmark Projection (object-fit: cover; center bottom) ----------
  // Locks animated world details (observer cloak, valley mist, planetary ring dust, mesa
  // beacons) onto the exact pixel coordinates of footer-battle-{dark,light}.webp at any size!

  const artBox = {
    imgLeft: 0,
    imgTop: 0,
    imgW: 1376,
    imgH: 768,
    cx: 0,
    cy: 0,
    scale: 1,
    tx: 0,
    ty: 0,
  };
  let artXOut = 0;
  let artYOut = 0;

  const updateArtBox = (tx, ty, scale) => {
    const el = artEls[0];
    const boxW = el ? el.offsetWidth || viewW : viewW;
    const boxH = el ? el.offsetHeight || viewH * 1.08 : viewH * 1.08;
    const boxTop = viewH - boxH;
    const cov = Math.max(boxW / ART_NAT_W, boxH / ART_NAT_H);
    artBox.imgW = ART_NAT_W * cov;
    artBox.imgH = ART_NAT_H * cov;
    artBox.imgLeft = (boxW - artBox.imgW) * 0.5;
    artBox.imgTop = boxTop + (boxH - artBox.imgH);
    artBox.cx = boxW * 0.5;
    artBox.cy = boxTop + boxH * 0.5;
    artBox.scale = scale;
    artBox.tx = tx;
    artBox.ty = ty;
  };

  const imgToCanvas = (u, v) => {
    const x0 = artBox.imgLeft + u * artBox.imgW;
    const y0 = artBox.imgTop + v * artBox.imgH;
    artXOut = artBox.cx + (x0 - artBox.cx) * artBox.scale + artBox.tx;
    artYOut = artBox.cy + (y0 - artBox.cy) * artBox.scale + artBox.ty;
  };

  // ---------- Zero-Allocation 3D Basis & Perspective Scratch Buffer ----------

  const basis = new Float32Array(9); // [Fx, Fy, Fz, Rx, Ry, Rz, Ux, Uy, Uz]
  let curOx = 0;
  let curOy = 0;
  let curScale = 16;
  let curDepthT = 0.5; // normalized [0 = far horizon, 1 = close foreground]
  let curHaze = 0;

  const setShipBasis = (hx, hy, hz, roll, ox, oy, scale, depthT) => {
    curOx = ox;
    curOy = oy;
    curScale = scale;
    curDepthT = depthT;
    // Far ships gently melt into warm canyon atmospheric haze for genuine 3D depth!
    curHaze = clamp((0.68 - depthT) * 0.82, 0, 0.52);

    const sp = Math.hypot(hx, hy, hz) || 1;
    const fx = hx / sp;
    const fy = hy / sp;
    const fz = hz / sp;

    let rx0 = fz;
    let ry0 = 0;
    let rz0 = -fx;
    let rlen = Math.hypot(rx0, ry0, rz0);
    if (rlen < 0.05) {
      rx0 = 1;
      ry0 = 0;
      rz0 = 0;
      rlen = 1;
    } else {
      rx0 /= rlen;
      rz0 /= rlen;
    }

    const ux1 = ry0 * fz - rz0 * fy;
    const uy1 = rz0 * fx - rx0 * fz;
    const uz1 = rx0 * fy - ry0 * fx;

    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    basis[0] = fx;
    basis[1] = fy;
    basis[2] = fz;
    basis[3] = rx0 * cr + ux1 * sr;
    basis[4] = ry0 * cr + uy1 * sr;
    basis[5] = rz0 * cr + uz1 * sr;
    basis[6] = ux1 * cr - rx0 * sr;
    basis[7] = uy1 * cr - ry0 * sr;
    basis[8] = uz1 * cr - rz0 * sr;
  };

  let pxOut = 0;
  let pyOut = 0;

  const projectLocal = (lx, ly, lz) => {
    const wx = lx * basis[0] + ly * basis[3] + lz * basis[6];
    const wy = lx * basis[1] + ly * basis[4] + lz * basis[7];
    const wz = lx * basis[2] + ly * basis[5] + lz * basis[8];
    const persp = CAM_D / Math.max(2.2, CAM_D - wz * (0.48 + curDepthT * 0.28));
    pxOut = curOx + wx * curScale * persp;
    pyOut = curOy + wy * curScale * persp;
  };

  const depthOf = (lx, ly, lz) => lx * basis[2] + ly * basis[5] + lz * basis[8];

  const scratchPts = new Float32Array(24);

  const fillAndStrokeQuad = (
    c,
    x0,
    y0,
    z0,
    x1,
    y1,
    z1,
    x2,
    y2,
    z2,
    x3,
    y3,
    z3,
    fillStyle,
    strokeStyle,
    lw,
  ) => {
    projectLocal(x0, y0, z0);
    scratchPts[0] = pxOut;
    scratchPts[1] = pyOut;
    projectLocal(x1, y1, z1);
    scratchPts[2] = pxOut;
    scratchPts[3] = pyOut;
    projectLocal(x2, y2, z2);
    scratchPts[4] = pxOut;
    scratchPts[5] = pyOut;
    projectLocal(x3, y3, z3);
    scratchPts[6] = pxOut;
    scratchPts[7] = pyOut;

    c.beginPath();
    c.moveTo(scratchPts[0], scratchPts[1]);
    c.lineTo(scratchPts[2], scratchPts[3]);
    c.lineTo(scratchPts[4], scratchPts[5]);
    c.lineTo(scratchPts[6], scratchPts[7]);
    c.closePath();
    if (fillStyle) {
      c.fillStyle = fillStyle;
      c.fill();
    }
    if (strokeStyle) {
      c.strokeStyle = strokeStyle;
      c.lineWidth = lw;
      c.stroke();
    }
  };

  const strokeSeg = (c, x0, y0, z0, x1, y1, z1) => {
    projectLocal(x0, y0, z0);
    const ax = pxOut;
    const ay = pyOut;
    projectLocal(x1, y1, z1);
    c.moveTo(ax, ay);
    c.lineTo(pxOut, pyOut);
  };

  // ---------- Model 1: Good-Guy S-Foil Quad-Wing Starfighter (`vanguard`) ----------

  const sfoilParts = [
    { id: 0, side: -1, up: -1, z: 0 },
    { id: 1, side: -1, up: 1, z: 0 },
    { id: 2, side: 1, up: -1, z: 0 },
    { id: 3, side: 1, up: 1, z: 0 },
    { id: 4, side: 0, up: 0, z: 0 },
  ];

  const drawSfoilWing = (c, ship, part, cosA, sinA, alpha) => {
    const p = palette;
    const s = part.side;
    const u = part.up;
    const ink = mixRgba(
      p.craftInk,
      p.haze,
      curHaze,
      alpha * (p.isLight ? 0.88 : 0.82),
    );
    const fill = mixRgba(p.sfoilFill, p.haze, curHaze * 0.72, alpha * 0.95);
    const nose = mixRgba(p.sfoilNose, p.haze, curHaze * 0.7, alpha * 0.96);
    const inkSoft = rgba(p.rimWarm, alpha * (0.24 + curDepthT * 0.24));
    const lw = clamp(curScale * 0.058 * (0.72 + curDepthT * 0.35), 0.65, 1.55);

    const rootY = s * 0.16;
    const rootZ = u * 0.055;
    const tipY = s * (0.16 + 1.04 * cosA);
    const tipZ = u * (0.055 + 1.04 * sinA);

    // 1. Tapered swept S-foil wing panel.
    fillAndStrokeQuad(
      c,
      -0.06,
      rootY,
      rootZ,
      -0.28,
      tipY,
      tipZ,
      -0.62,
      tipY,
      tipZ,
      -0.7,
      rootY,
      rootZ,
      fill,
      ink,
      lw,
    );

    // Crimson-red squadron wing band.
    const bandY1 = lerp(rootY, tipY, 0.56);
    const bandZ1 = lerp(rootZ, tipZ, 0.56);
    const bandY2 = lerp(rootY, tipY, 0.78);
    const bandZ2 = lerp(rootZ, tipZ, 0.78);
    fillAndStrokeQuad(
      c,
      lerp(-0.06, -0.28, 0.56),
      bandY1,
      bandZ1,
      lerp(-0.06, -0.28, 0.78),
      bandY2,
      bandZ2,
      lerp(-0.7, -0.62, 0.78),
      bandY2,
      bandZ2,
      lerp(-0.7, -0.62, 0.56),
      bandY1,
      bandZ1,
      mixRgba(
        p.sfoilStripe,
        p.haze,
        curHaze * 0.65,
        alpha * (p.isLight ? 0.72 : 0.78),
      ),
      null,
      0,
    );

    // Etched wing-chord panel seam & warm valley underside rim highlight on close craft.
    c.strokeStyle = inkSoft;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    strokeSeg(
      c,
      -0.38,
      lerp(rootY, tipY, 0.2),
      lerp(rootZ, tipZ, 0.2),
      -0.46,
      lerp(rootY, tipY, 0.92),
      lerp(rootZ, tipZ, 0.92),
    );
    if (curDepthT > 0.55 && u < 0) {
      strokeSeg(c, -0.08, rootY, rootZ, -0.3, tipY, tipZ);
    }
    c.stroke();

    // 2. Cylindrical Fusial Engine Nacelle at the wing root.
    const ey = s * (0.27 + 0.08 * cosA);
    const ez = u * (0.14 + 0.14 * sinA);
    const er = 0.095;
    fillAndStrokeQuad(
      c,
      0.04,
      ey - s * er * 0.55,
      ez + u * er * 0.7,
      0.04,
      ey + s * er * 0.85,
      ez - u * er * 0.4,
      -0.92,
      ey + s * er * 0.6,
      ez - u * er * 0.3,
      -0.92,
      ey - s * er * 0.4,
      ez + u * er * 0.55,
      nose,
      ink,
      lw * 0.9,
    );

    projectLocal(0.05, ey, ez);
    const inR = clamp(curScale * 0.086, 1.0, 3.8);
    c.fillStyle = mixRgba(p.canopyFill, p.haze, curHaze * 0.6, alpha * 0.92);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    c.arc(pxOut, pyOut, inR, 0, TAU);
    c.fill();
    c.stroke();

    // Pre-baked rose-amber rear thruster core sprite.
    projectLocal(-0.96, ey, ez);
    const glowR = clamp(curScale * 0.28, 2.2, 9.5);
    c.save();
    c.globalAlpha = alpha * (p.isLight ? 0.58 : 0.92);
    c.drawImage(
      sprites.thruster,
      pxOut - glowR,
      pyOut - glowR,
      glowR * 2,
      glowR * 2,
    );
    c.restore();

    // 3. Wingtip Needle Laser Cannon + Forked Flash-Suppressor Muzzle.
    const cy = tipY + s * 0.03;
    const cz = tipZ + u * 0.02;
    c.lineCap = "round";
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.4;
    c.beginPath();
    strokeSeg(c, -0.68, cy, cz, -0.22, cy, cz);
    c.stroke();

    c.lineWidth = lw * 0.92;
    c.beginPath();
    strokeSeg(c, -0.22, cy, cz, 0.58, cy, cz);
    if (curDepthT > 0.28) {
      strokeSeg(c, 0.38, cy - s * 0.06, cz, 0.38, cy + s * 0.06, cz);
      strokeSeg(c, 0.38, cy, cz - 0.06, 0.38, cy, cz + 0.06);
      strokeSeg(c, 0.42, cy + s * 0.05, cz, 0.56, cy + s * 0.03, cz);
      strokeSeg(c, 0.42, cy - s * 0.05, cz, 0.56, cy - s * 0.03, cz);
    }
    c.stroke();

    projectLocal(0.6, cy, cz);
    const mIdx = part.id * 2;
    ship.muzzles[mIdx] = pxOut;
    ship.muzzles[mIdx + 1] = pyOut;
  };

  const drawSfoilFuselage = (c, ship, alpha) => {
    const p = palette;
    const ink = mixRgba(
      p.craftInk,
      p.haze,
      curHaze,
      alpha * (p.isLight ? 0.9 : 0.84),
    );
    const fill = mixRgba(p.sfoilFill, p.haze, curHaze * 0.72, alpha * 0.96);
    const nose = mixRgba(p.sfoilNose, p.haze, curHaze * 0.7, alpha * 0.96);
    const lw = clamp(curScale * 0.062 * (0.72 + curDepthT * 0.35), 0.68, 1.6);

    fillAndStrokeQuad(
      c,
      1.04,
      0.065,
      0.04,
      1.04,
      -0.065,
      0.04,
      -0.78,
      -0.17,
      0.09,
      -0.78,
      0.17,
      0.09,
      fill,
      ink,
      lw,
    );

    fillAndStrokeQuad(
      c,
      1.02,
      0.055,
      -0.05,
      1.02,
      -0.055,
      -0.05,
      -0.76,
      -0.15,
      -0.1,
      -0.76,
      0.15,
      -0.1,
      nose,
      ink,
      lw * 0.82,
    );

    for (const side of [-1, 1]) {
      fillAndStrokeQuad(
        c,
        1.04,
        side * 0.065,
        0.04,
        1.02,
        side * 0.055,
        -0.05,
        -0.76,
        side * 0.15,
        -0.1,
        -0.78,
        side * 0.17,
        0.09,
        fill,
        ink,
        lw * 0.8,
      );
      c.strokeStyle = mixRgba(
        p.sfoilStripe,
        p.haze,
        curHaze * 0.6,
        alpha * (p.isLight ? 0.82 : 0.86),
      );
      c.lineWidth = lw * 1.4;
      c.beginPath();
      strokeSeg(c, 0.92, side * 0.075, 0.0, 0.16, side * 0.125, 0.01);
      c.stroke();
    }

    // Tapered chisel sensor nosecone.
    fillAndStrokeQuad(
      c,
      1.38,
      0.032,
      0.0,
      1.38,
      -0.032,
      0.0,
      1.02,
      -0.068,
      0.045,
      1.02,
      0.068,
      0.045,
      nose,
      ink,
      lw,
    );
    c.strokeStyle = mixRgba(p.craftInk, p.haze, curHaze, alpha * 0.55);
    c.lineWidth = lw * 0.7;
    c.beginPath();
    strokeSeg(c, 1.24, 0.025, 0.028, 1.12, 0.035, 0.038);
    strokeSeg(c, 1.24, -0.025, 0.028, 1.12, -0.035, 0.038);
    strokeSeg(c, 1.0, 0, 0.05, 0.28, 0, 0.08);
    c.stroke();

    // Faceted greenhouse cockpit canopy.
    fillAndStrokeQuad(
      c,
      0.28,
      0.05,
      0.1,
      0.28,
      -0.05,
      0.1,
      -0.22,
      -0.1,
      0.22,
      -0.22,
      0.1,
      0.22,
      mixRgba(p.canopyFill, p.haze, curHaze * 0.55, alpha * 0.95),
      ink,
      lw * 0.9,
    );
    c.strokeStyle = mixRgba(p.craftInk, p.haze, curHaze, alpha * 0.65);
    c.lineWidth = lw * 0.65;
    c.beginPath();
    strokeSeg(c, 0.06, -0.075, 0.17, 0.06, 0.075, 0.17);
    c.stroke();

    // Exposed Astromech Droid Dome aft of canopy.
    projectLocal(-0.34, 0, 0.17);
    const droidR = clamp(curScale * 0.082, 0.95, 3.4);
    c.fillStyle = fill;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    c.arc(pxOut, pyOut, droidR, 0, TAU);
    c.fill();
    c.stroke();

    // Subtle double-pass sketchy ink rim on close foreground passes!
    if (curDepthT > 0.62) {
      c.strokeStyle = rgba(p.rimWarm, alpha * 0.34);
      c.lineWidth = lw * 0.7;
      c.beginPath();
      strokeSeg(c, 1.35, 0, -0.02, -0.74, 0, -0.1);
      c.stroke();
    }

    // Warm gold shield-deflection shimmer when grazed by enemy fire.
    if (ship.shieldFlash > 0) {
      const sr = curScale * 1.42;
      const sa = clamp(ship.shieldFlash / 0.65, 0, 1);
      c.save();
      c.globalAlpha = sa * 0.62;
      c.drawImage(sprites.shield, curOx - sr, curOy - sr, sr * 2, sr * 2);
      c.strokeStyle = rgba(p.shieldGold, sa * 0.72);
      c.lineWidth = 1.25;
      c.beginPath();
      c.arc(curOx, curOy, curScale * 1.1, 0, TAU);
      c.stroke();
      c.restore();
    }
  };

  const drawVanguard = (c, ship, alpha) => {
    const foilAngle = lerp(0.17, 0.39, ship.foilOpen);
    const cosA = Math.cos(foilAngle);
    const sinA = Math.sin(foilAngle);

    for (let i = 0; i < 4; i++) {
      const part = sfoilParts[i];
      part.z = depthOf(
        -0.38,
        part.side * (0.16 + 0.52 * cosA),
        part.up * (0.06 + 0.52 * sinA),
      );
    }
    sfoilParts[4].z = depthOf(0.15, 0, 0.03);

    for (let i = 1; i < 5; i++) {
      const key = sfoilParts[i];
      let j = i - 1;
      while (j >= 0 && sfoilParts[j].z > key.z) {
        sfoilParts[j + 1] = sfoilParts[j];
        j -= 1;
      }
      sfoilParts[j + 1] = key;
    }

    for (let i = 0; i < 5; i++) {
      const part = sfoilParts[i];
      if (part.id === 4) drawSfoilFuselage(c, ship, alpha);
      else drawSfoilWing(c, ship, part, cosA, sinA, alpha);
    }
  };

  // ---------- Model 2: Enemy Spherical-Pod Twin-Hex Fighter (`interceptor`) ----------

  const HEX_VERTS = [
    0.35, 0.88, 0.74, 0, 0.35, -0.88, -0.35, -0.88, -0.74, 0, -0.35, 0.88,
  ];
  const hexParts = [
    { id: 0, side: -1, z: 0 },
    { id: 1, side: 0, z: 0 },
    { id: 2, side: 1, z: 0 },
  ];

  const drawHexPanel = (c, side, alpha) => {
    const p = palette;
    const py = side * 0.66;
    const ink = mixRgba(
      p.craftInk,
      p.haze,
      curHaze,
      alpha * (p.isLight ? 0.9 : 0.82),
    );
    const panelFill = mixRgba(
      p.hexPanelFill,
      p.haze,
      curHaze * 0.68,
      alpha * 0.95,
    );
    const louver = mixRgba(
      p.hexLouver,
      p.haze,
      curHaze * 0.7,
      alpha * (p.isLight ? 0.54 : 0.5),
    );
    const lw = clamp(curScale * 0.074 * (0.72 + curDepthT * 0.36), 0.72, 1.85);

    for (let i = 0; i < 6; i++) {
      projectLocal(HEX_VERTS[i * 2], py, HEX_VERTS[i * 2 + 1]);
      scratchPts[i * 2] = pxOut;
      scratchPts[i * 2 + 1] = pyOut;
    }

    c.beginPath();
    c.moveTo(scratchPts[0], scratchPts[1]);
    for (let i = 1; i < 6; i++) {
      c.lineTo(scratchPts[i * 2], scratchPts[i * 2 + 1]);
    }
    c.closePath();
    c.fillStyle = panelFill;
    c.fill();

    // Parallel solar-louver crosshatching inside the hexagonal array.
    if (curDepthT > 0.22) {
      c.strokeStyle = louver;
      c.lineWidth = Math.max(0.45, lw * 0.42);
      c.beginPath();
      for (let r = -2; r <= 2; r++) {
        const zVal = r * 0.29;
        const xSpan = lerp(0.7, 0.38, Math.abs(zVal) / 0.88);
        strokeSeg(c, -xSpan, py, zVal, xSpan, py, zVal);
      }
      c.stroke();
    }

    // Heavy outer hexagonal structural frame.
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(scratchPts[0], scratchPts[1]);
    for (let i = 1; i < 6; i++) {
      c.lineTo(scratchPts[i * 2], scratchPts[i * 2 + 1]);
    }
    c.closePath();
    c.stroke();

    // 6 radial structural brace spokes radiating from central hub to all 6 corners.
    projectLocal(0, py, 0);
    const hx = pxOut;
    const hy = pyOut;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.74;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.moveTo(hx, hy);
      c.lineTo(scratchPts[i * 2], scratchPts[i * 2 + 1]);
    }
    c.stroke();

    const hubR = clamp(curScale * 0.14, 1.2, 4.4);
    c.fillStyle = mixRgba(p.hexBallFill, p.haze, curHaze * 0.65, alpha * 0.96);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    c.arc(hx, hy, hubR, 0, TAU);
    c.fill();
    c.stroke();
  };

  const drawHexPodAndPylons = (c, ship, alpha) => {
    const p = palette;
    const ink = mixRgba(
      p.craftInk,
      p.haze,
      curHaze,
      alpha * (p.isLight ? 0.9 : 0.84),
    );
    const ballFill = mixRgba(
      p.hexBallFill,
      p.haze,
      curHaze * 0.7,
      alpha * 0.98,
    );
    const lw = clamp(curScale * 0.064 * (0.72 + curDepthT * 0.35), 0.68, 1.65);

    for (const side of [-1, 1]) {
      fillAndStrokeQuad(
        c,
        0.13,
        side * 0.24,
        0.09,
        0.13,
        side * 0.64,
        0.055,
        -0.13,
        side * 0.64,
        -0.055,
        -0.13,
        side * 0.24,
        -0.09,
        ballFill,
        ink,
        lw * 0.85,
      );
    }

    projectLocal(0, 0, 0);
    const bx = pxOut;
    const by = pyOut;
    const br = clamp(curScale * 0.33, 2.4, 10.6);
    c.fillStyle = ballFill;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    c.arc(bx, by, br, 0, TAU);
    c.fill();
    c.stroke();

    // Subtle canyon under-rim light on foreground pods.
    if (curDepthT > 0.55) {
      c.strokeStyle = rgba(p.rimWarm, alpha * 0.36);
      c.lineWidth = lw * 0.65;
      c.beginPath();
      c.arc(bx, by, br * 0.86, 0.35, 2.65);
      c.stroke();
    }

    // Iconic front 8-spoke octagonal spider-web viewport (+x face).
    if (basis[2] > -0.28) {
      projectLocal(0.3, 0, 0);
      const vx = pxOut;
      const vy = pyOut;
      const vr = br * 0.56;
      c.fillStyle = mixRgba(p.canopyFill, p.haze, curHaze * 0.5, alpha * 0.96);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      c.arc(vx, vy, vr, 0, TAU);
      c.fill();
      c.stroke();

      if (curDepthT > 0.25) {
        c.strokeStyle = mixRgba(p.craftInk, p.haze, curHaze, alpha * 0.72);
        c.lineWidth = Math.max(0.45, lw * 0.5);
        c.beginPath();
        c.arc(vx, vy, vr * 0.44, 0, TAU);
        for (let s = 0; s < 8; s++) {
          const a = (s / 8) * TAU + Math.PI / 8;
          c.moveTo(vx + Math.cos(a) * vr * 0.44, vy + Math.sin(a) * vr * 0.44);
          c.lineTo(vx + Math.cos(a) * vr, vy + Math.sin(a) * vr);
        }
        c.stroke();
      }
    } else {
      for (const side of [-1, 1]) {
        projectLocal(-0.31, side * 0.09, 0);
        c.fillStyle = rgba(p.greenBolt, alpha * 0.78);
        c.beginPath();
        c.arc(pxOut, pyOut, Math.max(1.0, curScale * 0.058), 0, TAU);
        c.fill();
      }
    }

    // Twin chin laser cannons; record exact projected 3D muzzle points.
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.92;
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      strokeSeg(c, 0.16, side * 0.085, -0.22, 0.34, side * 0.085, -0.22);
      projectLocal(0.36, side * 0.085, -0.22);
      ship.muzzles[i * 2] = pxOut;
      ship.muzzles[i * 2 + 1] = pyOut;
    }
    c.stroke();
  };

  const drawInterceptor = (c, ship, alpha) => {
    hexParts[0].z = depthOf(0, -0.66, 0);
    hexParts[1].z = depthOf(0, 0, 0);
    hexParts[2].z = depthOf(0, 0.66, 0);

    if (hexParts[0].z > hexParts[1].z) {
      const tmp = hexParts[0];
      hexParts[0] = hexParts[1];
      hexParts[1] = tmp;
    }
    if (hexParts[1].z > hexParts[2].z) {
      const tmp = hexParts[1];
      hexParts[1] = hexParts[2];
      hexParts[2] = tmp;
    }
    if (hexParts[0].z > hexParts[1].z) {
      const tmp = hexParts[0];
      hexParts[0] = hexParts[1];
      hexParts[1] = tmp;
    }

    for (let i = 0; i < 3; i++) {
      const part = hexParts[i];
      if (part.side === 0) drawHexPodAndPylons(c, ship, alpha);
      else drawHexPanel(c, part.side, alpha);
    }
  };

  // ---------- Living Matte-Painting Details (Mist, Cruiser, Ring Dust, Observer Cloak) ----------

  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let stars = [];
  let embers = [];

  // Slow drifting horizontal canyon valley mist ribbons (strictly in glowing valley chasm).
  const MIST_BANDS = [
    {
      u0: 0.28,
      v: 0.78,
      rw: 0.24,
      rh: 0.065,
      speed: 0.0055,
      alpha: 0.42,
      phase: 0.2,
    },
    {
      u0: 0.56,
      v: 0.83,
      rw: 0.28,
      rh: 0.075,
      speed: -0.0042,
      alpha: 0.36,
      phase: 1.8,
    },
    {
      u0: 0.42,
      v: 0.72,
      rw: 0.2,
      rh: 0.052,
      speed: 0.0038,
      alpha: 0.3,
      phase: 3.5,
    },
    {
      u0: 0.64,
      v: 0.76,
      rw: 0.22,
      rh: 0.058,
      speed: 0.0048,
      alpha: 0.32,
      phase: 5.1,
    },
  ];

  // Delicate crystalline dust flecks orbiting lazily along the ringed gas giant's ring plane.
  const RING_DUST = Array.from({ length: 24 }, (_, i) => ({
    phase: (i / 24) * TAU,
    band: 1.38 + hash(i * 19.3 + 4) * 0.64,
    speed: 0.016 + hash(i * 29.7 + 7) * 0.014,
    r: 0.6 + hash(i * 41.1 + 2) * 0.85,
    tw: hash(i * 53.3 + 9) * TAU,
  }));

  // 4 ultra-distant miniature horizon patrol specks orbiting slowly near the ringed planet.
  const PATROL = Array.from({ length: 4 }, (_, i) => ({
    phase: hash(i * 17.3 + 5) * TAU,
    speed: 0.075 + hash(i * 23.9 + 7) * 0.055,
    cx: 0.58 + (i / 3) * 0.24,
    cy: 0.47 + hash(i * 31.1 + 9) * 0.1,
    rx: 0.05 + hash(i * 41.3 + 2) * 0.06,
    ry: 0.016 + hash(i * 43.7 + 4) * 0.022,
  }));

  const buildAtmosphere = (w) => {
    const starCount = w < 640 ? 34 : 66;
    stars = Array.from({ length: starCount }, (_, i) => {
      const ny = hash(i * 19.7 + 2) * 0.52;
      return {
        nx: hash(i * 11.3 + 1),
        ny,
        r: 0.52 + hash(i * 23.1 + 3) * 0.88,
        spark: i % 8 === 0 && ny > 0.15,
        phase: hash(i * 31.7 + 4) * TAU,
        speed: 0.35 + hash(i * 37.3 + 5) * 0.65,
        baseA:
          (ny < 0.3 ? 0.07 : 0.17) +
          hash(i * 41.9 + 6) * (ny < 0.3 ? 0.14 : 0.3),
      };
    });

    const emberCount = w < 640 ? 18 : 30;
    embers = Array.from({ length: emberCount }, (_, i) => ({
      nx: 0.2 + hash(i * 13.7 + 9) * 0.6,
      startPhase: hash(i * 29.3 + 11),
      riseSpeed: 0.011 + hash(i * 43.1 + 13) * 0.015,
      swayAmp: 7 + hash(i * 53.7 + 15) * 14,
      swayFreq: 0.35 + hash(i * 61.1 + 17) * 0.45,
      r: 0.72 + hash(i * 71.3 + 19) * 1.2,
      hot: i % 3 === 0,
    }));
  };

  // Paint subtle living matte-painting elements anchored directly to artwork landmarks.
  const drawLivingLandscape = (c, t) => {
    const p = palette;

    // 1. Distant ultra-fine technical-ink orbital capital cruiser gliding imperceptibly near planet.
    const driftU = 0.62 + ((t * 0.0018) % 0.14);
    imgToCanvas(driftU, 0.485);
    const crX = artXOut;
    const crY = artYOut;
    const crS = clamp(artBox.imgW * 0.022, 18, 34);
    if (crY > viewH * 0.44) {
      c.save();
      c.translate(crX, crY);
      c.rotate(-0.045);
      c.fillStyle = rgba(p.cruiserFill, p.isLight ? 0.65 : 0.72);
      c.strokeStyle = rgba(p.cruiserInk, p.isLight ? 0.48 : 0.44);
      c.lineWidth = 0.78;
      c.beginPath();
      c.moveTo(-crS * 0.92, -crS * 0.05);
      c.lineTo(-crS * 0.3, -crS * 0.14);
      c.lineTo(crS * 0.95, 0);
      c.lineTo(-crS * 0.55, crS * 0.11);
      c.lineTo(-crS * 0.92, crS * 0.06);
      c.closePath();
      c.fill();
      c.stroke();
      // Command bridge tower + midline ink crease + tiny pulsing amber beacon.
      c.beginPath();
      c.moveTo(-crS * 0.56, -crS * 0.11);
      c.lineTo(-crS * 0.5, -crS * 0.27);
      c.lineTo(-crS * 0.28, -crS * 0.27);
      c.lineTo(-crS * 0.22, -crS * 0.12);
      c.moveTo(-crS * 0.84, 0);
      c.lineTo(crS * 0.84, 0);
      c.stroke();
      const pulse = 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.45));
      c.fillStyle = rgba(p.accent, pulse * 0.7);
      c.fillRect(-crS * 0.4, -crS * 0.31, 1.8, 1.8);
      c.restore();
    }

    // 2. Crystalline dust shimmer drifting lazily along the ringed gas giant's rings.
    imgToCanvas(0.842, 0.595);
    const plX = artXOut;
    const plY = artYOut;
    const plR = artBox.imgW * 0.092 * artBox.scale;
    const ringTilt = -0.37;
    const cosR = Math.cos(ringTilt);
    const sinR = Math.sin(ringTilt);
    for (let i = 0; i < RING_DUST.length; i++) {
      const rd = RING_DUST[i];
      const ang = rd.phase + t * rd.speed;
      // Only show glints along front ring arc sweeping across the planet face.
      const sA = Math.sin(ang);
      if (sA < -0.1) continue;
      const lx = Math.cos(ang) * plR * rd.band;
      const ly = sA * plR * rd.band * 0.175;
      const gx = plX + lx * cosR - ly * sinR;
      const gy = plY + lx * sinR + ly * cosR;
      if (gy < viewH * 0.44 || gy > viewH * 0.82) continue;
      const tw = 0.45 + 0.55 * Math.sin(t * 0.95 + rd.tw);
      c.fillStyle = rgba(p.craftInk, tw * (p.isLight ? 0.32 : 0.42));
      c.beginPath();
      c.arc(gx, gy, rd.r, 0, TAU);
      c.fill();
    }

    // 3. Two ultra-subtle canyon outpost ridge beacons pulsing slowly in the distance.
    const beacons = [
      [0.228, 0.618, 0],
      [0.884, 0.625, 2.4],
    ];
    for (let i = 0; i < beacons.length; i++) {
      imgToCanvas(beacons[i][0], beacons[i][1]);
      const bPulse = Math.pow(
        0.5 + 0.5 * Math.sin(t * 1.15 + beacons[i][2]),
        3,
      );
      if (bPulse < 0.08) continue;
      c.fillStyle = rgba(p.accent, bPulse * (p.isLight ? 0.55 : 0.72));
      c.beginPath();
      c.arc(artXOut, artYOut, 1.5, 0, TAU);
      c.fill();
    }

    // 4. Slow, painterly drifting valley mist ribbons gliding across the glowing canyon floor.
    for (let i = 0; i < MIST_BANDS.length; i++) {
      const mb = MIST_BANDS[i];
      const u = 0.22 + ((((mb.u0 - 0.22 + t * mb.speed) % 0.56) + 0.56) % 0.56);
      imgToCanvas(u, mb.v);
      const mw = artBox.imgW * mb.rw * artBox.scale;
      const mh = artBox.imgH * mb.rh * artBox.scale;
      const breath = 0.72 + 0.28 * Math.sin(t * 0.42 + mb.phase);
      c.save();
      c.globalAlpha = mb.alpha * breath * (p.isLight ? 0.65 : 0.85);
      c.drawImage(sprites.mist, artXOut - mw * 0.5, artYOut - mh * 0.5, mw, mh);
      c.restore();
    }

    // 5. Cloaked Observer Living Details: theme-calibrated exact (u, v, capeDir) per WebP!
    const obsU = p.isLight ? 0.497 : 0.503;
    const obsLedgeV = p.isLight ? 0.946 : 0.884;
    const obsCapeV = p.isLight ? 0.896 : 0.84;
    const capeDir = p.isLight ? -1 : 1;

    imgToCanvas(obsU, obsLedgeV);
    const ledgeX = artXOut;
    const ledgeY = artYOut;
    const ledgeW = artBox.imgW * 0.14 * artBox.scale;
    const ledgeH = artBox.imgH * 0.038 * artBox.scale;
    const rimBreath = 0.65 + 0.35 * Math.sin(t * 0.68);
    c.save();
    c.globalAlpha = (p.isLight ? 0.18 : 0.44) * rimBreath;
    c.drawImage(
      sprites.ledgeGlow,
      ledgeX - ledgeW * 0.5,
      ledgeY - ledgeH * 0.5,
      ledgeW,
      ledgeH,
    );
    c.restore();

    // Delicate organic wind-ripple fluttering along the observer's actual painted cape hem.
    imgToCanvas(obsU + capeDir * 0.002, obsCapeV);
    const shX = artXOut;
    const shY = artYOut;
    const figH = artBox.imgH * 0.044 * artBox.scale;
    const w1 = Math.sin(t * 1.95) * figH * 0.085;
    const w2 = Math.cos(t * 1.45 + 0.9) * figH * 0.065;
    const swayX = capeDir * figH * (0.34 + 0.055 * Math.sin(t * 1.3));

    c.save();
    c.fillStyle = rgba(p.capeRgb, p.isLight ? 0.52 : 0.78);
    c.beginPath();
    c.moveTo(shX, shY + figH * 0.08);
    c.bezierCurveTo(
      shX + swayX * 0.48,
      shY + figH * 0.28 + w1 * 0.6,
      shX + swayX * 0.85,
      shY + figH * 0.48 + w2,
      shX + swayX,
      shY + figH * 0.66 + w1,
    );
    c.quadraticCurveTo(
      shX + swayX * 0.44,
      shY + figH * 0.72 - w2 * 0.5,
      shX - capeDir * figH * 0.02,
      shY + figH * 0.64,
    );
    c.closePath();
    c.fill();

    // Subtle canyon wind-hem highlight tracing the rippling cloak edge.
    c.strokeStyle = rgba(p.capeRim, (p.isLight ? 0.24 : 0.42) * rimBreath);
    c.lineWidth = Math.max(0.65, figH * 0.024);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(shX + capeDir * figH * 0.03, shY + figH * 0.1);
    c.bezierCurveTo(
      shX + swayX * 0.48,
      shY + figH * 0.28 + w1 * 0.6,
      shX + swayX * 0.85,
      shY + figH * 0.48 + w2,
      shX + swayX,
      shY + figH * 0.66 + w1,
    );
    c.stroke();
    c.restore();
  };

  // ---------- Pre-Allocated Zero-GC Projectile, Spark & Smoke Pools ----------

  const bolts = Array.from({ length: MAX_BOLTS }, () => ({
    active: false,
    team: 0,
    x: 0,
    y: 0,
    z: 0.9,
    vx: 0,
    vy: 0,
    age: 0,
    life: 1.15,
    scale: 16,
  }));

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    team: 0,
    x: 0,
    y: 0,
    z: 0.9,
    age: 0,
    dur: 0.68,
    seed: 1,
  }));

  const smokes = Array.from({ length: MAX_SMOKE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    dur: 2.3,
    r: 3,
  }));

  const spawnBolt = (team, x, y, z, vx, vy, scale) => {
    for (let i = 0; i < MAX_BOLTS; i++) {
      const b = bolts[i];
      if (!b.active) {
        b.active = true;
        b.team = team;
        b.x = x;
        b.y = y;
        b.z = z;
        b.vx = vx;
        b.vy = vy;
        b.age = 0;
        b.life = 1.15;
        b.scale = scale;
        return;
      }
    }
  };

  const spawnSpark = (team, x, y, z, seed) => {
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparks[i];
      if (!sp.active) {
        sp.active = true;
        sp.team = team;
        sp.x = x;
        sp.y = y;
        sp.z = z;
        sp.age = 0;
        sp.dur = 0.68;
        sp.seed = seed;
        return;
      }
    }
  };

  const spawnSmoke = (x, y, vx, vy, z) => {
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sm = smokes[i];
      if (!sm.active) {
        sm.active = true;
        sm.x = x;
        sm.y = y;
        sm.vx = vx;
        sm.vy = vy;
        sm.age = 0;
        sm.dur = 2.0 + rand() * 0.95;
        sm.r = (2.2 + rand() * 2.0) * (0.6 + z * 0.55);
        return;
      }
    }
  };

  // ---------- Zero-G 5-State Dogfight AI (Weightless Space Drift + Dramatic 3D Depth) ----------

  const createShip = (id, team, temp) => ({
    id,
    team,
    temp,
    active: !temp,
    x: 0.5,
    y: 0.6,
    z: 0.85,
    // Separate heading (hx, hy, hz) & velocity (vx, vy, vz) for true zero-G rotational drift!
    hx: 1,
    hy: 0,
    hz: 0,
    vx: 0.068,
    vy: 0,
    vz: 0,
    speed: team === 0 ? 0.068 : 0.078,
    roll: 0,
    foilOpen: 0.88,
    state: "PURSUE",
    stateT: 0,
    targetId: -1,
    fireCd: 1.2,
    burstLeft: 0,
    burstGap: 0,
    cannonPair: 0,
    shieldFlash: 0,
    smokeT: 0,
    smokeEmit: 0,
    lifeT: 0,
    trail: new Float32Array(TRAIL_LEN * 4), // [nx, ny, z, active]
    trailHead: 0,
    trailAcc: 0,
    muzzles: new Float32Array(8),
  });

  // 3 Hero S-Foil Vanguards + 4 Enemy Twin-Hex Interceptors + 1 click-scramble Vanguard slot.
  const ships = [
    createShip(0, 0, false),
    createShip(1, 0, false),
    createShip(2, 0, false),
    createShip(3, 1, false),
    createShip(4, 1, false),
    createShip(5, 1, false),
    createShip(6, 1, false),
    createShip(7, 0, true),
  ];

  const resetSimulation = (seed) => {
    seedRng(seed);
    for (let i = 0; i < MAX_BOLTS; i++) bolts[i].active = false;
    for (let i = 0; i < MAX_SPARKS; i++) sparks[i].active = false;
    for (let i = 0; i < MAX_SMOKE; i++) smokes[i].active = false;

    // Deliberately spans full 3D depth corridor (0.42 far horizon -> 1.46 close foreground)!
    const starts = [
      // 3 Hero Vanguard S-Foils (close foreground, mid canyon, far horizon)
      [0.22, 0.63, 1.44, 0.068, -0.008, -0.04, 3],
      [0.37, 0.55, 0.92, 0.066, 0.01, 0.05, 4],
      [0.69, 0.54, 0.48, -0.064, 0.012, 0.06, 5],
      // 4 Enemy Twin-Hex Interceptors spanning far planet rim to bold foreground
      [0.49, 0.61, 1.38, 0.072, -0.01, -0.05, 2],
      [0.6, 0.56, 0.96, -0.078, 0.014, 0.06, 0],
      [0.45, 0.65, 0.62, -0.074, -0.014, 0.07, 1],
      [0.76, 0.59, 0.42, -0.07, -0.01, 0.05, 0],
    ];

    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      s.trail.fill(0);
      s.trailHead = 0;
      s.trailAcc = 0;
      s.shieldFlash = 0;
      s.smokeT = 0;
      s.smokeEmit = 0;
      s.burstLeft = 0;
      s.burstGap = 0;
      s.cannonPair = i % 2;
      if (s.temp) {
        s.active = false;
        continue;
      }
      const st = starts[i];
      s.active = true;
      s.x = st[0];
      s.y = st[1];
      s.z = st[2];
      s.vx = st[3];
      s.vy = st[4];
      s.vz = st[5];
      const sp = Math.hypot(s.vx, s.vy, s.vz) || 1;
      s.hx = s.vx / sp;
      s.hy = s.vy / sp;
      s.hz = s.vz / sp;
      s.targetId = st[6];
      s.state = "PURSUE";
      s.stateT = 3.8 + rand() * 3.0;
      s.fireCd = 0.9 + rand() * 1.6;
      s.foilOpen = s.team === 0 ? 0.92 : 0;
      s.roll = (rand() - 0.5) * 0.45;
    }
  };

  const pickTarget = (ship) => {
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < ships.length; i++) {
      const other = ships[i];
      if (!other.active || other.team === ship.team) continue;
      const dist = Math.hypot(
        other.x - ship.x,
        other.y - ship.y,
        (other.z - ship.z) * 0.25,
      );
      const chasingAlly =
        other.targetId >= 0 &&
        ships[other.targetId]?.team === ship.team &&
        other.state === "ATTACK_RUN"
          ? -0.2
          : 0;
      const score = dist + chasingAlly + rand() * 0.16;
      if (score < bestScore) {
        bestScore = score;
        best = other.id;
      }
    }
    return best;
  };

  const fireVolley = (ship, dirX, dirY) => {
    // Graceful, cinematic zero-G laser travel speed scaled by shooter depth!
    const depthSpeed = 0.65 + ship.z * 0.36;
    const boltSpeed = 0.34 * depthSpeed;
    const bvx = dirX * boltSpeed;
    const bvy = dirY * boltSpeed;
    const baseSc = clamp(viewW * (ship.team === 0 ? 0.0168 : 0.015), 10.5, 22);
    const sc = baseSc * Math.pow(ship.z, 1.15);

    if (ship.team === 0) {
      const pairs = ship.cannonPair === 0 ? [0, 3] : [1, 2];
      ship.cannonPair = 1 - ship.cannonPair;
      for (const idx of pairs) {
        const mx = ship.muzzles[idx * 2] || ship.x * viewW;
        const my = ship.muzzles[idx * 2 + 1] || ship.y * viewH;
        spawnBolt(0, mx / viewW, my / viewH, ship.z, bvx, bvy, sc);
      }
    } else {
      for (let idx = 0; idx < 2; idx++) {
        const mx = ship.muzzles[idx * 2] || ship.x * viewW;
        const my = ship.muzzles[idx * 2 + 1] || ship.y * viewH;
        spawnBolt(1, mx / viewW, my / viewH, ship.z, bvx, bvy, sc);
      }
    }
  };

  const stepSim = () => {
    const aspect = viewW / Math.max(1, viewH);
    const mobile = viewW < 640;
    const yMin = mobile ? 0.56 : 0.49;
    const yMax = mobile ? 0.82 : 0.76;
    const xMin = 0.08;
    const xMax = 0.92;

    // 1. Advance graceful laser bolts & depth-aware proximity collision detection.
    for (let i = 0; i < MAX_BOLTS; i++) {
      const b = bolts[i];
      if (!b.active) continue;
      b.x += b.vx * STEP;
      b.y += b.vy * STEP * aspect;
      b.age += STEP;
      if (
        b.age >= b.life ||
        b.x < -0.05 ||
        b.x > 1.05 ||
        b.y < yMin - 0.06 ||
        b.y > 0.96
      ) {
        b.active = false;
        continue;
      }

      for (let j = 0; j < ships.length; j++) {
        const s = ships[j];
        if (!s.active || s.team === b.team) continue;
        if (Math.abs(b.z - s.z) > 0.48) continue;
        const dx = (b.x - s.x) * viewW;
        const dy = (b.y - s.y) * viewH;
        const hitR = clamp(viewW * 0.016, 12, 23) * Math.pow(s.z, 1.05);
        if (dx * dx + dy * dy < hitR * hitR) {
          b.active = false;
          spawnSpark(b.team, b.x * viewW, b.y * viewH, s.z, rand() * 100);
          if (s.team === 0) {
            s.shieldFlash = 0.65;
            s.state = "EVADE";
            s.stateT = 2.0 + rand() * 1.0;
          } else {
            s.smokeT = 3.2;
            s.state = "BREAKAWAY";
            s.stateT = 2.5 + rand() * 1.1;
          }
          break;
        }
      }
    }

    // 2. Advance starburst sparks & weightless zero-G charcoal smoke wisps.
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparks[i];
      if (!sp.active) continue;
      sp.age += STEP;
      if (sp.age >= sp.dur) sp.active = false;
    }
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sm = smokes[i];
      if (!sm.active) continue;
      sm.x += sm.vx * STEP;
      sm.y += sm.vy * STEP;
      sm.vx *= 0.985;
      sm.vy -= 1.8 * STEP;
      sm.age += STEP;
      if (sm.age >= sm.dur) sm.active = false;
    }

    // 3. Advance zero-G 5-state AI + weightless 3D flight inertia.
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s.active) continue;

      if (s.temp) {
        s.lifeT += STEP;
        if (s.lifeT > 8.5 && (s.x < 0.04 || s.x > 0.96)) {
          s.active = false;
          continue;
        }
      }

      if (s.shieldFlash > 0) s.shieldFlash = Math.max(0, s.shieldFlash - STEP);
      if (s.fireCd > 0) s.fireCd = Math.max(0, s.fireCd - STEP);
      s.stateT -= STEP;

      if (s.smokeT > 0) {
        s.smokeT = Math.max(0, s.smokeT - STEP);
        s.smokeEmit -= STEP;
        if (s.smokeEmit <= 0) {
          s.smokeEmit = 0.11;
          spawnSmoke(
            s.x * viewW,
            s.y * viewH,
            (rand() - 0.5) * 11,
            -3 - rand() * 6,
            s.z,
          );
        }
      }

      // Incoming bolt proximity triggers slow, graceful zero-G evasive roll.
      const dodgeDist2 = s.team === 0 ? 1800 : 950;
      if (s.state !== "EVADE" && s.state !== "BREAKAWAY") {
        for (let bIdx = 0; bIdx < MAX_BOLTS; bIdx++) {
          const b = bolts[bIdx];
          if (!b.active || b.team === s.team) continue;
          const bdx = (b.x - s.x) * viewW;
          const bdy = (b.y - s.y) * viewH;
          if (bdx * bdx + bdy * bdy < dodgeDist2) {
            s.state = "EVADE";
            s.stateT = (s.team === 0 ? 1.9 : 1.35) + rand() * 0.7;
            break;
          }
        }
      }

      let target = s.targetId >= 0 ? ships[s.targetId] : null;
      if (!target || !target.active || target.team === s.team) {
        s.targetId = pickTarget(s);
        target = s.targetId >= 0 ? ships[s.targetId] : null;
      }
      if (s.stateT <= 0) {
        if (s.state === "EVADE" || s.state === "BREAKAWAY") {
          s.state = "PURSUE";
          s.stateT = 4.2 + rand() * 3.2;
          s.targetId = pickTarget(s);
          target = s.targetId >= 0 ? ships[s.targetId] : null;
        } else {
          s.state = rand() < 0.78 ? "PURSUE" : "PATROL";
          s.stateT = 3.8 + rand() * 3.4;
        }
      }

      // Sweeping 3D spatial patrol weaving dramatically between far horizon & foreground!
      let aimX = 0.5 + Math.cos(simTime * 0.22 + s.id * 1.4) * 0.34;
      let aimY = (yMin + yMax) * 0.5 + Math.sin(simTime * 0.38 + s.id) * 0.09;
      let aimZ = 0.92 + Math.sin(simTime * 0.28 + s.id * 1.7) * 0.48;

      if (target && (s.state === "PURSUE" || s.state === "ATTACK_RUN")) {
        const dxT = target.x - s.x;
        const dyT = (target.y - s.y) / aspect;
        const dist = Math.hypot(dxT, dyT);
        const leadT = clamp(dist / 0.34, 0.1, 0.75);
        aimX = target.x + target.vx * leadT;
        aimY = target.y + target.vy * leadT * aspect;
        // Dive into deep canyon or surge forward toward camera for rich 3D foreshortening!
        aimZ = clamp(
          target.z + Math.sin(simTime * 0.35 + s.id) * 0.22,
          Z_MIN + 0.04,
          Z_MAX - 0.06,
        );

        if (dist < 0.42 && dist > 0.1) s.state = "ATTACK_RUN";
        else if (dist <= 0.095) {
          s.state = "EVADE";
          s.stateT = 2.0 + rand() * 0.9;
        }
      } else if (s.state === "EVADE" || s.state === "BREAKAWAY") {
        const sideSign = s.id % 2 === 0 ? 1 : -1;
        aimX = clamp(0.5 + sideSign * 0.35, xMin, xMax);
        aimY =
          s.state === "BREAKAWAY"
            ? yMax - 0.04
            : yMin + 0.06 + (s.id % 3) * 0.07;
        // Dramatic depth peel-away: foreground dives far back, far surges forward!
        aimZ = s.z > 0.96 ? 0.45 : 1.44;
      }

      let steerX = aimX - s.x;
      let steerY = (aimY - s.y) / aspect;
      let steerZ = (aimZ - s.z) * 0.72;

      if (s.x < xMin + 0.08) steerX += (xMin + 0.08 - s.x) * 4.5;
      if (s.x > xMax - 0.08) steerX -= (s.x - (xMax - 0.08)) * 4.5;
      steerX += (0.5 - s.x) * 0.2;
      if (s.y < yMin + 0.06) steerY += ((yMin + 0.06 - s.y) / aspect) * 6.8;
      if (s.y > yMax - 0.04) steerY -= ((s.y - (yMax - 0.04)) / aspect) * 5.2;

      // Protect lone cloaked observer at (0.50, 0.85).
      const obsDx = s.x - 0.5;
      const obsDy = (s.y - 0.85) / aspect;
      if (obsDx * obsDx + obsDy * obsDy < 0.02) {
        steerY -= 0.32;
        steerX += obsDx >= 0 ? 0.22 : -0.22;
      }

      // Wingman spacing in 3D so close foreground passes never stack awkwardly.
      for (let k = 0; k < ships.length; k++) {
        if (k === i || !ships[k].active) continue;
        const sdx = s.x - ships[k].x;
        const sdy = (s.y - ships[k].y) / aspect;
        const sdz = (s.z - ships[k].z) * 0.25;
        const sd2 = sdx * sdx + sdy * sdy + sdz * sdz;
        if (sd2 > 0.00001 && sd2 < 0.007) {
          const push = (0.007 - sd2) * 14;
          steerX += sdx * push;
          steerY += sdy * push;
        }
      }

      const sLen = Math.hypot(steerX, steerY, steerZ) || 1;
      const desX = steerX / sLen;
      const desY = steerY / sLen;
      const desZ = steerZ / sLen;

      // Zero-G rotational pivot: majestic slow space turn rate, nose leads velocity drift!
      const turnRate =
        (s.team === 0 ? 0.96 : 1.32) *
        (s.state === "EVADE" || s.state === "BREAKAWAY" ? 1.28 : 1.0);
      const hBlend = clamp(turnRate * STEP, 0, 0.1);
      const prevHx = s.hx;
      const prevHy = s.hy;
      let nhx = lerp(s.hx, desX, hBlend);
      let nhy = lerp(s.hy, desY, hBlend);
      let nhz = lerp(s.hz, desZ, hBlend);
      const nhLen = Math.hypot(nhx, nhy, nhz) || 1;
      s.hx = nhx / nhLen;
      s.hy = nhy / nhLen;
      s.hz = nhz / nhLen;

      // Velocity trails heading softly for genuine weightless zero-G space drift!
      const vLen0 = Math.hypot(s.vx, s.vy, s.vz) || s.speed;
      const vBlend = clamp(1.55 * STEP, 0, 0.08);
      let nvx = lerp(s.vx / vLen0, s.hx, vBlend);
      let nvy = lerp(s.vy / vLen0, s.hy, vBlend);
      let nvz = lerp(s.vz / vLen0, s.hz, vBlend);
      const nvLen = Math.hypot(nvx, nvy, nvz) || 1;
      nvx /= nvLen;
      nvy /= nvLen;
      nvz /= nvLen;

      // Majestic slow zero-G velocity (~52% slower than arcade pace).
      const targetSpeed =
        (s.team === 0 ? 0.068 : 0.078) *
        (s.state === "ATTACK_RUN" ? 1.12 : s.state === "EVADE" ? 1.18 : 1.0);
      s.speed = lerp(s.speed, targetSpeed, 0.035);
      s.vx = nvx * s.speed;
      s.vy = nvy * s.speed;
      s.vz = nvz * s.speed;

      // Smooth weightless banking roll coupled to yaw pivot (slow corkscrew on BREAKAWAY).
      const crossTurn = prevHx * s.hy - prevHy * s.hx;
      let targetRoll = clamp(crossTurn * 36, -1.18, 1.18);
      if (s.state === "BREAKAWAY") {
        s.roll += (s.team === 1 ? 2.25 : 1.65) * STEP;
      } else {
        if (s.state === "EVADE") targetRoll *= 1.25;
        s.roll = lerp(s.roll, targetRoll, 0.048);
      }

      if (s.team === 0) {
        const wantOpen =
          s.state === "ATTACK_RUN" || s.state === "PURSUE" ? 1.0 : 0.45;
        s.foilOpen = lerp(s.foilOpen, wantOpen, 0.028);
      }

      // Perspective screen velocity: distant ships move visibly slower across the sky!
      const perspMove = 0.55 + s.z * 0.52;
      s.x += s.vx * perspMove * STEP;
      s.y += s.vy * perspMove * STEP * aspect;
      if (s.y < yMin) {
        s.y = yMin;
        if (s.vy < 0) s.vy = Math.abs(s.vy) * 0.45 + 0.012;
      } else if (s.y > yMax + 0.03) {
        s.y = yMax + 0.03;
        if (s.vy > 0) s.vy = -Math.abs(s.vy) * 0.45 - 0.012;
      }
      s.z = clamp(s.z + s.vz * 1.45 * STEP, Z_MIN, Z_MAX);

      // Disciplined cinematic firing bursts with room to breathe between volleys.
      if (
        target &&
        (s.state === "ATTACK_RUN" || s.state === "PURSUE") &&
        s.y >= yMin + 0.01 &&
        s.y <= yMax + 0.02
      ) {
        const tdx = target.x - s.x;
        const tdy = (target.y - s.y) / aspect;
        const tDist = Math.hypot(tdx, tdy) || 1;
        const align = (s.hx * tdx + s.hy * tdy) / tDist;
        const coneMin = s.team === 0 ? 0.895 : 0.86;
        if (
          align > coneMin &&
          tDist > 0.085 &&
          tDist < 0.52 &&
          s.fireCd <= 0 &&
          s.burstLeft === 0
        ) {
          s.burstLeft = s.team === 0 ? 3 : 2;
          s.burstGap = 0;
          s.fireCd = (s.team === 0 ? 2.15 : 1.55) + rand() * 1.15;
        }
      }

      if (s.burstLeft > 0) {
        s.burstGap -= STEP;
        if (s.burstGap <= 0) {
          s.burstLeft -= 1;
          s.burstGap = 0.21;
          fireVolley(s, s.hx, s.hy);
        }
      }

      // Sample pooled Float32Array contrail ring buffer every 68 ms for long sweeping zero-G arcs.
      s.trailAcc += STEP;
      if (s.trailAcc >= 0.068) {
        s.trailAcc = 0;
        const base = s.trailHead * 4;
        s.trail[base] = s.x;
        s.trail[base + 1] = s.y;
        s.trail[base + 2] = s.z;
        s.trail[base + 3] = 1;
        s.trailHead = (s.trailHead + 1) % TRAIL_LEN;
      }
    }
  };

  // ---------- Frame Compositor & Multi-Plane Parallax ----------

  let simTime = 0;
  let accum = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let scrollNorm = 0;

  const updateScroll = () => {
    const rect = footer.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
    scrollNorm = progress - 0.5;
  };

  const applyArtParallax = (still) => {
    let tx = 0;
    let ty = 0;
    let sc = 1;
    if (!still && !isHiddenMode()) {
      tx = clamp(-pointerX * 8, -8, 8);
      ty = clamp(-scrollNorm * 16 - pointerY * 3, -11, 11);
      sc = 1.06;
    }
    updateArtBox(tx, ty, sc);
    for (let i = 0; i < artEls.length; i++) {
      const el = artEls[i];
      if (still || isHiddenMode()) {
        el.style.transform = "";
      } else {
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(1.06)`;
      }
    }
  };

  const drawOrder = [0, 1, 2, 3, 4, 5, 6, 7];

  const renderFrame = (still) => {
    if (!palette || !sprites || viewW < 2 || viewH < 2) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);
    if (isHiddenMode()) {
      applyArtParallax(true);
      return;
    }

    applyArtParallax(still);

    const p = palette;
    const px = still ? 0 : pointerX * 14;
    const py = still ? 0 : pointerY * 6;
    const sy = still ? 0 : scrollNorm * 24;

    // Layer 1: Upper-sky serene twinkling stars (Dark mode only; Light keeps spotless vellum sky).
    if (!p.isLight) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.65 + 0.35 * Math.sin(simTime * s.speed + s.phase);
        const a = s.baseA * tw;
        const sx = s.nx * viewW + px * 0.14;
        const syPos = s.ny * viewH + py * 0.12 - sy * 0.14;
        if (s.spark) {
          const arm = s.r * 2.5;
          ctx.strokeStyle = rgba(p.fg, a * 0.84);
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(sx - arm, syPos);
          ctx.lineTo(sx + arm, syPos);
          ctx.moveTo(sx, syPos - arm);
          ctx.lineTo(sx, syPos + arm);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(p.fg, a);
          ctx.beginPath();
          ctx.arc(sx, syPos, s.r, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Layer 2: Living matte-painting world (distant cruiser, ring dust, beacons, valley mist, observer cloak).
    drawLivingLandscape(ctx, simTime);

    // Slow floating zero-G canyon embers rising from the glowing abyss.
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      const prog = (e.startPhase + simTime * e.riseSpeed) % 1;
      const fade = Math.sin(prog * Math.PI);
      const alpha = fade * (p.isLight ? 0.22 : 0.56);
      if (alpha < 0.025) continue;
      const ex =
        e.nx * viewW +
        Math.sin(simTime * e.swayFreq + i * 2.1) * e.swayAmp +
        px * 0.65;
      const ey = lerp(viewH * 0.96, viewH * 0.56, prog) + py * 0.38 - sy * 0.52;
      const gr = e.r * 3.3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        e.hot ? sprites.emberHot : sprites.emberWarm,
        ex - gr,
        ey - gr,
        gr * 2,
        gr * 2,
      );
      ctx.restore();
    }

    // Ultra-distant tiny patrol specks orbiting lazily near the ringed planet.
    for (let i = 0; i < PATROL.length; i++) {
      const pt = PATROL[i];
      const u = simTime * pt.speed + pt.phase;
      const fx = (pt.cx + Math.cos(u) * pt.rx) * viewW + px * 0.24;
      const fy =
        (pt.cy + Math.sin(u * 2) * pt.ry) * viewH + py * 0.18 - sy * 0.2;
      const ang = Math.atan2(
        Math.cos(u * 2) * 2 * pt.ry * viewH,
        -Math.sin(u) * pt.rx * viewW,
      );
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      ctx.strokeStyle = rgba(p.craftInk, p.isLight ? 0.36 : 0.3);
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(3.1, 0);
      ctx.lineTo(-2.0, -1.9);
      ctx.moveTo(3.1, 0);
      ctx.lineTo(-2.0, 1.9);
      ctx.stroke();
      ctx.restore();
    }

    const shipOxBase = px * 0.85;
    const shipOyBase = clamp(py * 0.4 - sy * 0.44, -9, 13);

    // Layer 3A: Organic zero-G hand-inked charcoal smoke wisps behind clipped fighters.
    ctx.lineCap = "round";
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sm = smokes[i];
      if (!sm.active) continue;
      const u = sm.age / sm.dur;
      const a = (1 - u) * (1 - u) * (p.isLight ? 0.32 : 0.36);
      if (a < 0.015) continue;
      const r = sm.r * (0.9 + u * 2.1);
      const sx = sm.x + shipOxBase;
      const sySm = sm.y + shipOyBase;
      const rot = hash(i * 19.3) * TAU + u * 1.1;
      ctx.fillStyle = rgba(p.smoke, a * 0.3);
      ctx.beginPath();
      ctx.ellipse(sx, sySm, r * 1.35, r * 0.72, rot, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = rgba(p.smoke, a * 0.85);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(sx, sySm, r, rot, rot + 1.85);
      ctx.stroke();

      ctx.strokeStyle = rgba(p.craftInk, a * 0.4);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(
        sx - Math.cos(rot) * r * 0.85,
        sySm - Math.sin(rot) * r * 0.85,
      );
      ctx.lineTo(
        sx + Math.cos(rot) * r * 0.65,
        sySm + Math.sin(rot) * r * 0.65,
      );
      ctx.stroke();
    }

    // Layer 3B: Depth-scaled sweeping zero-G etched ink contrails.
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s.active) continue;
      const col = s.team === 0 ? p.trailSfoil : p.trailHex;
      for (let t = 0; t < TRAIL_LEN - 1; t++) {
        const idxA = ((s.trailHead + t) % TRAIL_LEN) * 4;
        const idxB = ((s.trailHead + t + 1) % TRAIL_LEN) * 4;
        if (!s.trail[idxA + 3] || !s.trail[idxB + 3]) continue;
        const fade = (t + 1) / TRAIL_LEN;
        const tz = s.trail[idxA + 2];
        const par = 0.45 + tz * 0.55;
        const ax = s.trail[idxA] * viewW + shipOxBase * par;
        const ay = s.trail[idxA + 1] * viewH + shipOyBase * par;
        const bx = s.trail[idxB] * viewW + shipOxBase * par;
        const by = s.trail[idxB + 1] * viewH + shipOyBase * par;
        if (Math.hypot(bx - ax, by - ay) > viewW * 0.12) continue;
        const depthAlpha =
          0.45 + clamp((tz - Z_MIN) / (Z_MAX - Z_MIN), 0, 1) * 0.55;
        ctx.strokeStyle = rgba(
          col,
          fade * fade * depthAlpha * (p.isLight ? 0.34 : 0.3),
        );
        ctx.lineWidth = Math.max(0.4, fade * (0.75 + tz * 0.65));
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    // Layer 3C: Depth-sorted 3D-projected S-Foil Vanguards & Twin-Hex Interceptors (far -> near)!
    for (let i = 1; i < drawOrder.length; i++) {
      const key = drawOrder[i];
      let j = i - 1;
      while (j >= 0 && ships[drawOrder[j]].z > ships[key].z) {
        drawOrder[j + 1] = drawOrder[j];
        j -= 1;
      }
      drawOrder[j + 1] = key;
    }

    for (let i = 0; i < drawOrder.length; i++) {
      const s = ships[drawOrder[i]];
      if (!s.active) continue;
      const depthT = clamp((s.z - Z_MIN) / (Z_MAX - Z_MIN), 0, 1);
      // True multi-plane depth parallax: foreground craft shift noticeably faster than far craft!
      const par = 0.42 + depthT * 0.85;
      const sx = s.x * viewW + shipOxBase * par;
      const syPos = s.y * viewH + shipOyBase * par;
      const baseScale = clamp(
        viewW * (s.team === 0 ? 0.0165 : 0.0148),
        s.team === 0 ? 11.5 : 10.2,
        s.team === 0 ? 22 : 19.5,
      );
      const sc = baseScale * Math.pow(s.z, 1.18);
      const alpha = lerp(0.5, 0.98, depthT);
      setShipBasis(s.hx, s.hy, s.hz, s.roll, sx, syPos, sc, depthT);
      if (s.team === 0) drawVanguard(ctx, s, alpha);
      else drawInterceptor(ctx, s, alpha);
    }

    // Layer 3D: Depth-scaled Vivid Crimson-Red & Emerald-Green Laser Bolts!
    ctx.lineCap = "round";
    for (let i = 0; i < MAX_BOLTS; i++) {
      const b = bolts[i];
      if (!b.active) continue;
      const depthT = clamp((b.z - Z_MIN) / (Z_MAX - Z_MIN), 0, 1);
      const par = 0.42 + depthT * 0.85;
      const fade =
        clamp(1 - (b.age / b.life) * 0.32, 0, 1) * lerp(0.65, 1, depthT);
      const bx = b.x * viewW + shipOxBase * par;
      const by = b.y * viewH + shipOyBase * par;
      const vLen = Math.hypot(b.vx, b.vy) || 1;
      const len = clamp(b.scale * 1.9, 13, 38);
      const tx = bx - (b.vx / vLen) * len;
      const ty = by - (b.vy / vLen) * len;
      const rgb = b.team === 0 ? p.redBolt : p.greenBolt;

      ctx.strokeStyle = rgba(rgb, fade * (p.isLight ? 0.72 : 0.88));
      ctx.lineWidth = (p.isLight ? 2.4 : 2.8) * (0.65 + depthT * 0.6);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.strokeStyle = rgba(p.core, fade * (p.isLight ? 0.82 : 0.96));
      ctx.lineWidth = 0.85 + depthT * 0.55;
      ctx.beginPath();
      ctx.moveTo(lerp(tx, bx, 0.25), lerp(ty, by, 0.25));
      ctx.lineTo(bx, by);
      ctx.stroke();

      const tipR = 4.5 + depthT * 4.5;
      ctx.save();
      ctx.globalAlpha = fade * (p.isLight ? 0.34 : 0.64);
      ctx.drawImage(
        b.team === 0 ? sprites.redGlow : sprites.greenGlow,
        bx - tipR,
        by - tipR,
        tipR * 2,
        tipR * 2,
      );
      ctx.restore();
    }

    // Layer 3E: Hand-inked Storyboard Starburst Impact Flashes scaled by 3D depth!
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparks[i];
      if (!sp.active) continue;
      const depthT = clamp((sp.z - Z_MIN) / (Z_MAX - Z_MIN), 0, 1);
      const par = 0.42 + depthT * 0.85;
      const k = sp.age / sp.dur;
      const ease = 1 - (1 - k) * (1 - k);
      const fade = 1 - k;
      const ix = sp.x + shipOxBase * par;
      const iy = sp.y + shipOyBase * par;
      const r = lerp(3.5, 16 + depthT * 12, ease);
      const rgb = sp.team === 0 ? p.redBolt : p.greenBolt;

      const glowR = r * 1.45;
      ctx.save();
      ctx.globalAlpha = fade * (p.isLight ? 0.42 : 0.74);
      ctx.drawImage(
        sp.team === 0 ? sprites.redGlow : sprites.greenGlow,
        ix - glowR,
        iy - glowR,
        glowR * 2,
        glowR * 2,
      );
      ctx.restore();

      ctx.strokeStyle = rgba(p.craftInk, fade * 0.62);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(ix, iy, r * 0.62, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = rgba(rgb, fade * 0.9);
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let m = 0; m < 7; m++) {
        const a = (m / 7) * TAU + hash(sp.seed + m * 13) * 0.35;
        const r1 = r * 0.35;
        const r2 = r * (0.95 + hash(sp.seed + m * 7) * 0.55);
        ctx.moveTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1);
        ctx.lineTo(ix + Math.cos(a) * r2, iy + Math.sin(a) * r2);
      }
      ctx.stroke();
    }
  };

  // ---------- Lifecycle: Resize, IntersectionObserver, Theme & Motion Sync ----------

  let rafId = 0;
  let lastMs = 0;
  let inView = false;

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastMs = 0;
  };

  const warmCuratedStill = () => {
    simTime = 0;
    resetSimulation(0x5a7f31c9);
    for (let step = 0; step < STILL_STEPS; step++) {
      if (step % 8 === 0) renderFrame(true);
      simTime += STEP;
      stepSim();
    }
    // Guarantee both crimson-red & emerald-green volleys appear in the curated exhibition still.
    let hasRed = false;
    let hasGreen = false;
    for (let i = 0; i < MAX_BOLTS; i++) {
      if (!bolts[i].active) continue;
      if (bolts[i].team === 0) hasRed = true;
      else hasGreen = true;
    }
    if (!hasRed) {
      const vg = ships[0];
      fireVolley(vg, vg.hx, vg.hy);
    }
    if (!hasGreen) {
      const hx = ships[4];
      fireVolley(hx, hx.hx, hx.hy);
    }
    if (!hasRed || !hasGreen) {
      for (let k = 0; k < 8; k++) stepSim();
    }
  };

  const paintStill = () => {
    stopLoop();
    pointerX = 0;
    pointerY = 0;
    warmCuratedStill();
    renderFrame(true);
  };

  const tick = (nowMs) => {
    rafId = 0;
    if (!inView || doc.hidden || isReduced() || isHiddenMode()) {
      if (isReduced() && inView) paintStill();
      return;
    }
    const dt = lastMs ? Math.min(0.05, (nowMs - lastMs) / 1000) : STEP;
    lastMs = nowMs;
    accum += dt;
    while (accum >= STEP) {
      simTime += STEP;
      stepSim();
      accum -= STEP;
    }
    pointerX += (pointerTargetX - pointerX) * 0.045;
    pointerY += (pointerTargetY - pointerY) * 0.045;
    renderFrame(false);
    rafId = requestAnimationFrame(tick);
  };

  const syncPlayback = () => {
    if (isHiddenMode()) {
      stopLoop();
      ctx.clearRect(0, 0, viewW, viewH);
      applyArtParallax(true);
      return;
    }
    if (isReduced()) {
      if (inView) paintStill();
      else {
        stopLoop();
        applyArtParallax(true);
      }
      return;
    }
    if (inView && !doc.hidden) {
      if (!rafId) {
        lastMs = 0;
        rafId = requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
    }
  };

  const resize = () => {
    const rect = footer.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (w === viewW && h === viewH && nextDpr === dpr && stars.length) return;
    const first = viewW === 0;
    viewW = w;
    viewH = h;
    dpr = nextDpr;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    readPalette();
    buildAtmosphere(viewW);
    updateScroll();
    if (first) warmCuratedStill();
    renderFrame(isReduced());
  };

  const refreshTheme = () => {
    readPalette();
    renderFrame(isReduced());
    syncPlayback();
  };

  const scrambleReinforcement = (clickX, clickY) => {
    if (isReduced() || isHiddenMode()) return;
    const slot = ships[7];
    const fromLeft = clickX < viewW * 0.55;
    slot.active = true;
    slot.x = fromLeft ? 0.02 : 0.98;
    slot.y = clamp(clickY / viewH, 0.49, 0.74);
    slot.z = 1.46; // sweeping close foreground hero pass!
    slot.vx = fromLeft ? 0.092 : -0.092;
    slot.vy = -0.01;
    slot.vz = -0.04;
    const sp = Math.hypot(slot.vx, slot.vy, slot.vz) || 1;
    slot.hx = slot.vx / sp;
    slot.hy = slot.vy / sp;
    slot.hz = slot.vz / sp;
    slot.roll = fromLeft ? -0.45 : 0.45;
    slot.foilOpen = 1;
    slot.state = "ATTACK_RUN";
    slot.stateT = 5.5;
    slot.fireCd = 0.35;
    slot.burstLeft = 3;
    slot.burstGap = 0.16;
    slot.lifeT = 0;
    slot.trail.fill(0);
    slot.trailHead = 0;
    slot.targetId = pickTarget(slot);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target !== footer) continue;
        inView = entry.isIntersecting;
        if (inView) updateScroll();
        syncPlayback();
      }
    },
    { rootMargin: "120px 0px" },
  );
  observer.observe(footer);

  new ResizeObserver(resize).observe(footer);

  new MutationObserver(refreshTheme).observe(root, {
    attributeFilter: [
      "data-site-theme",
      "data-ds-theme",
      "style",
      "data-motion",
    ],
  });

  reduceMedia.addEventListener("change", syncPlayback);
  forcedMedia.addEventListener("change", refreshTheme);
  doc.addEventListener("visibilitychange", syncPlayback);

  window.addEventListener(
    "scroll",
    () => {
      if (!inView || isReduced()) return;
      updateScroll();
    },
    { passive: true },
  );

  footer.addEventListener(
    "pointermove",
    (e) => {
      if (!inView || isReduced() || e.pointerType === "touch") return;
      const r = footer.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointerTargetX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      pointerTargetY = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    },
    { passive: true },
  );

  footer.addEventListener("pointerleave", () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  });

  footer.addEventListener("click", (e) => {
    if (isReduced() || isHiddenMode()) return;
    if (e.target.closest("a, button, summary, input, select, textarea")) return;
    const r = footer.getBoundingClientRect();
    const clickY = e.clientY - r.top;
    if (clickY < r.height * 0.42) return;
    scrambleReinforcement(e.clientX - r.left, clickY);
  });

  readPalette();
  resize();
  window.ManentFooterSketch = { refresh: refreshTheme };
})();

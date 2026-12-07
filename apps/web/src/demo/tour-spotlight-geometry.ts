// Pure geometry and callout placement helpers for the Tour Spotlight overlay.
// Zero DOM access or mutation.

export type CalloutPlacement = "top" | "bottom" | "left" | "right";

export interface TourSpotlightRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface SpotlightBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface ComputedCalloutLayout {
  readonly placement: CalloutPlacement;
  readonly x: number;
  readonly y: number;
  readonly arrowX: number;
}

interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

interface VerticalClip {
  readonly top: number;
  readonly bottom: number;
}

const FRAME_PAD_PX = 4;
const CALLOUT_GAP_PX = 10;
const VIEWPORT_MARGIN_PX = 10;
const SAFE_TOP_PX = 44;
const ARROW_SIZE_PX = 8;
const ARROW_INSET_PX = 14;
const WIDE_LINE_THRESHOLD_PX = 240;
const DEFAULT_CALLOUT_W_PX = 148;
const DEFAULT_CALLOUT_H_PX = 28;

export function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Intersects `raw` against the viewport and optional vertical scroll-region clip,
 * adds frame padding, and clamps strictly inside visible bounds. Returns null when off-screen or empty.
 */
export function computeSpotlightFrame(
  raw: TourSpotlightRect,
  viewport: ViewportSize,
  clip?: VerticalClip,
): SpotlightBox | null {
  if (raw.width <= 0 && raw.height <= 0) return null;
  const clipTop = clip ? Math.max(0, clip.top) : 0;
  const clipBottom = clip
    ? Math.min(viewport.height, clip.bottom)
    : viewport.height;
  const rawRight = raw.x + raw.width;
  const rawBottom = raw.y + raw.height;
  if (
    rawBottom <= clipTop + 2 ||
    raw.y >= clipBottom - 2 ||
    rawRight <= 0 ||
    raw.x >= viewport.width
  ) {
    return null;
  }
  const left = Math.round(clamp(raw.x - FRAME_PAD_PX, 2, viewport.width - 4));
  const top = Math.round(
    clamp(raw.y - FRAME_PAD_PX, Math.max(2, clipTop + 2), clipBottom - 4),
  );
  const right = Math.round(
    clamp(rawRight + FRAME_PAD_PX, left + 4, viewport.width - 2),
  );
  const bottom = Math.round(
    clamp(
      rawBottom + FRAME_PAD_PX,
      top + 4,
      Math.min(viewport.height - 2, clipBottom - 2),
    ),
  );
  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(8, right - left),
    height: Math.max(8, bottom - top),
  };
}

/** Scale factors for the spotlight pulse ring based on frame dimensions. */
export function computePulseScales(
  width: number,
  height: number,
): { readonly sx: number; readonly sy: number } {
  return {
    sx: width > 0 ? Math.min(1.25, (width + 16) / width) : 1.08,
    sy: height > 0 ? Math.min(1.6, (height + 16) / height) : 1.24,
  };
}

/**
 * Computes a non-overlapping, strictly viewport-clamped position for the directional callout pill
 * relative to the spotlighted bounding box.
 */
export function computeCalloutPlacement(
  targetBox: SpotlightBox,
  calloutSize: ViewportSize,
  viewport: ViewportSize,
  rtl = false,
): ComputedCalloutLayout {
  const cw = calloutSize.width > 0 ? calloutSize.width : DEFAULT_CALLOUT_W_PX;
  const ch = calloutSize.height > 0 ? calloutSize.height : DEFAULT_CALLOUT_H_PX;
  const vw = Math.max(cw + VIEWPORT_MARGIN_PX * 2, viewport.width);
  const vh = Math.max(ch + SAFE_TOP_PX + VIEWPORT_MARGIN_PX, viewport.height);

  const wideLine = targetBox.width > WIDE_LINE_THRESHOLD_PX;
  const rawX = wideLine
    ? rtl
      ? targetBox.right - cw
      : targetBox.left
    : targetBox.left + targetBox.width / 2 - cw / 2;
  const clampedX = clamp(
    rawX,
    VIEWPORT_MARGIN_PX,
    vw - cw - VIEWPORT_MARGIN_PX,
  );
  const anchorX = wideLine
    ? rtl
      ? Math.max(targetBox.right - 44, targetBox.left + targetBox.width / 2)
      : Math.min(targetBox.left + 44, targetBox.left + targetBox.width / 2)
    : targetBox.left + targetBox.width / 2;
  const arrowX = Math.round(
    clamp(
      anchorX - clampedX - ARROW_SIZE_PX / 2,
      ARROW_INSET_PX,
      Math.max(ARROW_INSET_PX, cw - ARROW_INSET_PX - ARROW_SIZE_PX),
    ),
  );

  // 1. Prefer above target (never covers text lines or controls beneath the reader's gaze).
  if (targetBox.top - CALLOUT_GAP_PX - ch >= SAFE_TOP_PX) {
    return {
      placement: "top",
      x: Math.round(clampedX),
      y: Math.round(targetBox.top - CALLOUT_GAP_PX - ch),
      arrowX,
    };
  }
  // 2. Next prefer below target (ideal for toolbar/demo-bar controls near the top).
  if (targetBox.bottom + CALLOUT_GAP_PX + ch <= vh - VIEWPORT_MARGIN_PX) {
    return {
      placement: "bottom",
      x: Math.round(clampedX),
      y: Math.round(targetBox.bottom + CALLOUT_GAP_PX),
      arrowX,
    };
  }
  // 3-4. Beside target (prefer inline-start side of side panel: left in LTR, right in RTL).
  const centeredY = Math.round(
    clamp(
      targetBox.top + targetBox.height / 2 - ch / 2,
      SAFE_TOP_PX,
      vh - ch - VIEWPORT_MARGIN_PX,
    ),
  );
  const tryLeft = (): ComputedCalloutLayout | null =>
    targetBox.left - CALLOUT_GAP_PX - cw >= VIEWPORT_MARGIN_PX
      ? {
          placement: "left",
          x: Math.round(targetBox.left - CALLOUT_GAP_PX - cw),
          y: centeredY,
          arrowX: 0,
        }
      : null;
  const tryRight = (): ComputedCalloutLayout | null =>
    targetBox.right + CALLOUT_GAP_PX + cw <= vw - VIEWPORT_MARGIN_PX
      ? {
          placement: "right",
          x: Math.round(targetBox.right + CALLOUT_GAP_PX),
          y: centeredY,
          arrowX: 0,
        }
      : null;
  const beside = rtl ? (tryRight() ?? tryLeft()) : (tryLeft() ?? tryRight());
  if (beside !== null) return beside;
  // 5. Fallback clamped cleanly inside safe viewport bounds.
  return {
    placement: "top",
    x: Math.round(clampedX),
    y: Math.round(
      clamp(
        targetBox.top - CALLOUT_GAP_PX - ch,
        SAFE_TOP_PX,
        vh - ch - VIEWPORT_MARGIN_PX,
      ),
    ),
    arrowX,
  };
}

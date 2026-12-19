export const LENGTH = 6;
export const GROUP = 3;

export const FIELD_W = 316;
export const FIELD_H = 120;
export const MID_Y = FIELD_H / 2;

export const HALF_W = 144;
export const CAPSULE = 56;
export const CAP_R = CAPSULE / 2;
export const GAP = FIELD_W - 2 * HALF_W;
export const HINGE_X = FIELD_W / 2;
export const INNER = HINGE_X - (HALF_W - CAP_R);
export const OUTER = HINGE_X - CAP_R;

export const PITCH = HALF_W / GROUP;
export const slotX = (i) =>
  i < GROUP
    ? PITCH / 2 + i * PITCH
    : HALF_W + GAP + PITCH / 2 + (i - GROUP) * PITCH;
export const slotDist = (i) => Math.abs(slotX(i) - HINGE_X);
export const sideOf = (i) => (i < GROUP ? 0 : 1);

export const DASH = 10;
export const DASH_W = 3;

export const DIGIT_SIZE = 30;
export const DIGIT_BASELINE = 10.6;
export const GLYPH_H = 22;

export const CHIP = 44;

export const TICK = {
  short: 54,
  long: 112,
  angleShort: 45,
  angleLong: 52,
  stroke: 12,
};

const rad = (deg) => (deg * Math.PI) / 180;
const shortDx = TICK.short * Math.cos(rad(TICK.angleShort));
const shortDy = TICK.short * Math.sin(rad(TICK.angleShort));
const longDx = TICK.long * Math.cos(rad(TICK.angleLong));
const longDy = TICK.long * Math.sin(rad(TICK.angleLong));

export const VERTEX = {
  x: HINGE_X - (longDx - shortDx) / 2,
  y: MID_Y + Math.max(shortDy, longDy) / 2,
};

export const GRAVITY = 1160;
export const ABSORB = 26;
export const GREEN_SPEED = 200;

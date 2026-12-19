import gsap from "gsap";
import {
  ABSORB,
  CAPSULE,
  DASH,
  GLYPH_H,
  GRAVITY,
  GROUP,
  HINGE_X,
  INNER,
  LENGTH,
  MID_Y,
  OUTER,
  TICK,
  VERTEX,
  slotDist,
  slotX,
} from "./layout";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v) => clamp(v, 0, 1);
const smooth = (v) => v * v * (3 - 2 * v);
const n2 = (v) => (Math.round(v * 100) / 100).toString();

function rgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lerp3 = (a, b, t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
const css = (c) =>
  `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;

function setLine(el, x1, y1, x2, y2) {
  el.setAttribute("x1", n2(x1));
  el.setAttribute("y1", n2(y1));
  el.setAttribute("x2", n2(x2));
  el.setAttribute("y2", n2(y2));
}

export const restArm = () => ({
  angle: 0,
  a: INNER,
  b: OUTER,
  width: CAPSULE,
  bloom: 1,
  ink: 0,
  apart: 0,
  well: 1,
  green: 0,
  band: 0,
  bandAlpha: 0,
});

export const restDigit = (i) => ({
  char: "",
  d: slotDist(i),
  shift: 0,
  drop: 0,
  scale: 1,
  alpha: 0,
  dot: 1,
});

export const restHinge = () => ({
  x: HINGE_X,
  y: MID_Y,
  dash: 1,
  dashInk: 0.3,
  dashErr: 0,
  dot: 0,
  dotOk: 0,
  dotErr: 0,
  bang: 0,
  lift: 0,
  shadowOk: 0,
  ring: 0,
  ringAlpha: 0,
});

export class Fold {
  constructor(root, palette) {
    this.arms = [restArm(), restArm()];
    this.digits = Array.from({ length: LENGTH }, (_, i) => restDigit(i));
    this.hinge = restHinge();
    this.palette = palette;
    this.dirty = true;
    this.lastFilter = "";

    const q = (part) => root.querySelector(`[data-part="${part}"]`);
    this.armEls = [0, 1].map((s) => {
      const well = q(`well-${s}`);
      return {
        well,
        wellLines: Array.from(well.querySelectorAll("line")),
        ink: q(`ink-${s}`),
        band: q(`band-${s}`),
        bandGrad: q(`band-grad-${s}`),
        green: q(`green-${s}`),
      };
    });
    this.digitEls = Array.from({ length: LENGTH }, (_, i) => {
      const g = q(`digit-${i}`);
      return {
        g,
        texts: Array.from(g.querySelectorAll("text")),
        clip: q(`clip-${i}`),
        slotDot: q(`slot-dot-${i}`),
        char: "",
      };
    });
    this.dash = q("dash");
    this.bang = q("bang");
    this.dot = q("dot");
    this.ring = q("ring");
    this.inkLayer = q("ink-layer");
    gsap.ticker.add(this.onTick);
    this.draw();
  }

  touch = () => {
    this.dirty = true;
  };

  onTick = () => {
    if (!this.dirty) return;
    this.dirty = false;
    this.draw();
  };

  destroy() {
    gsap.ticker.remove(this.onTick);
    this.killTweens();
  }

  killTweens() {
    gsap.killTweensOf([...this.arms, ...this.digits, this.hinge]);
  }

  rest() {
    this.killTweens();
    this.arms = [restArm(), restArm()];
    this.digits = Array.from({ length: LENGTH }, (_, i) => restDigit(i));
    this.hinge = restHinge();
    this.touch();
    this.draw();
  }

  setPalette(p) {
    this.palette = p;
    this.touch();
  }

  shapeSuccess(from, p, t) {
    const [L, R] = this.arms;
    const H = this.hinge;
    L.angle = from.l + (TICK.angleShort - from.l) * p;
    R.angle = from.r + (TICK.angleLong - from.r) * p;
    H.x = from.x + (VERTEX.x - from.x) * p;
    H.y = from.y + (VERTEX.y - from.y) * p;
    let swallowed = 0;
    let bump = 0;
    for (let s = 0; s < 2; s++) {
      const A = this.arms[s];
      let presence = 0;
      let need = 0;
      let outer = -1;
      for (let k = 0; k < GROUP; k++) {
        const i = s * GROUP + k;
        const D = this.digits[i];
        const d0 = slotDist(i);
        const d = Math.max(0, d0 - 0.5 * GRAVITY * t * t);
        const pres = clamp01(d / ABSORB);
        D.d = d;
        D.shift = 0;
        D.scale = 0.45 + 0.55 * smooth(pres);
        D.alpha = smooth(clamp01((d - 6) / (ABSORB - 8)));
        presence += pres;
        if (pres > 0) {
          const hold = smooth(clamp01((pres - 0.05) / 0.45));
          need = Math.max(
            need,
            TICK.stroke + (GLYPH_H * D.scale + 9 - TICK.stroke) * hold,
          );
          outer = Math.max(outer, d);
        }
        const arrive = Math.sqrt((2 * d0) / GRAVITY);
        const since = t - arrive;
        if (since >= 0) {
          swallowed++;
          bump += 1.3 * Math.exp(-since / 0.07) * (1 - Math.exp(-since / 0.012));
        }
      }
      const final = s === 0 ? TICK.short : TICK.long;
      const thinning =
        TICK.stroke +
        (CAPSULE - TICK.stroke) * (presence / GROUP) * (1 - 0.22 * clamp01(p));
      A.width = Math.max(TICK.stroke, thinning, need);
      A.b = outer < 0 ? final : clamp(outer - 4, final, OUTER);
      A.a = 0;
    }
    H.dot = 4.5 + (TICK.stroke / 2 - 4.5) * (swallowed / LENGTH) + bump;
    this.touch();
  }

  draw() {
    const H = this.hinge;
    const P = this.palette;

    for (let s = 0; s < 2; s++) {
      const A = this.arms[s];
      const e = this.armEls[s];
      const sg = s === 0 ? -1 : 1;
      const th = (A.angle * Math.PI) / 180;
      const ux = sg * Math.cos(th);
      const uy = -Math.sin(th);
      const px = (d) => H.x + ux * d;
      const py = (d) => H.y + uy * d;

      const w0 = HINGE_X + sg * (INNER + A.apart);
      const w1 = HINGE_X + sg * (OUTER + A.apart);
      for (const l of e.wellLines) setLine(l, w0, MID_Y, w1, MID_Y);
      e.well.setAttribute("opacity", n2(A.well));

      const w = A.width * A.bloom;
      const a = A.a + A.apart;
      const b = A.b + A.apart;
      setLine(e.ink, px(a), py(a), px(b), py(b));
      e.ink.setAttribute("stroke-width", n2(w));
      e.ink.setAttribute("opacity", w < 0.4 ? "0" : n2(A.ink));

      if (A.bandAlpha > 0.01 && A.ink > 0.01) {
        const c = OUTER * (1 - A.band);
        e.bandGrad.setAttribute("x1", n2(px(c + 20)));
        e.bandGrad.setAttribute("y1", n2(py(c + 20)));
        e.bandGrad.setAttribute("x2", n2(px(c - 20)));
        e.bandGrad.setAttribute("y2", n2(py(c - 20)));
        setLine(e.band, px(a), py(a), px(b), py(b));
        e.band.setAttribute("stroke-width", n2(w));
        e.band.setAttribute("opacity", n2(A.bandAlpha * A.ink));
      } else {
        e.band.setAttribute("opacity", "0");
      }

      if (A.green > 0.2) {
        setLine(e.green, px(0), py(0), px(A.green), py(A.green));
        e.green.setAttribute(
          "stroke-width",
          n2(Math.max(TICK.stroke, A.width) + 0.6),
        );
        e.green.setAttribute("opacity", n2(A.ink));
      } else {
        e.green.setAttribute("opacity", "0");
      }

      for (let k = 0; k < GROUP; k++) {
        const i = s * GROUP + k;
        const D = this.digits[i];
        const de = this.digitEls[i];
        if (de.char !== D.char) {
          de.char = D.char;
          for (const t of de.texts) t.textContent = D.char;
        }
        const dd = D.d + D.shift + A.apart;
        const x = px(dd);
        const y = py(dd) + D.drop;
        const rot = sg < 0 ? A.angle : -A.angle;
        de.g.setAttribute(
          "transform",
          `translate(${n2(x)} ${n2(y)}) rotate(${n2(rot)}) scale(${n2(D.scale)})`,
        );
        de.g.setAttribute("opacity", n2(D.alpha));

        const cover =
          w < 0.4 || A.ink < 0.01
            ? null
            : [Math.min(A.a, A.b) - w / 2, Math.max(A.a, A.b) + w / 2];
        const on = de.texts[1];
        if (!cover) {
          de.clip.setAttribute("width", "0");
          on.setAttribute("opacity", "0");
        } else {
          const ref = D.d + D.shift;
          const lo = (sg < 0 ? ref - cover[1] : cover[0] - ref) / D.scale;
          const hi = (sg < 0 ? ref - cover[0] : cover[1] - ref) / D.scale;
          de.clip.setAttribute("x", n2(Math.max(-40, lo)));
          de.clip.setAttribute(
            "width",
            n2(Math.max(0, Math.min(40, hi) - Math.max(-40, lo))),
          );
          on.setAttribute("opacity", n2(A.ink));
        }

        de.slotDot.setAttribute("cx", n2(slotX(i) + sg * A.apart));
        de.slotDot.setAttribute("r", n2(2.5 * (0.4 + 0.6 * D.dot)));
        de.slotDot.setAttribute("opacity", n2(D.dot * A.well));
      }
    }

    const err = rgb(P.err);
    setLine(
      this.dash,
      H.x - (DASH / 2) * H.dash,
      H.y,
      H.x + (DASH / 2) * H.dash,
      H.y,
    );
    this.dash.setAttribute("stroke", css(lerp3(rgb(P.dash), err, H.dashErr)));
    this.dash.setAttribute("opacity", H.dash < 0.02 ? "0" : n2(H.dashInk));

    const dotColor = css(
      lerp3(lerp3(rgb(P.hinge), rgb(P.ok), H.dotOk), err, H.dotErr),
    );
    this.dot.setAttribute("cx", n2(H.x));
    this.dot.setAttribute("cy", n2(H.y + 9 * H.bang));
    this.dot.setAttribute("r", n2(Math.max(0, H.dot)));
    this.dot.setAttribute("fill", dotColor);
    this.dot.setAttribute("opacity", H.dot < 0.15 ? "0" : "1");

    setLine(this.bang, H.x, H.y + 2, H.x, H.y + 2 - 14 * H.bang);
    this.bang.setAttribute(
      "opacity",
      H.bang < 0.02 ? "0" : n2(clamp01(H.bang * 3)),
    );

    this.ring.setAttribute("cx", n2(HINGE_X));
    this.ring.setAttribute("cy", n2(MID_Y));
    this.ring.setAttribute("r", n2(H.ring));
    this.ring.setAttribute("opacity", n2(H.ringAlpha));

    const lift = H.lift;
    let filter = "none";
    if (lift > 0.005) {
      const c = lerp3(rgb(P.shadow), rgb(P.ok), H.shadowOk).map(Math.round);
      const alpha =
        (P.shadowAlpha + (0.3 - P.shadowAlpha) * H.shadowOk) * lift;
      filter = `drop-shadow(0px ${n2(6 * lift)}px ${n2(14 * lift)}px rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)}))`;
    }
    if (filter !== this.lastFilter) {
      this.lastFilter = filter;
      this.inkLayer.style.filter = filter;
    }
  }
}

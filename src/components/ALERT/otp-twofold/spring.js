const settle = ({ damping, frequency }) =>
  Math.log(250) / (damping * 2 * Math.PI * frequency);

export function springEase(spring) {
  const w = 2 * Math.PI * spring.frequency;
  const z = spring.damping;
  const wd = w * Math.sqrt(1 - z * z);
  const T = settle(spring);
  const x = (t) =>
    1 -
    Math.exp(-z * w * t) *
      (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
  const end = x(T);
  return (p) => (p >= 1 ? 1 : x(p * T) / end);
}

export const springDuration = settle;

export function springTimeAt(spring, value) {
  const ease = springEase(spring);
  const T = settle(spring);
  for (let i = 1; i <= 400; i++) {
    if (ease(i / 400) >= value) return (i / 400) * T;
  }
  return T;
}

export const SPRINGS = {
  drop: { damping: 0.62, frequency: 2.6 },
  chip: { damping: 0.86, frequency: 3.4 },
  tip: { damping: 0.42, frequency: 2 },
  fold: { damping: 0.72, frequency: 1.05 },
  part: { damping: 0.92, frequency: 1.6 },
  rise: { damping: 0.78, frequency: 1.9 },
};

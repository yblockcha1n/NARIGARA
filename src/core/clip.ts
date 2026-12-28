// Keyframed parameter poses. A clip lists [time, pose, ease]; absent channels fall back to the neutral pose.
export type Pose = Record<string, number>;
export type Ease = 'io' | 'in' | 'out' | 'lin';
export type Key = [t: number, p: Pose, e?: Ease];
export type Clip = Key[];
const E: Record<Ease, (t: number) => number> = { io: t => t * t * (3 - 2 * t), in: t => t * t * t, out: t => 1 - (1 - t) ** 3, lin: t => t };
export function sample(c: Clip, t: number, base: Pose, out: Pose): Pose {
  let i = 0; while (i < c.length - 1 && c[i + 1][0] <= t) i++;
  const A = c[i], B = c[Math.min(i + 1, c.length - 1)], w = A === B ? 0 : E[B[2] ?? 'io'](Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))));
  for (const k in base) { const a = A[1][k] ?? base[k], b = B[1][k] ?? base[k]; out[k] = a + (b - a) * w; }
  return out;
}
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
export const turn = (a: number, b: number, max: number) => a + clamp(wrap(b - a), -max, max);
export class Rng { s: number; constructor(seed = 1) { this.s = (seed % 2147483646) + 1; } next() { this.s = this.s * 16807 % 2147483647; return (this.s - 1) / 2147483646; } range(a: number, b: number) { return a + (b - a) * this.next(); } }

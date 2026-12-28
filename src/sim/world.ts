import { noise3 } from '../sculpt/sdf.ts';
import { clamp } from '../core/clip.ts';
export const ARENA = 62;
export type Obstacle = { id: number; kind: 'pillar' | 'rock' | 'gate'; x: number; z: number; r: number; alive: boolean };
export type Node = { id: number; kind: 'herb' | 'ore'; x: number; z: number; left: number };
export const NEST = { x: -34, z: -36 };
export function height(x: number, z: number): number {
  const r = Math.hypot(x, z), e = clamp((r - ARENA + 4) / 46), n = noise3(x * .03, 3, z * .03) * .9 + noise3(x * .09, 9, z * .09) * .22;
  const rg = 1 - Math.sqrt(noise3(x * .034, 11, z * .034) ** 2 + .012), rise = e * e * (18 + 26 * rg * rg + 20 * noise3(x * .021, 1, z * .021) + 8 * noise3(x * .06, 5, z * .06)), dn = Math.hypot(x - NEST.x, z - NEST.z);
  return n + rise - .8 * Math.exp(-dn * dn / 90);
}
export function makeWorld() {
  const o: Obstacle[] = []; let id = 0;
  for (const [x, z] of [[17, 13], [-21, 9], [24, -17], [-9, -27], [4, 36], [-38, -8]]) o.push({ id: id++, kind: 'pillar', x, z, r: 1.35, alive: true });
  for (const [x, z, r] of [[38, 22, 1.5], [-32, 30, 1.5], [44, -14, 1.5], [12, -46, 1.5], [-48, 12, 1.4]]) o.push({ id: id++, kind: 'rock', x, z, r, alive: true });
  o.push({ id: id++, kind: 'gate', x: -3.1, z: 50, r: .8, alive: true }, { id: id++, kind: 'gate', x: 3.1, z: 50, r: .8, alive: true });
  const n: Node[] = [[10, 44], [-14, 40], [34, 4], [-44, 24], [30, -36], [-20, -46]].map(([x, z], i) => ({ id: i, kind: 'herb', x, z, left: 1 }));
  [[42, 30], [-30, 44], [50, -22], [-52, -18]].forEach(([x, z], i) => n.push({ id: 10 + i, kind: 'ore', x, z, left: 2 }));
  return { obstacles: o, nodes: n };
}
export type World = ReturnType<typeof makeWorld>;
export function collide(w: World, p: { x: number; z: number }, r: number): Obstacle | null {
  let hit: Obstacle | null = null;
  for (const o of w.obstacles) { if (!o.alive) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; hit = o; } }
  const R = Math.hypot(p.x, p.z), M = ARENA - r; if (R > M) { p.x *= M / R; p.z *= M / R; }
  return hit;
}

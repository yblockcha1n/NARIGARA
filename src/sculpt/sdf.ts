// SDF sculpting kit: primitives tagged with a bone -> smooth-blended surface -> skinned mesh.
export type V3 = [number, number, number];
export type Prim = {
  t: 'cone' | 'ell' | 'box' | 'lathe';
  bone: string;
  a: V3; b?: V3; ra?: number; rb?: number; r?: V3;
  rot?: V3; profile?: [number, number][]; th?: number;
  k: number; sub?: boolean; fur?: number; glow?: number;
  m?: number[]; bc?: V3; br?: number;
};
export type Part = {
  name: string; kind: string; cell: number; prims: Prim[];
  noise?: { amp: number; freq: number }[]; skinSharp?: number;
  tag?: string;
};
export type BoneDef = [name: string, parent: string | null, x: number, y: number, z: number];

// ---- noise
function h3(x: number, y: number, z: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const sm = (t: number) => t * t * (3 - 2 * t);
export function noise3(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), u), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}

// ---- builders
export const cone = (bone: string, a: V3, b: V3, ra: number, rb: number, o: Partial<Prim> = {}): Prim => ({ t: 'cone', bone, a, b, ra, rb, k: 0.12, ...o });
export const ell = (bone: string, a: V3, r: V3, o: Partial<Prim> = {}): Prim => ({ t: 'ell', bone, a, r, k: 0.2, ...o });
export const box = (bone: string, a: V3, r: V3, th: number, o: Partial<Prim> = {}): Prim => ({ t: 'box', bone, a, r, th, k: 0.03, ...o });
export const lathe = (bone: string, a: V3, rot: V3, profile: [number, number][], th: number, o: Partial<Prim> = {}): Prim => ({ t: 'lathe', bone, a, rot, profile, th, k: 0.02, ...o });
/** curved tapering horn/claw/tendril through points */
export function chain(bone: string, pts: V3[], r0: number, r1: number, o: Partial<Prim> = {}): Prim[] {
  return pts.slice(1).map((p, i) => { const n = pts.length - 1; return cone(bone, pts[i], p, r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, { k: 0.03, ...o }); });
}
const flipB = (b: string) => b.endsWith('L') ? b.slice(0, -1) + 'R' : b;
export function mirror(ps: Prim[]): Prim[] {
  const f = (v?: V3): V3 | undefined => v && [-v[0], v[1], v[2]];
  return ps.concat(ps.map(p => ({ ...p, bone: flipB(p.bone), a: f(p.a)!, b: f(p.b), rot: p.rot && [p.rot[0], -p.rot[1], -p.rot[2]] as V3 })));
}

// ---- evaluation
function prep(p: Prim) {
  const [x, y, z] = p.rot ?? [0, 0, 0];
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  // R = Rz*Ry*Rx (world from local)
  p.m = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
  if (p.t === 'cone') {
    p.bc = [(p.a[0] + p.b![0]) / 2, (p.a[1] + p.b![1]) / 2, (p.a[2] + p.b![2]) / 2];
    p.br = Math.hypot(p.a[0] - p.b![0], p.a[1] - p.b![1], p.a[2] - p.b![2]) / 2 + Math.max(p.ra!, p.rb!);
  } else if (p.t === 'lathe') { p.bc = p.a; p.br = Math.max(...p.profile!.map(q => Math.hypot(q[0], q[1]))) + p.th!; }
  else { p.bc = p.a; p.br = Math.hypot(...p.r!) + (p.th ?? 0); }
}
export function evalPrim(p: Prim, x: number, y: number, z: number): number {
  if (p.t === 'cone') {
    const a = p.a, b = p.b!, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (p.ra! + (p.rb! - p.ra!) * h);
  }
  const m = p.m!, dx = x - p.a[0], dy = y - p.a[1], dz = z - p.a[2];
  const lx = m[0] * dx + m[3] * dy + m[6] * dz, ly = m[1] * dx + m[4] * dy + m[7] * dz, lz = m[2] * dx + m[5] * dy + m[8] * dz;
  if (p.t === 'ell') {
    const r = p.r!, k0 = Math.hypot(lx / r[0], ly / r[1], lz / r[2]), k1 = Math.hypot(lx / (r[0] * r[0]), ly / (r[1] * r[1]), lz / (r[2] * r[2]));
    return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
  }
  if (p.t === 'box') {
    const r = p.r!, t = p.th!, qx = Math.abs(lx) - r[0] + t, qy = Math.abs(ly) - r[1] + t, qz = Math.abs(lz) - r[2] + t;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - t;
  }
  const q = Math.hypot(lx, lz); let d = 1e9; const P = p.profile!;
  for (let i = 1; i < P.length; i++) {
    const ax = P[i - 1][0], ay = P[i - 1][1], ex = P[i][0] - ax, ey = P[i][1] - ay, wx = q - ax, wy = ly - ay;
    const h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h));
  }
  return d - p.th!;
}
const FAR = 0.6;
export function evalPart(part: Part, x: number, y: number, z: number): number {
  let d = 9;
  for (const p of part.prims) {
    const c = p.bc!, bd = Math.hypot(x - c[0], y - c[1], z - c[2]) - p.br!;
    if (p.sub) { if (bd > FAR) continue; const e = -evalPrim(p, x, y, z), h = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.max(d, e) + h * h * p.k * .25; continue; }
    if (bd > FAR) { d = Math.min(d, bd); continue; }
    const e = evalPrim(p, x, y, z), h = Math.max(p.k - Math.abs(d - e), 0) / p.k;
    d = Math.min(d, e) - h * h * p.k * .25;
  }
  if (part.noise && d < .3) for (const n of part.noise) d += n.amp * noise3(x * n.freq, y * n.freq, z * n.freq);
  return d;
}

export type Baked = { pos: Float32Array; nor: Int8Array; si: Uint8Array; sw: Uint8Array; aux: Uint8Array; idx: Uint32Array };
export function bakePart(part: Part, boneIndex: Map<string, number>): Baked {
  part.prims.forEach(prep);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], c = part.cell;
  for (const p of part.prims) if (!p.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.bc![i] - p.br!); hi[i] = Math.max(hi[i], p.bc![i] + p.br!); }
  const n = [0, 1, 2].map(i => { lo[i] -= c * 3; return Math.ceil((hi[i] + c * 3 - lo[i]) / c) + 1; });
  const [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // coarse skip: evaluate every 4th cell, fill far regions
  const S = 4, thr = c * S * 1.9;
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const d = evalPart(part, lo[0] + (i + S / 2) * c, lo[1] + (j + S / 2) * c, lo[2] + (k + S / 2) * c), far = Math.abs(d) > thr;
    for (let kk = k; kk < Math.min(k + S, nz); kk++) for (let jj = j; jj < Math.min(j + S, ny); jj++) for (let ii = i; ii < Math.min(i + S, nx); ii++)
      F[at(ii, jj, kk)] = far ? d : evalPart(part, lo[0] + ii * c, lo[1] + jj * c, lo[2] + kk * c);
  }
  const vid = new Int32Array(F.length).fill(-1), P: number[] = [], I: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const v: number[] = [];
    for (let q = 0; q < 8; q++) { const f = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(f); if (f < 0) mask |= 1 << q; }
    if (!mask || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue; const b = a | bit; if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); cnt++;
    }
    vid[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / cnt) * c, lo[1] + (j + sy / cnt) * c, lo[2] + (k + sz / cnt) * c);
  }
  const quad = (a: number, b: number, cc: number, d: number, flip: boolean) => { if (Math.min(a, b, cc, d) < 0) return; flip ? I.push(a, cc, b, a, d, cc) : I.push(a, b, cc, a, cc, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], !s);
  }
  const N = P.length / 3, nor = new Int8Array(N * 4), si = new Uint8Array(N * 4), sw = new Uint8Array(N * 4), aux = new Uint8Array(N * 4);
  const sharp = part.skinSharp ?? .16, add = part.prims.filter(p => !p.sub);
  for (let i = 0; i < N; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const e = c * .75;
    let gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 2; it++) { // project onto the true surface
      gx = evalPart(part, x + e, y, z) - evalPart(part, x - e, y, z); gy = evalPart(part, x, y + e, z) - evalPart(part, x, y - e, z); gz = evalPart(part, x, y, z + e) - evalPart(part, x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (!it) { const d = Math.max(-c * .5, Math.min(c * .5, evalPart(part, x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; nor.set([gx * 127, gy * 127, gz * 127, 0], i * 4);
    let ao = 0, w = 1; const L = c * 2.2;
    for (let s = 1; s <= 4; s++) { ao += w * Math.max(0, s * L - evalPart(part, x + gx * s * L, y + gy * s * L, z + gz * s * L)) / (s * L); w *= .7; }
    const cav = evalPart(part, x - gx * L * 2, y - gy * L * 2, z - gz * L * 2) / (L * 2); // thinness/edge
    const bw = new Map<number, number>(); let fur = 0, glow = 0, ws = 0;
    const ds = add.map(p => { const c = p.bc!; return Math.hypot(x - c[0], y - c[1], z - c[2]) - p.br! > 1 ? 9 : evalPrim(p, x, y, z); }), m = Math.min(...ds);
    ds.forEach((d, q) => { const f = Math.exp(-(d - m) / sharp * 2.2); if (f < .01) return; const p = add[q], b = boneIndex.get(p.bone); if (b === undefined) throw Error('bone ' + p.bone); bw.set(b, (bw.get(b) ?? 0) + f); fur += f * (p.fur ?? 0); glow += f * (p.glow ?? 0); ws += f; });
    const top = [...bw].sort((a, b) => b[1] - a[1]).slice(0, 4), tw = top.reduce((s, t) => s + t[1], 0); let rem = 255;
    top.forEach((t, q) => { const v = q === top.length - 1 ? rem : Math.min(rem, Math.round(t[1] / tw * 255)); rem -= v; si[i * 4 + q] = t[0]; sw[i * 4 + q] = v; });
    aux.set([Math.max(0, 1 - ao * .55) * 255, Math.min(1, fur / ws) * 255, Math.min(1, glow / ws) * 255, Math.max(0, Math.min(1, 1 + cav)) * 255], i * 4);
  }
  return { pos: new Float32Array(P), nor, si, sw, aux, idx: new Uint32Array(I) };
}

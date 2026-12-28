import * as THREE from 'three';
import { Rig, ik2 } from '../core/rig.ts';
import { sample, clamp, damp, turn, wrap, lerp } from '../core/clip.ts';
import type { Clip, Pose } from '../core/clip.ts';
import { BEAST_BONES } from '../sculpt/beast.ts';
import { height, collide, NEST } from './world.ts';
import { PARTS } from './data.ts';
import type { PartId, Quest } from './data.ts';
import type { Game } from './game.ts';

const N: Pose = Object.fromEntries('y z pit rol yaw cp cy cr np ny hp hy hr jaw tp ty te lx ly lz rx ry rz Lx Ly Lz Rx Ry Rz glow eye'.split(' ').map(k => [k, 0]));
type Hit = { a: number; b: number; pts: [string, number, number, number, number][]; dmg: number; kb: number; heavy?: boolean };
type Ring = { t: number; dmg: number; max: number; from?: string; speed?: number; bell?: boolean };
export type Atk = { name: string; dur: number; clip: Clip; track: number; trackRate?: number; hits: Hit[]; rings?: Ring[]; move?: [number, number, number][]; range: [number, number]; ang: number; w: number; special?: 'dash' | 'spin' | 'leap'; open: number; chain?: string; tell: number };
const HEAD: Hit['pts'] = [['head', 0, 2.3, 2.9, .75], ['head', .7, 2.0, 3.0, .5], ['head', -.7, 2.0, 3.0, .5], ['head', 0, 2.0, 3.5, .5]];
const TAIL: Hit['pts'] = [['tail5', 0, 1.95, -5.35, .85], ['tail4', 0, 2, -4.5, .55], ['tail3', 0, 2, -3.8, .5]];
const LH: Hit['pts'] = [['handL', 1.22, .25, 1.4, .95]], RH: Hit['pts'] = [['handR', -1.22, .25, 1.4, .95]];
const up: Pose = { np: -.35, hp: -.1 };
const slam = (L: boolean): Atk => {
  const s = L ? 1 : -1, f = L ? 'l' : 'r', F = (x: number, y: number, z: number): Pose => ({ [f + 'x']: x * s, [f + 'y']: y, [f + 'z']: z });
  return { name: 'slam', dur: 2.75, track: .92, trackRate: 1.5, range: [2.4, 6.6], ang: 1.1, w: 1.2, open: 1.2, tell: .3, clip: [[0, {}], [.62, { ...up, pit: -.22, cp: -.26, cr: -.22 * s, cy: -.2 * s, y: .1, ...F(.25, 2.0, .5) }, 'out'], [.98, { ...up, np: -.45, pit: -.27, cp: -.3, cr: -.27 * s, cy: -.25 * s, y: .16, jaw: .25, ...F(.3, 2.3, .4) }], [1.13, { pit: .1, cp: .2, cr: .12 * s, cy: .16 * s, y: -.35, np: .15, z: .4, ...F(-.35, 0, 1.75) }, 'in'], [1.6, { pit: .08, cp: .17, y: -.32, np: .2, z: .35, ...F(-.35, 0, 1.75) }], [2.75, {}]],
    hits: [{ a: 1.04, b: 1.2, pts: L ? LH : RH, dmg: 34, kb: 7, heavy: true }], rings: [{ t: 1.13, dmg: 12, max: 6.5, from: L ? 'handL' : 'handR', speed: 14 }], move: [[.98, 1.14, 1.3]] };
};
const sweep = (s: number): Atk => ({ name: 'sweep', dur: 2.7, track: .7, trackRate: 1.2, range: [2, 6], ang: 1.0, w: 1.1, open: 1.25, tell: .25, clip: [[0, {}], [.68, { cy: -.3 * s, ny: -.6 * s, hy: -.5 * s, hr: .35 * s, cp: .16, np: .28, hp: .1, y: -.2, z: -.35, ty: .25 * s }, 'out'], [.92, { cy: -.34 * s, ny: -.68 * s, hy: -.55 * s, hr: .4 * s, cp: .18, np: .3, hp: .1, y: -.24, z: -.45, ty: .28 * s, jaw: .15 }], [1.2, { cy: .34 * s, ny: .68 * s, hy: .5 * s, hr: -.4 * s, cp: .1, np: .2, y: -.15, z: .55, ty: -.3 * s, jaw: .4 }, 'in'], [1.6, { cy: .3 * s, ny: .55 * s, hy: .4 * s, hr: -.25 * s, cp: .12, np: .3, y: -.15, z: .4 }], [2.7, {}]],
  hits: [{ a: .99, b: 1.24, pts: HEAD, dmg: 30, kb: 9, heavy: true }], move: [[.92, 1.22, 1.6]] });
const T = (tp: number, te = 0): Pose => ({ tp, te });
export const ATTACKS: Record<string, Atk> = {
  slamL: slam(true), slamR: slam(false), sweepL: sweep(1), sweepR: sweep(-1),
  jab: { name: 'jab', dur: 1.75, track: .48, trackRate: 1.6, range: [2, 5], ang: .6, w: .9, open: .8, tell: .15, clip: [[0, {}], [.5, { np: .5, hp: .2, cp: .14, y: -.25, z: -.35 }, 'out'], [.62, { np: .55, hp: .2, cp: .16, y: -.28, z: -.4 }], [.78, { np: -.5, hp: -.3, cp: -.12, z: .8, jaw: .5, y: .1 }, 'in'], [1.1, { np: -.35, hp: -.2, z: .5 }], [1.75, {}]], hits: [{ a: .66, b: .82, pts: HEAD, dmg: 22, kb: 6 }], move: [[.62, .8, 1.6]] },
  charge: { name: 'charge', dur: 4.7, track: 1.12, trackRate: 2, range: [9, 45], ang: .8, w: 1.5, special: 'dash', open: 1.7, tell: .4, clip: [[0, {}], [.35, { np: .3, cp: .1, ry: .7, rz: .4, z: -.3 }], [.55, { np: .35, cp: .1, rz: -.6, z: -.35 }], [.85, { np: .35, cp: .1, ry: .7, rz: .4, z: -.4 }], [1.1, { np: .42, hp: .15, cp: .14, y: -.3, z: -.7, tp: .1 }, 'out'], [1.3, { np: .42, hp: .1, cp: .06, y: -.1, z: .3, tp: .12, jaw: .2 }, 'in'], [2.9, { np: .42, hp: .1, cp: .06, y: -.1, z: .3, tp: .12, jaw: .2 }], [3.2, { np: -.1, pit: -.1, y: -.35, z: -.6, cp: .12 }, 'out'], [4.7, {}]], hits: [{ a: 1.2, b: 2.95, pts: [...HEAD, ['chest', 0, 1.8, 1.2, 1.1]], dmg: 40, kb: 12, heavy: true }] },
  spin: { name: 'spin', dur: 3.05, track: 0, range: [0, 6.2], ang: 9, w: .7, special: 'spin', open: 1.3, tell: .3, clip: [[0, {}], [.7, { cy: .3, ny: .3, ty: .35, y: -.3, tp: -.05, rol: .06 }, 'out'], [.95, { cy: .36, ny: .36, ty: .4, y: -.36, tp: -.06, rol: .08 }], [1.15, { ty: -.12, y: -.3, tp: -.07, rol: -.08, ny: -.2 }, 'in'], [1.6, { ty: -.18, y: -.28, tp: -.06, rol: -.08 }], [2.0, { y: -.25, cp: .1 }], [3.05, {}]], hits: [{ a: .98, b: 1.62, pts: TAIL, dmg: 32, kb: 10, heavy: true }] },
  bell: { name: 'bell', dur: 3.6, track: .6, range: [0, 16], ang: 9, w: 1, open: 1.9, tell: .5, clip: [[0, {}], [.8, { ...T(.5, .2), y: -.3, cp: .12, np: .1, glow: .5 }, 'out'], [1.25, { ...T(.58, .1), y: -.42, cp: .18, np: .15, pit: .05, glow: 1 }], [1.42, { ...T(.72, .34), y: -.5, cp: .2, np: -.2, jaw: .4, glow: 1.5 }, 'in'], [1.8, { ...T(.55, .2), y: -.4, cp: .15, glow: .6 }, 'out'], [3.6, {}]], hits: [], rings: [{ t: 1.42, dmg: 30, max: 19, bell: true }] },
  bell3: { name: 'bell', dur: 5.4, track: .6, range: [0, 20], ang: 9, w: 0, open: 2.4, tell: .5, clip: [[0, {}], [.9, { ...T(.5, .2), y: -.3, cp: .12, glow: .8 }, 'out'], [1.3, { ...T(.58, .1), y: -.42, cp: .18, glow: 1.2 }], [1.46, { ...T(.72, .34), y: -.5, cp: .2, np: -.2, jaw: .4, glow: 1.8 }, 'in'], [2.0, { ...T(.56, .1), y: -.4, cp: .15, glow: 1.2 }], [2.16, { ...T(.72, .34), y: -.5, cp: .2, np: -.2, jaw: .4, glow: 1.8 }, 'in'], [2.86, { ...T(.54, .08), y: -.4, cp: .15, glow: 1.4 }], [3.04, { ...T(.74, .34), y: -.55, cp: .22, np: -.3, jaw: .6, glow: 2.2 }, 'in'], [3.5, { ...T(.3), y: -.45, cp: .2, np: .3, glow: .4 }], [5.4, {}]], hits: [], rings: [1.46, 2.16, 3.04].map((t, i) => ({ t, dmg: 26 + i * 5, max: 21, bell: true })) },
  leap: { name: 'leap', dur: 4.1, track: 1.0, trackRate: 2.4, range: [6, 20], ang: 1, w: 1.1, special: 'leap', open: 1.9, tell: .4, clip: [[0, {}], [.7, { y: -.85, z: -.5, cp: .1, np: -.25, tp: .12 }, 'out'], [1.05, { y: -.95, z: -.6, cp: .12, np: -.3, tp: .16, jaw: .2 }], [1.3, { pit: -.35, np: -.1, tp: -.1, ly: .5, ry: .5, lz: .8, rz: .8, Ly: .4, Ry: .4, Lz: -.6, Rz: -.6, jaw: .5 }, 'out'], [1.75, { pit: .15, tp: .2, ly: .7, ry: .7, lz: .7, rz: .7, Ly: .5, Ry: .5, jaw: .5 }], [1.92, { y: -1.0, cp: .18, np: .2, lx: .35, rx: -.35, lz: .5, rz: .5, tp: .12 }, 'in'], [2.5, { y: -.9, cp: .18, np: .3, lx: .3, rx: -.3, lz: .4, rz: .4 }], [4.1, {}]], hits: [{ a: 1.72, b: 1.98, pts: [['chest', 0, 1.6, .8, 1.9], ['hips', 0, 1.6, -1.2, 1.4], ...HEAD], dmg: 46, kb: 11, heavy: true }], rings: [{ t: 1.92, dmg: 18, max: 9, from: 'chest', speed: 15 }] },
  roar: { name: 'roar', dur: 3.0, track: 0, range: [0, 0], ang: 0, w: 0, open: .5, tell: .3, clip: [[0, {}], [.55, { np: .4, cp: .1, y: -.3, z: -.3, glow: .3 }, 'out'], [.85, { np: -.55, hp: -.25, cp: -.2, pit: -.08, jaw: .75, y: .1, tp: .18, glow: 1.6 }, 'out'], [2.1, { np: -.5, hp: -.2, cp: -.18, pit: -.08, jaw: .7, tp: .22, glow: 1.6 }], [3, {}]], hits: [] },
  hop: { name: 'hop', dur: 1.25, track: 1.2, trackRate: 2, range: [0, 3.4], ang: 2, w: .5, open: .1, tell: .1, clip: [[0, {}], [.25, { y: -.5, cp: .05 }, 'out'], [.45, { y: .35, pit: -.12, ly: .4, ry: .4 }], [.72, { y: -.4, pit: .05 }, 'in'], [1.25, {}]], hits: [], move: [[.22, .72, -7]] },
};
const CLIPS: Record<string, Clip> = {
  flinch: [[0, {}], [.12, { np: -.4, ny: .4, hr: .4, cp: -.12, pit: -.05, z: -.4, jaw: .5 }, 'out'], [.45, { np: .1, ny: -.25, hr: -.2, z: -.3 }], [1.05, {}]],
  topple: [[0, {}], [.18, { rol: -.25, np: -.3, jaw: .6, y: .05 }, 'out'], [.62, { rol: 1.12, y: -1.28, cr: .12, np: .1, hr: .3, jaw: .3, lx: -.4, ly: 1.0, rx: .6, ry: .35, Lx: -.3, Ly: .9, Rx: .5, Ry: .3, tp: -.08 }, 'in'], [.8, { rol: 1.05, y: -1.2, cr: .12, np: .2, hr: .3, lx: -.4, ly: 1.1, rx: .6, ry: .4, Lx: -.3, Ly: 1, Rx: .5, Ry: .3, tp: -.08 }], [1, { rol: 1.12, y: -1.28, cr: .12, np: .1, hr: .3, lx: -.4, ly: 1.0, rx: .6, ry: .35, Lx: -.3, Ly: .9, Rx: .5, Ry: .3, tp: -.08 }]],
};
const DOWN = CLIPS.topple[4][1];
const HF = new THREE.Vector3(0, 0, -1), HB = new THREE.Vector3(0, 0, 1);
type Foot = { n: string; x: number; z: number; p: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; k: [string, string, string]; air: number };
export type PartState = { stag: number; thr: number; dealt: number; broken: boolean };

export class Beast {
  rig = new Rig(BEAST_BONES); p = new THREE.Vector3(0, 0, -14); yaw = 0; vy = 0; air = 0; hp: number; max: number; quest: Quest;
  st: 'sleep' | 'think' | 'walk' | 'atk' | 'flinch' | 'topple' | 'limp' | 'dead' = 'think'; t = 0; atk: Atk | null = null; key = ''; done = new Set<number>(); rate = 1;
  pose: Pose = { ...N }; tgt: Pose = { ...N }; from: Pose = { ...N }; bl = 1; speed = 0; turnV = 0; think = 1.2; last = ''; dashHit = false; leap = new THREE.Vector3(); spun = 0;
  rage = 0; anger = 0; exhaust = 0; stun = 0; stunThr = 260; toppleT = 0; limped = false; awake = false; glow = 0; heat = 0; tailLag = 0; tailV = 0; bellW = 0; bellV = 0; breath = 0; hitThisSwing = false; ending = 0;
  parts: Record<PartId, PartState>; feet: Foot[]; strafe = 1; retreat = 0;
  constructor(q: Quest, baseHp = 5200) {
    this.quest = q; this.max = this.hp = Math.round(baseHp * q.hp);
    this.parts = Object.fromEntries((Object.keys(PARTS) as PartId[]).map(k => [k, { stag: 0, thr: PARTS[k].stag * Math.sqrt(q.hp), dealt: 0, broken: false }])) as Record<PartId, PartState>;
    this.feet = ([['handL', 1.2, .95, 'l'], ['handR', -1.2, .95, 'r'], ['footL', .82, -1.72, 'L'], ['footR', -.82, -1.72, 'R']] as const).map(([n, x, z, c]) => ({ n, x, z, p: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, k: [c + 'x', c + 'y', c + 'z'], air: 0 }));
    this.p.y = height(this.p.x, this.p.z); for (const f of this.feet) this.home(f, f.p); this.solve(0);
  }
  home(f: Foot, o: THREE.Vector3, lead = 0) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), z = f.z + lead; o.set(this.p.x + f.x * c + z * s, 0, this.p.z - f.x * s + z * c); o.y = height(o.x, o.z); return o; }
  set(st: Beast['st']) { this.st = st; this.t = 0; this.from = { ...this.pose }; this.bl = 0; this.done.clear(); }
  start(k: string, g: Game) { this.key = k; this.atk = ATTACKS[k]; this.dashHit = false; this.hitThisSwing = false; this.spun = 0; this.set('atk'); this.last = k; g.emit({ t: 'tell', k: this.atk.name, p: this.rig.pos('head') }); }
  get spd() { return this.quest.speed * (this.rage > 0 ? 1.12 : 1) * (this.exhaust > 0 ? .82 : 1); }
  get down() { return this.st === 'topple' || this.st === 'dead'; }

  update(dt: number, g: Game) {
    const h = g.hunter, dx = h.p.x - this.p.x, dz = h.p.z - this.p.z, dist = Math.hypot(dx, dz), to = Math.atan2(dx, dz), ang = wrap(to - this.yaw), y0 = this.yaw;
    this.t += dt * (this.st === 'atk' ? this.spd : 1); this.bl = Math.min(1, this.bl + dt / .18); let want = 0;
    if (this.rage > 0 && this.st !== 'dead') { this.rage -= dt; if (this.rage <= 0) { this.exhaust = 15; g.emit({ t: 'exhaust', p: this.p.clone() }); } } else if (this.exhaust > 0) this.exhaust -= dt;
    this.stun = Math.max(0, this.stun - dt * 2);
    switch (this.st) {
      case 'think':
        if (!this.awake) { if (dist < 22 || this.hp < this.max) { this.awake = true; g.emit({ t: 'notice', p: this.p.clone() }); this.start('roar', g); } break; }
        this.yaw = turn(this.yaw, to, dt * .9);
        if (h.dead) break;
        if (!this.limped && this.hp < this.max * .16) { this.limped = true; this.rage = 0; this.set('limp'); g.emit({ t: 'limp', p: this.p.clone() }); break; }
        if (this.anger > this.max * .15 && this.rage <= 0 && this.exhaust <= 0) { this.anger = 0; this.rage = 65; g.emit({ t: 'rage', p: this.p.clone() }); this.start('roar', g); break; }
        if ((this.think -= dt) <= 0) this.choose(g, dist, ang); break;
      case 'walk': {
        this.yaw = turn(this.yaw, to, dt * (1.25 + .4 * +(this.rage > 0)) * this.spd); const tooNear = dist < 3.2; want = Math.abs(ang) > 1.2 ? .8 : tooNear ? -1.2 : dist > 13 ? 5.2 : 2.7; want *= this.spd;
        if ((this.t > .35 && Math.abs(ang) < .55 && dist < 7.5) || this.t > (this.rage > 0 ? 1.5 : 2.4)) { this.set('think'); this.think = 0; } break; }
      case 'atk': this.runAttack(dt, g, dist, to); break;
      case 'flinch': if (this.t > 1.05) { this.set('think'); this.think = .35; } break;
      case 'topple': if (this.t > this.toppleT) { this.set('think'); this.think = .9; } break;
      case 'limp': { const a = Math.atan2(NEST.x - this.p.x, NEST.z - this.p.z), d = Math.hypot(NEST.x - this.p.x, NEST.z - this.p.z); this.yaw = turn(this.yaw, a, dt * 1.2); want = 3.6; if (d < 3 || this.t > 26) { this.set('sleep'); g.emit({ t: 'sleep', p: this.p.clone() }); } break; }
      case 'sleep': this.hp = Math.min(this.max * .3, this.hp + this.max * .0035 * dt); if (this.t > 40) { this.set('think'); this.think = .3; } break;
      case 'dead': this.ending += dt; break;
    }
    this.speed = damp(this.speed, want, 5, dt); this.p.x += Math.sin(this.yaw) * this.speed * dt; this.p.z += Math.cos(this.yaw) * this.speed * dt;
    const o = collide(g.world, this.p, 1.7); if (o && this.st === 'atk' && this.atk!.special === 'dash' && this.t > 1.2 && this.t < 2.95 && o.kind !== 'gate') { this.crash(g, o); }
    this.p.y = height(this.p.x, this.p.z) + this.air; this.turnV = damp(this.turnV, wrap(this.yaw - y0) / dt, 6, dt); this.breath += dt * (this.exhaust > 0 ? 3.4 : this.rage > 0 ? 2.6 : 1.5);
    this.tailV += ((-this.turnV * .22 - this.tailLag) * 40 - this.tailV * 6) * dt; this.tailLag += this.tailV * dt; this.bellV += (-this.bellW * 260 - this.bellV * 5) * dt; this.bellW += this.bellV * dt;
    this.heat = damp(this.heat, this.rage > 0 ? 1 : 0, 2, dt); this.solve(dt, g);
  }
  crash(g: Game, o: { id: number; x: number; z: number; kind: string; alive: boolean }) {
    if (o.kind === 'pillar') { o.alive = false; g.emit({ t: 'pillar', id: o.id, p: new THREE.Vector3(o.x, height(o.x, o.z), o.z) }); this.damageRaw(Math.round(this.max * .035)); this.topple(7.5, g); }
    else { g.emit({ t: 'slam', p: new THREE.Vector3(o.x, height(o.x, o.z) + 1, o.z), k: 1.3 }); this.set('flinch'); }
  }
  damageRaw(n: number) { this.hp = Math.max(1, this.hp - n); this.anger += n; }
  choose(g: Game, dist: number, ang: number) {
    const A = Math.abs(ang), q = this.quest.rank; const opts: [string, number][] = [];
    for (const k in ATTACKS) { const a = ATTACKS[k]; let w = a.w; if (!w || dist < a.range[0] || dist > a.range[1] || A > a.ang) continue;
      if (k === 'spin' && A < 1.3) w *= .25; if (k === 'slamL' && ang < -.15) continue; if (k === 'slamR' && ang > .15) continue; if (k === 'sweepL' && ang < -.5) w *= .3;
      if (k === 'leap' && this.rage <= 0 && q < 2) w *= .35; if (k === 'charge' && this.exhaust > 0) w *= .3; if (k === 'bell') w *= this.parts.bellA.broken ? .5 : dist < 9 ? 1 : .6;
      if (a.name === (ATTACKS[this.last]?.name ?? '')) w *= .2; opts.push([k, w]); }
    let s = opts.reduce((a, b) => a + b[1], 0);
    if (!opts.length || g.rng.next() < (this.rage > 0 ? .08 : .2)) { this.set('walk'); return; }
    s *= g.rng.next(); let k = opts[0][0]; for (const [n, w] of opts) { k = n; if ((s -= w) <= 0) break; }
    if (k === 'bell' && this.rage > 0 && (this.hp < this.max * .55 || q > 1)) k = 'bell3';
    this.start(k, g);
  }
  runAttack(dt: number, g: Game, dist: number, to: number) {
    const a = this.atk!, t = this.t, pt = t - dt * this.spd;
    if (t < a.track) this.yaw = turn(this.yaw, to, dt * (a.trackRate ?? 1) * this.spd);
    for (const [s, e, d] of a.move ?? []) if (t > s && t < e) { const m = d / (e - s) * dt * this.spd; if (!(d > 0 && dist < 2.6)) { this.p.x += Math.sin(this.yaw) * m; this.p.z += Math.cos(this.yaw) * m; } }
    if (a.special === 'dash' && t > 1.15 && t < 3.2) { const v = 15.5 * clamp((t - 1.15) / .25) * clamp((3.2 - t) / .3) * this.spd; this.yaw = turn(this.yaw, to, dt * .22); this.p.x += Math.sin(this.yaw) * v * dt; this.p.z += Math.cos(this.yaw) * v * dt; if (dist < 1.8 && t < 2.7 && !this.dashHit) this.dashHit = true; if (Math.hypot(this.p.x, this.p.z) > 58 && t < 2.85) this.t = 2.9; }
    if (a.special === 'spin' && t > .95 && t < 1.65) this.yaw += Math.PI * 2 / .7 * dt * this.spd;
    if (a.special === 'leap') { if (pt < 1.08 && t >= 1.08) { const d = clamp(dist, 3, 15); this.leap.set(Math.sin(to) * d, 0, Math.cos(to) * d); g.emit({ t: 'step', p: this.p.clone(), k: 1.5 }); } const u = clamp((t - 1.08) / .82); if (u > 0 && u < 1) { this.p.x += this.leap.x * dt * this.spd / .82; this.p.z += this.leap.z * dt * this.spd / .82; } this.air = Math.sin(u * Math.PI) * 3.1; }
    if (a.name === 'roar' && pt < .85 && t >= .85) { g.emit({ t: 'roar', p: this.rig.pos('head') }); this.bellV += 6; if (dist < 15) g.hunter.deafen(g); }
    a.rings?.forEach((r, i) => { if (t >= r.t && !this.done.has(50 + i)) { this.done.add(50 + i); const p = r.from ? this.rig.pos(r.from) : this.p.clone(); p.y = height(p.x, p.z); let max = r.max; if (r.bell) { const br = (['bellA', 'bellBL', 'bellBR', 'bellC'] as PartId[]).filter(k => this.parts[k].broken).length; max *= 1 - br * .17; this.bellV += 9; g.emit({ t: 'bellring', p: this.rig.point('bellA', 0, 4.3, .3), k: 1 - br * .2 }); } else g.emit({ t: 'slam', p: p.clone(), k: a.name === 'leap' ? 1.6 : 1 }); g.rings.push({ p, r: .5, max, speed: r.speed ?? 15, dmg: r.dmg * this.dmgK, hit: false, bell: !!r.bell }); } });
    a.hits.forEach((hit, i) => { if (t < hit.a || t > hit.b || this.done.has(i)) return; const h = g.hunter; for (const [b, x, y, z, r] of hit.pts) { const q = this.rig.point(b, x, y, z), yy = clamp(q.y, h.p.y + .2, h.p.y + 1.6); if (Math.hypot(q.x - h.p.x, q.y - yy, q.z - h.p.z) < r + .32) { const res = h.hurt(hit.dmg * this.dmgK, q, hit.kb, !!hit.heavy, g); if (res !== 'miss') { this.done.add(i); if (res === 'parry') this.onParried(g); } break; } } });
    if (t >= a.dur - .25 * +(a.name !== 'hop')) {
      const chain = this.quest.rank > 1 && (this.rage > 0 || this.quest.rank > 2) && g.rng.next() < .45;
      if (chain && this.key === 'sweepL') return this.start('sweepR', g); if (chain && a.name === 'slam' && dist < 7) return this.start(wrap(to - this.yaw) > 0 ? 'slamL' : 'slamR', g); if (chain && a.name === 'hop') return this.start('leap', g);
      if (this.rage > 0 && a.name === 'hop' && dist > 8.5) return this.start('charge', g);
      this.air = 0; this.set('think'); this.think = (this.rage > 0 ? .2 : .65) + (this.exhaust > 0 ? 1.3 : 0) + g.rng.next() * .4;
    }
  }
  get dmgK() { return this.quest.dmg * (this.rage > 0 ? 1.18 : 1); }
  onParried(g: Game) { this.addStun(70, g); if (this.atk?.special !== 'dash' && this.st === 'atk') { this.set('flinch'); } }
  addStun(n: number, g: Game) { if (this.down) return; this.stun += n; if (this.stun > this.stunThr) { this.stun = 0; this.stunThr *= 1.35; this.topple(6.5, g); } }
  topple(s: number, g: Game) { if (this.st === 'dead') return; this.air = 0; this.toppleT = s; this.set('topple'); g.emit({ t: 'topple', p: this.p.clone() }); }
  hit(part: PartId, dmg: number, g: Game) {
    const s = this.parts[part], wasSleep = this.st === 'sleep'; this.hp -= dmg; this.anger += dmg; s.dealt += dmg; s.stag += dmg; if (part.startsWith('bell')) this.bellV += 7;
    if (this.hp <= 0) { this.hp = 0; this.air = 0; this.set('dead'); this.rage = 0; g.emit({ t: 'dead', p: this.p.clone() }); return; }
    let act = false; const P = PARTS[part];
    if (P.brk && !s.broken && s.dealt >= P.brk * Math.sqrt(this.quest.hp)) { s.broken = true; act = true; g.emit({ t: 'break', part, p: this.rig.pos(({ head: 'head', armL: 'handL', armR: 'handR', tail: 'tail5' } as Record<string, string>)[part] ?? part) }); if (part.startsWith('arm')) return this.topple(5.5, g); }
    if (part === 'head') this.addStun(dmg * .55, g); if (this.down) return;
    if (wasSleep) return this.topple(4, g);
    if (s.stag >= s.thr || act) { s.stag = 0; s.thr *= 1.18; if (this.st !== 'limp') { this.air = 0; this.set('flinch'); g.emit({ t: 'flinch', p: this.rig.pos('head') }); } }
  }
  hz(part: PartId) { const s = this.parts[part]; if (part.startsWith('bell') && this.pose.glow > .35) return 82; if (part === 'head' && s.broken) return 74; if (part === 'tail' && s.broken) return 58; return PARTS[part].hz + (this.down ? 8 : 0); }
  caps(): [PartId, THREE.Vector3, THREE.Vector3, number][] {
    const r = this.rig, P = (b: string, x: number, y: number, z: number) => r.point(b, x, y, z), o: [PartId, THREE.Vector3, THREE.Vector3, number][] = [
      ['head', P('head', 0, 2.55, 2.4), P('head', 0, 2.1, 3.2), .5], ['body', P('chest', 0, 2.45, .9), P('hips', 0, 2.2, -1.5), .92], ['tail', P('tail1', 0, 2.1, -2.3), P('tail3', 0, 2, -4.05), .4], ['tail', P('tail4', 0, 2, -4.05), P('tail5', 0, 1.95, -5.6), .42],
      ['bellA', P('bellA', 0, 3.6, .5), P('bellA', 0, 4.5, .2), .55], ['bellC', P('bellC', 0, 2.95, -1.3), P('bellC', 0, 3.45, -1.7), .4]];
    for (const [s, x] of [['L', 1], ['R', -1]] as const) o.push([('arm' + s) as PartId, P('arm' + s, .95 * x, 2.2, .8), P('fore' + s, 1.18 * x, 1.45, .5), .45], [('arm' + s) as PartId, P('fore' + s, 1.18 * x, 1.45, .5), P('hand' + s, 1.22 * x, .3, 1.3), .42], ['leg', P('thigh' + s, .7 * x, 2, -1.4), P('shin' + s, .86 * x, 1.3, -.98), .4], ['leg', P('shin' + s, .86 * x, 1.3, -.98), P('foot' + s, .83 * x, .25, -1.5), .3], [('bellB' + s) as PartId, P('bellB' + s, .7 * x, 3.2, .0), P('bellB' + s, 1.1 * x, 3.75, -.25), .42]);
    return o;
  }
  solve(dt: number, g?: Game) {
    const T = this.tgt, r = this.rig, b = r.map, gait = this.speed;
    if (this.st === 'atk') sample(this.atk!.clip, this.t, N, T); else if (this.st === 'flinch') sample(CLIPS.flinch, this.t, N, T);
    else if (this.st === 'topple' || this.st === 'dead') { sample(CLIPS.topple, Math.min(this.t, 1), N, T); const left = this.toppleT - this.t; if (this.st === 'topple') { if (left < .9) for (const k in T) T[k] *= clamp(left / .9); else { T.ly += Math.sin(this.t * 9) * .3; T.Ly += Math.cos(this.t * 8) * .25; T.np += Math.sin(this.t * 4) * .12; } } else { const k = clamp(this.t - 1); T.jaw = lerp(DOWN.jaw ?? 0, .35, k); T.ly -= k * .75; T.Ly -= k * .6; T.np += k * .25; } }
    else if (this.st === 'sleep') { Object.assign(T, N); T.y = -1.25; T.np = .42; T.hp = .1; T.lz = .7; T.rz = .7; T.lx = .3; T.rx = -.3; T.tp = -.04; T.ty = .16; T.y += Math.sin(this.breath * .6) * .05; }
    else { Object.assign(T, N); const s = Math.sin(this.breath); T.cp = s * .012; T.np = s * .03 + (this.exhaust > 0 ? .35 : 0); T.jaw = (this.exhaust > 0 ? .3 : .04) + s * .03; T.y = s * .02 - (this.exhaust > 0 ? .15 : 0); T.ty = Math.sin(this.breath * .45) * .06; if (this.st === 'limp') { T.np = .3; T.rol = Math.sin(this.t * 5) * .07; } T.tp = .03; if (g && !g.hunter.dead) { const a = wrap(Math.atan2(g.hunter.p.x - this.p.x, g.hunter.p.z - this.p.z) - this.yaw); if (this.awake) { T.ny += clamp(a, -.8, .8) * .5; T.hy += clamp(a, -.8, .8) * .35; } } }
    const w = this.bl * this.bl * (3 - 2 * this.bl); for (const k in N) this.pose[k] = lerp(this.from[k], T[k], w);
    const P = this.pose; r.root.position.copy(this.p); r.root.rotation.y = this.yaw;
    // footing: plant, then step diagonal pairs toward home
    if (dt) { const v = Math.max(Math.abs(gait), Math.abs(this.turnV) * 1.6, this.atk?.special === 'dash' && this.st === 'atk' && this.t > 1.15 && this.t < 3.2 ? 14 : 0), dur = clamp(.46 - v * .022, .15, .44), free = this.air > .1 || this.down;
      this.feet.forEach((f, i) => { if (free) { this.home(f, f.p); f.p.y += this.air; f.t = 1; f.air = 0; return; } const pair = (i === 0 || i === 3) ? [1, 2] : [0, 3];
        if (f.t < 1) { f.t = Math.min(1, f.t + dt / dur); this.home(f, f.to, clamp(gait * dur * .5 + (v > 10 ? 1.6 : 0), -.8, 1.8)); const e = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.from, f.to, e); f.air = Math.sin(f.t * Math.PI) * (.28 + v * .03); if (f.t >= 1) { f.air = 0; g?.emit({ t: 'step', p: f.p.clone(), k: clamp(.35 + v * .06, .35, 1) }); } }
        else { const h = this.home(f, f.to), d = Math.hypot(h.x - f.p.x, h.z - f.p.z); if (d > 3.2) f.p.copy(h); if (d > (v > 1 ? .42 : .3) && pair.every(q => this.feet[q].t >= 1 || this.feet[q].t > .8)) { f.t = 0; f.from.copy(f.p); } } }); }
    const bob = this.feet.reduce((s, f) => s + f.air, 0) * .06; b.hips.position.set(0, r.rest.hips.y + P.y + bob, r.rest.hips.z + P.z); b.hips.rotation.set(P.pit, P.yaw, P.rol, 'YXZ'); const lean = clamp(this.turnV * .12, -.18, .18);
    const cap = (n: string, x: number, y: number, z: number) => b[n].rotation.set(x, y, z, 'YXZ'); cap('spine', P.cp * .4, P.cy * .4 + lean * .5, P.cr * .4); cap('chest', P.cp * .6, P.cy * .6 + lean, P.cr * .6); cap('neck', P.np, P.ny + lean, P.hr * .3); cap('head', P.hp, P.hy, P.hr * .7); cap('jaw', P.jaw, 0, 0);
    for (let i = 1; i <= 5; i++) cap('tail' + i, P.tp * (i === 1 ? .7 : 1) + (i > 3 ? P.te : 0) + Math.sin(this.breath * .8 - i * .7) * .02, P.ty + this.tailLag * (.5 + i * .2) + Math.sin(this.breath * .5 - i * .6) * .035, 0);
    for (const [n, k] of [['bellA', 1], ['bellBL', -.8], ['bellBR', .9], ['bellC', 1.1]] as const) cap(n, this.bellW * .1 * k, 0, this.bellW * .05 * k);
    r.root.updateMatrixWorld(true);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw), ov = new THREE.Vector3(), hb = new THREE.Vector3(s, 0, c), hf = hb.clone().negate();
    this.feet.forEach((f, i) => { const [kx, ky, kz] = f.k, L = i % 2 === 0 ? 'L' : 'R', ox = P[kx], oz = P[kz]; ov.copy(f.p); ov.x += ox * c + oz * s; ov.z += -ox * s + oz * c; ov.y += P[ky] + f.air + (i < 2 ? .42 : .5); const fq = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), clamp(f.air * 1.2 + P[ky] * .28, 0, .7))); if (this.down) { b[i < 2 ? 'chest' : 'hips'].getWorldQuaternion(fq); }
      if (i < 2) ik2(r, 'arm' + L, 'fore' + L, f.n, ov, HF, hf, fq); else ik2(r, 'thigh' + L, 'shin' + L, f.n, ov, HB, hb, fq); });
    this.glow = Math.max(P.glow, this.heat * (.45 + .2 * Math.sin(this.breath * 3)));
  }
}

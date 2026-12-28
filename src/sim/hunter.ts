import * as THREE from 'three';
import { Rig, ik2 } from '../core/rig.ts';
import { sample, clamp, damp, turn, wrap, lerp } from '../core/clip.ts';
import type { Clip, Pose } from '../core/clip.ts';
import { HUNTER_BONES } from '../sculpt/hunter.ts';
import { height, collide } from './world.ts';
import { ARMORS, WEAPONS, bounces, damage, tuneTier } from './data.ts';
import type { PartId } from './data.ts';
import type { Game } from './game.ts';

export type Act = 'light' | 'heavy' | 'parry' | 'roll' | 'special' | 'heal' | 'tune' | 'use';
export type Input = { x: number; z: number; sprint: boolean; heavyHeld: boolean; press: Set<Act> };
export const noInput = (): Input => ({ x: 0, z: 0, sprint: false, heavyHeld: false, press: new Set() });
// g*: grip position, bp/by/br: blade pitch(0=up, + forward)/yaw/roll, l*,r*: foot offsets, lh: free left hand toward mouth
const N: Pose = { hy: 0, hz: 0, pit: 0, rol: 0, yaw: 0, cp: 0, cy: 0, cr: 0, hp: 0, hdy: 0, gx: -.2, gy: 1.08, gz: .3, bp: .55, by: .5, br: .2, lx: 0, ly: 0, lz: .1, rx: 0, ry: 0, rz: -.1, lh: 0, glow: 0 };
const CARRY: Pose = { gx: -.24, gy: 1.2, gz: .17, bp: -1.05, by: .15, br: 0 };
export type Swing = { dur: number; from: number; a: number; b: number; mv: number; next: number; roll: number; clip: Clip; move: [number, number, number][]; stop: number; armor?: boolean; extra?: [number, number, number][] };
const over: Pose = { hy: -.06, hz: -.08, pit: -.12, cp: -.22, cy: -.25, gx: -.1, gy: 1.62, gz: -.02, bp: -2.0, by: 0, br: 0, lz: .38, rz: -.3 };
const down: Pose = { hy: -.2, hz: .16, pit: .2, cp: .42, cy: .15, gx: 0, gy: .82, gz: .52, bp: 1.86, by: 0, br: 0, lz: .55, rz: -.5, hp: -.35 };
export const SWINGS: Record<string, Swing> = {
  chop: { dur: 1.12, from: 0, a: .34, b: .52, mv: 44, next: .62, roll: .66, stop: .055, move: [[.2, .46, 1.2]], clip: [[0, N], [.28, over, 'out'], [.34, over], [.47, down, 'in'], [.7, { ...down, gy: .84, bp: 1.8 }], [1.12, {}]] },
  sweep: { dur: 1.1, from: 0, a: .3, b: .5, mv: 38, next: .6, roll: .64, stop: .05, move: [[.18, .45, .9]], clip: [[0, down], [.26, { hy: -.16, cy: 1.0, cp: .1, gx: .2, gy: 1.12, gz: .2, bp: 1.5, by: 2.3, br: -1.57, lz: .3, rz: -.3, yaw: .3 }, 'out'], [.48, { hy: -.16, cy: -.85, cp: .14, gx: -.22, gy: 1.1, gz: .3, bp: 1.5, by: -1.9, br: -1.57, lz: -.15, rz: .35, yaw: -.3 }, 'in'], [.68, { hy: -.12, cy: -.8, cp: .12, gx: -.24, gy: 1.12, gz: .26, bp: 1.45, by: -2.1, br: -1.57, lz: -.15, rz: .35, yaw: -.3 }], [1.1, {}]] },
  rise: { dur: 1.32, from: 0, a: .38, b: .58, mv: 58, next: .8, roll: .78, stop: .075, move: [[.26, .52, 1.1]], clip: [[0, { cy: -.8, gx: -.24, gy: 1.1, gz: .2, bp: 1.45, by: -2.1, br: -1.57 }], [.32, { hy: -.3, cy: -.7, cp: .3, gx: -.26, gy: .82, gz: -.02, bp: 2.4, by: -2.5, br: 3.14, lz: .4, rz: -.35 }, 'out'], [.56, { hy: .04, cy: .45, cp: -.3, gx: .1, gy: 1.62, gz: .3, bp: -.35, by: -.25, br: 3.14, lz: .3, rz: -.4 }, 'in'], [.82, { hy: .02, cy: .5, cp: -.28, gx: .1, gy: 1.64, gz: .26, bp: -.6, by: -.25, br: 3.14, lz: .3, rz: -.4 }], [1.32, {}]] },
  release: { dur: 1.55, from: 0, a: .1, b: .3, mv: 60, next: .95, roll: .95, stop: .11, armor: true, move: [[.02, .24, 1.7]], clip: [[0, over], [.04, { ...over, gy: 1.7 }], [.21, { ...down, hy: -.3, gy: .74, gz: .62, bp: 1.95 }, 'in'], [.9, { ...down, hy: -.28, gy: .76, bp: 1.9 }], [1.55, {}]] },
  special: { dur: 2.9, from: 0, a: .5, b: .66, mv: 45, next: 2.4, roll: 2.4, stop: .08, armor: true, extra: [[1.02, 1.1, 45], [1.62, 1.74, 190]], move: [[.3, .62, 3.2]], clip: [[0, {}], [.42, { hy: -.24, hz: -.15, cy: -.7, cp: .1, gx: -.26, gy: 1.1, gz: -.12, bp: 1.45, by: 0, br: 0, lz: .5, rz: -.45, glow: .8 }, 'out'], [.6, { hy: -.2, hz: .2, cy: .35, cp: .25, gx: -.05, gy: 1.12, gz: .66, bp: 1.5, by: 0, br: 0, lz: .7, rz: -.6, glow: 1.4 }, 'in'], [1.0, { hy: -.24, hz: .16, cy: .3, cp: .25, gx: -.05, gy: 1.1, gz: .6, bp: 1.5, lz: .7, rz: -.6, glow: 2 }], [1.4, { ...over, glow: 2.6 }, 'out'], [1.54, { ...over, glow: 3 }], [1.68, { ...down, hy: -.34, glow: 3 }, 'in'], [2.3, { ...down, hy: -.3, glow: .8 }], [2.9, {}]] },
  counter: { dur: 1.25, from: 0, a: .14, b: .32, mv: 88, next: .72, roll: .7, stop: .1, armor: true, move: [[.04, .28, 1.6]], clip: [[0, { gx: 0, gy: 1.3, gz: .4, bp: .1, by: 1.2, br: 0 }], [.12, { cy: 1.0, gx: .2, gy: 1.3, gz: .2, bp: 1.2, by: 2.3, br: -1.57, yaw: .3, glow: 1.5 }, 'out'], [.3, { hy: -.2, cy: -.9, cp: .2, gx: -.2, gy: 1.0, gz: .35, bp: 1.7, by: -1.9, br: -1.57, yaw: -.3, lz: .5, rz: -.4, glow: 1.5 }, 'in'], [.6, { hy: -.18, cy: -.85, cp: .2, gx: -.22, gy: 1.0, gz: .3, bp: 1.65, by: -2, br: -1.57, lz: .5, rz: -.4 }], [1.25, {}]] },
};
const ACTS: Record<string, { dur: number; clip: Clip }> = {
  parry: { dur: .72, clip: [[0, N], [.07, { hy: -.16, gx: 0, gy: 1.28, gz: .42, bp: .1, by: 1.4, br: 0, cp: .08, lz: .3, rz: -.35, glow: .8 }, 'out'], [.4, { hy: -.18, gx: 0, gy: 1.28, gz: .4, bp: .1, by: 1.4, br: 0, cp: .1, lz: .3, rz: -.35, glow: .3 }], [.72, {}]] },
  heal: { dur: 1.75, clip: [[0, N], [.35, { ...CARRY, bp: 2.5, gx: -.36, gy: .8, gz: .05, lh: 1, cp: -.05 }], [.6, { bp: 2.5, gx: -.36, gy: .8, gz: .05, lh: 1, cp: -.18, hp: -.4 }], [1.3, { bp: 2.5, gx: -.36, gy: .8, gz: .05, lh: 1, cp: -.2, hp: -.45 }], [1.75, {}]] },
  tune: { dur: 2.0, clip: [[0, N], [.4, { hy: -.3, cp: .25, gx: -.05, gy: 1.05, gz: .4, bp: -.3, by: 0, lz: .35, rz: -.35 }, 'out'], [.58, { hy: -.36, cp: .32, gx: -.05, gy: .74, gz: .45, bp: .25, by: 0, lz: .35, rz: -.35 }, 'in'], [1.6, { hy: -.32, cp: .2, gx: -.05, gy: 1.15, gz: .36, bp: 0, by: 1.57, lz: .35, rz: -.35, hp: .2, glow: 2 }, 'out'], [2, {}]] },
  use: { dur: 1.3, clip: [[0, N], [.35, { hy: -.42, cp: .6, gx: -.3, gy: .7, gz: .1, bp: 2.3, lz: .3, rz: -.3 }], [.95, { hy: -.44, cp: .65, gx: -.3, gy: .7, gz: .1, bp: 2.3, lz: .3, rz: -.3 }], [1.3, {}]] },
  carve: { dur: 2.2, clip: [[0, N], [.4, { hy: -.44, cp: .62, gx: -.05, gy: .8, gz: .4, bp: 1.9, lz: .3, rz: -.35 }], [.8, { hy: -.5, cp: .75, gx: .05, gy: .62, gz: .5, bp: 2.2, lz: .3, rz: -.35 }], [1.2, { hy: -.44, cp: .62, gx: -.05, gy: .8, gz: .4, bp: 1.9, lz: .3, rz: -.35 }], [1.6, { hy: -.5, cp: .75, gx: .05, gy: .62, gz: .5, bp: 2.2, lz: .3, rz: -.35 }], [2.2, {}]] },
  hurt: { dur: .75, clip: [[0, N], [.1, { cp: -.4, hp: -.3, hz: -.2, gx: -.3, gy: 1.2, gz: .2, bp: -.3, lz: .3, rz: -.4 }, 'out'], [.75, {}]] },
  deaf: { dur: 1.7, clip: [[0, N], [.15, { hy: -.3, cp: .5, hp: .4, gx: -.2, gy: .8, gz: .3, bp: 1.9, lh: .9, lz: .3, rz: -.3 }, 'out'], [1.3, { hy: -.32, cp: .55, hp: .4, gx: -.2, gy: .8, gz: .3, bp: 1.9, lh: .9, lz: .3, rz: -.3 }], [1.7, {}]] },
  bounce: { dur: .85, clip: [[0, down], [.12, { cp: -.3, gx: -.15, gy: 1.5, gz: .1, bp: -1.2, lz: .4, rz: -.4 }, 'out'], [.85, {}]] },
};
export const CHARGE_T = [.55, 1.15, 1.8], CHARGE_MV = [48, 72, 105, 150], SWEET = .24, ROLL_T = .72;
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);

export class Hunter {
  rig = new Rig(HUNTER_BONES); weapon = new THREE.Group(); p = new THREE.Vector3(0, 0, 40); v = new THREE.Vector3(); yaw = Math.PI; hp = 150; maxHp = 150; red = 150; stam: number; maxStam: number; gauge = 0; tune: number; maxTune: number;
  st: 'move' | 'swing' | 'charge' | 'roll' | 'act' | 'down' | 'dead' = 'move'; t = 0; key = ''; sw: Swing | null = null; mvMul = 1; sweet = false; lvl = 0; buf: Act | null = null; bufT = 0; combo = 0; hitDone = new Set<number>(); healed = false; potions = 5; inv = 0; parryOk = false; gathered = false;
  pose: Pose = { ...N }; tgt: Pose = { ...N }; from: Pose = { ...N }; bl = 1; phase = 0; rollDir = 0; lockTo = 0; regenLock = 0; atk: number; aff: number; reso: number; armor: typeof ARMORS[number]; tip = new THREE.Vector3(); base = new THREE.Vector3(); ptip = new THREE.Vector3(); pbase = new THREE.Vector3(); idleT = 0; lastStep = 0; spinIn = 0;
  constructor(w = 0, a = 0) { const W = WEAPONS[w]; this.armor = ARMORS[a]; this.atk = W.atk; this.aff = W.aff; this.reso = W.reso; this.maxTune = this.tune = W.tune; this.maxStam = this.stam = 100 + this.armor.stam; this.p.y = height(this.p.x, this.p.z); this.solve(0, 0); }
  get dead() { return this.st === 'dead'; }
  get tn() { return this.tune / this.maxTune; }
  get iframes() { return this.inv > 0 || (this.st === 'roll' && this.t > .03 && this.t < .03 + .26 + this.armor.iframe); }
  get parrying() { return this.st === 'act' && this.key === 'parry' && this.t < .24; }
  set(st: Hunter['st'], key = '') { this.st = st; this.key = key; this.t = 0; this.from = { ...this.pose }; this.bl = 0; this.hitDone.clear(); this.gathered = false; this.healed = false; }
  swing(k: string, g: Game) { this.sw = SWINGS[k]; this.set('swing', k); this.mvMul = 1; this.sweet = false; g.emit({ t: 'swing', p: this.p.clone(), k: this.sw.mv / 60 }); }
  aimYaw(i: Input, g: Game) { return Math.hypot(i.x, i.z) > .2 ? Math.atan2(i.x, i.z) : g.lock ? Math.atan2(g.beast.p.x - this.p.x, g.beast.p.z - this.p.z) : this.yaw; }

  update(dt: number, i: Input, g: Game) {
    this.t += dt; this.bl = Math.min(1, this.bl + dt / .1); this.inv = Math.max(0, this.inv - dt); this.regenLock -= dt; this.red = Math.max(this.hp, Math.min(this.red, this.maxHp)); if (this.hp < this.red && !this.dead) this.hp = Math.min(this.red, this.hp + dt * 1.6);
    for (const a of i.press) { this.buf = a; this.bufT = .28; } if ((this.bufT -= dt) < 0) this.buf = null;
    let sp = 0; const mag = Math.min(1, Math.hypot(i.x, i.z)), dir = Math.atan2(i.x, i.z); let sprinting = false;
    const free = this.st === 'move' || (this.st === 'swing' && this.t > this.sw!.next) || (this.st === 'act' && this.key === 'parry' && this.t > .5);
    const rollable = free || (this.st === 'swing' && this.t > this.sw!.roll) || (this.st === 'charge' && this.t > .1) || (this.st === 'act' && this.key === 'heal' && !this.healed && this.t < .5) || (this.st === 'roll' && this.t > .52);
    if (this.buf === 'roll' && rollable && this.stam > 8) { this.buf = null; this.stam -= 24; this.regenLock = .45; this.rollDir = mag > .2 ? dir : this.yaw + (this.st === 'move' ? 0 : Math.PI); this.set('roll'); this.yaw = this.rollDir; g.emit({ t: 'roll', p: this.p.clone() }); }
    else if (free && this.buf && this.buf !== 'roll') {
      const b = this.buf; this.buf = null; if (b !== 'heal' && b !== 'use') this.yaw = this.aimYaw(i, g);
      if (b === 'light') { this.combo = this.st === 'swing' && this.key !== 'release' && this.key !== 'special' ? (this.combo + 1) % 3 : 0; this.swing(this.key === 'parry' && this.parryOk ? 'counter' : ['chop', 'sweep', 'rise'][this.combo], g); if (this.key === 'counter') this.combo = 0; }
      else if (b === 'heavy') { this.lvl = 0; this.set('charge'); }
      else if (b === 'parry') { this.parryOk = false; this.set('act', 'parry'); g.emit({ t: 'guard', p: this.p.clone() }); }
      else if (b === 'special' && this.gauge >= 100) { this.gauge = 0; this.swing('special', g); g.emit({ t: 'special', p: this.p.clone() }); }
      else if (b === 'heal' && this.potions > 0 && this.hp < this.maxHp) this.set('act', 'heal'); else if (b === 'tune' && this.tn < .99) this.set('act', 'tune');
      else if (b === 'use') { const n = g.usable(); if (n) this.set('act', n === 'carve' ? 'carve' : 'use'); }
    }
    switch (this.st) {
      case 'move': sprinting = i.sprint && mag > .3 && this.stam > 1; sp = mag * (sprinting ? 7.2 : 4.9); if (mag > .1) this.yaw = turn(this.yaw, dir, dt * 11); if (sprinting) { this.stam -= 13 * dt; this.regenLock = .2; } break;
      case 'swing': { const s = this.sw!; if (this.t < s.a) this.yaw = turn(this.yaw, this.aimYaw(i, g), dt * 2.2); for (const [a, b, d] of s.move) if (this.t > a && this.t < b) sp = d / (b - a); if (this.t > s.dur || (this.t > s.next && mag > .3 && !this.buf)) this.set('move'); break; }
      case 'charge': { this.yaw = turn(this.yaw, this.aimYaw(i, g), dt * 2.4); this.stam -= 5 * dt; this.regenLock = .3; const L = this.t > CHARGE_T[2] ? 3 : this.t > CHARGE_T[1] ? 2 : this.t > CHARGE_T[0] ? 1 : 0; if (L > this.lvl) { this.lvl = L; g.emit({ t: 'charge', p: this.p.clone(), k: L }); }
        const over = this.t > 3.1; if ((!i.heavyHeld && this.t > .22) || over || this.stam <= 0) { const T = this.t, sweet = L === 3 && T < CHARGE_T[2] + SWEET, l = over ? 2 : L; this.swing('release', g); this.mvMul = CHARGE_MV[l] / 60 * (sweet ? 1.25 : 1); this.sweet = sweet; this.lvl = l; if (sweet) g.emit({ t: 'sweet', p: this.p.clone() }); } break; }
      case 'roll': { const u = this.t / ROLL_T; this.yaw = this.rollDir; sp = 8.2 * (u < .62 ? 1 : (1 - u) / .38); if (this.t > ROLL_T) this.set('move'); break; }
      case 'act': { const a = ACTS[this.key]; if (this.key === 'heal') { sp = mag * 1.5; if (mag > .1) this.yaw = turn(this.yaw, dir, dt * 5); if (this.t > 1.05 && !this.healed) { this.healed = true; this.potions--; this.hp = Math.min(this.maxHp, this.hp + 65); this.red = Math.max(this.red, this.hp); g.emit({ t: 'heal', p: this.p.clone() }); } }
        if (this.key === 'tune' && this.t > .58 && !this.healed) { this.healed = true; this.tune = this.maxTune; g.emit({ t: 'tune', p: this.p.clone() }); } if ((this.key === 'use' || this.key === 'carve') && this.t > a.dur * .7 && !this.gathered) { this.gathered = true; g.gather(); } if (this.t > a.dur) this.set('move'); break; }
      case 'down': if (this.t > 1.35) { this.inv = .5; this.set('move'); } break;
    }
    if (this.regenLock <= 0) this.stam = Math.min(this.maxStam, this.stam + 30 * dt); this.stam = Math.max(0, this.stam);
    const k = this.st === 'move' ? 14 : 30, tx = Math.sin(this.yaw) * sp, tz = Math.cos(this.yaw) * sp;
    if (this.st === 'down' || (this.st === 'act' && (this.key === 'hurt' || this.key === 'parry')) || this.dead) { const f = Math.exp(-3.4 * dt); this.v.x *= f; this.v.z *= f; } else if (this.st === 'act' && this.key === 'heal') { this.v.x = i.x * 1.5; this.v.z = i.z * 1.5; } else { this.v.x = damp(this.v.x, tx, k, dt); this.v.z = damp(this.v.z, tz, k, dt); }
    this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; collide(g.world, this.p, .35); if (!(this.st === 'roll' || g.beast.st === 'dead' && false)) this.pushOut(g); this.p.y = height(this.p.x, this.p.z);
    const pace = Math.hypot(this.v.x, this.v.z), ps = Math.floor(this.phase / Math.PI); this.phase += pace * dt * (sprinting ? 1.75 : 2.15); if (pace > 1 && this.st === 'move' && Math.floor(this.phase / Math.PI) !== ps) g.emit({ t: 'foot', p: this.p.clone(), k: sprinting ? 1 : .6 });
    this.idleT += dt; this.pbase.copy(this.base); this.ptip.copy(this.tip); this.solve(dt, pace, sprinting); if (this.st === 'swing') this.strike(g);
  }
  pushOut(g: Game) { for (const [part, a, b, r] of g.beast.caps()) { if (part.startsWith('bell')) continue; for (const u of [0, .5, 1]) { const x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u), z = lerp(a.z, b.z, u); if (y - r > this.p.y + 1.6) continue; const dx = this.p.x - x, dz = this.p.z - z, d = Math.hypot(dx, dz), m = r * .8 + .25; if (d < m && d > .001) { this.p.x += dx / d * (m - d) * .5; this.p.z += dz / d * (m - d) * .5; } } } }
  strike(g: Game) {
    const s = this.sw!, wins: [number, number, number][] = [[s.a, s.b, s.mv], ...(s.extra ?? [])];
    wins.forEach(([a, b, mv], wi) => { if (this.t < a || this.t > b || this.hitDone.has(wi) || g.beast.st === 'dead') return;
      let best: [PartId, number, THREE.Vector3] | null = null; const q = new THREE.Vector3(), tmp = new THREE.Vector3(), seg = new THREE.Line3(), o = new THREE.Vector3();
      for (const [part, ca, cb, r] of g.beast.caps()) { seg.set(ca, cb); for (let k = 0; k <= 2; k++) for (let j = 0; j <= 4; j++) { q.copy(this.pbase).lerp(this.base, k / 2); tmp.copy(this.ptip).lerp(this.tip, k / 2); q.lerp(tmp, j / 4); seg.closestPointToPoint(q, true, o); const d = o.distanceTo(q) - r - .16; if (d < 0) { const sc = d * .4 - g.beast.hz(part) * .004; if (!best || sc < best[1]) best = [part, sc, q.clone()]; } } }
      if (!best) return; this.hitDone.add(wi); const [part, , pt] = best, hz = g.beast.hz(part), crit = g.rng.next() * 100 < this.aff + (this.sweet ? 100 : 0), m = mv * this.mvMul, dmg = damage(this.atk, m, hz, this.tn, crit), heavy = m >= 85; if (bounces(hz, this.tn) && !heavy) { g.emit({ t: 'clang', p: pt, k: 1 }); this.set('act', 'bounce'); }
      this.tune = Math.max(0, this.tune - (hz < 40 ? 2.4 : 1.4)); this.gauge = Math.min(100, this.gauge + (this.key === 'special' ? 0 : (m * .055 + (this.sweet ? 12 : 0)) * this.reso)); g.stats.dealt += dmg; g.stats.hits++; g.stop = Math.max(g.stop, s.stop * (heavy ? 1.35 : 1)); g.emit({ t: 'hit', p: pt, dmg, crit, part, k: clamp(m / 100, .3, 2), good: hz >= 55, sweet: this.sweet }); g.beast.hit(part, dmg, g); });
  }
  hurt(raw: number, src: THREE.Vector3, kb: number, heavy: boolean, g: Game): 'miss' | 'parry' | 'hit' {
    if (this.dead || this.st === 'down') return 'miss'; if (this.iframes) { if (this.st === 'roll' && this.spinIn < g.time - .5) { this.spinIn = g.time; this.gauge = Math.min(100, this.gauge + 8 * this.reso); g.emit({ t: 'evade', p: this.p.clone() }); } return 'miss'; }
    if (this.parrying) { this.parryOk = true; this.inv = .55; this.t = .5; this.gauge = Math.min(100, this.gauge + 28 * this.reso); g.stats.parry++; g.slow = .35; g.stop = .1; g.emit({ t: 'parry', p: this.p.clone().setY(this.p.y + 1.2) }); this.v.set(this.p.x - src.x, 0, this.p.z - src.z).setY(0).normalize().multiplyScalar(4); return 'parry'; }
    const guard = this.st === 'act' && this.key === 'parry', arm = this.st === 'swing' && this.sw!.armor && this.t < this.sw!.b + .3; let d = Math.round(raw * (1 - this.armor.def / 100) * (guard ? .45 : arm ? .75 : 1)); if (d >= this.hp && this.hp > this.maxHp * .6) d = Math.ceil(this.hp) - 1;
    this.hp -= d; this.red = Math.max(this.hp, Math.min(this.red, this.hp + d * .35)); g.stats.taken += d; g.stop = Math.max(g.stop, .07); g.emit({ t: 'hurt', p: this.p.clone().setY(this.p.y + 1), dmg: d, k: clamp(d / 35, .3, 1.5) });
    const a = Math.atan2(this.p.x - src.x, this.p.z - src.z); if (this.hp <= 0) { this.hp = 0; this.v.set(Math.sin(a) * kb, 0, Math.cos(a) * kb); this.yaw = a + Math.PI; this.set('dead'); g.onFall(); return 'hit'; }
    if (arm) return 'hit'; this.v.set(Math.sin(a) * kb, 0, Math.cos(a) * kb); if (guard) return 'hit'; this.yaw = a + Math.PI; if (heavy) this.set('down'); else { this.inv = .5; this.set('act', 'hurt'); } return 'hit';
  }
  deafen(g: Game) { if (this.iframes || this.dead || this.st === 'down' || (this.st === 'swing' && this.sw!.armor)) return; if (this.st === 'act' && this.key === 'parry') { this.parryOk = true; this.inv = .6; this.gauge = Math.min(100, this.gauge + 35); g.emit({ t: 'parry', p: this.p.clone().setY(this.p.y + 1.2) }); return; } this.set('act', 'deaf'); }

  solve(dt: number, pace: number, sprint = false) {
    const T = this.tgt, b = this.rig.map, R = this.rig.rest; Object.assign(T, N); let run = 0;
    if (this.st === 'swing') sample(this.sw!.clip, this.t, N, T); else if (this.st === 'act') sample(ACTS[this.key].clip, this.t, N, T);
    else if (this.st === 'charge') { const k = clamp(this.t / .3), s = Math.sin(this.t * 38) * .006 * this.lvl; for (const x in over) T[x] = lerp(N[x], over[x], k * k * (3 - 2 * k)); T.cy -= .18 * k; T.hy -= .08 * k; T.gx += s; T.gy += s; T.glow = this.lvl * .7 + (this.t > CHARGE_T[2] && this.t < CHARGE_T[2] + SWEET ? 2 : 0); }
    else if (this.st === 'roll') { const u = clamp(this.t / (ROLL_T * .78)), c = Math.sin(u * Math.PI); Object.assign(T, { hy: -.52 * c, cp: .9 * c, hp: .5 * c, gx: -.3, gy: lerp(1.1, .85, c), gz: .3, bp: 1.2, by: 1.3 }); for (const s of ['l', 'r']) { T[s + 'y'] = .32 * c; T[s + 'z'] = .22 * c; } }
    else if (this.st === 'down' || this.st === 'dead') { const u = clamp(this.t / .32), e = this.st === 'dead' ? 0 : clamp((this.t - .85) / .5); const k = u * (1 - e); Object.assign(T, { hy: -.8 * k, pit: -1.35 * k, cp: .1, gx: -.5, gy: .95, gz: .1, bp: 1.4, by: -.6, ly: .1 * k, ry: .16 * k, lz: .75 * k, rz: .6 * k }); }
    else { run = clamp(pace / 4); const s = Math.sin(this.phase), br = Math.sin(this.idleT * 1.8) * .012; for (const k in CARRY) T[k] = lerp(N[k], CARRY[k], run); T.gy += br + Math.abs(s) * .03 * run; T.cp = .06 + run * (sprint ? .34 : .16) + br; T.cy = Math.sin(this.phase) * .14 * run; T.hy = -.04 - Math.abs(Math.cos(this.phase)) * .05 * run; T.yaw = -Math.sin(this.phase) * .12 * run; T.hp = -run * .14; }
    const w = this.bl * this.bl * (3 - 2 * this.bl); for (const k in N) this.pose[k] = lerp(this.from[k], T[k], w); const P = this.pose;
    this.rig.root.position.copy(this.p); this.rig.root.rotation.y = this.yaw; b.hips.position.set(0, R.hips.y + P.hy, P.hz); const flip = this.st === 'roll' ? clamp(this.t / (ROLL_T * .78)) ** .85 * Math.PI * 2 : 0; b.hips.rotation.set(P.pit + flip, P.yaw, P.rol, 'YXZ');
    b.spine.rotation.set(P.cp * .45, P.cy * .45, P.cr * .4, 'YXZ'); b.chest.rotation.set(P.cp * .55, P.cy * .55, P.cr * .6, 'YXZ'); b.neck.rotation.set(-P.cp * .3, -P.cy * .45, 0); b.head.rotation.set(P.hp - P.cp * .25, P.hdy - P.cy * .35, 0, 'YXZ'); this.rig.root.updateMatrixWorld(true);
    const q = new THREE.Quaternion().setFromAxisAngle(Y, this.yaw), F = new THREE.Vector3(0, 0, 1).applyQuaternion(q), v = new THREE.Vector3(), tumbling = this.st === 'roll' || this.st === 'down' || this.st === 'dead', hq = b.hips.getWorldQuaternion(new THREE.Quaternion());
    // legs
    for (const [s, x, ph] of [['L', 1, 0], ['R', -1, Math.PI]] as const) { const l = s.toLowerCase(), a = this.phase + ph, st = run * (sprint ? .46 : .36); let toe = 0; v.set(.12 * x + P[l + 'x'], .09 + P[l + 'y'], P[l + 'z'] * (1 - run) + Math.cos(a) * st - .03);
      if (run > .02) { const lift = Math.max(0, -Math.sin(a)); v.y += lift * (sprint ? .34 : .22) * run; toe = lift * .9 * run; } const fq = new THREE.Quaternion(); if (tumbling) { v.y -= R.hips.y; if (this.st === 'roll') { v.y += .15; } v.applyQuaternion(hq); v.add(this.rig.pos('hips')); v.y = Math.max(v.y, this.p.y + .07); fq.copy(hq); } else { v.applyQuaternion(q).add(this.p); v.y += height(v.x, v.z) - this.p.y; fq.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X, toe)); }
      ik2(this.rig, 'thigh' + s, 'shin' + s, 'foot' + s, v, new THREE.Vector3(0, 0, 1), tumbling ? new THREE.Vector3(0, 0, 1).applyQuaternion(hq) : F, fq); }
    // blade is authored in body space, hands follow it
    const body = tumbling ? hq : q, wq = body.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(P.bp, P.by, 0, 'YXZ'))).multiply(new THREE.Quaternion().setFromAxisAngle(Y, P.br)); this.weapon.quaternion.copy(wq);
    v.set(P.gx, P.gy + (tumbling ? -R.hips.y : P.hy * .35), P.gz + (tumbling ? 0 : P.hz)).applyQuaternion(body).add(tumbling ? this.rig.pos('hips') : this.p); if (this.st === 'down' || this.dead) v.y = Math.max(v.y, this.p.y + .1); this.weapon.position.copy(v); this.weapon.updateMatrixWorld(true);
    const hand = (s: 'L' | 'R', y: number) => { const t = new THREE.Vector3(0, y, 0).applyMatrix4(this.weapon.matrixWorld), x = s === 'L' ? 1 : -1; let hqx = wq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, x * -1.2))); if (s === 'L') { const free = Math.max(P.lh, run * .92 * +(this.st === 'move')); if (free > .01) { const m = P.lh > run * .9 ? new THREE.Vector3(.07, 1.6 + P.hy, .17 + P.cp * .4) : new THREE.Vector3(.33, .98 + Math.max(0, Math.cos(this.phase)) * .12, -Math.cos(this.phase) * -.3 + .05); m.applyQuaternion(q).add(this.p); t.lerp(m, free); hqx.slerp(q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, -1.2)), free); } }
      ik2(this.rig, 'arm' + s, 'fore' + s, 'hand' + s, t, new THREE.Vector3(0, 0, -1), new THREE.Vector3(x * .75, -.55, -.7).applyQuaternion(body).normalize(), hqx); };
    hand('R', .12); hand('L', -.17); this.base.set(0, .4, .03).applyMatrix4(this.weapon.matrixWorld); this.tip.set(0, 1.88, .1).applyMatrix4(this.weapon.matrixWorld);
  }
  get tier() { return tuneTier(this.tn); }
}

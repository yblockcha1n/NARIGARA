import * as THREE from 'three';
import { Rng, clamp } from '../core/clip.ts';
import { Beast } from './beast.ts';
import { Hunter } from './hunter.ts';
import type { Input } from './hunter.ts';
import { makeWorld } from './world.ts';
import { PARTS, QUESTS } from './data.ts';
import type { Mats, PartId } from './data.ts';
export type Ev = { t: string; p?: THREE.Vector3; k?: number | string; dmg?: number; crit?: boolean; part?: PartId; good?: boolean; sweet?: boolean; id?: number; mat?: string; n?: number };
export type RingWave = { p: THREE.Vector3; r: number; max: number; speed: number; dmg: number; hit: boolean; bell: boolean };
export class Game {
  world = makeWorld(); beast: Beast; hunter: Hunter; rng: Rng; events: Ev[] = []; rings: RingWave[] = []; time = 0; lock = false; stop = 0; slow = 0; falls = 0; fallT = 0; over: '' | 'win' | 'lose' | 'time' = ''; endT = 0; loot: Mats = {}; carves = 4; clearTime = 0;
  stats = { dealt: 0, hits: 0, taken: 0, parry: 0 }; quest: typeof QUESTS[number];
  constructor(qi = 0, w = 0, a = 0, seed = 1) { this.quest = QUESTS[qi]; this.rng = new Rng(seed); this.beast = new Beast(this.quest); this.hunter = new Hunter(w, a); }
  emit(e: Ev) { this.events.push(e); }
  add(mat: string, n = 1) { this.loot[mat] = (this.loot[mat] ?? 0) + n; this.emit({ t: 'loot', mat, n }); }
  /** fixed step; hitstop freezes the actors but keeps the input buffered */
  step(dt: number, i: Input) {
    if (this.stop > 0) { this.stop -= dt; for (const a of i.press) { this.hunter.buf = a; this.hunter.bufT = .28; } return; }
    if (this.slow > 0) { this.slow -= dt; dt *= .35; } this.time += dt;
    this.hunter.update(dt, i, this); this.beast.update(dt, this);
    for (const r of this.rings) { r.r += r.speed * dt; const h = this.hunter, d = Math.hypot(h.p.x - r.p.x, h.p.z - r.p.z); if (!r.hit && r.r < r.max && Math.abs(d - r.r) < .5) { const res = h.hurt(r.dmg, r.p, 6, r.bell, this); if (res !== 'miss') { r.hit = true; if (res === 'parry' && r.bell) this.beast.onParried(this); } } }
    this.rings = this.rings.filter(r => r.r < r.max);
    if (this.beast.st === 'dead' && !this.over) { this.over = 'win'; this.clearTime = this.time; for (const k in this.quest.bonus) this.add(k, this.quest.bonus[k]); for (const k of Object.keys(PARTS) as PartId[]) if (this.beast.parts[k].broken && PARTS[k].mat) this.add(PARTS[k].mat); }
    if (this.over) this.endT += dt; else if (this.time > this.quest.time) this.over = 'time';
    if (this.fallT > 0 && (this.fallT -= dt) <= 0) this.respawn();
  }
  onFall() { this.falls++; this.emit({ t: 'fall', n: this.falls }); if (this.over) return; if (this.falls >= 3) this.over = 'lose'; else this.fallT = 3.2; }
  respawn() { const h = this.hunter; h.p.set(0, 0, 46); h.v.set(0, 0, 0); h.yaw = Math.PI; h.hp = h.red = h.maxHp; h.stam = h.maxStam; h.potions = Math.max(h.potions, 3); h.inv = 2; h.set('move'); this.emit({ t: 'respawn' }); }
  usable(): '' | 'herb' | 'ore' | 'carve' { const h = this.hunter; if (this.beast.st === 'dead' && this.beast.t > 2 && this.carves > 0 && h.p.distanceTo(this.beast.p) < 4.6) return 'carve'; return this.node()?.kind ?? ''; }
  node() { const h = this.hunter; return this.world.nodes.find(n => n.left > 0 && Math.hypot(n.x - h.p.x, n.z - h.p.z) < 2); }
  gather() { const u = this.usable(); if (u === 'carve') { this.carves--; const r = this.rng.next(), q = this.quest; this.add(r < q.heart * .4 ? 'heart' : r < .5 ? 'hide' : r < .85 ? 'scale' : 'claw'); } else { const n = this.node(); if (!n) return; n.left--; if (n.kind === 'herb') { this.hunter.potions = clamp(this.hunter.potions + 2, 0, 7); this.emit({ t: 'herb' }); } else this.add('ore'); } }
}

// Imperfect player used for balance runs and the attract demo. skill 0..1
import { noInput } from './hunter.ts';
import type { Input, Act } from './hunter.ts';
import type { Game } from './game.ts';
import { CHARGE_T } from './hunter.ts';
import { Rng, wrap } from '../core/clip.ts';
export class Bot {
  seen = -1; react = 0; plan: '' | 'roll' | 'parry' | 'flub' = ''; at = 0; r: Rng; skill: number; hold = 0; ringSeen = new WeakSet<object>(); cd = 0;
  constructor(skill: number, seed: number) { this.skill = skill; this.r = new Rng(seed * 77 + 5); }
  think(g: Game, dt: number): Input {
    const i = noInput(), h = g.hunter, b = g.beast; if (h.dead) return i; const dx = b.p.x - h.p.x, dz = b.p.z - h.p.z, d = Math.hypot(dx, dz) || 1, press = (a: Act) => i.press.add(a); this.cd -= dt;
    const go = (s: number, x = dx, z = dz) => { const m = Math.hypot(x, z) || 1; i.x = x / m * s; i.z = z / m * s; };
    if (b.st === 'atk') { const a = b.atk!; const id = b.done.size * 0 + Math.round((g.time - b.t / b.spd) * 4); if (Math.abs(id - this.seen) > 1) { this.seen = id; const r = this.r.next(); this.plan = r < .30 + .66 * this.skill ? (this.r.next() < this.skill * .45 ? 'parry' : 'roll') : 'flub'; this.at = (this.r.next() - .5) * (.26 - .18 * this.skill); }
      const next = a.hits.map((x, n) => ({ t: a.special === 'dash' ? (d < 9 ? b.t + .12 : 99) : x.a, n })).filter(x => !b.done.has(x.n) && b.t < x.t + .15).sort((x, y) => x.t - y.t)[0];
      if (next && d < 9 && this.plan !== 'flub') { const left = (next.t - b.t) / b.spd + this.at; if (left < .12 && left > -.1 && this.cd < 0) { if (this.plan === 'parry') press('parry'); else { const side = this.seen % 2 ? 1 : -1; go(1, dz * side + dx * .35, -dx * side + dz * .35); press('roll'); } this.cd = .6; return i; } if (left < .75 && left > 0) { if (h.st === 'charge') { press('roll'); go(1, dz, -dx); this.cd = .5; } return i; } } }
    for (const r of g.rings) if (!this.ringSeen.has(r)) { const gap = Math.hypot(h.p.x - r.p.x, h.p.z - r.p.z) - r.r; if (gap > -.3 && gap < 2.2) { this.ringSeen.add(r); if (this.r.next() < .25 + .7 * this.skill) { press('roll'); go(1); return i; } } }
    const open = b.down || b.st === 'flinch' || (b.st === 'atk' && b.t > b.atk!.dur - b.atk!.open);
    if (h.st === 'charge') { const want = b.down || this.hold > 2 ? CHARGE_T[2] + .1 : CHARGE_T[1] + .05; i.heavyHeld = h.t < want + (1 - this.skill) * .12; go(.6); return i; }
    const danger = b.st === 'atk' && !open; if (h.hp < 62 && h.potions > 0 && (d > 9 || open) && !g.rings.length) { press('heal'); return i; } if (h.tn < .4 && (d > 10 || b.down) && !danger) { press('tune'); return i; }
    if (g.over === 'win') { if (g.usable() === 'carve') press('use'); else go(1); return i; }
    const reach = b.down ? 3.0 : 3.1; let best = 1e9, tx = b.p.x, tz = b.p.z, y = 0; for (const [p, a, c, r] of b.caps()) { const x = (a.x + c.x) / 2, z = (a.z + c.z) / 2, dd = Math.hypot(x - h.p.x, z - h.p.z) - r - b.hz(p) * .02 * (b.down ? 2.5 : 1); y = Math.min(a.y, c.y) - h.p.y; if (y < 2 && dd < best) { best = dd; tx = x; tz = z; } } const td = Math.hypot(tx - h.p.x, tz - h.p.z);
    if (danger && d < 6) { go(.8, dz - dx * .5, -dx - dz * .5); return i; } if (td > reach) { go(1, tx - h.p.x, tz - h.p.z); i.sprint = (td > 9 && h.stam > 40) || (open && td > 5); return i; }
    go(1, tx - h.p.x, tz - h.p.z); if (this.r.next() > (open ? .5 : .07) * (.4 + .6 * this.skill)) { if (Math.abs(wrap(Math.atan2(tx - h.p.x, tz - h.p.z) - h.yaw)) < .5) { i.x *= .1; i.z *= .1; } return i; }
    if (h.gauge >= 100 && open) press('special'); else if (b.down && b.toppleT - b.t > 2.6) { this.hold = 3; press('heavy'); i.heavyHeld = true; } else if (open && this.r.next() < .3) { this.hold = 1; press('heavy'); i.heavyHeld = true; } else press('light');
    return i;
  }
}

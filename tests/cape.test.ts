import * as THREE from 'three';
import test from 'node:test'; import assert from 'node:assert/strict';
import { Cape } from '../src/view/fx.ts'; import { Game } from '../src/sim/game.ts'; import { noInput } from '../src/sim/hunter.ts';
for (const fps of [60, 20]) for (const [name, z, sprint] of [['standing', 0, false], ['running', -1, false], ['sprinting', -1, true]] as const) test('cape hangs below the shoulders while ' + name + ' at ' + fps + 'fps', () => {
  const g = new Game(0, 0, 0, 1), c = new Cape(); let hem = 0, n = 0;
  for (let i = 0; i < 180; i++) { const inp = noInput(); inp.z = z; inp.sprint = sprint; g.step(1 / 60, inp); if (i % (60 / fps) === 0) c.update(1 / fps, g.hunter.rig, i / 60, g.hunter.p.y); if (i > 60) { hem += c.p[10 * 9 + 4].y - c.p[4].y; n++; } }
  console.log(name, fps, 'hem relative to shoulders', (hem / n).toFixed(2)); assert.ok(hem / n < (sprint ? -.3 : -.45));
});
test('cape returns behind the body after repeated rolls', () => {
  const g = new Game(0, 0, 0, 1), c = new Cape(), h = g.hunter; for (let i = 0; i < 300; i++) { const inp = noInput(); inp.z = -1; if (i % 50 === 5 && i < 170) inp.press.add('roll'); g.step(1 / 60, inp); c.update(1 / 60, h.rig, i / 60, h.p.y, h.st === 'roll' ? null : new THREE.Vector3(-Math.sin(h.yaw), 0, -Math.cos(h.yaw))); }
  const hem = c.p[10 * 9 + 4], back = -(Math.sin(h.yaw) * (hem.x - h.p.x) + Math.cos(h.yaw) * (hem.z - h.p.z)); assert.ok(back > 0, 'behind ' + back); assert.ok(hem.y < c.p[4].y - .3);
});

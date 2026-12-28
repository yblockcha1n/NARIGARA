// Bot-vs-beast matrix across worker threads. Usage: node tools/balance.ts [runs]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { Game } from '../src/sim/game.ts';
import { Bot } from '../src/sim/bot.ts';
type Job = { q: number; w: number; a: number; skill: number; seed: number };
function play(j: Job) { const g = new Game(j.q, j.w, j.a, j.seed), b = new Bot(j.skill, j.seed), dt = 1 / 60; g.lock = true; let topple = 0, rage = 0; while (!g.over) { g.step(dt, b.think(g, dt)); for (const e of g.events) { if (e.t === 'topple') topple++; if (e.t === 'rage') rage++; } g.events.length = 0; } return { ...j, over: g.over, time: g.time, falls: g.falls, topple, rage, parry: g.stats.parry, brk: Object.values(g.beast.parts).filter(p => p.broken).length, hp: g.beast.hp / g.beast.max }; }
if (!isMainThread) parentPort!.on('message', (j: Job) => parentPort!.postMessage(play(j)));
else {
  const N = +(process.argv[2] ?? 6), jobs: Job[] = []; for (const [q, w, a] of [[0, 0, 0], [1, 1, 1], [2, 2, 2], [2, 3, 3]]) for (const skill of [.35, .65, .9]) for (let s = 1; s <= N; s++) jobs.push({ q, w, a, skill, seed: s });
  const out: ReturnType<typeof play>[] = [], total = jobs.length; await Promise.all(Array.from({ length: 6 }, async () => { const w = new Worker(new URL(import.meta.url)); for (let j = jobs.shift(); j; j = jobs.shift()) { const jj = j; out.push(await new Promise((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage(jj); })); } await w.terminate(); }));
  const key = (o: Job) => `quest${o.q + 1} w${o.w} a${o.a} skill${o.skill}`, G = Map.groupBy(out, key), avg = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length; console.log(total, 'hunts');
  console.table([...G].sort().map(([k, r]) => ({ k, win: r.filter(x => x.over === 'win').length + '/' + r.length, min: +(avg(r.map(x => x.time)) / 60).toFixed(1), falls: +avg(r.map(x => x.falls)).toFixed(1), topple: +avg(r.map(x => x.topple)).toFixed(1), rage: +avg(r.map(x => x.rage)).toFixed(1), parry: +avg(r.map(x => x.parry)).toFixed(1), broken: +avg(r.map(x => x.brk)).toFixed(1), hpLeft: +avg(r.map(x => x.hp)).toFixed(2) })));
}

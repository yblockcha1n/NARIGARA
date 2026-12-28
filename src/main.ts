import { Game } from './sim/game.ts';
import { noInput } from './sim/hunter.ts';
import type { Act, Input } from './sim/hunter.ts';
import { Bot } from './sim/bot.ts';
import { Stage } from './view/stage.ts';
import type { Assets } from './view/stage.ts';
import { loadSet } from './view/models.ts';
import { Sound } from './audio/audio.ts';
import { Ui, fresh } from './ui/ui.ts';
import type { Save } from './ui/ui.ts';
import { clamp } from './core/clip.ts';
const STEP = 1 / 60;
const KEY = 'narigara.save.v1', params = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>('#c')!, hudEl = document.querySelector<HTMLElement>('#hud')!, snd = new Sound();
function load(): Save { const f = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>; return { ...f, ...s, set: { ...f.set, ...s.set } }; } catch { return f; } }
const save = load(), store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage may be blocked */ } snd.set(save.set.master, save.set.music); if (stage) stage.shakeScale = save.set.shake; };
let assets: Assets, game: Game, stage: Stage | null = null, state: 'title' | 'camp' | 'hunt' | 'pause' | 'done' = 'title', bot: Bot | null = null, acc = 0, prev = 0, quest = 0, settled = false;
const keys = new Set<string>(), press = new Set<Act>(); let heavyMouse = false, padPrev: boolean[] = [], sprintPad = false, heavyPad = false;
const ui = new Ui(save, { depart: hunt, resume, quit: toCamp, camp: toCamp, click: () => { snd.start(); snd.play('ui'); }, change: store });
function build(q: number) { const r = stage?.r; stage?.dispose(); game = new Game(q, save.w, save.a, params.has('seed') ? +params.get('seed')! : (Math.random() * 1e9) | 0); stage = new Stage(canvas, assets, game, (params.get('quality') as Save['set']['quality']) ?? save.set.quality, r); stage.shakeScale = save.set.shake; (window as unknown as Record<string, unknown>).__g = { game, stage, get state() { return state; } }; }
function toTitle() { state = 'title'; build(0); stage!.mode = 'orbit'; hudEl.hidden = true; ui.title(); }
function toCamp() { if (document.pointerLockElement) document.exitPointerLock(); if (state === 'pause' && !settled) bank(); if (state !== 'title' && state !== 'camp') { build(0); stage!.mode = 'orbit'; } state = 'camp'; hudEl.hidden = true; ui.tab = 'q'; ui.sel = Math.min(save.cleared, 2); ui.camp(); }
function lockPointer() { try { void (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* user can still play with keyboard */ } }
function hunt(q: number) { quest = q; settled = false; build(q); stage!.mode = 'play'; state = 'hunt'; press.clear(); ui.html(''); hudEl.hidden = false; ui.hudInit(!save.tut); ui.big(game.quest.name); snd.start(); snd.play('start'); if (!bot) lockPointer(); }
function resume() { state = 'hunt'; ui.html(''); lockPointer(); }
function pause() { if (state !== 'hunt') return; state = 'pause'; keys.clear(); ui.pause(true); if (document.pointerLockElement) document.exitPointerLock(); }
function bank() { settled = true; for (const k in game.loot) save.mats[k] = (save.mats[k] ?? 0) + game.loot[k]; store(); }
function finish() { state = 'done'; const b = game.over === 'win' && !(save.best[game.quest.id] <= game.clearTime); if (game.over === 'win') { save.cleared = Math.max(save.cleared, Math.min(quest + 1, 2)); save.tut = true; if (b) save.best[game.quest.id] = game.clearTime; } bank(); if (document.pointerLockElement) document.exitPointerLock(); hudEl.hidden = true; snd.play(game.over === 'win' ? 'win' : 'lose'); ui.result(game, b); }
const MAP: Record<string, Act> = { Space: 'roll', KeyE: 'parry', KeyF: 'special', KeyQ: 'heal', KeyR: 'tune', KeyC: 'use', KeyJ: 'light', KeyK: 'heavy', KeyL: 'parry' };
addEventListener('keydown', e => { if (state !== 'hunt') return; if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (MAP[e.code]) press.add(MAP[e.code]); if (e.code === 'Tab') game.lock = !game.lock; if (e.code === 'Escape') pause(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); heavyMouse = false; if (!bot) pause(); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', () => stage?.resize());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !bot) pause(); });
canvas.addEventListener('mousedown', e => { if (state !== 'hunt') return; if (!document.pointerLockElement && !bot) lockPointer(); if (e.button === 0) press.add('light'); if (e.button === 2) { press.add('heavy'); heavyMouse = true; } if (e.button === 1) { game.lock = !game.lock; e.preventDefault(); } }); addEventListener('mouseup', e => { if (e.button === 2) heavyMouse = false; });
addEventListener('mousemove', e => { if (state !== 'hunt' || !document.pointerLockElement || !stage) return; const s = .0022 * save.set.sens; stage.yaw -= clamp(e.movementX, -200, 200) * s * (game.lock ? .15 : 1); stage.pitch = clamp(stage.pitch + clamp(e.movementY, -200, 200) * s, -.45, 1.15); });
function pad(i: Input, dt: number) { const p = navigator.getGamepads?.().find(x => x?.connected); if (!p || !stage) return; const dz = (v: number) => Math.abs(v) < .18 ? 0 : v, b = p.buttons.map(x => x.pressed), hit = (n: number) => b[n] && !padPrev[n]; if (dz(p.axes[0]) || dz(p.axes[1])) { i.x = dz(p.axes[0]); i.z = dz(p.axes[1]); } stage.yaw -= dz(p.axes[2]) * 2.8 * dt * save.set.sens; stage.pitch = clamp(stage.pitch + dz(p.axes[3]) * 1.9 * dt * save.set.sens, -.45, 1.15);
  if (hit(2)) press.add('light'); if (hit(3)) press.add('heavy'); if (hit(5)) press.add('parry'); if (hit(0)) press.add('roll'); if (hit(7)) press.add('special'); if (hit(4)) press.add('tune'); if (hit(1)) press.add(game.usable() ? 'use' : 'heal'); if (hit(11)) game.lock = !game.lock; if (hit(9)) pause(); heavyPad = b[3]; sprintPad = b[6]; padPrev = b; }
function read(dt: number): Input { const i = noInput(), k = (c: string) => +keys.has(c); i.x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'); i.z = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp'); sprintPad = heavyPad = false; pad(i, dt); const m = Math.hypot(i.x, i.z); if (m > 1) { i.x /= m; i.z /= m; } const s = Math.sin(stage!.yaw), c = Math.cos(stage!.yaw), x = -i.x, z = -i.z; i.x = x * c + z * s; i.z = -x * s + z * c; i.sprint = k('ShiftLeft') + k('ShiftRight') > 0 || sprintPad; i.heavyHeld = heavyMouse || heavyPad || keys.has('KeyK'); i.press = new Set(press); press.clear(); return i; }
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; if (!stage) return; const evs: Game['events'] = [];
  if (state === 'hunt') { acc += dt; let first = true; while (acc >= STEP) { acc -= STEP; let i: Input; if (bot) i = bot.think(game, STEP); else { i = read(first ? dt : 0); } first = false; game.step(STEP, i); } evs.push(...game.events); game.events.length = 0; }
  else if (stage.mode === 'orbit') { acc += dt; while (acc >= STEP) { acc -= STEP; const b = game.beast; b.awake = true; b.breath += STEP * 1.5; b.t += STEP; b.solve(STEP); } }
  if (evs.length) { stage.onEvents(evs, snd); ui.events(evs, stage.cam); } const live = state === 'hunt' || state === 'done' || stage.mode === 'orbit'; stage.render(live ? dt : 0, snd); if (state === 'hunt') { ui.hud(game, stage.cam, dt); const b = game.beast, fight = b.awake && b.st !== 'dead' && b.st !== 'sleep'; snd.tick(fight ? (b.rage > 0 ? 1 : .6) : 0); if (game.over && game.endT > (game.over === 'win' ? (game.carves > 0 ? 45 : 4) : 3)) finish(); else if (game.over && game.over !== 'win') game.endT += dt; } else snd.tick(0);
}
try { const [beast, hunter, weapon, props] = await Promise.all((['beast', 'hunter', 'weapon', 'props'] as const).map(loadSet)); assets = { beast, hunter, weapon, props }; store(); toTitle(); if (params.has('auto')) { bot = new Bot(+(params.get('auto') || .9), 3); save.w = +(params.get('w') ?? 0); hunt(+(params.get('q') ?? 0)); game!.lock = true; const ff = +(params.get('ff') ?? 0); while (game!.time < ff && !game!.over) { game!.step(STEP, bot.think(game!, STEP)); stage!.onEvents(game!.events.filter(e => e.t === 'break' || e.t === 'pillar'), snd); game!.events.length = 0; } stage!.snapCam(); } requestAnimationFrame(frame); setTimeout(() => { document.title = params.has('auto') ? 'ready hunt' : '鳴骸 NARIGARA'; }, 1500); }
catch (e) { console.error(e); ui.html(`<div class="card"><h2>起動できませんでした</h2><p>${(e as Error).message}</p></div>`, 'center'); }

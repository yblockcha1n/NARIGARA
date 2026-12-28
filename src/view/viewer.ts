// dev-only turntable: viewer.html?m=beast&a=0.7&d=9&y=2
import * as THREE from 'three';
import { loadSet, skinned } from './models.ts';
import { Rig } from '../core/rig.ts';
import { BEAST_BONES } from '../sculpt/beast.ts';
import { HUNTER_BONES } from '../sculpt/hunter.ts';
import { Sky, MOODS } from './sky.ts';
import { organic } from './materials.ts';
const q = new URLSearchParams(location.search), n = (k: string, d: number) => +(q.get(k) ?? d), m = q.get('m') ?? 'beast';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const s = new THREE.Scene(), sky = new Sky(), mood = MOODS[q.get('mood') ?? 'dusk']; sky.set(mood); s.add(sky.mesh);
const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(); es.add(sky.mesh.clone()); s.environment = pm.fromScene(es, .02, .1, 2000).texture; s.environmentIntensity = mood.amb;
const sun = new THREE.DirectionalLight(mood.sunC, mood.sunI); sun.position.set(...mood.sun).multiplyScalar(20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.normalBias = .03; s.add(sun);
const g = new THREE.Mesh(new THREE.CircleGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a5242 })); g.receiveShadow = true; s.add(g);
if (m === 'beast' || m === 'hunter') { const rig = new Rig(m === 'beast' ? BEAST_BONES : HUNTER_BONES), ms = skinned(rig, await loadSet(m), m === 'beast' ? 1 : 9, m === 'beast' ? 14 : 0); for (const k in ms) if (k.endsWith('_broken')) ms[k].visible = false; s.add(rig.root); }
if (m === 'weapon' || m === 'props') (await loadSet(m)).forEach((p, i) => { const o = new THREE.Mesh(p.geo, organic(p.kind, m === 'weapon' ? 8 : 1)); if (m === 'props') o.position.x = (i - 4) * 5; else o.position.y = .5; o.castShadow = o.receiveShadow = true; s.add(o); });
const c = new THREE.PerspectiveCamera(n('f', 35), innerWidth / innerHeight, .05, 2000), a = n('a', .7), d = n('d', 13), y = n('y', 2); c.position.set(Math.sin(a) * d, y + n('h', 1), Math.cos(a) * d + n('z', 0)); c.lookAt(0, y, n('z', 0));
const errs = r.debug; errs.checkShaderErrors = true; r.render(s, c); requestAnimationFrame(() => { r.render(s, c); document.title = 'ready ' + r.info.render.triangles; });

import * as THREE from 'three';
import { organic, furMaterial } from './materials.ts';
import type { Mat } from './materials.ts';
import type { Rig } from '../core/rig.ts';
type Rec = { name: string; kind: string; tag?: string } & Record<'pos' | 'nor' | 'si' | 'sw' | 'aux' | 'idx', [number, number]>;
export type GeoPart = { name: string; kind: string; tag?: string; geo: THREE.BufferGeometry };
export async function loadSet(name: string): Promise<GeoPart[]> {
  const r = await fetch(`${import.meta.env.BASE_URL}models/${name}.bin`); if (!r.ok) throw Error(`モデル ${name} を読み込めません (npm run bake を実行してください)`);
  const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), head: Rec[] = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n;
  return head.map(h => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o + h.pos[0], h.pos[1]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o + h.nor[0], h.nor[1]), 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, o + h.si[0], h.si[1]), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, o + h.sw[0], h.sw[1]), 4, true));
    g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(buf, o + h.aux[0], h.aux[1]), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o + h.idx[0], h.idx[1]), 1)); g.computeBoundingSphere();
    return { name: h.name, kind: h.kind, tag: h.tag, geo: g };
  });
}
export function skinned(rig: Rig, parts: GeoPart[], scale: number, fur = 0): Record<string, THREE.SkinnedMesh> {
  const inv = rig.bones.map(b => new THREE.Matrix4().makeTranslation(rig.rest[b.name].clone().negate())), sk = new THREE.Skeleton(rig.bones, inv), out: Record<string, THREE.SkinnedMesh> = {};
  const add = (g: THREE.BufferGeometry, m: Mat, n: string, sh: boolean) => { const s = new THREE.SkinnedMesh(g, m); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = sh; s.receiveShadow = true; s.name = n; rig.root.add(s); return out[n] = s; };
  for (const p of parts) {
    add(p.geo, organic(p.kind, scale), p.name, p.kind !== 'glow');
    if (fur && p.kind === 'hide') {
      const ix = p.geo.index!.array, ax = p.geo.attributes.aux, keep: number[] = [];
      for (let i = 0; i < ix.length; i += 3) if (ax.getY(ix[i]) > .14 || ax.getY(ix[i + 1]) > .14) keep.push(ix[i], ix[i + 1], ix[i + 2]);
      const g = p.geo.clone(); g.setIndex(keep); for (let l = 0; l < fur; l++) add(g, furMaterial(l, fur, .3), 'fur' + l, false);
    }
  }
  return out;
}

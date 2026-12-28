import * as THREE from 'three';
import type { BoneDef } from '../sculpt/sdf.ts';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
export class Rig {
  root = new THREE.Group(); bones: THREE.Bone[] = []; map: Record<string, THREE.Bone> = {}; rest: Record<string, THREE.Vector3> = {};
  constructor(defs: BoneDef[]) {
    for (const [n, p, x, y, z] of defs) {
      const b = new THREE.Bone(); b.name = n; this.rest[n] = new THREE.Vector3(x, y, z);
      if (p) { b.position.copy(this.rest[n]).sub(this.rest[p]); this.map[p].add(b); } else { b.position.set(x, y, z); this.root.add(b); }
      this.map[n] = b; this.bones.push(b);
    }
    this.root.updateMatrixWorld(true);
  }
  /** world position of a rest-space point carried by a bone (matrices must be current) */
  point(bone: string, x: number, y: number, z: number, out = V()) { const r = this.rest[bone]; return out.set(x - r.x, y - r.y, z - r.z).applyMatrix4(this.map[bone].matrixWorld); }
  pos(bone: string, out = V()) { return out.setFromMatrixPosition(this.map[bone].matrixWorld); }
}
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), ax = V(), az = V(), a = V(), t = V(), d = V(), kn = V(), pq = Q(), q1 = Q(), pp = V(), rd = V();
function basis(m: THREE.Matrix4, dir: THREE.Vector3, hint: THREE.Vector3) { ax.crossVectors(dir, hint).normalize(); az.crossVectors(ax, dir); return m.makeBasis(ax, dir, az); }
function aim(b: THREE.Object3D, restDir: THREE.Vector3, restHint: THREE.Vector3, dir: THREE.Vector3, hint: THREE.Vector3) {
  basis(m1, dir, hint); basis(m2, restDir, restHint); m1.multiply(m2.transpose()); q1.setFromRotationMatrix(m1);
  b.parent!.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(q1)); b.updateWorldMatrix(false, false);
}
/** analytic two-bone IK in world space. restHint/hint: direction the joint bends toward. */
export function ik2(rig: Rig, up: string, lo: string, end: string, target: THREE.Vector3, restHint: THREE.Vector3, hint: THREE.Vector3, endQ?: THREE.Quaternion) {
  const U = rig.map[up], L = rig.map[lo], E = rig.map[end], ru = rig.rest[up], rl = rig.rest[lo], re = rig.rest[end];
  const l1 = ru.distanceTo(rl), l2 = rl.distanceTo(re); U.updateWorldMatrix(true, false); a.setFromMatrixPosition(U.matrixWorld);
  t.copy(target); d.subVectors(t, a); const D = Math.min(l1 + l2 - .001, Math.max(Math.abs(l1 - l2) + .02, d.length())); d.normalize(); t.copy(a).addScaledVector(d, D);
  const c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), s = Math.sqrt(Math.max(0, 1 - c * c));
  pp.copy(hint).addScaledVector(d, -hint.dot(d)).normalize(); kn.copy(a).addScaledVector(d, l1 * c).addScaledVector(pp, l1 * s);
  aim(U, rd.subVectors(rl, ru).normalize().clone(), restHint, kn.clone().sub(a).normalize(), pp);
  aim(L, rd.subVectors(re, rl).normalize().clone(), restHint, t.clone().sub(kn).normalize(), pp);
  if (endQ) { L.getWorldQuaternion(pq); E.quaternion.copy(pq.invert().multiply(endQ)); }
  E.updateWorldMatrix(false, true);
}

// Bakes SDF sculpts to binary meshes. Parts run on a worker pool; unchanged parts come from cache.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { bakePart } from '../src/sculpt/sdf.ts';
import type { Part, BoneDef, Baked } from '../src/sculpt/sdf.ts';
if (!isMainThread) {
  parentPort!.on('message', ({ part, bones }: { part: Part; bones: BoneDef[] }) => parentPort!.postMessage(bakePart(part, new Map(bones.map((b, i) => [b[0], i])))));
} else {
  const { BEAST_BONES, BEAST_PARTS } = await import('../src/sculpt/beast.ts'), { HUNTER_BONES, HUNTER_PARTS, WEAPON_PARTS } = await import('../src/sculpt/hunter.ts'), { PROP_PARTS } = await import('../src/sculpt/props.ts');
  const W: BoneDef[] = [['w', null, 0, 0, 0]], C = 'node_modules/.cache/bake'; mkdirSync(C, { recursive: true }); mkdirSync('public/models', { recursive: true });
  const kit = readFileSync('src/sculpt/sdf.ts'), KEYS = ['pos', 'nor', 'si', 'sw', 'aux', 'idx'] as const, T = { pos: Float32Array, nor: Int8Array, si: Uint8Array, sw: Uint8Array, aux: Uint8Array, idx: Uint32Array };
  const sets: [string, Part[], BoneDef[]][] = [['beast', BEAST_PARTS, BEAST_BONES], ['hunter', HUNTER_PARTS, HUNTER_BONES], ['weapon', WEAPON_PARTS, W], ['props', PROP_PARTS, W]];
  const jobs = sets.flatMap(([, ps, bones]) => ps.map(part => ({ part, bones, cost: part.prims.length / part.cell ** 2 }))).sort((a, b) => b.cost - a.cost), res = new Map<Part, Baked>(); let hit = 0;
  const run = async () => {
    let w: Worker | null = null;
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const { name, kind, tag, ...shape } = j.part, f = `${C}/${createHash('sha1').update(kit).update(JSON.stringify([shape, j.bones])).digest('hex')}`;
      if (existsSync(f)) { const b = readFileSync(f), n = b.readUInt32LE(0), lens: number[] = JSON.parse(b.toString('utf8', 4, 4 + n)); let o = 4 + n; res.set(j.part, Object.fromEntries(KEYS.map((k, i) => { const u = new Uint8Array(b.subarray(o, o += lens[i])); return [k, new T[k](u.buffer)]; })) as unknown as Baked); hit++; continue; }
      w ??= new Worker(new URL(import.meta.url)); const ww = w, b = await new Promise<Baked>((ok, no) => { ww.once('message', ok); ww.once('error', no); ww.postMessage({ part: j.part, bones: j.bones }); });
      res.set(j.part, b); const h = Buffer.from(JSON.stringify(KEYS.map(k => b[k].byteLength))), l = Buffer.alloc(4); l.writeUInt32LE(h.length); writeFileSync(f, Buffer.concat([l, h, ...KEYS.map(k => Buffer.from(b[k].buffer, b[k].byteOffset, b[k].byteLength))]));
    }
    await w?.terminate();
  };
  await Promise.all(Array.from({ length: 6 }, run));
  for (const [file, parts] of sets) {
    const bufs: Buffer[] = []; let off = 0, tris = 0;
    const head = parts.map(p => { const b = res.get(p)!, rec: Record<string, [number, number]> = {}; for (const k of KEYS) { const a = b[k], u = Buffer.from(a.buffer, a.byteOffset, a.byteLength); rec[k] = [off, a.length]; bufs.push(u); off += u.length; } tris += b.idx.length / 3; return { name: p.name, kind: p.kind, tag: p.tag, ...rec }; });
    const j = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (j.length % 4)) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(j.length + pad.length);
    writeFileSync(`public/models/${file}.bin`, Buffer.concat([len, j, pad, ...bufs])); console.log(file, tris, 'tris', (off / 1e6).toFixed(1) + 'MB');
  }
  console.log('cached parts:', hit);
}

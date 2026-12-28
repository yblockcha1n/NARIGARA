// 鎮め手: layered travelling coat, bronze listening-horn mask, tuning-fork greatblade.
import { cone, ell, box, lathe, chain, mirror } from './sdf.ts';
import type { BoneDef, Part, Prim } from './sdf.ts';
export const HUNTER_BONES: BoneDef[] = [
  ['root', null, 0, 0, 0], ['hips', 'root', 0, .96, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.5, -.01], ['head', 'neck', 0, 1.58, 0],
  ...(['L', 'R'] as const).flatMap((s): BoneDef[] => { const x = s === 'L' ? 1 : -1; return [
    ['arm' + s, 'chest', .19 * x, 1.43, 0], ['fore' + s, 'arm' + s, .3 * x, 1.17, -.03], ['hand' + s, 'fore' + s, .37 * x, .93, .04],
    ['thigh' + s, 'hips', .1 * x, .92, 0], ['shin' + s, 'thigh' + s, .115 * x, .5, .03], ['foot' + s, 'shin' + s, .12 * x, .09, -.03]]; }),
];
const cloth: Prim[] = [
  ell('chest', [0, 1.33, 0], [.18, .17, .125], { k: .08 }), ell('spine', [0, 1.14, 0], [.15, .16, .115], { k: .08 }), ell('hips', [0, .97, 0], [.165, .12, .13], { k: .08 }),
  ell('neck', [0, 1.5, .01], [.115, .06, .11], { k: .05 }), ell('neck', [0, 1.465, .02], [.15, .05, .13], { k: .02 }), // wound scarf
  ell('head', [0, 1.67, -.02], [.108, .135, .125], { k: .03 }), cone('head', [0, 1.74, -.07], [0, 1.68, -.17], .085, .03, { k: .06 }), // hood
  ell('head', [0, 1.655, .1], [.075, .1, .06], { sub: true, k: .02 }),
  ...mirror([cone('armL', [.18, 1.43, 0], [.3, 1.17, -.03], .078, .06, { k: .05 }), cone('foreL', [.3, 1.17, -.03], [.35, 1.0, .02], .062, .068, { k: .03 }),
    cone('thighL', [.095, .94, 0], [.115, .52, .025], .1, .072, { k: .06 }), cone('shinL', [.115, .52, .03], [.118, .33, 0], .076, .062, { k: .03 }),
    // skirted coat panels
    cone('thighL', [.11, .96, .03], [.17, .56, .05], .085, .055, { k: .05 }), cone('thighL', [.1, .95, -.07], [.15, .5, -.12], .075, .05, { k: .05 })]),
];
const leather: Prim[] = [
  lathe('hips', [0, 1.02, 0], [0, 0, 0], [[.158, -.025], [.158, .025]], .016), ell('hips', [.15, .93, .09], [.05, .06, .04], { k: .015 }), ell('hips', [-.16, .92, .06], [.045, .055, .05], { k: .015 }), ell('hips', [-.08, .95, -.15], [.07, .05, .04], { k: .015 }),
  ...chain('chest', [[.15, 1.45, .05], [.05, 1.32, .135], [-.09, 1.17, .125], [-.15, 1.05, .05]], .02, .02), ...chain('chest', [[.15, 1.45, -.05], [.04, 1.3, -.135], [-.1, 1.15, -.12], [-.15, 1.05, -.04]], .02, .02),
  ...mirror([cone('foreL', [.33, 1.1, 0], [.365, .96, .03], .058, .047), ell('handL', [.375, .9, .05], [.036, .05, .045], { k: .03 }), cone('handL', [.375, .87, .06], [.36, .83, .08], .028, .02, { k: .03 }), cone('handL', [.36, .91, .08], [.34, .87, .1], .016, .013, { k: .02 }),
    cone('shinL', [.117, .42, .015], [.12, .12, -.02], .07, .056), cone('footL', [.12, .07, -.05], [.125, .045, .13], .055, .042, { k: .04 }), ell('footL', [.12, .02, .03], [.055, .022, .13], { k: .01 }),
    ...[.36, .27, .18].map(y => lathe('shinL', [.118, y, 0], [0, 0, 0], [[.066, -.006], [.066, .006]], .009))]),
];
const metal: Prim[] = [
  // left pauldron: stacked cast plates; mask with listening horns
  ...[0, 1, 2].map(i => ell('armL', [.225 + i * .026, 1.47 - i * .055, 0], [.03 + .055, .03, .1 - i * .008], { rot: [0, 0, -.65 - i * .18], k: .006 })),
  ell('armR', [-.225, 1.455, 0], [.065, .026, .08], { rot: [0, 0, .7], k: .006 }),
  ...mirror([cone('foreL', [.352, 1.09, .025], [.385, .97, .055], .036, .03, { k: .01 }), ell('shinL', [.12, .5, .085], [.052, .065, .028], { k: .01 }), cone('shinL', [.12, .41, .062], [.122, .2, .04], .034, .024, { k: .01 }),
    ...chain('head', [[.095, 1.68, 0], [.14, 1.72, -.02], [.165, 1.79, -.06], [.16, 1.87, -.1]], .018, .034, { k: .01 }), ell('head', [.163, 1.89, -.105], [.024, .035, .024], { sub: true, k: .005 })]),
  ell('head', [0, 1.655, .062], [.074, .1, .06], { k: .01 }), box('head', [0, 1.67, .122], [.008, .07, .012], .006, { k: .02 }),
  ...mirror([ell('head', [.034, 1.675, .118], [.021, .007, .03], { sub: true, k: .004 })]),
  lathe('hips', [0, 1.02, .165], [Math.PI / 2, 0, 0], [[.026, -.004], [.026, .004]], .008),
];
const eyes: Prim[] = mirror([ell('head', [.034, 1.675, .104], [.02, .008, .008], { glow: 1, k: .003 })]);
export const HUNTER_PARTS: Part[] = [
  { name: 'cloth', kind: 'cloth', cell: .0105, prims: cloth, noise: [{ amp: .004, freq: 17 }], skinSharp: .07 },
  { name: 'leather', kind: 'leather', cell: .0085, prims: leather, skinSharp: .03 },
  { name: 'metal', kind: 'bronze', cell: .0068, prims: metal, noise: [{ amp: .0012, freq: 40 }], skinSharp: .02 },
  { name: 'eyes', kind: 'glow', cell: .004, prims: eyes, skinSharp: .01 },
];
// weapon space: grip at origin, blade along +Y, edge toward +Z. Two tines with a singing gap.
const blade: Prim[] = [
  box('w', [0, 1.02, .115], [.021, .68, .062], .012, { k: .01 }), box('w', [0, .98, -.085], [.021, .6, .036], .012, { k: .01 }), box('w', [0, .41, .015], [.03, .12, .13], .02, { k: .05 }),
  ell('w', [0, 1.7, .1], [.019, .2, .074], { rot: [-.1, 0, 0], k: .03 }), ell('w', [0, 1.58, -.08], [.018, .12, .034], { k: .02 }),
  ...[.72, .98, 1.24].map(y => ell('w', [0, y, .19], [.03, .05, .035], { sub: true, k: .01 })),
];
const fit: Prim[] = [
  box('w', [0, .3, 0], [.04, .035, .13], .015, { k: .02 }), ...[-.1, .1].map(z => ell('w', [0, .3, z * 1.35], [.034, .034, .034], { k: .03 })), ell('w', [0, -.3, 0], [.036, .05, .036]), lathe('w', [0, -.37, 0], [0, 0, Math.PI / 2], [[.034, -.003], [.034, .003]], .009),
  lathe('w', [0, .47, .015], [0, 0, 0], [[.0, -.012], [.0, .012]], .05),
];
export const WEAPON_PARTS: Part[] = [
  { name: 'blade', kind: 'steel', cell: .0085, prims: blade }, { name: 'fittings', kind: 'bronze', cell: .007, prims: fit },
  { name: 'grip', kind: 'leather', cell: .007, prims: [cone('w', [0, -.28, 0], [0, .28, 0], .021, .024), ...Array.from({ length: 13 }, (_, i) => lathe('w', [0, -.25 + i * .042, 0], [.25, 0, 0], [[.022, -.004], [.022, .004]], .006))] },
  { name: 'line', kind: 'glow', cell: .006, prims: [cone('w', [0, .5, .015], [0, 1.5, .0], .007, .005, { glow: 1 })] },
];

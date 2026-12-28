export type Mats = Record<string, number>;
export const MATERIALS: Record<string, { name: string; desc: string }> = {
  hide: { name: '鐘獣の粗皮', desc: '低い音だけを通す、厚くひび割れた皮。' }, scale: { name: '緑青の鱗甲', desc: '皮の上で育った青銅。叩くと濁った音がする。' },
  crest: { name: '金床の額板', desc: '頭を壊すと手に入る。角槌の跡が残る。' }, bell: { name: '生き鐘の欠片', desc: '背の鐘を割ると手に入る。まだ微かに鳴っている。' },
  claw: { name: '踏み鳴らしの爪', desc: '前脚を壊すと手に入る。' }, clapper: { name: '撞木尾の芯', desc: '尾を壊すと手に入る。ずしりと重い。' },
  heart: { name: '無音の核', desc: '強い個体の胸で見つかる、一切の音を返さない珠。' }, ore: { name: '鳴石', desc: '高地の露頭で採れる。割れ目が澄んだ音を返す。' },
};
export type Weapon = { id: string; name: string; desc: string; atk: number; aff: number; tune: number; reso: number; cost: Mats; glow: number };
export const WEAPONS: Weapon[] = [
  { id: 'w0', name: '双叉・稽古打ち', desc: '鎮め手が最初に渡される音叉の大刀。癖がない。', atk: 100, aff: 0, tune: 100, reso: 1, cost: {}, glow: 0x7fd8e8 },
  { id: 'w1', name: '双叉・緑青', desc: '鱗甲を鍛え直した重い刃。調律が長く保つ。', atk: 122, aff: 0, tune: 140, reso: 1, cost: { scale: 4, claw: 1, ore: 3 }, glow: 0x7fe8b8 },
  { id: 'w2', name: '双叉・残響', desc: '生き鐘の欠片を抱いた刃。共鳴が溜まりやすく、会心が冴える。', atk: 116, aff: 20, tune: 100, reso: 1.35, cost: { bell: 3, crest: 1, ore: 2 }, glow: 0xffc070 },
  { id: 'w3', name: '双叉・無音ノ極', desc: '無音の核を芯に据えた大業物。振っても風すら鳴らない。', atk: 150, aff: 15, tune: 130, reso: 1.2, cost: { heart: 2, clapper: 2, crest: 2 }, glow: 0xc8b0ff },
];
export type Armor = { id: string; name: string; desc: string; def: number; stam: number; iframe: number; cost: Mats };
export const ARMORS: Armor[] = [
  { id: 'a0', name: '旅の鎮め装束', desc: '藍染めの旅装。軽い。', def: 0, stam: 0, iframe: 0, cost: {} },
  { id: 'a1', name: '鱗甲重ね', desc: '要所に鱗甲を縫い込む。被害を22%減らす。', def: 22, stam: 0, iframe: 0, cost: { scale: 3, hide: 4 } },
  { id: 'a2', name: '残響の外套', desc: '回避の猶予が延び、スタミナも増える。被害を12%減らす。', def: 12, stam: 25, iframe: .06, cost: { hide: 4, bell: 2, clapper: 1 } },
  { id: 'a3', name: '無音ノ鎧', desc: '衝撃を核が呑む。被害を36%減らす。', def: 36, stam: 10, iframe: .03, cost: { heart: 2, scale: 6, claw: 2 } },
];
export type Quest = { id: string; rank: number; name: string; mood: string; text: string; hp: number; dmg: number; speed: number; heart: number; time: number; bonus: Mats };
export const QUESTS: Quest[] = [
  { id: 'q1', rank: 1, name: '黄昏に鳴るもの', mood: 'dusk', text: '里の鐘が鳴らなくなって七日。音を喰う獣が、鳴り石の盆地に居着いた。', hp: 1, dmg: 1, speed: 1, heart: 0, time: 1800, bonus: { hide: 2, scale: 2 } },
  { id: 'q2', rank: 2, name: '霧中の応え', mood: 'mist', text: '霧の奥で、鐘が自分から鳴り返してくる。連撃を覚えた壮年の個体。', hp: 1.45, dmg: 1.15, speed: 1.07, heart: .35, time: 1800, bonus: { scale: 3, bell: 1 } },
  { id: 'q3', rank: 3, name: '無音ノ主', mood: 'night', text: '月が出ると虫の音まで消える。盆地すべての音を呑んだ老獣を鎮めよ。', hp: 1.6, dmg: 1.08, speed: 1.1, heart: 1, time: 2100, bonus: { scale: 3, heart: 1 } },
];
export const PARTS = {
  head: { name: '頭', hz: 62, stag: 210, brk: 430, mat: 'crest' }, armL: { name: '左前脚', hz: 42, stag: 190, brk: 360, mat: 'claw' }, armR: { name: '右前脚', hz: 42, stag: 190, brk: 360, mat: 'claw' },
  bellA: { name: '大鐘', hz: 34, stag: 230, brk: 300, mat: 'bell' }, bellBL: { name: '左鐘', hz: 34, stag: 230, brk: 230, mat: 'bell' }, bellBR: { name: '右鐘', hz: 34, stag: 230, brk: 230, mat: 'bell' }, bellC: { name: '腰鐘', hz: 36, stag: 230, brk: 230, mat: 'bell' },
  body: { name: '胴', hz: 36, stag: 320, brk: 0, mat: '' }, leg: { name: '後脚', hz: 48, stag: 200, brk: 0, mat: '' }, tail: { name: '尾', hz: 46, stag: 220, brk: 400, mat: 'clapper' },
} as const;
export type PartId = keyof typeof PARTS;
/** in tune / slightly off / off / dead */
export const tuneTier = (t: number) => t > .62 ? 0 : t > .32 ? 1 : t > .08 ? 2 : 3;
export const TUNE_MULT = [1.2, 1.05, .85, .6], TUNE_NAME = ['澄', '良', '濁', '狂'];
export function damage(atk: number, mv: number, hz: number, tune: number, crit: boolean, extra = 1) { return Math.max(1, Math.round(atk * mv / 100 * hz / 100 * TUNE_MULT[tuneTier(tune)] * (crit ? 1.3 : 1) * extra)); }
export const bounces = (hz: number, tune: number) => hz * TUNE_MULT[tuneTier(tune)] < 30;

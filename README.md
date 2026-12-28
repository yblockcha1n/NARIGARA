# 鳴骸 NARIGARA

ブラウザで動く3D狩猟アクション。音を喰う獣「ドウガネ」を、音叉の大刀で鎮める。
世界観・獣・衣装・地形・音楽・効果音はすべてこのリポジトリのコードから生成しており、外部素材は使っていない。

## 遊ぶ

```sh
npm install
npm run dev      # 初回はモデルのベイクが走る。表示されたURLをChromeで開く
npm run build    # dist/ に本番ビルド
```

| 操作 | キー |
|---|---|
| 移動 / 視点 / 走る | WASD / マウス / Shift |
| 斬る / 溜め斬り | 左クリック / 右クリック長押し(三段目に入った瞬間に離すと「共鳴」) |
| 音受け / 回避 | E(寸前に構えて弾き、左クリックで返し斬り)/ Space |
| 大技 / 調律 / 薬湯 / 採る・剥ぐ | F / R / Q / C |
| 注目 / 中断 | Tab / Esc |

ゲームパッドにも対応(割り当てはゲーム内の「操作と設定」)。

## 構成

- `src/sculpt/` SDFで彫った造形の定義。`tools/bake.ts` がスキンメッシュに変換(部位ごとに並列・キャッシュ)
- `src/sim/` 描画に依存しない戦闘シミュレーション(60Hz固定)。数値は `data.ts`、攻撃は `beast.ts` の `ATTACKS` と `hunter.ts` の `SWINGS`
- `src/view/` 材質・地形・草・空・外套の布・後処理。`src/audio/` 音の合成
- `npm test` ルール試験 / `npm run balance` ボット対戦で勝率と時間を計測 / `node tools/e2e.ts` 実入力の通し試験(ポート5199でサーバー起動が必要。`PORT` で変更可)
- 開発用URL: `?auto=0.9&seed=4&q=0&ff=40` で自動操縦と早送り、`viewer.html?m=beast` で造形確認

## 調査と設計判断

| 調べたこと | 設計への反映 | 出典 |
|---|---|---|
| 被害は攻撃力・技の倍率・部位の柔らかさ・切れ味の積。値×切れ味が低いと弾かれる | `damage()` / `bounces()`。切れ味は独自の「調律」に置き換え、係数も独自 | [Game8](https://game8.co/games/Monster-Hunter-Wilds/archives/499631) |
| 部位ごとの耐久、怯み、転倒、繰り返すほど上がる耐性 | `Beast.hit()`。怯みは1.18倍、気絶は1.35倍ずつ耐性が上がる | [Game8](https://game8.co/games/Monster-Hunter-Wilds/archives/498642) |
| 予備動作は1〜1.5秒が読みやすく、2秒を超えると悪い。隙は武器のコンボ1周分以上 | 試験で予備動作0.6〜2.0秒を強制。隙の下限は試験では初撃1回分で、コンボ1周分に届かない技もある | [Game Developer](https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer) |
| 予兆は動き・光・音を併用し、同じ合図は同じ結果にする | 鐘が光る=衝撃波の前触れ、かつ弱点化 | [Game Developer](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs) |
| 回避の無敵は約0.23〜0.27秒という利用者報告(非公式で値は割れる) | 0.26秒 | [Steam](https://steamcommunity.com/app/582010/discussions/0/2244427453108766784) |
| ヒットストップ中も入力を失わせない | 停止中も先行入力を保持(0.28秒) | [Game Juice](https://gamejuice.pages.dev/articles/hit-stop-frame-trick) |
| 緑青は非金属で粗く、地金は金属 | `bronze` 材質で緑青の量に応じて切替 | [xeokit](https://xeokit.github.io/sdk/docs/api/functions/model.procgen.materials.paintCopperRoof.html) |
| 鐘の部分音比 0.5 / 1 / 1.183 / 1.506 / 2 | `audio.ts` の `BELL` | [Wikipedia](https://en.wikipedia.org/wiki/Strike_tone) |

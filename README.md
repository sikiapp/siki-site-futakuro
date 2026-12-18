# futakuro サイトプラグイン（Siki）

Siki で futakuro の[ふたば勢いランキング](https://futapo.futakuro.com/)（futapo.futakuro.com）を板として開くためのサイトプラグインです。閲覧専用です。

> **注意**: サイトプラグインは Siki 本体と同じ権限で動作します。このプラグインが行うのは、futapo.futakuro.com の勢いのデータの取得だけです。ファイル操作、子プロセスの起動、futapo.futakuro.com 以外への通信はしません（サムネイルの画像は Siki 本体が読み込みます）。

## 導入

Siki の「設定 › プラグイン › サイトプラグイン」の「登録一覧」から「futakuro」を導入します。

以前の Siki に内蔵されていた futakuro の対応は、このプラグインに置き換わりました。

## 対応する URL

| URL | 開くもの |
| --- | --- |
| `https://futapo.futakuro.com/` | `img_b`（虹裏 img）の勢いランキング |
| `https://futapo.futakuro.com/#server=<板>`、`…/?server=<板>` | 指定した板（`may_b` など）の勢いランキング |

## 動作

- futapo の `data/<板>_lively.txt` を読みます。
- 一覧の各行はふたばのスレッドを指します。行を開くと、Siki のふたばの対応でスレッドが開きます。このプラグイン自身はスレッドを持ちません。
- スレッドのキーはふたばのスレッド番号です。サムネイルの列にスレッドの画像を入れます。
- futapo にデータがない板は「見つからない」として表示します。

## 開発

Node.js 20 以降が必要です。

| コマンド | 内容 |
| --- | --- |
| `npm test` | `test/` の試験を実行します。手で書いた小さなデータを使い、ネットワークには接続しません。 |
| `npm run typecheck` | TypeScript の型を検査します。 |
| `npm run build` | `dist/index.js` を作ります。 |
| `npm run validate` | ビルドしたうえで、package.json と `dist/index.js` を Siki と同じ規則で検査します。 |
| `npm run pack` | 配布用の `release/futakuro-<version>.siki-site.zip` を作り、SHA-256 を表示します。 |

`v1.0.0` のようなタグを push すると、GitHub Actions（`release.yml`）が zip を作って Release に添付します。新しい版は、登録一覧（[sikiapp/siki-site-plugins](https://github.com/sikiapp/siki-site-plugins)）の `index.json` の `versions` に追加します。

SDK は npm の [`@romtenma/siki-site-plugin-sdk`](https://www.npmjs.com/package/@romtenma/siki-site-plugin-sdk) を使います。プラグインが SDK から使うのは型だけで、`dist/index.js` には `src/index.ts` のコードだけが入ります。

## ライセンス

MIT

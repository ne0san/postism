# postism

## ローカル開発環境

### 前提

| もの | 用途 | 備考 |
| --- | --- | --- |
| Nix と [devenv](https://devenv.sh/) | 開発ツール一式(bun、Node.js 24、tiup、cognito-local、DynamoDB Local、AWS SAM CLI、CocoaPods) | `devenv shell` で入る。direnv を使うなら `.envrc` で自動で入る |
| Docker 互換のランタイム(OrbStack など) | `sam local invoke` と `sam local start-api` | Lambda をコンテナで動かすため。起動しておく |
| Xcode と iOS シミュレーター | Expo の iOS 確認 | iOS を確認するときだけ |

### 構成

```
apps/client/      Expo(TypeScript)。1つのコードで Web と iOS(将来 Android も)
apps/api/         AWS SAM(template.yaml)と Lambda(Node.js 24)
scripts/local/    ローカル環境の起動、停止、初期化のスクリプト
sandbox/smoke/    使い捨ての疎通確認アプリ(確認が済んだら削除する)
```

### 起動と停止(ショートカット)

`devenv shell` の中で使う。

| コマンド | すること |
| --- | --- |
| `local-up` | TiDB、DynamoDB Local、cognito-local をバックグラウンドで起動し、準備ができるまで待って、`local-init` を実行する。起動済みなら起動は飛ばす |
| `local-init` | 初期化。cognito-local のユーザープール、アプリクライアント、テストユーザー、DynamoDB のテーブル `postism-local`、TiDB のデータベース `postism` を、無ければ作る。何度実行してもよい |
| `local-status` | 各コンポーネントが応答するかを表示する |
| `local-down` | 止める。データは残る |
| `local-reset` | ローカルのデータを消す(確認あり。`--yes` で確認を飛ばす)。先に `local-down` する |

```sh
devenv shell
bun install       # 初回と、依存を変えたとき(ワークスペース全体)
local-up          # 初回は TiDB のダウンロード(約 200MB)で数分かかる
bun run local:check   # 疎通確認(TiDB、DynamoDB、cognito-local)
local-down
```

`devenv up` を直接使ってもよい(フォアグラウンドで3つを起動する。初期化は別に `local-init` を実行する)。

`local-init` は、作ったプール ID などを `.local/state.json` と `.local/env` に書く(どちらも gitignore 済み)。

### 接続先の切り替え(APP_ENV とプロファイル)

アプリ(Expo と sam local)が使う Cognito や API の接続先は、プロファイルで切り替える。`APP_ENV` で選び、既定は `local`。

| APP_ENV | プロファイル | 作る人 | サインインの方式 |
| --- | --- | --- | --- |
| `local`(既定) | `.local/profiles/local.json` | `local-init` が書く | `USER_PASSWORD_AUTH`(cognito-local は SRP に対応しない) |
| `dev` | `.local/profiles/dev.json` | オーナーが置く(ひな形は `scripts/local/profile.example.dev.json`) | `USER_SRP_AUTH` |

- `.local/` は gitignore 済み。プロファイルには秘密を入れない(ID と URL だけ)。
- Expo(`apps/client` の `bun run web` など)は、プロファイルの値を `EXPO_PUBLIC_*` として受け取る。`EXPO_PUBLIC_*` はアプリのバンドルに入るので、秘密を入れない。
- sam local(`apps/api` の `bun run invoke`、`bun run start-api`)は、プロファイルから `.local/sam-env.json` を作り、`--env-vars` で渡す。local では、コンテナから届くように `127.0.0.1` を `host.docker.internal` に置き換える(トークンの `iss` は置き換えない)。
- 中身の確認:`bun scripts/local/profile.ts show`(`APP_ENV=dev bun scripts/local/profile.ts show` で dev)。

### ポート

| コンポーネント | ポート | 備考 |
| --- | --- | --- |
| TiDB(MySQL 互換) | 4000 | `root`、パスワードなし。DB は `postism` |
| TiDB status | 10080 | |
| PD(TiDB Dashboard) | 2379 | http://127.0.0.1:2379/dashboard |
| TiKV | 20160 | |
| DynamoDB Local | 8000 | |
| cognito-local | 9229 | |
| `sam local start-api`(apps/api) | 3000 | |
| `sam local start-api`(sandbox/smoke) | 3001 | |
| Expo Web(apps/client) | 8081 | |
| Expo Web(sandbox/smoke) | 8082 | |

### データの置き場(すべて gitignore 済み)

| もの | 場所 |
| --- | --- |
| TiDB(tiup の本体、コンポーネント、データ) | `.tiup/`(データは `.tiup/data/postism`) |
| DynamoDB Local | `.devenv/state/dynamodb-local` |
| cognito-local | `.cognito/` |
| 初期化の結果 | `.local/` |

### ローカル用の固定値

どれもローカルのエミュレーター用で、秘密ではない。`devenv.nix` と `scripts/local/config.ts` にある。

- AWS の認証情報: `AWS_ACCESS_KEY_ID=local`、`AWS_SECRET_ACCESS_KEY=local`、リージョン `ap-northeast-1`
- テストユーザー(cognito-local の中だけ。パスワードはどちらも `LocalPassw0rd!`):
  - `test@example.com`: MFA なし(疎通確認アプリと、MFA を使わない確認用)。
  - `mfa@example.com`: TOTP 登録済み。TOTP のシークレットは `.local/state.json` の `mfaUser.totpSecret`(ローカル用で、秘密ではない)。認証アプリに登録すれば、手で試せる。

### ローカルのユーザープールの設定(ログイン)

ログイン用のユーザープールは、dev と本番と同じ設定で作る(`scripts/local/config.ts` の `USER_POOL_SETTINGS`)。ID はメールアドレス、大文字と小文字を区別しない、パスワードは12文字以上で、英大文字、英小文字、数字、記号をすべて含む(先頭と末尾の空白は不可)、MFA は TOTP だけ、パスワードの再設定は確認済みのメール。

- 違いは MFA だけ。dev と本番は必須(ON)、ローカルは任意(OPTIONAL)。cognito-local は、MFA 必須で未登録のユーザーに出す MFA_SETUP のチャレンジに対応しないため。ローカルでは、TOTP 未登録でもサインインでトークンが出るので、アプリの側で登録を強制する(アクセストークンで登録する経路)。
- 設定を変えたあと(古いプールが残っているとき)は、`local-init` が止まって知らせる。`local-down` → `local-reset` → `local-up` で作り直す(ローカルのデータが消える)。
- cognito-local は、パスワードの規則と、大文字と小文字を区別しない設定を、保存はするが効かせない(短いパスワードも通り、大文字のメールではサインインできない)。アプリの側で、パスワードの長さを確かめ、メールを小文字にそろえてから送る。
- `bun run local:check` は、TOTP でのサインイン(`mfa@example.com`)と、サインアップ → 確認コード → TOTP の登録 → TOTP でのサインインを確かめる。

### CI(GitHub Actions)

`.github/workflows/ci.yml`。PR と main への push で、devenv(nix)の環境で次を走らせる。手元では同じコマンドで確かめられる。

```sh
bun install --frozen-lockfile
bun run typecheck   # scripts/local、apps/api、apps/client、sandbox/smoke の型チェック
bun run test        # apps/api の bun test と vitest
```

- ローカルのサービス(TiDB、DynamoDB Local、cognito-local)を起動する確認は、CI では走らせない(重いため)。
- cachix(任意):Actions の変数 `CACHIX_CACHE_NAME` と secret `CACHIX_AUTH_TOKEN` があれば、nix のビルドの成果物をキャッシュする。無くても動く(初回や更新時に tiup と cognito-local のビルドで遅くなる)。

### テスト(apps/api)

```sh
cd apps/api
bun run test          # bun test と vitest の両方
bun run test:bun      # bun test(*.test.ts)
bun run test:vitest   # vitest(*.vitest.ts)
```

- bun test は `*.test.ts` を、vitest は `*.vitest.ts` を対象にする(互いのファイルを拾わないように、名前で分ける)。
- vitest は devenv の Node 24(Lambda の `nodejs24.x` と同じメジャー版)で動く。bun test は Bun で動く。Node での挙動は vitest と `sam local invoke` で確かめる。

### AWS SAM(apps/api)

```sh
cd apps/api
bun run invoke        # bun でビルドして sam local invoke
bun run start-api     # bun でビルドして sam local start-api(3000)
curl 'http://127.0.0.1:3000/hello?name=you'
```

- `devenv shell` の中で実行する。外で実行すると、ホストの AWS の設定(プロファイルなど)を読みに行って失敗することがある。
- ビルドは `sam build` ではなく `bun build`(`dist/hello/index.mjs`)。devenv には npm を入れていない(パッケージの管理は bun)ため。

### Expo(apps/client)

```sh
cd apps/client
bun run web           # http://localhost:8081
```

iOS(シミュレーター):

```sh
cd apps/client
bun run ios
```

- devenv は nix の Apple SDK を入れず(`devenv.nix` の `apple.sdk = null`)、システムの Xcode を使う。`devenv shell` の中でも、`xcrun` は `/usr/bin/xcrun` になる。
- 初回は、Expo CLI がシミュレーターに Expo Go を入れる。
- `bun run ios` は Expo Go で動かす。Expo Go に無いネイティブのライブラリを使うときは、開発ビルド(`bunx expo run:ios`)にする。開発ビルドに要る CocoaPods は devenv に入っている。
- Expo CLI は、起動中のシミュレーターを使う。どれも起動していなければ、一覧の先頭を起動する。iPhone Duo(画面が複数ある機種)では、`simctl io screenshot` が真っ黒になったので、確認には iPhone 18 Pro などの普通の機種を使うとよい(先に `xcrun simctl boot <UDID>` で起動しておく)。
- 確認済み(2026-11-20、Xcode 27.2、iOS 27.2 のシミュレーター、Expo Go):`postism (ios)` が表示される。

### 疎通確認アプリ(sandbox/smoke、使い捨て)

Expo(Web)→ cognito-local でサインイン → Lambda(sam local start-api)→ DynamoDB Local と TiDB に読み書き、を通しで確かめる。

```sh
local-up
# ターミナル 1
cd sandbox/smoke/api && bun run start-api      # 3001
# ターミナル 2
cd sandbox/smoke/client && bun run web         # http://localhost:8082
```

画面で `test@example.com` / `LocalPassw0rd!` を入れてボタンを押すと、API の結果(DynamoDB と TiDB の読み書きの結果)が出る。

iOS(シミュレーター)で動かすときは、ターミナル2で `bun run ios` を使う。`bun run ios:auto` は、起動時にサインインから API の呼び出しまでを自動で実行する(シミュレーターでは画面の操作を自動化しにくいため)。シミュレーターはホストとネットワークを共有するので、`127.0.0.1` の cognito-local と API にそのまま届く(2026-11-20 に確認。Expo Go では http の制限で止まることはなかった)。

### 本物の LLM を使う(オーナーのみ)

LLM を使う機能はまだ無い。実装後は、ローカルの既定で偽物の実装を使い、キーは要らない方針。オーナーが手元で本物の LLM(Claude、Jev)を確かめるときの手順は [docs/local-real-llm.md](docs/local-real-llm.md) にある。キーは 1Password に置き、`op run` で起動するコマンドにだけ渡す。キーを Claude Code の会話やリポジトリに出さない。

### cognito-local で再現できないこと

ローカルで確かめられるのは、ID とパスワードのサインイン(`USER_PASSWORD_AUTH`)、リフレッシュ、トークン(RS256、JWKS)まで。

- ソーシャルサインイン(Apple、Google)と外部 IdP(SAML、OIDC): `CreateIdentityProvider` などが未実装。
- Hosted UI(マネージドログイン)と OAuth2 のエンドポイント(`/oauth2/authorize`、`/oauth2/token`、`/logout`): 無い。ドメイン(`CreateUserPoolDomain`)も未実装。
- `USER_SRP_AUTH`(Amplify の既定)と `CUSTOM_AUTH`: 未対応。ローカルでは `USER_PASSWORD_AUTH` を使う。
- トークンの `iss` は `http://127.0.0.1:9229/<poolId>`(本物は `https://cognito-idp.<region>.amazonaws.com/<poolId>`)。JWKS も http。本物用の検証(aws-jwt-verify の `CognitoJwtVerifier` など)はそのままでは使えない。
- デバイスの記憶、`GlobalSignOut`、高度なセキュリティ(リスク判定)、ユーザーのインポート、リソースサーバー(カスタムスコープ)、UI のカスタマイズ: 未実装。
- MFA は一部のみ。TOTP の登録(アクセストークンの経路)と、サインインの TOTP のチャレンジは使える。MFA 必須のときの MFA_SETUP(Session で登録する経路)、確認コードの再送(`ResendConfirmationCode`)、`AdminDeleteSoftwareToken`(認証アプリの紛失時)は無い。これらは dev で確かめる。
- メールや SMS は実際には送らない(コードはログと、`.cognito/db/<poolId>.json` に出る)。
- Lambda トリガーは、設定すれば呼べる(実際の Lambda か、ローカルの Lambda エンドポイント)。今は未設定。

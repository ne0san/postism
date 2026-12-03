/**
 * @file
 * @summary サインアップの画面
 * @description
 * サインアップの画面(メールアドレスとパスワードの入力)と確認コードの画面(確認コードの入力と再送)、
 * それぞれの送信、確認、再送のワークフローを置く。
 * 見た目は仮。画面の遷移(サインアップ、確認コード、サインインの順)は、画面の仕組み(expo-router など)を決めるときに入れる。
 */
import {
  type AuthProviderUnavailableError,
  type CodeExpiredError,
  type CodeMismatchError,
  decodeConfirmSignUpInput,
  decodeResendConfirmationCodeInput,
  decodeSignUpInput,
  type EmailAlreadyRegisteredError,
  type InvalidInputError,
  type PasswordRejectedError,
  type SignUpResult,
  type TooManyAttemptsError,
} from "@postism/auth";
import { Effect } from "effect";
import { useState } from "react";
import { Text, View } from "react-native";
import { SignUpClientLive } from "./signUpClientLive";
import { SignUpClient } from "./signUpClientService";

/**
 * @summary サインアップの画面の表示状態
 * @description
 * idle は入力待ち、code-sent は確認コードを送った後、already-registered は登録済みのメールのとき、
 * error はそれ以外の失敗のとき(message は画面に出す文)。
 */
export type SignUpView =
  | { readonly kind: "idle" }
  | { readonly kind: "code-sent"; readonly email: string; readonly destination?: string }
  | { readonly kind: "already-registered"; readonly email: string }
  | { readonly kind: "error"; readonly message: string };

/**
 * @summary 確認コードの画面の表示状態
 * @description
 * idle は入力待ち、confirmed は確認が済んだ後、resent は確認コードを送り直した後、error は失敗のとき。
 */
export type ConfirmSignUpView =
  | { readonly kind: "idle" }
  | { readonly kind: "confirmed" }
  | { readonly kind: "resent"; readonly destination?: string }
  | { readonly kind: "error"; readonly message: string };

/**
 * @summary サインアップの送信
 * @description
 * 1. 入力されたメールアドレスとパスワードを検証する(規則は @postism/auth の Email と Password を参照)
 * 2. 利用者を登録する(iOS は Cognito に、Web は BFF に送る)
 * 3. 結果を、サインアップの画面の表示状態に変える
 *
 * 登録済みのメールの場合、iOS では未確認かどうかを確かめられないので、
 * 「確認コードを再送する」と「サインインへ」を選べる表示にする。
 */
export const submitSignUp = Effect.fn("submitSignUp")(function* (input: {
  readonly email: string;
  readonly password: string;
}) {
  const client = yield* SignUpClient;
  return yield* decodeSignUpInput(input).pipe(
    Effect.flatMap((valid) => client.signUp(valid)),
    toSignUpView(input.email),
  );
});

/**
 * @summary 確認コードの確認
 * @description
 * 1. メールアドレスと確認コードを検証する(規則は @postism/auth の Email と ConfirmationCode を参照)
 * 2. 確認コードを送り、利用者を確認済みにする
 * 3. 結果を、確認コードの画面の表示状態に変える
 *
 * 確認が済んだら、サインインの画面へ進む。初回のサインインで TOTP を登録する(ログインの次の単位)。
 */
export const confirmSignUp = Effect.fn("confirmSignUp")(function* (input: {
  readonly email: string;
  readonly code: string;
}) {
  const client = yield* SignUpClient;
  return yield* decodeConfirmSignUpInput(input).pipe(
    Effect.flatMap((valid) => client.confirmSignUp(valid)),
    toConfirmSignUpView,
  );
});

/**
 * @summary 確認コードの再送
 * @description
 * 1. メールアドレスを検証する(規則は @postism/auth の Email を参照)
 * 2. 確認コードを送り直してもらう
 * 3. 結果を、確認コードの画面の表示状態に変える
 */
export const resendConfirmationCode = Effect.fn("resendConfirmationCode")(function* (input: {
  readonly email: string;
}) {
  const client = yield* SignUpClient;
  return yield* decodeResendConfirmationCodeInput(input).pipe(
    Effect.flatMap((valid) => client.resendConfirmationCode(valid)),
    toResentView,
  );
});

/**
 * @summary サインアップの結果の表示状態への変換
 * @description
 * 1. 成功なら code-sent にする
 * 2. 登録済みのメールなら already-registered にする
 * 3. それ以外の失敗なら、エラーの種類に応じた文を持つ error にする(入力の誤り、試行が多すぎる、など)
 *
 * pipe の最後に置き、送信の Effect をそのまま受け取る。
 */
const toSignUpView =
  (email: string) =>
  (
    effect: Effect.Effect<
      SignUpResult,
      InvalidInputError | PasswordRejectedError | EmailAlreadyRegisteredError | TooManyAttemptsError | AuthProviderUnavailableError
    >,
  ): Effect.Effect<SignUpView> =>
    effect.pipe(
      Effect.flatMap(() => Effect.die(`TODO: toSignUpView の成功(${email})`)),
      Effect.catch((error) => Effect.die(`TODO: toSignUpView の失敗(${error._tag})`)),
    );

/**
 * @summary 確認コードの確認の結果の表示状態への変換
 * @description
 * 1. 成功なら confirmed にする
 * 2. 失敗なら、エラーの種類に応じた文を持つ error にする(確認コードが違う、期限切れ、など)
 */
const toConfirmSignUpView = (
  effect: Effect.Effect<void, InvalidInputError | CodeMismatchError | CodeExpiredError | TooManyAttemptsError | AuthProviderUnavailableError>,
): Effect.Effect<ConfirmSignUpView> =>
  effect.pipe(
    Effect.flatMap(() => Effect.die("TODO: toConfirmSignUpView の成功")),
    Effect.catch((error) => Effect.die(`TODO: toConfirmSignUpView の失敗(${error._tag})`)),
  );

/**
 * @summary 確認コードの再送の結果の表示状態への変換
 * @description
 * 1. 成功なら、送り先を持つ resent にする
 * 2. 失敗なら、エラーの種類に応じた文を持つ error にする(試行が多すぎる、など)
 */
const toResentView = (
  effect: Effect.Effect<SignUpResult, InvalidInputError | TooManyAttemptsError | AuthProviderUnavailableError>,
): Effect.Effect<ConfirmSignUpView> =>
  effect.pipe(
    Effect.flatMap(() => Effect.die("TODO: toResentView の成功")),
    Effect.catch((error) => Effect.die(`TODO: toResentView の失敗(${error._tag})`)),
  );

/**
 * @summary サインアップの画面
 * @description
 * 1. メールアドレスとパスワードを受け取り、サインアップの送信を動かす
 * 2. 表示状態に応じて、確認コードの画面へ進むか、登録済みのときの選択肢を出すか、エラーを出す
 */
export function SignUpScreen(props: {
  readonly onCodeSent: (email: string, destination?: string) => void;
  readonly onGoToSignIn: () => void;
}) {
  const [view, setView] = useState<SignUpView>({ kind: "idle" });
  const onSubmit = (email: string, password: string) =>
    Effect.runPromise(submitSignUp({ email, password }).pipe(Effect.provide(SignUpClientLive))).then((next) => {
      setView(next);
      if (next.kind === "code-sent") props.onCodeSent(next.email, next.destination);
    });
  void onSubmit;
  return (
    <View>
      <Text>TODO: サインアップ(メールアドレス、パスワード、送信)。表示状態: {view.kind}</Text>
    </View>
  );
}

/**
 * @summary 確認コードの画面
 * @description
 * 1. 確認コードを受け取り、確認コードの確認を動かす
 * 2. 再送の操作で、確認コードの再送を動かす
 * 3. 表示状態に応じて、サインインの画面へ進むか、送り先やエラーを出す
 */
export function ConfirmSignUpScreen(props: { readonly email: string; readonly onConfirmed: () => void }) {
  const [view, setView] = useState<ConfirmSignUpView>({ kind: "idle" });
  const onConfirm = (code: string) =>
    Effect.runPromise(confirmSignUp({ email: props.email, code }).pipe(Effect.provide(SignUpClientLive))).then((next) => {
      setView(next);
      if (next.kind === "confirmed") props.onConfirmed();
    });
  const onResend = () =>
    Effect.runPromise(resendConfirmationCode({ email: props.email }).pipe(Effect.provide(SignUpClientLive))).then(setView);
  void onConfirm;
  void onResend;
  return (
    <View>
      <Text>
        TODO: 確認コード({props.email} に送ったコード、確認、再送)。表示状態: {view.kind}
      </Text>
    </View>
  );
}

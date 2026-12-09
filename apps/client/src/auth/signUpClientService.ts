/**
 * @file
 * @summary サインアップの通信窓口の定義
 * @description
 * 画面のワークフローが使う、サインアップの通信窓口(SignUpClient)のシグネチャを定める。
 * 実装はプラットフォームごとに Layer として別のファイルに置く。iOS は端末から Cognito に直接つなぎ
 * (signUpClientLive.ios.ts)、Web は BFF を通る(signUpClientLive.web.ts)。
 * 窓口をそろえることで、画面のワークフローはプラットフォームを意識せずに書ける。
 */
import type {
  AuthProviderUnavailableError,
  CodeExpiredError,
  CodeMismatchError,
  ConfirmationCode,
  Email,
  EmailAlreadyRegisteredError,
  Password,
  PasswordRejectedError,
  SignUpResult,
  TooManyAttemptsError,
} from "@postism/auth";
import { Context, type Effect } from "effect";

/**
 * @summary サインアップの通信窓口
 * @description
 * 検証済みの入力(値オブジェクト)を受け取り、Cognito か BFF に送る。
 */
export class SignUpClient extends Context.Service<
  SignUpClient,
  {
    /**
     * @summary 利用者の登録
     * @description
     * 1. メールアドレスとパスワードで利用者を登録する
     * 2. 確認コードの送り先を返す
     *
     * 確認コードのメールは Cognito が送る。
     * 未確認のまま残っている同じメールの場合、Web では BFF が確認コードを送り直して成功を返す。
     * iOS では状態を確かめられないので、EmailAlreadyRegisteredError を返す。
     */
    readonly signUp: (input: {
      readonly email: Email;
      readonly password: Password;
    }) => Effect.Effect<SignUpResult, PasswordRejectedError | EmailAlreadyRegisteredError | TooManyAttemptsError | AuthProviderUnavailableError>;

    /**
     * @summary 確認コードによる利用者の確認
     * @description
     * メールに届いた確認コードを送り、利用者を確認済みにする。確認が済むと、サーバーの PostConfirmation のトリガーがサインアップを記録する。
     */
    readonly confirmSignUp: (input: {
      readonly email: Email;
      readonly code: ConfirmationCode;
    }) => Effect.Effect<void, CodeMismatchError | CodeExpiredError | TooManyAttemptsError | AuthProviderUnavailableError>;

    /**
     * @summary 確認コードの再送
     * @description
     * 1. 確認コードのメールを送り直してもらう
     * 2. 確認コードの送り先を返す
     */
    readonly resendConfirmationCode: (input: {
      readonly email: Email;
    }) => Effect.Effect<SignUpResult, TooManyAttemptsError | AuthProviderUnavailableError>;
  }
>()("postism/client/SignUpClient") {}

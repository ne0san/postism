// ログイン:単位1(サインアップとメールの確認コード)の、クライアント側のサービスのインターフェース。スケルトン。
// iOS は端末から Cognito に直接つなぎ(signUpClientLive.ios.ts)、Web は BFF を通る(signUpClientLive.web.ts)。
// どちらも同じインターフェースにそろえ、画面はプラットフォームを意識しない。型とエラーは @postism/auth と共有する。
import type {
  AuthProviderUnavailable,
  CodeExpired,
  CodeMismatch,
  EmailAlreadyRegistered,
  InvalidEmail,
  PasswordRejected,
  PasswordTooShort,
  SignUpResult,
  TooManyAttempts,
} from "@postism/auth";
import { Context, type Effect } from "effect";

export class SignUpClient extends Context.Service<
  SignUpClient,
  {
    /**
     * サインアップする。iOS では、確認が済んでいない同じメールのユーザーがいても EmailAlreadyRegistered になる
     * (端末からは状態を確かめられないため)。Web では BFF が確認コードを送り直し、成功として返す。
     */
    readonly signUp: (input: {
      readonly email: string;
      readonly password: string;
    }) => Effect.Effect<
      SignUpResult,
      InvalidEmail | PasswordTooShort | PasswordRejected | EmailAlreadyRegistered | TooManyAttempts | AuthProviderUnavailable
    >;
    /** メールに届いた確認コードで確認する。 */
    readonly confirmSignUp: (input: {
      readonly email: string;
      readonly code: string;
    }) => Effect.Effect<void, InvalidEmail | CodeMismatch | CodeExpired | TooManyAttempts | AuthProviderUnavailable>;
    /** 確認コードを送り直す。 */
    readonly resendConfirmationCode: (input: {
      readonly email: string;
    }) => Effect.Effect<SignUpResult, InvalidEmail | TooManyAttempts | AuthProviderUnavailable>;
  }
>()("postism/client/SignUpClient") {}

/**
 * @file
 * @summary サインアップのワークフローが使うサービスの定義
 * @description
 * Cognito への入り口(CognitoGateway)、イベントの保存先(EventStore)、イベント ID の発行(EventIdGenerator)を定める。
 * ここではシグネチャだけを定め、実装(Cognito の SDK、DynamoDB)は Layer として別に作る。
 * ローカル(cognito-local)と dev の違いは、実装の側に閉じ込める。
 */
import type {
  AuthProviderUnavailableError,
  CodeExpiredError,
  CodeMismatchError,
  ConfirmationCode,
  Email,
  EmailAlreadyRegisteredError,
  EventStoreUnavailableError,
  Password,
  PasswordRejectedError,
  SignedUp,
  SignUpResult,
  SignUpStatus,
  TooManyAttemptsError,
} from "@postism/auth";
import { Context, type Effect } from "effect";

/**
 * @summary Cognito への入り口
 * @description
 * BFF が Cognito のユーザープールを操作するための窓口。
 */
export class CognitoGateway extends Context.Service<
  CognitoGateway,
  {
    /**
     * @summary 利用者の作成
     * @description
     * 1. Web(BFF)用のクライアント ID で、メールアドレスとパスワードの利用者を作る
     * 2. Cognito のエラーを、共有のエラーに変える
     *
     * 確認コードのメールは Cognito が送る。
     */
    readonly createUser: (input: {
      readonly email: Email;
      readonly password: Password;
    }) => Effect.Effect<SignUpResult, EmailAlreadyRegisteredError | PasswordRejectedError | TooManyAttemptsError | AuthProviderUnavailableError>;

    /**
     * @summary 確認コードによる利用者の確認
     * @description
     * 1. メールに届いた確認コードを Cognito で確かめる
     * 2. Cognito のエラーを、共有のエラーに変える
     *
     * 確認が済むと、Cognito が PostConfirmation のトリガーを呼ぶ(サインアップ記録のワークフローを参照)。
     */
    readonly confirmUser: (input: {
      readonly email: Email;
      readonly code: ConfirmationCode;
    }) => Effect.Effect<void, CodeMismatchError | CodeExpiredError | TooManyAttemptsError | AuthProviderUnavailableError>;

    /**
     * @summary 確認コードの再送
     * @description
     * 1. Cognito に、確認コードのメールを送り直してもらう
     * 2. 送り先を返す
     *
     * ローカルの cognito-local はこの操作に対応しないので、dev で確かめる。
     */
    readonly resendConfirmationCode: (input: {
      readonly email: Email;
    }) => Effect.Effect<SignUpResult, TooManyAttemptsError | AuthProviderUnavailableError>;

    /**
     * @summary 同じメールのユーザーの状態の確認
     * @description
     * 1. 管理者の操作で、メールアドレスのユーザーを探す
     * 2. いない、未確認、確認済みのどれかを返す
     *
     * BFF の実行ロールに、管理者の操作の権限が要る。
     */
    readonly getSignUpStatus: (input: { readonly email: Email }) => Effect.Effect<SignUpStatus, AuthProviderUnavailableError>;
  }
>()("postism/auth/CognitoGateway") {}

/**
 * @summary イベントの保存先
 * @description
 * DynamoDB のイベントのテーブルへの書き込みの窓口。
 */
export class EventStore extends Context.Service<
  EventStore,
  {
    /**
     * @summary イベントの一度だけの追加
     * @description
     * 1. 冪等キーのイベントが既にあるかを、条件付きの書き込みで確かめる
     * 2. 無ければ追加して "appended" を、あれば何もせず "already-exists" を返す
     *
     * Cognito がトリガーをやり直しても、同じイベントを二度書かないため。
     */
    readonly appendOnce: (input: {
      readonly event: SignedUp;
      readonly idempotencyKey: string;
    }) => Effect.Effect<"appended" | "already-exists", EventStoreUnavailableError>;
  }
>()("postism/auth/EventStore") {}

/**
 * @summary イベント ID の発行
 * @description
 * 時刻の順に並ぶ ID(ULID)を発行する窓口。
 */
export class EventIdGenerator extends Context.Service<
  EventIdGenerator,
  {
    /**
     * @summary 新しいイベント ID
     * @description
     * ULID を1つ発行する。テストで固定の ID に差し替えられるよう、サービスにしている。
     */
    readonly next: Effect.Effect<string>;
  }
>()("postism/auth/EventIdGenerator") {}

/**
 * @file
 * @summary サインアップのワークフローが使うサービスの定義
 * @description
 * Cognito への入り口(CognitoGateway)と、イベントの保存先(EventStore)を定める。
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
  EventSequenceConflictError,
  EventStoreUnavailableError,
  Password,
  PasswordRejectedError,
  SignedUp,
  SignUpResult,
  SignUpStatus,
  StreamHead,
  TooManyAttemptsError,
  UserId,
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
 * DynamoDB のイベントのテーブルの読み書きの窓口。
 * イベントのテーブルは、pk がユーザー ID、sk が数値の連番(1から始まる)で、イベントだけを入れる。連番がイベントの ID になる。
 *
 * 冪等キーは、別のテーブル(pk がユーザー ID、sk が冪等キー)に置く。
 * 利用者のイベント(冪等キーを持つもの)は、イベントの追加とキーの追加を1つのトランザクション(TransactWriteItems)で書く。
 * イベント側には連番の条件を、キー側にはキーがまだ無いこと(attribute_not_exists)の条件を付ける。
 * SignedUp は自動のイベントで冪等キーを持たないので、イベントのテーブルへの条件付きの書き込みだけになる。
 */
export class EventStore extends Context.Service<
  EventStore,
  {
    /**
     * @summary ユーザーのイベントの列の末尾の読み取り
     * @description
     * そのユーザーの最後のイベントの連番を返す。イベントが1つも無ければ、lastSeq を null にして返す。
     *
     * DynamoDB では、ユーザーのパーティションを順序キーの降順に1件だけ読む。
     * 強い整合性の読み取り前提
     */
    readonly readStreamHead: (input: { readonly userId: UserId }) => Effect.Effect<StreamHead, EventStoreUnavailableError>;

    /**
     * @summary 連番の条件付きのイベントの追加
     * @description
     * 1. 連番を expectedLastSeq の次に決める(expectedLastSeq が null なら1)
     * 2. その連番のイベントがまだ無いことを条件に書く
     * 3. 書いた連番を返す
     *
     * 先にほかの処理が同じ連番を書いていたら、EventSequenceConflictError を返す。
     * 同じユーザーのイベントを同時に書こうとしても、片方だけが通る。
     * 今は冪等キーを持たないイベント(SignedUp)だけを扱う。利用者のイベントを扱う単位で、冪等キーの引数を足す。
     */
    readonly append: (input: {
      readonly event: SignedUp;
      readonly expectedLastSeq: number | null;
    }) => Effect.Effect<{ readonly seq: number }, EventSequenceConflictError | EventStoreUnavailableError>;
  }
>()("postism/auth/EventStore") {}

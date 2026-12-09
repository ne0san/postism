/**
 * @file
 * @summary ログインのエラー
 * @description
 * 入力の検証、Cognito、イベントの保存先で起きるエラーを、種類ごとに定義する。
 * API(BFF)とクライアントで同じエラーを使い、画面での出し分けと HTTP の応答への変換をそろえる。
 */
import { Data } from "effect";

/**
 * @summary 要求の形の誤りエラー
 * @description
 * 本文が JSON でない、項目が足りない、などのときに返す。
 */
export class InvalidRequestError extends Data.TaggedError("InvalidRequestError")<{ readonly reason: string }> {}

/**
 * @summary メールアドレスの形の誤りエラー
 */
export class InvalidEmailError extends Data.TaggedError("InvalidEmailError")<{}> {}

/**
 * @summary パスワードの規則の違反
 * @description
 * too-short は12文字未満、
 * missing-uppercase、missing-lowercase、missing-number、missing-symbol はそれぞれの文字の種類が含まれていない、
 * edge-whitespace は先頭か末尾が空白。
 */
export type PasswordViolation =
  | "too-short"
  | "missing-uppercase"
  | "missing-lowercase"
  | "missing-number"
  | "missing-symbol"
  | "edge-whitespace";

/**
 * @summary パスワードの規則の違反エラー
 * @description
 * 違反をすべて集めて返す。画面で、足りない条件をまとめて知らせるため。
 */
export class InvalidPasswordError extends Data.TaggedError("InvalidPasswordError")<{
  readonly violations: ReadonlyArray<PasswordViolation>;
}> {}

/**
 * @summary 確認コードの形の誤りエラー
 * @description
 * 6桁の数字でないときに返す。Cognito に問い合わせる前に分かる誤り。
 */
export class InvalidConfirmationCodeError extends Data.TaggedError("InvalidConfirmationCodeError")<{}> {}

/**
 * @summary 入力の誤りをまとめたエラー
 * @description
 * 1つの入力に含まれる項目の誤りを、すべて集めて返す。画面で、誤りのある項目をまとめて知らせるため。
 */
export class InvalidInputError extends Data.TaggedError("InvalidInputError")<{
  readonly errors: ReadonlyArray<InvalidEmailError | InvalidPasswordError | InvalidConfirmationCodeError>;
}> {}

/**
 * @summary Cognito によるパスワードの拒否エラー
 * @description
 * アプリの検証は通ったが、Cognito の規則で拒まれたときに返す。
 */
export class PasswordRejectedError extends Data.TaggedError("PasswordRejectedError")<{}> {}

/**
 * @summary 登録済みのメールアドレスエラー
 * @description
 * 確認済みのユーザーが同じメールで登録されているときに返す。
 * iOS では、未確認のユーザーとの区別がつかない(端末からは状態を確かめられない)。
 */
export class EmailAlreadyRegisteredError extends Data.TaggedError("EmailAlreadyRegisteredError")<{}> {}

/**
 * @summary 確認コードの不一致エラー
 */
export class CodeMismatchError extends Data.TaggedError("CodeMismatchError")<{}> {}

/**
 * @summary 確認コードの期限切れエラー
 * @description
 * 確認コードの有効期限は24時間。
 */
export class CodeExpiredError extends Data.TaggedError("CodeExpiredError")<{}> {}

/**
 * @summary 試行回数の超過エラー
 * @description
 * Cognito の回数の制限に当たったときに返す。
 */
export class TooManyAttemptsError extends Data.TaggedError("TooManyAttemptsError")<{}> {}

/**
 * @summary Cognito の利用不可エラー
 * @description
 * Cognito に届かない、または想定していない応答が返ったときに返す。
 */
export class AuthProviderUnavailableError extends Data.TaggedError("AuthProviderUnavailableError")<{
  readonly cause: unknown;
}> {}

/**
 * @summary イベントの保存先の利用不可エラー
 */
export class EventStoreUnavailableError extends Data.TaggedError("EventStoreUnavailableError")<{
  readonly cause: unknown;
}> {}

/**
 * @summary イベントの連番の競合エラー
 * @description
 * 書こうとした連番のイベントを、先にほかの処理が書いていたときに返す。
 * 同じユーザーのイベントを同時に書こうとしても、片方だけが通るようにするため。
 */
export class EventSequenceConflictError extends Data.TaggedError("EventSequenceConflictError")<{}> {}

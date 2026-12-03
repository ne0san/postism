/**
 * @file
 * @summary ログインのエラー
 * @description
 * 1. 入力の検証、Cognito、イベントの保存先で起きるエラーを、種類ごとに定義する
 *
 * API(BFF)とクライアントで同じエラーを使い、画面での出し分けと HTTP の応答への変換をそろえる。
 */
import { Data } from "effect";

/**
 * @summary 要求の形の誤り
 * @description
 * 本文が JSON でない、項目が足りない、などのときに返す。
 */
export class InvalidRequest extends Data.TaggedError("InvalidRequest")<{ readonly reason: string }> {}

/**
 * @summary メールアドレスの形の誤り
 */
export class InvalidEmail extends Data.TaggedError("InvalidEmail")<{}> {}

/**
 * @summary パスワードの長さ不足
 */
export class PasswordTooShort extends Data.TaggedError("PasswordTooShort")<{ readonly minLength: number }> {}

/**
 * @summary 確認コードの形の誤り
 * @description
 * 6桁の数字でないときに返す。Cognito に問い合わせる前に分かる誤り。
 */
export class InvalidConfirmationCode extends Data.TaggedError("InvalidConfirmationCode")<{}> {}

/**
 * @summary Cognito によるパスワードの拒否
 * @description
 * アプリの検証は通ったが、Cognito の規則で拒まれたときに返す。
 */
export class PasswordRejected extends Data.TaggedError("PasswordRejected")<{}> {}

/**
 * @summary 登録済みのメールアドレス
 * @description
 * 確認済みのユーザーが同じメールで登録されているときに返す。
 *
 * iOS では、未確認のユーザーとの区別がつかない(端末からは状態を確かめられない)。
 */
export class EmailAlreadyRegistered extends Data.TaggedError("EmailAlreadyRegistered")<{}> {}

/**
 * @summary 確認コードの不一致
 */
export class CodeMismatch extends Data.TaggedError("CodeMismatch")<{}> {}

/**
 * @summary 確認コードの期限切れ
 * @description
 * 確認コードの有効期限は24時間。
 */
export class CodeExpired extends Data.TaggedError("CodeExpired")<{}> {}

/**
 * @summary 試行回数の超過
 * @description
 * Cognito の回数の制限に当たったときに返す。
 */
export class TooManyAttempts extends Data.TaggedError("TooManyAttempts")<{}> {}

/**
 * @summary Cognito の利用不可
 * @description
 * Cognito に届かない、または想定していない応答が返ったときに返す。
 */
export class AuthProviderUnavailable extends Data.TaggedError("AuthProviderUnavailable")<{ readonly cause: unknown }> {}

/**
 * @summary イベントの保存先の利用不可
 */
export class EventStoreUnavailable extends Data.TaggedError("EventStoreUnavailable")<{ readonly cause: unknown }> {}

// ログイン:単位1(サインアップとメールの確認コード)の型と、入力の確かめ方。スケルトン。
// API(BFF)とクライアント(iOS、Web)で共有する。規則(パスワードの長さ、メールのそろえ方)を両方で同じにするため。
import { Data, Effect, Schema } from "effect";

/** パスワードの最小の長さ。ユーザープールの設定と同じ値。cognito-local はこの規則を効かせないので、アプリでも確かめる。 */
export const MIN_PASSWORD_LENGTH = 12;

/** 小文字にそろえ、形を確かめたメールアドレス。 */
export type Email = string & { readonly _brand: "Email" };

/** Cognito のユーザーの識別子(`sub`)。アプリのユーザー ID として使う(L5a で決定)。 */
export type UserId = string & { readonly _brand: "UserId" };

// ---- 入出力 ----

export const SignUpRequest = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
});
export type SignUpRequest = typeof SignUpRequest.Type;

export type SignUpResult = {
  /** 確認コードの入力が要るか。ふつうは true。 */
  readonly confirmationRequired: boolean;
  /** 確認コードの送り先(一部を伏せた形。例:t***@e***)。 */
  readonly codeDeliveryDestination?: string;
};

export const ConfirmSignUpRequest = Schema.Struct({
  email: Schema.String,
  code: Schema.String,
});
export type ConfirmSignUpRequest = typeof ConfirmSignUpRequest.Type;

export const ResendConfirmationCodeRequest = Schema.Struct({
  email: Schema.String,
});
export type ResendConfirmationCodeRequest = typeof ResendConfirmationCodeRequest.Type;

/** 同じメールのユーザーの状態。BFF だけが管理者の操作で確かめられる。 */
export type SignUpStatus = "not-found" | "unconfirmed" | "confirmed";

// ---- イベント(0026 の「サインアップされた」) ----

export const SignedUp = Schema.Struct({
  /** イベント ID(ULID)。 */
  eventId: Schema.String,
  type: Schema.Literal("SignedUp"),
  /** メールの確認が済んだ日時(ISO 8601)。 */
  occurredAt: Schema.String,
  /** 持ち主のユーザー ID(Cognito の sub)。 */
  userId: Schema.String,
  actor: Schema.Literal("user"),
});
export type SignedUp = typeof SignedUp.Type;

// ---- エラー ----

/** 入力の形が正しくない(JSON でない、項目が足りない)。 */
export class InvalidRequest extends Data.TaggedError("InvalidRequest")<{ readonly reason: string }> {}
/** メールアドレスの形が正しくない。 */
export class InvalidEmail extends Data.TaggedError("InvalidEmail")<{}> {}
/** パスワードが短い。 */
export class PasswordTooShort extends Data.TaggedError("PasswordTooShort")<{ readonly minLength: number }> {}
/** Cognito がパスワードを受け付けなかった(規則の違反など)。 */
export class PasswordRejected extends Data.TaggedError("PasswordRejected")<{}> {}
/** メールアドレスが登録済み(確認済みのユーザー。iOS では未確認のユーザーとの区別がつかない)。 */
export class EmailAlreadyRegistered extends Data.TaggedError("EmailAlreadyRegistered")<{}> {}
/** 確認コードが違う。 */
export class CodeMismatch extends Data.TaggedError("CodeMismatch")<{}> {}
/** 確認コードの期限(24時間)が切れた。 */
export class CodeExpired extends Data.TaggedError("CodeExpired")<{}> {}
/** 試行が多すぎる(Cognito の制限)。 */
export class TooManyAttempts extends Data.TaggedError("TooManyAttempts")<{}> {}
/** Cognito に届かない、または想定外の応答が返った。 */
export class AuthProviderUnavailable extends Data.TaggedError("AuthProviderUnavailable")<{ readonly cause: unknown }> {}
/** イベントの保存先に届かない。 */
export class EventStoreUnavailable extends Data.TaggedError("EventStoreUnavailable")<{ readonly cause: unknown }> {}

// ---- 入力の確かめ方 ----

/** メールアドレスを小文字にそろえ、形を確かめる。 */
export const normalizeEmail = (raw: string): Effect.Effect<Email, InvalidEmail> =>
  // TODO: 前後の空白を除き、小文字にそろえ、形を確かめる(0027 の「正規化を保存時と検索時でそろえる」と同じ規則にする)。
  Effect.die(`TODO: normalizeEmail(${raw.length})`);

/** パスワードの長さを確かめる。 */
export const checkPassword = (password: string): Effect.Effect<void, PasswordTooShort> =>
  // TODO: MIN_PASSWORD_LENGTH 未満なら PasswordTooShort。
  Effect.die(`TODO: checkPassword(${password.length})`);

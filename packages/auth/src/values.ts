/**
 * @file
 * @summary ログインで使う値オブジェクト
 * @description
 * 1. メールアドレス、パスワード、確認コード、ユーザー ID を、Schema で定義する
 * 2. それぞれ、入力の文字列を検証し、ブランド付きの型に変える
 *
 * API(BFF)とクライアント(iOS、Web)で同じ規則を使うため、共有のパッケージに置く。
 */
import { Schema, SchemaTransformation } from "effect";

/**
 * @summary パスワードの最小の長さ
 * @description
 * ユーザープールの設定と同じ値。cognito-local はこの規則を効かせないので、アプリでも確かめる。
 */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * @summary メールアドレス
 * @description
 * 1. 前後の空白を除く
 * 2. 小文字にそろえる
 * 3. 「名前@ドメイン.トップレベル」の形かを確かめる
 *
 * 保存するときと探すときで同じ形になるよう、Cognito に渡す前に必ずこの形にする。
 * Cognito のユーザープールも大文字と小文字を区別しない設定だが、cognito-local はその設定を効かせない。
 */
export const Email = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim()),
  Schema.decode(SchemaTransformation.toLowerCase()),
  Schema.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
  Schema.brand("Email"),
);
export type Email = typeof Email.Type;

/**
 * @summary パスワード
 * @description
 * 1. MIN_PASSWORD_LENGTH 文字以上かを確かめる
 *
 * 文字種は強制せず、長さだけで確かめる(ユーザープールの設定と同じ)。
 * 前後の空白も、パスワードの一部としてそのまま扱う。
 */
export const Password = Schema.String.pipe(
  Schema.check(Schema.isMinLength(MIN_PASSWORD_LENGTH)),
  Schema.brand("Password"),
);
export type Password = typeof Password.Type;

/**
 * @summary メールの確認コード
 * @description
 * 1. 前後の空白を除く
 * 2. 6桁の数字かを確かめる
 *
 * Cognito がメールで送るコードの形に合わせる。
 */
export const ConfirmationCode = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim()),
  Schema.check(Schema.isPattern(/^\d{6}$/)),
  Schema.brand("ConfirmationCode"),
);
export type ConfirmationCode = typeof ConfirmationCode.Type;

/**
 * @summary ユーザー ID
 * @description
 * 1. 空でない文字列かを確かめる
 *
 * Cognito のユーザーの識別子(sub)を、そのままアプリのユーザー ID にする。
 */
export const UserId = Schema.NonEmptyString.pipe(Schema.brand("UserId"));
export type UserId = typeof UserId.Type;

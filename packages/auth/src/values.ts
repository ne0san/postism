/**
 * @file
 * @summary ログインで使う値オブジェクト
 * @description
 * メールアドレス、パスワード、確認コード、ユーザー ID を Schema で定義する。
 * API(BFF)とクライアント(iOS、Web)で同じ規則を使うため、共有のパッケージに置く。
 */
import { Schema, SchemaTransformation } from "effect";
import isEmail from "validator/lib/isEmail";
import type { PasswordViolation } from "./errors";

/**
 * @summary パスワードの最小の長さ
 * @description
 * ユーザープールの設定と同じ値。cognito-local はこの規則を効かせないので、アプリでも確かめる。
 */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * @summary パスワードに使える記号
 * @description
 * Cognito が記号として数える文字と同じもの。
 */
export const PASSWORD_SYMBOLS = "^$*.[]{}()?\"!@#%&/\\,><':;|_~`=+-";

/**
 * @summary メールアドレス
 * @description
 * 1. 前後の空白を除く
 * 2. 小文字にそろえる
 * 3. メールアドレスの形かを確かめる(validator の isEmail を使う)
 *
 * 保存するときと探すときで同じ形になるよう、Cognito に渡す前に必ずこの形にする。
 * 形の検証は一般的なライブラリに任せる。届くかどうかは、確認コードのメールで確かめる。
 */
export const Email = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim()),
  Schema.decode(SchemaTransformation.toLowerCase()),
  Schema.check(Schema.makeFilter((value: string) => isEmail(value))),
  Schema.brand("Email"),
);
export type Email = typeof Email.Type;

/**
 * @summary パスワードの規則の違反の一覧
 * @description
 * 1. 12文字未満かを確かめる
 * 2. 英大文字、英小文字、数字、記号がそれぞれ含まれているかを確かめる
 * 3. 先頭か末尾が空白かを確かめる
 * 4. 当てはまった違反をすべて返す(違反が無ければ空の一覧)
 *
 * パスワードは、利用者の入力を変えないため、空白を除かない。Cognito は先頭と末尾の空白を受け付けないので、誤りとして知らせる。
 */
export const passwordViolations = (raw: string): ReadonlyArray<PasswordViolation> => {
  const checks: ReadonlyArray<readonly [PasswordViolation, boolean]> = [
    ["too-short", raw.length < MIN_PASSWORD_LENGTH],
    ["missing-uppercase", !/[A-Z]/.test(raw)],
    ["missing-lowercase", !/[a-z]/.test(raw)],
    ["missing-number", !/[0-9]/.test(raw)],
    ["missing-symbol", ![...raw].some((c) => PASSWORD_SYMBOLS.includes(c))],
    ["edge-whitespace", /^\s|\s$/.test(raw)],
  ];
  return checks.filter(([, violated]) => violated).map(([violation]) => violation);
};

/**
 * @summary パスワード
 * @description
 * 規則の違反が無いことを確かめる(規則は passwordViolations を参照)。
 */
export const Password = Schema.String.pipe(
  Schema.check(Schema.makeFilter((value: string) => passwordViolations(value).length === 0)),
  Schema.brand("Password"),
);
export type Password = typeof Password.Type;

/**
 * @summary メールの確認コード
 * @description
 * 前後の空白を除き、6桁の数字かを確かめる。Cognito がメールで送るコードの形に合わせる。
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
 * Cognito のユーザーの識別子(sub)を、そのままアプリのユーザー ID にする。空でない文字列かを確かめる。
 */
export const UserId = Schema.NonEmptyString.pipe(Schema.brand("UserId"));
export type UserId = typeof UserId.Type;

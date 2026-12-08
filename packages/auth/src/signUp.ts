/**
 * @file
 * @summary サインアップの入力と結果
 * @description
 * サインアップ、確認コードの確認、確認コードの再送の入力を検証して値オブジェクトに変える関数と、
 * サインアップの結果、同じメールのユーザーの状態の型を置く。入力の検証は、API(BFF)とクライアントで同じ関数を使う。
 */
import { Effect, Result, Schema } from "effect";
import {
  InvalidConfirmationCodeError,
  InvalidEmailError,
  InvalidInputError,
  InvalidPasswordError,
} from "./errors";
import { ConfirmationCode, Email, Password, passwordViolations } from "./values";

/**
 * @summary サインアップの結果
 * @description
 * confirmationRequired は確認コードの入力が要るか(ふつうは true)、
 * codeDeliveryDestination は確認コードの送り先(一部を伏せた形。例:t***@e***)。
 */
export type SignUpResult = {
  readonly confirmationRequired: boolean;
  readonly codeDeliveryDestination?: string;
};

/**
 * @summary 同じメールのユーザーの状態
 * @description
 * not-found はユーザーがいない、
 * unconfirmed は確認コードを入力していない、
 * confirmed は確認済み。
 *
 * BFF だけが管理者の操作で確かめられる。
 */
export type SignUpStatus = "not-found" | "unconfirmed" | "confirmed";

/**
 * @summary サインアップの入力の検証
 * @description
 * 1. メールアドレスとパスワードを並行して検証する(規則は Email と passwordViolations を参照)
 * 2. どちらかに誤りがあれば、誤りをすべて集めた InvalidInputError を返す
 * 3. 両方が通ったら、値オブジェクトの組を返す
 */
export const decodeSignUpInput = (input: { readonly email: string; readonly password: string }) =>
  Effect.all(
    { email: decodeEmail(input.email), password: decodePassword(input.password) },
    { concurrency: "unbounded", mode: "result" },
  ).pipe(Effect.flatMap(collectInputErrors));

/**
 * @summary 確認コードの確認の入力の検証
 * @description
 * 1. メールアドレスと確認コードを並行して検証する(規則は Email と ConfirmationCode を参照)
 * 2. どちらかに誤りがあれば、誤りをすべて集めた InvalidInputError を返す
 * 3. 両方が通ったら、値オブジェクトの組を返す
 */
export const decodeConfirmSignUpInput = (input: { readonly email: string; readonly code: string }) =>
  Effect.all(
    { email: decodeEmail(input.email), code: decodeConfirmationCode(input.code) },
    { concurrency: "unbounded", mode: "result" },
  ).pipe(Effect.flatMap(collectInputErrors));

/**
 * @summary 確認コードの再送の入力の検証
 * @description
 * メールアドレスを検証し(規則は Email を参照)、誤りがあれば InvalidInputError を返す。
 */
export const decodeResendConfirmationCodeInput = (input: { readonly email: string }) =>
  Effect.all({ email: decodeEmail(input.email) }, { concurrency: "unbounded", mode: "result" }).pipe(
    Effect.flatMap(collectInputErrors),
  );

/**
 * @summary メールアドレスの検証
 * @description
 * Schema の誤りを InvalidEmailError に変える。
 */
const decodeEmail = (raw: string): Effect.Effect<Email, InvalidEmailError> =>
  Schema.decodeUnknownEffect(Email)(raw).pipe(Effect.mapError(() => new InvalidEmailError()));

/**
 * @summary パスワードの検証
 * @description
 * Schema の誤りを、違反の一覧を持つ InvalidPasswordError に変える。
 */
const decodePassword = (raw: string): Effect.Effect<Password, InvalidPasswordError> =>
  Schema.decodeUnknownEffect(Password)(raw).pipe(
    Effect.mapError(() => new InvalidPasswordError({ violations: passwordViolations(raw) })),
  );

/**
 * @summary 確認コードの検証
 * @description
 * Schema の誤りを InvalidConfirmationCodeError に変える。
 */
const decodeConfirmationCode = (raw: string): Effect.Effect<ConfirmationCode, InvalidConfirmationCodeError> =>
  Schema.decodeUnknownEffect(ConfirmationCode)(raw).pipe(Effect.mapError(() => new InvalidConfirmationCodeError()));

type FieldError = InvalidEmailError | InvalidPasswordError | InvalidConfirmationCodeError;

/** 検証の結果(Result)から、成功の値の型を取り出す。 */
type SuccessValue<R> = R extends Result.Result<infer A, unknown> ? A : never;

/**
 * @summary 項目ごとの検証の結果のまとめ
 * @description
 * 1. 失敗した項目のエラーをすべて集める
 * 2. 1つでもあれば InvalidInputError を返す
 * 3. 無ければ、成功した値の組を返す
 */
const collectInputErrors = <Fields extends Record<string, Result.Result<unknown, FieldError>>>(
  results: Fields,
): Effect.Effect<{ readonly [K in keyof Fields]: SuccessValue<Fields[K]> }, InvalidInputError> => {
  const entries = Object.entries(results) as ReadonlyArray<readonly [string, Result.Result<unknown, FieldError>]>;
  const errors = entries.flatMap(([, r]) => (Result.isFailure(r) ? [r.failure] : []));
  if (errors.length > 0) return Effect.fail(new InvalidInputError({ errors }));
  const values = entries.flatMap(([key, r]) => (Result.isSuccess(r) ? [[key, r.success] as const] : []));
  return Effect.succeed(Object.fromEntries(values) as { readonly [K in keyof Fields]: SuccessValue<Fields[K]> });
};

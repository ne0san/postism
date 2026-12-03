/**
 * @file
 * @summary サインアップの入力と結果
 * @description
 * 1. サインアップ、確認コードの確認、確認コードの再送の入力を検証し、値オブジェクトに変える
 * 2. サインアップの結果と、同じメールのユーザーの状態の型を定める
 *
 * 入力の検証は、API(BFF)とクライアントの両方で同じ関数を使う。
 */
import { Effect, Schema } from "effect";
import { InvalidConfirmationCode, InvalidEmail, PasswordTooShort } from "./errors";
import { ConfirmationCode, Email, MIN_PASSWORD_LENGTH, Password } from "./values";

/**
 * @summary サインアップの結果
 * @description
 * confirmationRequired は、確認コードの入力が要るか(ふつうは true)。
 * codeDeliveryDestination は、確認コードの送り先(一部を伏せた形。例:t***@e***)。
 */
export type SignUpResult = {
  readonly confirmationRequired: boolean;
  readonly codeDeliveryDestination?: string;
};

/**
 * @summary 同じメールのユーザーの状態
 * @description
 * not-found はユーザーがいない、unconfirmed は確認コードを入力していない、confirmed は確認済み。
 *
 * BFF だけが管理者の操作で確かめられる。
 */
export type SignUpStatus = "not-found" | "unconfirmed" | "confirmed";

/**
 * @summary サインアップの入力の検証
 * @description
 * 1. メールアドレスを検証する(規則は Email を参照)
 * 2. パスワードを検証する(規則は Password を参照)
 * 3. 両方が通ったら、値オブジェクトの組を返す
 *
 * 画面で出し分けられるよう、Schema の誤りを InvalidEmail と PasswordTooShort に変える。
 */
export const decodeSignUpInput = (input: {
  readonly email: string;
  readonly password: string;
}): Effect.Effect<{ readonly email: Email; readonly password: Password }, InvalidEmail | PasswordTooShort> =>
  Effect.all({
    email: decodeEmail(input.email),
    password: Schema.decodeUnknownEffect(Password)(input.password).pipe(
      Effect.mapError(() => new PasswordTooShort({ minLength: MIN_PASSWORD_LENGTH })),
    ),
  });

/**
 * @summary 確認コードの確認の入力の検証
 * @description
 * 1. メールアドレスを検証する(規則は Email を参照)
 * 2. 確認コードを検証する(規則は ConfirmationCode を参照)
 */
export const decodeConfirmSignUpInput = (input: {
  readonly email: string;
  readonly code: string;
}): Effect.Effect<{ readonly email: Email; readonly code: ConfirmationCode }, InvalidEmail | InvalidConfirmationCode> =>
  Effect.all({
    email: decodeEmail(input.email),
    code: Schema.decodeUnknownEffect(ConfirmationCode)(input.code).pipe(
      Effect.mapError(() => new InvalidConfirmationCode()),
    ),
  });

/**
 * @summary 確認コードの再送の入力の検証
 * @description
 * 1. メールアドレスを検証する(規則は Email を参照)
 */
export const decodeResendConfirmationCodeInput = (input: {
  readonly email: string;
}): Effect.Effect<{ readonly email: Email }, InvalidEmail> => Effect.all({ email: decodeEmail(input.email) });

/**
 * @summary メールアドレスの検証
 * @description
 * Schema の誤りを InvalidEmail に変える。
 */
const decodeEmail = (raw: string): Effect.Effect<Email, InvalidEmail> =>
  Schema.decodeUnknownEffect(Email)(raw).pipe(Effect.mapError(() => new InvalidEmail()));

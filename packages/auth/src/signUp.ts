/**
 * @file
 * @summary サインアップの入力と結果
 * @description
 * サインアップ、確認コードの確認、確認コードの再送の入力を検証して値オブジェクトに変える関数と、
 * サインアップの結果、同じメールのユーザーの状態の型を置く。入力の検証は、API(BFF)とクライアントで同じ関数を使う。
 */
import { Effect, Schema, type SchemaIssue } from "effect";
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
 * @summary サインアップの入力
 * @description
 * メールアドレスとパスワードの組。それぞれの規則は Email と Password を参照。
 */
export const SignUpInput = Schema.Struct({ email: Email, password: Password });

/**
 * @summary 確認コードの確認の入力
 * @description
 * メールアドレスと確認コードの組。それぞれの規則は Email と ConfirmationCode を参照。
 */
export const ConfirmSignUpInput = Schema.Struct({ email: Email, code: ConfirmationCode });

/**
 * @summary 確認コードの再送の入力
 * @description
 * メールアドレスだけ。規則は Email を参照。
 */
export const ResendConfirmationCodeInput = Schema.Struct({ email: Email });

/**
 * @summary サインアップの入力の検証
 * @description
 * 1. SignUpInput で、すべての項目を検証する(誤りは最初の1つで止めず、すべて集める)
 * 2. 誤りがあれば、項目ごとのエラーに変えて InvalidInputError で返す
 * 3. 通ったら、値オブジェクトの組を返す
 */
export const decodeSignUpInput = (input: { readonly email: string; readonly password: string }) =>
  Schema.decodeUnknownEffect(SignUpInput)(input, { errors: "all" }).pipe(
    Effect.mapError((error) => toInvalidInputError(error.issue, input)),
  );

/**
 * @summary 確認コードの確認の入力の検証
 * @description
 * 1. ConfirmSignUpInput で、すべての項目を検証する(誤りはすべて集める)
 * 2. 誤りがあれば、項目ごとのエラーに変えて InvalidInputError で返す
 * 3. 通ったら、値オブジェクトの組を返す
 */
export const decodeConfirmSignUpInput = (input: { readonly email: string; readonly code: string }) =>
  Schema.decodeUnknownEffect(ConfirmSignUpInput)(input, { errors: "all" }).pipe(
    Effect.mapError((error) => toInvalidInputError(error.issue, input)),
  );

/**
 * @summary 確認コードの再送の入力の検証
 * @description
 * ResendConfirmationCodeInput で検証し、誤りがあれば InvalidInputError で返す。
 */
export const decodeResendConfirmationCodeInput = (input: { readonly email: string }) =>
  Schema.decodeUnknownEffect(ResendConfirmationCodeInput)(input, { errors: "all" }).pipe(
    Effect.mapError((error) => toInvalidInputError(error.issue, input)),
  );

/**
 * @summary Schema の誤りの、項目ごとのエラーへの変換
 * @description
 * 1. Schema が集めた誤りを、項目(email、password、code)ごとに取り出す
 * 2. 項目に応じて InvalidEmailError、InvalidPasswordError、InvalidConfirmationCodeError に変える
 * 3. まとめて InvalidInputError にする
 *
 * パスワードは、画面で足りない条件をまとめて知らせるため、入力から違反の一覧を求め直して持たせる。
 */
const toInvalidInputError = (
  issue: SchemaIssue.Issue,
  input: { readonly [field: string]: string | undefined },
): InvalidInputError => {
  const fields = issue._tag === "Composite" ? issue.issues : [issue];
  const errors = fields.flatMap((field): ReadonlyArray<InvalidEmailError | InvalidPasswordError | InvalidConfirmationCodeError> => {
    const name = field._tag === "Pointer" ? field.path[0] : undefined;
    switch (name) {
      case "email":
        return [new InvalidEmailError()];
      case "password":
        return [new InvalidPasswordError({ violations: passwordViolations(input.password ?? "") })];
      case "code":
        return [new InvalidConfirmationCodeError()];
      default:
        return [];
    }
  });
  return new InvalidInputError({ errors });
};

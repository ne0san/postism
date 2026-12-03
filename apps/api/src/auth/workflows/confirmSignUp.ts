/**
 * @file
 * @summary 確認コード確認のワークフロー
 * @description
 * メールに届いた確認コードで、利用者を確認済みにする。確認が済むと、Cognito が PostConfirmation のトリガーを呼び、
 * サインアップ記録のワークフローが動く。
 */
import { decodeConfirmSignUpInput } from "@postism/auth";
import { Effect } from "effect";
import { CognitoGateway } from "../services";

/**
 * @summary 確認コード確認
 * @description
 * 1. 入力されたメールアドレスと確認コードを検証する(規則は @postism/auth の Email と ConfirmationCode を参照)
 * 2. Cognito で確認コードを確かめ、利用者を確認済みにする
 *
 * 確認コードは、サインアップのときに Cognito がメールで送ったもの。有効期限は24時間。
 */
export const confirmSignUpWorkflow = Effect.fn("confirmSignUpWorkflow")(function* (input: {
  readonly email: string;
  readonly code: string;
}) {
  const cognito = yield* CognitoGateway;
  return yield* decodeConfirmSignUpInput(input).pipe(
    Effect.flatMap(({ email, code }) => cognito.confirmUser({ email, code })),
  );
});

/**
 * @file
 * @summary 確認コード再送のワークフロー
 * @description
 * 利用者が確認コードの画面で再送を頼んだときに、確認コードのメールを送り直す。
 * 自動では送り直さない(期限の24時間が切れたときやメールが届かないときに、利用者が自分で頼む)。
 */
import { decodeResendConfirmationCodeInput } from "@postism/auth";
import { Effect } from "effect";
import { CognitoGateway } from "../services";

/**
 * @summary 確認コード再送
 * @description
 * 1. 入力されたメールアドレスを検証する(規則は @postism/auth の Email を参照)
 * 2. Cognito に確認コードのメールを送り直してもらう
 * 3. 確認コードの送り先を返す
 */
export const resendConfirmationCodeWorkflow = Effect.fn("resendConfirmationCodeWorkflow")(function* (input: {
  readonly email: string;
}) {
  const cognito = yield* CognitoGateway;
  return yield* decodeResendConfirmationCodeInput(input).pipe(
    Effect.flatMap(({ email }) => cognito.resendConfirmationCode({ email })),
  );
});

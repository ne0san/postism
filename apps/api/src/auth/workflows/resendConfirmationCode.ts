/**
 * @file
 * @summary 確認コード再送のワークフロー
 * @description
 * 1. 入力を検証する
 * 2. Cognito に確認コードのメールを送り直してもらう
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
 *
 * 確認コードの期限(24時間)が切れたときや、メールが届かないときに使う。
 */
export const resendConfirmationCodeWorkflow = (input: { readonly email: string }) =>
  decodeResendConfirmationCodeInput(input).pipe(
    Effect.flatMap(({ email }) => CognitoGateway.use((cognito) => cognito.resendConfirmationCode({ email }))),
  );

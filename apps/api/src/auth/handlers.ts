/**
 * @file
 * @summary サインアップの Lambda の入口
 * @description
 * 1. API Gateway の要求を受け取り、本文を読んでワークフローに渡し、結果を HTTP の応答にして返す
 * 2. Cognito の PostConfirmation のトリガーを受け取り、サインアップ記録のワークフローに渡す
 *
 * HTTP の入口は Web(BFF)の要求だけが通る。iOS は端末から Cognito に直接つなぐ。
 * SAM の template.yaml への登録(関数、HttpApi のルート、トリガー)は、本実装で行う。
 */
import { Effect } from "effect";
import {
  ConfirmSignUpBody,
  type HttpEvent,
  type HttpResult,
  readBody,
  ResendConfirmationCodeBody,
  SignUpBody,
  toHttpResponse,
} from "./http";
import { AuthLive } from "./layers";
import { confirmSignUpWorkflow } from "./workflows/confirmSignUp";
import { recordSignedUpWorkflow } from "./workflows/recordSignedUp";
import { resendConfirmationCodeWorkflow } from "./workflows/resendConfirmationCode";
import { signUpWorkflow } from "./workflows/signUp";

/**
 * @summary サインアップ受付の入口(POST /auth/signup)
 * @description
 * 1. 本文からメールアドレスとパスワードを読む
 * 2. サインアップ受付のワークフローを動かす(workflows/signUp.ts を参照)
 * 3. 結果を HTTP の応答にする(成功は 201 と確認コードの送り先)
 */
export const signUpHandler = (event: HttpEvent): Promise<HttpResult> =>
  readBody(event, SignUpBody).pipe(
    Effect.flatMap(signUpWorkflow),
    Effect.result,
    Effect.flatMap((result) =>
      toHttpResponse(result, { statusCode: 201, body: (r) => ({ codeDeliveryDestination: r.codeDeliveryDestination }) }),
    ),
    Effect.provide(AuthLive),
    Effect.runPromise,
  );

/**
 * @summary 確認コード確認の入口(POST /auth/signup/confirm)
 * @description
 * 1. 本文からメールアドレスと確認コードを読む
 * 2. 確認コード確認のワークフローを動かす(workflows/confirmSignUp.ts を参照)
 * 3. 結果を HTTP の応答にする(成功は 204)
 */
export const confirmSignUpHandler = (event: HttpEvent): Promise<HttpResult> =>
  readBody(event, ConfirmSignUpBody).pipe(
    Effect.flatMap(confirmSignUpWorkflow),
    Effect.result,
    Effect.flatMap((result) => toHttpResponse(result, { statusCode: 204 })),
    Effect.provide(AuthLive),
    Effect.runPromise,
  );

/**
 * @summary 確認コード再送の入口(POST /auth/signup/resend)
 * @description
 * 1. 本文からメールアドレスを読む
 * 2. 確認コード再送のワークフローを動かす(workflows/resendConfirmationCode.ts を参照)
 * 3. 結果を HTTP の応答にする(成功は 202 と確認コードの送り先)
 */
export const resendConfirmationCodeHandler = (event: HttpEvent): Promise<HttpResult> =>
  readBody(event, ResendConfirmationCodeBody).pipe(
    Effect.flatMap(resendConfirmationCodeWorkflow),
    Effect.result,
    Effect.flatMap((result) =>
      toHttpResponse(result, { statusCode: 202, body: (r) => ({ codeDeliveryDestination: r.codeDeliveryDestination }) }),
    ),
    Effect.provide(AuthLive),
    Effect.runPromise,
  );

/**
 * @summary PostConfirmation のトリガーの入力
 * @description
 * Cognito がトリガーに渡す値のうち、使う項目だけ。トリガーは受け取った値をそのまま返す決まり。
 */
type PostConfirmationEvent = {
  readonly triggerSource: string;
  readonly request: { readonly userAttributes: Record<string, string | undefined> };
};

/**
 * @summary サインアップ記録の入口(Cognito の PostConfirmation のトリガー)
 * @description
 * 1. サインアップの確認のときだけ、サインアップ記録のワークフローを動かす(workflows/recordSignedUp.ts を参照)
 * 2. 受け取った値をそのまま返す
 *
 * パスワードの再設定の確認でも呼ばれるが、そのときは何もしない。
 * 書き込みに失敗したときは、記録したうえで確認を通す案にしている。トリガーが失敗すると確認の操作も失敗するため。
 * 確認を失敗させるかどうかは、dev で Cognito の挙動を確かめてから決める。
 */
export const onPostConfirmation = (event: PostConfirmationEvent): Promise<PostConfirmationEvent> =>
  (event.triggerSource === "PostConfirmation_ConfirmSignUp"
    ? recordSignedUpWorkflow({ sub: event.request.userAttributes.sub, confirmedAt: new Date() }).pipe(
        Effect.catch((error) => Effect.die(`TODO: 書き込みの失敗を記録する(${error._tag})`)),
        Effect.as(event),
      )
    : Effect.succeed(event)
  ).pipe(Effect.provide(AuthLive), Effect.runPromise);

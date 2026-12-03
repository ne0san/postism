/**
 * @file
 * @summary サインアップの HTTP の入出力
 * @description
 * API Gateway の要求から本文を読む関数と、ワークフローの結果を HTTP の応答に変える関数を置く。
 * ワークフローは HTTP を知らない形にし、HTTP との変換はここに集める。
 */
import type { InvalidRequestError } from "@postism/auth";
import { Effect, Schema } from "effect";

/**
 * @summary API Gateway の要求
 * @description
 * HTTP API(payload v2)の要求のうち、使う項目だけ。
 */
export type HttpEvent = { readonly body?: string; readonly isBase64Encoded?: boolean };

/**
 * @summary API Gateway への応答
 */
export type HttpResult = { readonly statusCode: number; readonly headers?: Record<string, string>; readonly body: string };

/**
 * @summary サインアップの要求の本文
 */
export const SignUpBody = Schema.Struct({ email: Schema.String, password: Schema.String });

/**
 * @summary 確認コード確認の要求の本文
 */
export const ConfirmSignUpBody = Schema.Struct({ email: Schema.String, code: Schema.String });

/**
 * @summary 確認コード再送の要求の本文
 */
export const ResendConfirmationCodeBody = Schema.Struct({ email: Schema.String });

/**
 * @summary 要求の本文の読み取り
 * @description
 * 1. 本文が Base64 なら戻す
 * 2. JSON として読む
 * 3. 渡された Schema で形を確かめる
 *
 * 読めないときや形が違うときは InvalidRequestError を返す。
 */
export const readBody = <S extends Schema.Top>(
  event: HttpEvent,
  schema: S,
): Effect.Effect<S["Type"], InvalidRequestError> =>
  Effect.die(`TODO: readBody(${event.body?.length ?? 0}, ${String(schema)})`);

/**
 * @summary ワークフローの結果の HTTP の応答への変換
 * @description
 * 1. 成功なら、渡された状態コードと本文で応答する
 * 2. 失敗なら、エラーの種類に応じた状態コードと本文で応答する
 *    (入力の誤りは 400、確認コードの期限切れは 410、試行の超過は 429、Cognito や DynamoDB に届かないときは 503 など)
 *
 * pipe の最後に置き、ワークフローの Effect をそのまま受け取る。
 * 登録済みのメールかどうかを外から推測されにくくするため、登録済みのエラーの応答の形は本実装で決める。
 */
export const toHttpResponse =
  <A>(success: { readonly statusCode: number; readonly body?: (value: A) => unknown }) =>
  <E extends { readonly _tag: string }, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<HttpResult, never, R> =>
    effect.pipe(
      Effect.flatMap(() => Effect.die(`TODO: toHttpResponse の成功(${success.statusCode})`)),
      Effect.catch((error) => Effect.die(`TODO: toHttpResponse の失敗(${error._tag})`)),
    );

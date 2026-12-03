/**
 * @file
 * @summary サインアップ記録のワークフロー
 * @description
 * 1. 確認済みになった利用者のユーザー ID を受け取る
 * 2. 「サインアップされた」イベントを組み立てる
 * 3. DynamoDB のイベントのテーブルに、一度だけ書く
 *
 * Cognito の PostConfirmation のトリガーから呼ばれる。iOS は BFF を通らないので、
 * Web と iOS の両方でサインアップを記録できるのは、このトリガーだけになる。
 */
import { InvalidRequest, makeSignedUp, signedUpIdempotencyKey, UserId } from "@postism/auth";
import { Effect, Schema } from "effect";
import { EventIdGenerator, EventStore } from "../services";

/**
 * @summary サインアップ記録
 * @description
 * 1. Cognito から受け取った sub を、ユーザー ID として検証する
 * 2. イベント ID を発行する
 * 3. SignedUp イベントを組み立てる(@postism/auth の makeSignedUp を参照)
 * 4. ユーザー ID から決まる冪等キーで、イベントを一度だけ書く
 *
 * Cognito はトリガーを5秒で打ち切り、やり直すことがあるので、同じユーザーのイベントは二度書かない。
 */
export const recordSignedUpWorkflow = (input: { readonly sub: string | undefined; readonly confirmedAt: Date }) =>
  Schema.decodeUnknownEffect(UserId)(input.sub).pipe(
    Effect.mapError(() => new InvalidRequest({ reason: "PostConfirmation の入力に sub が無い" })),
    Effect.flatMap((userId) =>
      EventIdGenerator.use((ids) => ids.next).pipe(
        Effect.map((eventId) => ({ userId, event: makeSignedUp({ eventId, userId, confirmedAt: input.confirmedAt }) })),
      ),
    ),
    Effect.flatMap(({ userId, event }) =>
      EventStore.use((store) => store.appendOnce({ event, idempotencyKey: signedUpIdempotencyKey(userId) })),
    ),
  );

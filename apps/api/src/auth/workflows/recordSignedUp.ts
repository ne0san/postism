/**
 * @file
 * @summary サインアップ記録のワークフロー
 * @description
 * Cognito の PostConfirmation のトリガーから呼ばれ、「サインアップされた」イベントを DynamoDB に一度だけ書く。
 * iOS は BFF を通らないので、Web と iOS の両方でサインアップを記録できるのは、このトリガーだけになる。
 */
import { InvalidRequestError, makeSignedUp, signedUpIdempotencyKey, UserId } from "@postism/auth";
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
export const recordSignedUpWorkflow = Effect.fn("recordSignedUpWorkflow")(function* (input: {
  readonly sub: string | undefined;
  readonly confirmedAt: Date;
}) {
  const ids = yield* EventIdGenerator;
  const store = yield* EventStore;
  return yield* Schema.decodeUnknownEffect(UserId)(input.sub).pipe(
    Effect.mapError(() => new InvalidRequestError({ reason: "PostConfirmation の入力に sub が無い" })),
    Effect.flatMap((userId) =>
      ids.next.pipe(Effect.map((eventId) => ({ userId, eventId }))),
    ),
    Effect.map(({ userId, eventId }) => ({
      userId,
      event: makeSignedUp({ eventId, userId, confirmedAt: input.confirmedAt }),
    })),
    Effect.flatMap(({ userId, event }) => store.appendOnce({ event, idempotencyKey: signedUpIdempotencyKey(userId) })),
  );
});

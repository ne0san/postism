/**
 * @file
 * @summary サインアップ記録のワークフロー
 * @description
 * Cognito の PostConfirmation のトリガーから呼ばれ、「サインアップされた」イベントを DynamoDB に書く。
 * iOS は BFF を通らないので、Web と iOS の両方でサインアップを記録できるのは、このトリガーだけになる。
 *
 * サーバーが自動で起こすイベントなので、冪等キーは持たない。
 * 二重に書かないよう、書く前にユーザーのイベントの状態を確かめ、ユーザー別の連番の条件付きで書く。
 */
import { decideSignedUp, InvalidRequestError, makeSignedUp, UserId } from "@postism/auth";
import { Effect, Schema } from "effect";
import { EventStore } from "../services";

/**
 * @summary サインアップ記録
 * @description
 * 1. Cognito から受け取った sub を、ユーザー ID として検証する
 * 2. そのユーザーにイベントがまだ無ければ SignedUp を書き、あれば破棄する(recordIfFirst を参照)
 * 3. 連番が競合したときは、2 を1回だけやり直す
 *
 * Cognito はトリガーを5秒で打ち切り、やり直すことがある。2回目以降は破棄されるので、イベントは1つだけになる。
 * 同時に動いた場合は、連番の条件付きの書き込みで片方だけが通り、やり直した側は破棄になる。
 */
export const recordSignedUpWorkflow = Effect.fn("recordSignedUpWorkflow")(function* (input: {
  readonly sub: string | undefined;
  readonly confirmedAt: Date;
}) {
  return yield* Schema.decodeUnknownEffect(UserId)(input.sub).pipe(
    Effect.mapError(() => new InvalidRequestError({ reason: "PostConfirmation の入力に sub が無い" })),
    Effect.flatMap((userId) =>
      recordIfFirst(userId, input.confirmedAt).pipe(
        Effect.retry({ times: 1, while: (error) => error._tag === "EventSequenceConflictError" }),
      ),
    ),
  );
});

/**
 * @summary 最初のイベントとしてのサインアップの記録
 * @description
 * 1. ユーザーのイベントの列の末尾を読む
 * 2. 書くかどうかを判断する(@postism/auth の decideSignedUp を参照)
 * 3. 破棄なら "discarded" を返す
 * 4. 書くなら、SignedUp を組み立て、読んだ末尾の次の連番の条件付きで書いて "recorded" を返す
 */
const recordIfFirst = Effect.fn("recordIfFirst")(function* (userId: UserId, confirmedAt: Date) {
  const store = yield* EventStore;
  const head = yield* store.readStreamHead({ userId });
  if (decideSignedUp(head) === "discard") return "discarded" as const;
  yield* store.append({ event: makeSignedUp({ userId, confirmedAt }), expectedLastSeq: head.lastSeq });
  return "recorded" as const;
});

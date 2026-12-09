/**
 * @file
 * @summary サインアップのイベント
 * @description
 * 「サインアップされた」イベント(SignedUp)の形と、それを組み立てる関数、書くかどうかを決める関数を置く。
 * イベントは DynamoDB のイベントのテーブルに書く。すべてのイベントに共通の項目は、日時、ユーザー ID、actor。
 *
 * イベントの ID は、ユーザー別の連番(テーブルの順序キー)を使い、イベント自体には持たせない。連番は書き込むときに決まる。
 */
import { Schema } from "effect";
import type { UserId } from "./values";

/**
 * @summary イベントを起こした主体
 * @description
 * user は利用者の操作、
 * ai は AI の処理、
 * auto はサーバーの自動の処理(トリガーや定期の処理)。
 *
 * 冪等キーを持つのは、user のイベントだけ。ai と auto のイベントは、書く前に状態を確かめて二重に書かない。
 */
export const Actor = Schema.Literals(["user", "ai", "auto"]);
export type Actor = typeof Actor.Type;

/**
 * @summary サインアップされたイベント
 * @description
 * occurredAt はメールの確認が済んだ日時(ISO 8601)、
 * userId は持ち主のユーザー ID(Cognito の sub)、
 * actor は常に "auto"(Cognito のトリガーからサーバーが起こすため)。
 */
export const SignedUp = Schema.Struct({
  type: Schema.Literal("SignedUp"),
  occurredAt: Schema.String,
  userId: Schema.String,
  actor: Schema.Literal("auto"),
});
export type SignedUp = typeof SignedUp.Type;

/**
 * @summary サインアップされたイベントの組み立て
 * @description
 * 受け取ったユーザー ID と日時から SignedUp を作る。
 * 日時の取得は呼び出し側で行い、この関数は同じ入力から常に同じイベントを返す。
 */
export const makeSignedUp = (input: { readonly userId: UserId; readonly confirmedAt: Date }): SignedUp => ({
  type: "SignedUp",
  occurredAt: input.confirmedAt.toISOString(),
  userId: input.userId,
  actor: "auto",
});

/**
 * @summary ユーザーのイベントの列の末尾
 * @description
 * lastSeq は、そのユーザーの最後のイベントの連番。イベントが1つも無いときは null。
 */
export type StreamHead = { readonly lastSeq: number | null };

/**
 * @summary サインアップされたイベントを書くかどうかの判断
 * @description
 * そのユーザーにイベントが1つも無ければ "record"、あれば "discard" を返す。
 *
 * SignedUp は、どのユーザーでも最初のイベントになる(確認が済むまでサインインできず、ほかのイベントは起きない)。
 * そのため、イベントが既にあれば SignedUp も既にあるとみなし、Cognito がトリガーをやり直しても二度目は書かない。
 */
export const decideSignedUp = (head: StreamHead): "record" | "discard" =>
  head.lastSeq === null ? "record" : "discard";

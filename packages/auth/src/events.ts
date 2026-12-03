/**
 * @file
 * @summary サインアップのイベント
 * @description
 * 1. 「サインアップされた」イベント(SignedUp)の形を、Schema で定める
 * 2. イベントを組み立てる関数を置く
 *
 * イベントは DynamoDB のイベントのテーブルに書く。すべてのイベントに共通の項目は、日時、ユーザー ID、actor。
 */
import { Schema } from "effect";
import type { UserId } from "./values";

/**
 * @summary サインアップされたイベント
 * @description
 * eventId はイベント ID(ULID)、occurredAt はメールの確認が済んだ日時(ISO 8601)、
 * userId は持ち主のユーザー ID(Cognito の sub)、actor は常に "user"。
 */
export const SignedUp = Schema.Struct({
  eventId: Schema.String,
  type: Schema.Literal("SignedUp"),
  occurredAt: Schema.String,
  userId: Schema.String,
  actor: Schema.Literal("user"),
});
export type SignedUp = typeof SignedUp.Type;

/**
 * @summary サインアップされたイベントの組み立て
 * @description
 * 1. 受け取ったイベント ID、ユーザー ID、日時から、SignedUp を作る
 *
 * イベント ID の発行と日時の取得は呼び出し側で行い、この関数は同じ入力から常に同じイベントを返す。
 */
export const makeSignedUp = (input: {
  readonly eventId: string;
  readonly userId: UserId;
  readonly confirmedAt: Date;
}): SignedUp => ({
  eventId: input.eventId,
  type: "SignedUp",
  occurredAt: input.confirmedAt.toISOString(),
  userId: input.userId,
  actor: "user",
});

/**
 * @summary サインアップのイベントの冪等キー
 * @description
 * 1. ユーザー ID から `signup#<userId>` を作る
 *
 * Cognito は PostConfirmation のトリガーをやり直すことがあるので、同じユーザーのイベントを二度書かないために使う。
 */
export const signedUpIdempotencyKey = (userId: UserId): string => `signup#${userId}`;

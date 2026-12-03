/**
 * @file
 * @summary サインアップのサービスの実装の組み合わせ
 * @description
 * CognitoGateway、EventStore、EventIdGenerator の実装を、1つの Layer にまとめる。
 * 実装はまだ無い。本実装で、Cognito の SDK(local は cognito-local、dev は Cognito)と DynamoDB の実装に差し替える。
 */
import { Effect, Layer } from "effect";
import { CognitoGateway, EventIdGenerator, EventStore } from "./services";

/**
 * @summary サインアップのサービスの実装
 */
export const AuthLive = Layer.mergeAll(
  Layer.effect(CognitoGateway, Effect.die("TODO: CognitoGateway の実装")),
  Layer.effect(EventStore, Effect.die("TODO: EventStore の実装")),
  Layer.effect(EventIdGenerator, Effect.die("TODO: EventIdGenerator の実装")),
);

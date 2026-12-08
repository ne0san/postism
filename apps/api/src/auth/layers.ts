/**
 * @file
 * @summary サインアップのサービスの実装の組み合わせ
 * @description
 * CognitoGateway、EventStore、EventIdGenerator の実装を1つの Layer にまとめ、それを使うランタイムを作る。
 * 実装はまだ無い。本実装で、Cognito の SDK(local は cognito-local、dev は Cognito)と DynamoDB の実装に差し替える。
 */
import { Effect, Layer, ManagedRuntime } from "effect";
import { CognitoGateway, EventIdGenerator, EventStore } from "./services";

/**
 * @summary サインアップのサービスの実装
 */
export const AuthLive = Layer.mergeAll(
  Layer.effect(CognitoGateway, Effect.die("TODO: CognitoGateway の実装")),
  Layer.effect(EventStore, Effect.die("TODO: EventStore の実装")),
  Layer.effect(EventIdGenerator, Effect.die("TODO: EventIdGenerator の実装")),
);

/**
 * @summary サインアップのランタイム
 * @description
 * AuthLive のサービスを用意したうえで、Effect を動かす。
 *
 * Lambda は同じ実行環境を次の呼び出しでも使い回すので、サービス(SDK のクライアントなど)を一度だけ作って使い回すため、
 * モジュールの読み込み時に1つだけ作る。
 */
export const AuthRuntime = ManagedRuntime.make(AuthLive);

/**
 * @file
 * @summary Web のサインアップの通信窓口の実装
 * @description
 * 1. SignUpClient の各操作を、BFF(apps/api)に送る形で実装する
 *
 * Web はトークンをブラウザーに持たせないため、BFF を通る。
 * 接続先はプロファイルから受け取る(EXPO_PUBLIC_API_BASE_URL)。
 * Expo は Web のバンドルを作るときに、このファイルを選ぶ。
 */
import { Effect, Layer } from "effect";
import { SignUpClient } from "./signUpClientService";

/**
 * @summary Web のサインアップの通信窓口
 */
export const SignUpClientLive = Layer.succeed(SignUpClient, {
  /**
   * @summary 利用者の登録(Web)
   * @description
   * 1. BFF の POST /auth/signup に送る
   * 2. エラーの応答を、共有のエラーに変える
   * 3. 確認コードの送り先を返す
   *
   * 未確認のまま残っている同じメールの場合は、BFF が確認コードを送り直して成功を返す。
   */
  signUp: (input) => Effect.die(`TODO: signUp(Web, ${input.email})`),

  /**
   * @summary 確認コードによる利用者の確認(Web)
   * @description
   * 1. BFF の POST /auth/signup/confirm に送る
   * 2. エラーの応答を、共有のエラーに変える
   */
  confirmSignUp: (input) => Effect.die(`TODO: confirmSignUp(Web, ${input.email})`),

  /**
   * @summary 確認コードの再送(Web)
   * @description
   * 1. BFF の POST /auth/signup/resend に送る
   * 2. 確認コードの送り先を返す
   */
  resendConfirmationCode: (input) => Effect.die(`TODO: resendConfirmationCode(Web, ${input.email})`),
});

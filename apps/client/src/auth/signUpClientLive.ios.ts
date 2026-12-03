/**
 * @file
 * @summary iOS のサインアップの通信窓口の実装
 * @description
 * 1. SignUpClient の各操作を、端末から Cognito に直接送る形で実装する
 *
 * iOS は BFF を通さず、端末から Cognito に直接つなぐ。
 * 接続先はプロファイルから受け取る(EXPO_PUBLIC_COGNITO_ENDPOINT は local だけ、EXPO_PUBLIC_IOS_CLIENT_ID、EXPO_PUBLIC_AWS_REGION)。
 * Expo は iOS のバンドルを作るときに、このファイルを選ぶ。
 */
import { Effect, Layer } from "effect";
import { SignUpClient } from "./signUpClientService";

/**
 * @summary iOS のサインアップの通信窓口
 */
export const SignUpClientLive = Layer.succeed(SignUpClient, {
  /**
   * @summary 利用者の登録(iOS)
   * @description
   * 1. iOS 用のクライアント ID で、Cognito の SignUp を呼ぶ
   * 2. Cognito のエラーを、共有のエラーに変える(UsernameExistsException は EmailAlreadyRegistered など)
   * 3. 確認コードの送り先を返す
   */
  signUp: (input) => Effect.die(`TODO: signUp(iOS, ${input.email})`),

  /**
   * @summary 確認コードによる利用者の確認(iOS)
   * @description
   * 1. Cognito の ConfirmSignUp を呼ぶ
   * 2. Cognito のエラーを、共有のエラーに変える(CodeMismatchException、ExpiredCodeException など)
   */
  confirmSignUp: (input) => Effect.die(`TODO: confirmSignUp(iOS, ${input.email})`),

  /**
   * @summary 確認コードの再送(iOS)
   * @description
   * 1. Cognito の ResendConfirmationCode を呼ぶ
   * 2. 確認コードの送り先を返す
   *
   * ローカルの cognito-local はこの操作に対応しないので、dev で確かめる。
   */
  resendConfirmationCode: (input) => Effect.die(`TODO: resendConfirmationCode(iOS, ${input.email})`),
});

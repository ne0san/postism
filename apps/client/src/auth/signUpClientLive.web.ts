// Web:BFF(apps/api)を通る。スケルトン(呼び出しの順番だけ。中身は TODO)。
// 接続先はプロファイルから受け取る(EXPO_PUBLIC_API_BASE_URL)。
import { Effect, Layer } from "effect";
import { SignUpClient } from "./signUpClientService";

export const SignUpClientLive = Layer.succeed(SignUpClient, {
  signUp: (input) =>
    // 1. normalizeEmail と checkPassword で確かめる(画面で早めに知らせるため。最終的な検証は BFF)。
    // 2. POST /auth/signup を呼ぶ(未確認のユーザーと同じメールなら、BFF が確認コードを送り直して成功を返す)。
    // 3. エラーの応答を共有のエラーに変える。
    // 4. 確認コードの送り先を返す。
    Effect.die(`TODO: signUp(Web, ${input.email.length})`),
  confirmSignUp: (input) =>
    // 1. POST /auth/signup/confirm を呼ぶ。
    // 2. エラーの応答を共有のエラーに変える。
    Effect.die(`TODO: confirmSignUp(Web, ${input.code.length})`),
  resendConfirmationCode: (input) =>
    // 1. POST /auth/signup/resend を呼ぶ。
    // 2. 送り先を返す。
    Effect.die(`TODO: resendConfirmationCode(Web, ${input.email.length})`),
});

// iOS:端末から Cognito に直接つなぐ(パブリッククライアント)。スケルトン(呼び出しの順番だけ。中身は TODO)。
// 接続先はプロファイルから受け取る(EXPO_PUBLIC_COGNITO_ENDPOINT は local だけ、EXPO_PUBLIC_IOS_CLIENT_ID、EXPO_PUBLIC_AWS_REGION)。
import { Effect, Layer } from "effect";
import { SignUpClient } from "./signUpClientService";

export const SignUpClientLive = Layer.succeed(SignUpClient, {
  signUp: (input) =>
    // 1. normalizeEmail と checkPassword で確かめる(@postism/auth。サーバーと同じ規則)。
    // 2. Cognito の SignUp を呼ぶ(ClientId は iOS 用。属性に email)。
    // 3. Cognito のエラーを共有のエラーに変える(UsernameExistsException → EmailAlreadyRegistered など)。
    // 4. 確認コードの送り先を返す。
    Effect.die(`TODO: signUp(iOS, ${input.email.length})`),
  confirmSignUp: (input) =>
    // 1. normalizeEmail で確かめ、コードの形を確かめる。
    // 2. Cognito の ConfirmSignUp を呼ぶ(成功すると、サーバーの PostConfirmation のトリガーが動く)。
    // 3. Cognito のエラーを共有のエラーに変える(CodeMismatchException、ExpiredCodeException など)。
    Effect.die(`TODO: confirmSignUp(iOS, ${input.code.length})`),
  resendConfirmationCode: (input) =>
    // 1. normalizeEmail で確かめる。
    // 2. Cognito の ResendConfirmationCode を呼ぶ(ローカルの cognito-local は非対応なので、dev で確かめる)。
    // 3. 送り先を返す。
    Effect.die(`TODO: resendConfirmationCode(iOS, ${input.email.length})`),
});

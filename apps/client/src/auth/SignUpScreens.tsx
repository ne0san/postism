// ログイン:単位1の画面。スケルトン(呼び出しの順番だけ。見た目は仮で、中身は TODO)。
// 画面の遷移(サインアップ → 確認コード → サインイン)は、画面の仕組み(expo-router など)を決めるときに入れる。
import { Effect } from "effect";
import { Text, View } from "react-native";
import { SignUpClient } from "./signUpClientService";
import { SignUpClientLive } from "./signUpClientLive";

/** サインアップの画面(メールとパスワード)。 */
export function SignUpScreen(props: {
  onCodeSent: (email: string, destination?: string) => void;
  onGoToSignIn: () => void;
}) {
  const submit = (email: string, password: string) =>
    Effect.gen(function* () {
      // 1. SignUpClient.signUp を呼ぶ。
      const client = yield* SignUpClient;
      const result = yield* client.signUp({ email, password });
      // 2. 成功したら、確認コードの画面へ進む。
      props.onCodeSent(email, result.codeDeliveryDestination);
    }).pipe(
      // 3. EmailAlreadyRegistered なら、「確認コードを再送する」と「サインインへ」を出す(iOS は未確認かを確かめられないため)。
      //    再送を選んだら、resendConfirmationCode を呼んで確認コードの画面へ進む。サインインを選んだら props.onGoToSignIn。
      // 4. ほかのエラー(パスワードが短い、形が正しくない、試行が多すぎる、など)は、種類に応じて出し分ける。
      Effect.catch(() => Effect.die("TODO: エラーの種類に応じて画面に出す")),
      Effect.provide(SignUpClientLive),
      Effect.runPromise,
    );
  void submit;
  return (
    <View>
      <Text>TODO: サインアップ(メール、パスワード、送信)</Text>
    </View>
  );
}

/** 確認コードの画面(6桁のコード、再送)。 */
export function ConfirmSignUpScreen(props: { email: string; onConfirmed: () => void }) {
  const confirm = (code: string) =>
    Effect.gen(function* () {
      // 1. SignUpClient.confirmSignUp を呼ぶ。
      const client = yield* SignUpClient;
      yield* client.confirmSignUp({ email: props.email, code });
      // 2. 成功したら、サインインの画面へ進む。初回のサインインで TOTP を登録する(単位2)。
      props.onConfirmed();
    }).pipe(
      // 3. コードが違う、期限切れ、などを出し分ける。
      Effect.catch(() => Effect.die("TODO: エラーの種類に応じて画面に出す")),
      Effect.provide(SignUpClientLive),
      Effect.runPromise,
    );
  const resend = () =>
    Effect.gen(function* () {
      // 1. SignUpClient.resendConfirmationCode を呼ぶ。
      const client = yield* SignUpClient;
      const result = yield* client.resendConfirmationCode({ email: props.email });
      // 2. 送り先を知らせる。
      return result.codeDeliveryDestination;
    }).pipe(
      // 3. 試行が多すぎる、などを出し分ける。
      Effect.catch(() => Effect.die("TODO: エラーの種類に応じて画面に出す")),
      Effect.provide(SignUpClientLive),
      Effect.runPromise,
    );
  void confirm;
  void resend;
  return (
    <View>
      <Text>TODO: 確認コード({props.email} に送ったコード、確認、再送)</Text>
    </View>
  );
}

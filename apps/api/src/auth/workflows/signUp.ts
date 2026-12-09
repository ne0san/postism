/**
 * @file
 * @summary サインアップ受付のワークフロー
 * @description
 * Web(BFF)からのサインアップを受け付ける。iOS は端末から Cognito に直接つなぐので、ここを通らない。
 */
import { decodeSignUpInput, type Email, type EmailAlreadyRegisteredError } from "@postism/auth";
import { Effect } from "effect";
import { CognitoGateway } from "../services";

/**
 * @summary サインアップ受付
 * @description
 * 1. 入力されたメールアドレスとパスワードを検証する(規則は @postism/auth の Email と Password を参照)
 * 2. Cognito に利用者を作る
 * 3. 確認コードの送り先を返す
 *
 * Cognito に登録済みのメールアドレスの場合は、未確認なら確認コードを再送する(resendIfUnconfirmed を参照)。
 */
export const signUpWorkflow = Effect.fn("signUpWorkflow")(function* (input: {
  readonly email: string;
  readonly password: string;
}) {
  const cognito = yield* CognitoGateway;
  return yield* decodeSignUpInput(input).pipe(
    Effect.flatMap(({ email, password }) =>
      cognito
        .createUser({ email, password })
        .pipe(Effect.catchTag("EmailAlreadyRegisteredError", (error) => resendIfUnconfirmed(email, error))),
    ),
  );
});

/**
 * @summary 未確認の利用者への確認コードの再送
 * @description
 * 1. 同じメールのユーザーの状態を確かめる
 * 2. 未確認なら、確認コードを送り直し、その送り先を返す
 * 3. 確認済みなら、受け取った登録済みのエラーをそのまま返す
 *
 * Cognito は、確認コードを入力していないユーザーにも登録済みのエラーを返す。
 * そのままではサインアップをやり直せないので、未確認のときだけ確認コードの入力へ進められるようにする。
 */
const resendIfUnconfirmed = Effect.fn("resendIfUnconfirmed")(function* (
  email: Email,
  alreadyRegistered: EmailAlreadyRegisteredError,
) {
  const cognito = yield* CognitoGateway;
  const status = yield* cognito.getSignUpStatus({ email });
  if (status === "unconfirmed") return yield* cognito.resendConfirmationCode({ email });
  return yield* Effect.fail(alreadyRegistered);
});

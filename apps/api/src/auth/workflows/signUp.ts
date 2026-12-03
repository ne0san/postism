/**
 * @file
 * @summary サインアップ受付のワークフロー
 * @description
 * Web(BFF)からのサインアップを受け付ける。iOS は端末から Cognito に直接つなぐので、ここを通らない。
 */
import {
  type AuthProviderUnavailableError,
  decodeSignUpInput,
  type Email,
  type EmailAlreadyRegisteredError,
  type SignUpResult,
  type TooManyAttemptsError,
} from "@postism/auth";
import { Effect } from "effect";
import { CognitoGateway } from "../services";

/**
 * @summary サインアップ受付
 * @description
 * 1. 入力されたメールアドレスとパスワードを検証する(規則は @postism/auth の Email と Password を参照)
 * 2. Cognito に利用者を作る
 * 3. 確認コードの送り先を返す
 *
 * Cognito に登録済みのメールアドレスで、そのアドレスが未確認の場合は、確認コードを再送し、成功として返す。
 * Cognito は未確認のユーザーにも登録済みのエラーを返すため、状態を確かめてから扱いを分ける。
 * 確認済みの場合は、登録済みのエラーのまま返す。
 */
export const signUpWorkflow = Effect.fn("signUpWorkflow")(function* (input: {
  readonly email: string;
  readonly password: string;
}) {
  const cognito = yield* CognitoGateway;

  /** 登録済みのエラーのとき、未確認のユーザーなら確認コードを送り直し、確認済みならエラーのまま返す。 */
  const resendIfUnconfirmed = (email: Email) => (alreadyRegistered: EmailAlreadyRegisteredError) =>
    cognito.getSignUpStatus({ email }).pipe(
      Effect.flatMap(
        (status): Effect.Effect<SignUpResult, EmailAlreadyRegisteredError | TooManyAttemptsError | AuthProviderUnavailableError> =>
          status === "unconfirmed" ? cognito.resendConfirmationCode({ email }) : Effect.fail(alreadyRegistered),
      ),
    );

  return yield* decodeSignUpInput(input).pipe(
    Effect.flatMap(({ email, password }) =>
      cognito.createUser({ email, password }).pipe(Effect.catchTag("EmailAlreadyRegisteredError", resendIfUnconfirmed(email))),
    ),
  );
});

/**
 * @file
 * @summary サインアップ受付のワークフロー
 * @description
 * 1. 入力を検証する
 * 2. Cognito に利用者を作る
 * 3. 確認コードの送り先を返す
 *
 * Web(BFF)からのサインアップだけがここを通る。iOS は端末から Cognito に直接つなぐ。
 */
import {
  type AuthProviderUnavailable,
  decodeSignUpInput,
  type EmailAlreadyRegistered,
  type SignUpResult,
  type TooManyAttempts,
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
export const signUpWorkflow = (input: { readonly email: string; readonly password: string }) =>
  decodeSignUpInput(input).pipe(
    Effect.flatMap(({ email, password }) =>
      CognitoGateway.use((cognito) =>
        cognito.createUser({ email, password }).pipe(
          // 未確認のまま残っている同じメールなら、作り直さずに確認コードを送り直す
          Effect.catchTag("EmailAlreadyRegistered", (alreadyRegistered) =>
            cognito.getSignUpStatus({ email }).pipe(
              Effect.flatMap(
                (status): Effect.Effect<SignUpResult, EmailAlreadyRegistered | TooManyAttempts | AuthProviderUnavailable> =>
                  status === "unconfirmed" ? cognito.resendConfirmationCode({ email }) : Effect.fail(alreadyRegistered),
              ),
            ),
          ),
        ),
      ),
    ),
  );

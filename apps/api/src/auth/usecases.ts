// ログイン:単位1のユースケース。スケルトン(呼び出しの順番だけ。中身は TODO)。
import {
  checkPassword,
  type ConfirmSignUpRequest,
  EmailAlreadyRegistered,
  normalizeEmail,
  type ResendConfirmationCodeRequest,
  type SignedUp,
  type SignUpRequest,
  type UserId,
} from "@postism/auth";
import { Effect } from "effect";
import { CognitoGateway, EventStore } from "./services";

/**
 * サインアップ。成功すると、Cognito が6桁の確認コードをメールで送る(有効期限は24時間)。
 * 確認が済んでいない同じメールのユーザーが残っていれば、確認コードを送り直して、確認コードの入力へ進める。
 */
export const signUp = (request: SignUpRequest) =>
  Effect.gen(function* () {
    // 1. メールを小文字にそろえ、形を確かめる。
    const email = yield* normalizeEmail(request.email);
    // 2. パスワードの長さを確かめる。
    yield* checkPassword(request.password);
    // 3. Cognito に登録する。
    const cognito = yield* CognitoGateway;
    return yield* cognito.signUp({ email, password: request.password }).pipe(
      // 4. 登録済みのエラーなら、同じメールのユーザーの状態を確かめる。
      //    Cognito は、確認が済んでいないユーザーでも登録済みのエラーを返すため。
      Effect.catchTag("EmailAlreadyRegistered", () =>
        Effect.gen(function* () {
          const status = yield* cognito.getSignUpStatus({ email });
          // 5. 未確認なら、確認コードを送り直し、確認コードの入力が要る、として返す。
          if (status === "unconfirmed") return yield* cognito.resendConfirmationCode({ email });
          // 6. 確認済みなら、登録済みのエラーのまま返す。
          //    TODO: 応答で、メールが登録済みかを推測されにくくする方法を、本実装で決める。
          return yield* Effect.fail(new EmailAlreadyRegistered());
        }),
      ),
    );
  });

/** 確認コードを確かめる(メールに届いたコードを、利用者が入力したとき)。成功すると、Cognito が PostConfirmation のトリガーを呼ぶ。 */
export const confirmSignUp = (request: ConfirmSignUpRequest) =>
  Effect.gen(function* () {
    // 1. メールを小文字にそろえ、形を確かめる。
    const email = yield* normalizeEmail(request.email);
    // 2. 確認コードの形を確かめる(6桁の数字)。
    yield* Effect.die("TODO: 確認コードの形を確かめる");
    // 3. Cognito で確かめる。
    const cognito = yield* CognitoGateway;
    yield* cognito.confirmSignUp({ email, code: request.code });
  });

/** 確認コードを送り直す。ローカルの cognito-local は非対応なので、dev で確かめる。 */
export const resendConfirmationCode = (request: ResendConfirmationCodeRequest) =>
  Effect.gen(function* () {
    // 1. メールを小文字にそろえ、形を確かめる。
    const email = yield* normalizeEmail(request.email);
    // 2. Cognito に送り直してもらう。
    const cognito = yield* CognitoGateway;
    return yield* cognito.resendConfirmationCode({ email });
  });

/**
 * 0026 の「サインアップされた」イベント(SignedUp)を、DynamoDB のイベントのテーブルに書く。
 * PostConfirmation のトリガーから呼ぶ。Cognito はトリガーをやり直すことがあるので、
 * 冪等キーを sub から決めて、同じユーザーのイベントを二度書かない。
 */
export const recordSignedUp = (input: { readonly userId: UserId; readonly confirmedAt: Date }) =>
  Effect.gen(function* () {
    // 1. SignedUp イベントを組み立てる(イベント ID は ULID、occurredAt は confirmedAt、actor は "user")。
    const event: SignedUp = yield* Effect.die("TODO: SignedUp イベントを組み立てる");
    // 2. 冪等キーは `signup#<userId>`。
    const idempotencyKey = `signup#${input.userId}`;
    // 3. 書く(既にあれば何もしない)。
    const store = yield* EventStore;
    return yield* store.appendOnce({ event, idempotencyKey });
  });

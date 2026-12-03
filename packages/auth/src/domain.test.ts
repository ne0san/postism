/**
 * @file
 * @summary ドメインモデルのテスト
 * @description
 * 1. 値オブジェクトの検証と変換を確かめる
 * 2. 入力の検証が、画面で出し分けるエラーに変わることを確かめる
 * 3. SignedUp イベントの組み立てと冪等キーを確かめる
 */
import { describe, expect, test } from "bun:test";
import { Effect, Result, Schema } from "effect";
import {
  ConfirmationCode,
  decodeConfirmSignUpInput,
  decodeSignUpInput,
  Email,
  makeSignedUp,
  Password,
  signedUpIdempotencyKey,
  UserId,
} from "./index";

const decode = <S extends Schema.Top>(schema: S, input: unknown) =>
  Effect.runSync(Effect.result(Schema.decodeUnknownEffect(schema)(input) as Effect.Effect<S["Type"], unknown>));

describe("Email", () => {
  test("前後の空白を除き、小文字にそろえる", () => {
    expect(decode(Email, "  Foo@Example.COM ")).toEqual(Result.succeed("foo@example.com" as Email));
  });
  test("形が違えば失敗する", () => {
    expect(Result.isFailure(decode(Email, "not-an-email"))).toBe(true);
    expect(Result.isFailure(decode(Email, "a@b"))).toBe(true);
  });
});

describe("Password", () => {
  test("12文字以上なら通る", () => {
    expect(Result.isSuccess(decode(Password, "abcdefghijkl"))).toBe(true);
  });
  test("11文字なら失敗する", () => {
    expect(Result.isFailure(decode(Password, "abcdefghijk"))).toBe(true);
  });
});

describe("ConfirmationCode", () => {
  test("6桁の数字なら通る(前後の空白は除く)", () => {
    expect(decode(ConfirmationCode, " 123456 ")).toEqual(Result.succeed("123456" as ConfirmationCode));
  });
  test("6桁の数字でなければ失敗する", () => {
    expect(Result.isFailure(decode(ConfirmationCode, "12345"))).toBe(true);
    expect(Result.isFailure(decode(ConfirmationCode, "12345a"))).toBe(true);
  });
});

describe("入力の検証", () => {
  test("サインアップ:メールの誤りは InvalidEmail、短いパスワードは PasswordTooShort", () => {
    const badEmail = Effect.runSync(Effect.result(decodeSignUpInput({ email: "x", password: "abcdefghijkl" })));
    const shortPassword = Effect.runSync(Effect.result(decodeSignUpInput({ email: "a@b.jp", password: "short" })));
    expect(Result.isFailure(badEmail) && badEmail.failure._tag).toBe("InvalidEmail");
    expect(Result.isFailure(shortPassword) && shortPassword.failure._tag).toBe("PasswordTooShort");
  });
  test("確認コード:形の誤りは InvalidConfirmationCode", () => {
    const r = Effect.runSync(Effect.result(decodeConfirmSignUpInput({ email: "a@b.jp", code: "abc" })));
    expect(Result.isFailure(r) && r.failure._tag).toBe("InvalidConfirmationCode");
  });
});

describe("SignedUp", () => {
  test("入力からイベントを組み立て、冪等キーはユーザー ID から決まる", () => {
    const userId = Effect.runSync(Schema.decodeUnknownEffect(UserId)("sub-1"));
    const event = makeSignedUp({ eventId: "01J0000000", userId, confirmedAt: new Date("2026-12-03T00:00:00Z") });
    expect(event).toEqual({
      eventId: "01J0000000",
      type: "SignedUp",
      occurredAt: "2026-12-03T00:00:00.000Z",
      userId: "sub-1",
      actor: "user",
    });
    expect(signedUpIdempotencyKey(userId)).toBe("signup#sub-1");
  });
});

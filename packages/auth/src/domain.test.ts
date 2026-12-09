/**
 * @file
 * @summary ドメインモデルのテスト
 * @description
 * 値オブジェクトの検証と変換、入力の誤りがすべて集まること、SignedUp イベントの組み立てと、書くかどうかの判断を確かめる。
 */
import { describe, expect, test } from "bun:test";
import { Effect, Result, Schema } from "effect";
import {
  ConfirmationCode,
  decodeConfirmSignUpInput,
  decideSignedUp,
  decodeSignUpInput,
  Email,
  makeSignedUp,
  Password,
  passwordViolations,
  UserId,
} from "./index";

const decode = <S extends Schema.Top>(schema: S, input: unknown) =>
  Effect.runSync(Effect.result(Schema.decodeUnknownEffect(schema)(input) as Effect.Effect<S["Type"], unknown>));

const VALID_PASSWORD = "LocalPassw0rd!";

describe("Email", () => {
  test("前後の空白を除き、小文字にそろえる", () => {
    expect(decode(Email, "  Foo@Example.COM ")).toEqual(Result.succeed("foo@example.com" as Email));
  });
  test("メールアドレスの形でなければ失敗する", () => {
    expect(Result.isFailure(decode(Email, "not-an-email"))).toBe(true);
    expect(Result.isFailure(decode(Email, "a@b"))).toBe(true);
  });
});

describe("Password", () => {
  test("12文字以上で4種類の文字を含めば通る", () => {
    expect(Result.isSuccess(decode(Password, VALID_PASSWORD))).toBe(true);
  });
  test("途中の空白は通るが、先頭と末尾の空白は違反になる", () => {
    expect(passwordViolations("Local Passw0rd!")).toEqual([]);
    expect(passwordViolations(` ${VALID_PASSWORD}`)).toEqual(["edge-whitespace"]);
    expect(passwordViolations(`${VALID_PASSWORD} `)).toEqual(["edge-whitespace"]);
  });
  test("違反をすべて集める", () => {
    expect(passwordViolations("abc")).toEqual(["too-short", "missing-uppercase", "missing-number", "missing-symbol"]);
    expect(passwordViolations("ABCDEFGHIJKL")).toEqual(["missing-lowercase", "missing-number", "missing-symbol"]);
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
  test("サインアップ:メールとパスワードの誤りを、両方まとめて返す", () => {
    const r = Effect.runSync(Effect.result(decodeSignUpInput({ email: "x", password: "short" })));
    expect(Result.isFailure(r) && r.failure._tag).toBe("InvalidInputError");
    const tags = Result.isFailure(r) ? r.failure.errors.map((e) => e._tag) : [];
    expect(tags).toEqual(["InvalidEmailError", "InvalidPasswordError"]);
  });
  test("サインアップ:両方が正しければ、値オブジェクトの組を返す", () => {
    const r = Effect.runSync(Effect.result(decodeSignUpInput({ email: " A@B.JP ", password: VALID_PASSWORD })));
    expect(r).toEqual(Result.succeed({ email: "a@b.jp" as Email, password: VALID_PASSWORD as Password }));
  });
  test("確認コード:形の誤りは InvalidConfirmationCodeError として集まる", () => {
    const r = Effect.runSync(Effect.result(decodeConfirmSignUpInput({ email: "a@b.jp", code: "abc" })));
    const tags = Result.isFailure(r) ? r.failure.errors.map((e) => e._tag) : [];
    expect(tags).toEqual(["InvalidConfirmationCodeError"]);
  });
});

describe("SignedUp", () => {
  test("入力からイベントを組み立てる(イベント ID は持たず、actor は auto)", () => {
    const userId = Effect.runSync(Schema.decodeUnknownEffect(UserId)("sub-1"));
    const event = makeSignedUp({ userId, confirmedAt: new Date("2026-12-03T00:00:00Z") });
    expect(event).toEqual({
      type: "SignedUp",
      occurredAt: "2026-12-03T00:00:00.000Z",
      userId: "sub-1",
      actor: "auto",
    });
  });

  test("イベントが1つも無ければ書き、あれば破棄する", () => {
    expect(decideSignedUp({ lastSeq: null })).toBe("record");
    expect(decideSignedUp({ lastSeq: 1 })).toBe("discard");
  });
});

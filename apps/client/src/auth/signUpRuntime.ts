/**
 * @file
 * @summary サインアップのランタイム
 * @description
 * SignUpClient の実装を用意したうえで、画面のワークフローを動かすランタイムを作る。
 * `./signUpClientLive` の読み込みは、Expo がプラットフォームごとのファイル(iOS は .ios.ts、Web は .web.ts)に置き換える。
 */
import { ManagedRuntime } from "effect";
import { SignUpClientLive } from "./signUpClientLive";

/**
 * @summary サインアップのランタイム
 * @description
 * 画面が描き直されるたびに通信窓口を作り直さないよう、アプリの読み込み時に1つだけ作る。
 */
export const SignUpRuntime = ManagedRuntime.make(SignUpClientLive);

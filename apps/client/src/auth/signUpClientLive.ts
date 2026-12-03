/**
 * @file
 * @summary サインアップの通信窓口の実装の入口
 * @description
 * 1. 型チェック(tsc)のために、iOS の実装を公開する
 *
 * Expo は、iOS では signUpClientLive.ios.ts を、Web では signUpClientLive.web.ts を、このファイルより先に選ぶ。
 * Android は今は対象外。将来足すときは、signUpClientLive.android.ts を作る。
 */
export { SignUpClientLive } from "./signUpClientLive.ios";

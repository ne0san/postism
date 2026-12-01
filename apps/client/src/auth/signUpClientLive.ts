// プラットフォームごとの実装の入り口。Expo(Metro)は、iOS では signUpClientLive.ios.ts を、Web では
// signUpClientLive.web.ts を先に選ぶ。このファイルは、型チェック(tsc)とそれ以外のプラットフォームのためにある。
// Android は今は対象外(将来足すときに、signUpClientLive.android.ts を作る)。
export { SignUpClientLive } from "./signUpClientLive.ios";

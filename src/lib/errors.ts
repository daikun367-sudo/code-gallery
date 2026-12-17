const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, 'ログインIDかパスワードがちがいます。'],
  [/already registered|already exists/i, 'そのログインIDはもう使われています。別のIDにしてください。'],
  [/database error saving new user/i, '登録できませんでした。招待コードがまちがっているか、期限や回数が終わっています。'],
  [/rate limit|too many/i, '短い時間に何度も送信されました。少し待ってからもう一度お試しください。'],
  [/different from the old password/i, '今と同じパスワードは使えません。'],
  [/password/i, 'このパスワードは使えません。8文字以上の別のパスワードにしてください。'],
  [/cannot_change_self/i, '自分自身の権限や状態は変更できません。'],
  [/duplicate key.*reports/i, 'すでに通報しています。先生の確認をお待ちください。'],
  [/failed to fetch|networkerror|load failed/i, '通信できませんでした。インターネットの接続を確認してください。'],
  [/permission denied|row-level security|forbidden|not authorized/i, 'この操作をする権限がありません。'],
  [/check constraint/i, '入力した内容を確認してください。'],
]

export class UserError extends Error {}

export function toMessage(error: unknown) {
  if (error instanceof UserError) return error.message
  const text = error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error)
  return MESSAGES.find(([pattern]) => pattern.test(text))?.[1] ?? 'うまくいきませんでした。時間をおいてもう一度お試しください。'
}

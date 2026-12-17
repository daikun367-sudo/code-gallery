import { UserError } from './errors'

const dateFormat = new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatDate = (value: string) => dateFormat.format(new Date(value))
export const formatDateTime = (value: string) => dateTimeFormat.format(new Date(value))

export function formatRelative(value: string) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'たった今'
  if (minutes < 60) return `${minutes}分前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}時間前`
  const days = Math.floor(hours / 24)
  return days < 7 ? `${days}日前` : formatDate(value)
}

export function formatBytes(bytes: number) {
  if (bytes < 1000) return `${bytes}B`
  if (bytes < 1000 * 1000) return `${(bytes / 1000).toFixed(0)}KB`
  return `${(bytes / 1000 / 1000).toFixed(1)}MB`
}

export function normalizeUrl(value: string) {
  const text = value.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(text)
  } catch {
    throw new UserError('URLは https:// から正しく入力してください。')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new UserError('使えるURLは https:// か http:// で始まるものだけです。')
  }
  if (url.username || url.password) {
    throw new UserError('「@」をふくむURLは使えません。')
  }
  return url.href
}

export function parseSafeUrl(value: string | null) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

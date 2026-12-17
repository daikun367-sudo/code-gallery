import { AppWindow, Bot, Clapperboard, Gamepad2, Globe, Shapes, type LucideIcon } from 'lucide-react'
import type { Category, ReportReason } from './types'

export const SITE_NAME = 'Code Gallery'
export const LOGIN_DOMAIN = 'users.code-gallery.invalid'
export const IMAGE_BUCKET = 'work-images'
export const PAGE_SIZE = 12

export const TITLE_MAX = 50
export const DESCRIPTION_MAX = 2000
export const COMMENT_MAX = 500
export const URL_MAX = 500
export const TOOL_MAX = 30
export const TOOLS_MAX = 5
export const NICKNAME_MAX = 20
export const BIO_MAX = 300
export const PASSWORD_MIN = 8

export const CATEGORIES: Record<Category, { label: string; icon: LucideIcon; color: string; soft: string }> = {
  game: { label: 'ゲーム', icon: Gamepad2, color: '#2457e6', soft: '#e4ebfe' },
  app: { label: 'アプリ', icon: AppWindow, color: '#7a35d6', soft: '#f0e6fd' },
  website: { label: 'Webサイト', icon: Globe, color: '#0c7a54', soft: '#dcf5ea' },
  robot: { label: 'ロボット', icon: Bot, color: '#b8420a', soft: '#ffe9dc' },
  movie: { label: '動画・アニメ', icon: Clapperboard, color: '#b81f5a', soft: '#fde7ee' },
  other: { label: 'その他', icon: Shapes, color: '#465472', soft: '#e7ecf5' },
}

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[]

export const TOOL_SUGGESTIONS = [
  'Scratch',
  'Python',
  'Minecraft',
  'JavaScript',
  'HTML/CSS',
  'Unity',
  'Roblox Studio',
  'micro:bit',
]

export const REPORT_REASONS: Record<ReportReason, string> = {
  unkind: 'いやな言葉や悪口がある',
  personal: '名前や住所などの個人情報がある',
  copy: 'ほかの人の作品をそのまま使っている',
  danger: 'リンクや内容があぶない',
  other: 'そのほか',
}

export const FREE_PLAN = {
  databaseBytes: 500 * 1000 * 1000,
  storageBytes: 1000 * 1000 * 1000,
  activeUsers: 50000,
}

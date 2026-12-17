export type Role = 'student' | 'teacher'
export type Status = 'pending' | 'approved' | 'suspended'
export type Category = 'game' | 'app' | 'website' | 'robot' | 'movie' | 'other'
export type ReportReason = 'unkind' | 'personal' | 'copy' | 'danger' | 'other'

export type Profile = {
  id: string
  nickname: string
  bio: string
  role: Role
  is_creator: boolean
  status: Status
  created_at: string
}

export type Author = Pick<Profile, 'id' | 'nickname' | 'role' | 'is_creator'>

export type WorkSummary = {
  id: string
  title: string
  category: Category
  tools: string[]
  image_path: string | null
  like_count: number
  comment_count: number
  is_hidden: boolean
  created_at: string
  author: Author
}

export type Work = WorkSummary & {
  description: string
  url: string | null
  updated_at: string
}

export type WorkInput = {
  title: string
  description: string
  category: Category
  tools: string[]
  url: string | null
}

export type Comment = {
  id: string
  work_id: string
  body: string
  created_at: string
  author: Author
}

export type AdminComment = Comment & { work: { id: string; title: string } | null }

export type Announcement = {
  id: string
  title: string
  body: string
  created_at: string
}

export type Invite = {
  id: string
  code: string
  label: string
  role: Role
  max_uses: number
  used_count: number
  expires_at: string
  created_at: string
}

export type Report = {
  id: string
  reason: ReportReason
  detail: string
  snapshot: string
  status: 'open' | 'resolved'
  created_at: string
  handled_at: string | null
  reporter: { nickname: string } | null
  work: { id: string; title: string; is_hidden: boolean; image_path: string | null } | null
  comment: { id: string; work_id: string } | null
}

export type AdminUser = {
  id: string
  login_id: string
  nickname: string
  role: Role
  is_creator: boolean
  status: Status
  invite_label: string
  created_at: string
  last_sign_in_at: string | null
  work_count: number
  image_bytes: number
}

export type Usage = {
  database_bytes: number
  storage_bytes: number
  image_count: number
  active_users: number
  work_count: number
  pending_users: number
  open_reports: number
}

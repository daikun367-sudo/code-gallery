import { IMAGE_BUCKET, PAGE_SIZE } from './constants'
import { supabase } from './supabase'
import type {
  AdminComment,
  AdminUser,
  Announcement,
  Category,
  Comment,
  Invite,
  Profile,
  Report,
  ReportReason,
  Role,
  Usage,
  Work,
  WorkInput,
  WorkSummary,
} from './types'

type Result = { data: unknown; error: unknown }
export type Page<T> = { items: T[]; hasMore: boolean }

const SUMMARY =
  'id,title,category,tools,image_path,like_count,comment_count,is_hidden,created_at,author:profiles!works_author_id_fkey(id,nickname,role,is_creator)'
const COMMENT = 'id,work_id,body,created_at,author:profiles!comments_author_id_fkey(id,nickname,role,is_creator)'

async function run<T>(query: PromiseLike<Result>) {
  const { data, error } = await query
  if (error) throw error
  return data as T
}

async function runPage<T>(query: { range: (from: number, to: number) => PromiseLike<Result> }, offset: number) {
  const items = await run<T[]>(query.range(offset, offset + PAGE_SIZE))
  return { items: items.slice(0, PAGE_SIZE), hasMore: items.length > PAGE_SIZE }
}

export const getProfile = (id: string) =>
  run<Profile | null>(supabase.from('profiles').select('*').eq('id', id).maybeSingle())

export const updateProfile = (id: string, values: Pick<Profile, 'nickname' | 'bio'>) =>
  run(supabase.from('profiles').update(values).eq('id', id).select('id').single())

export type WorkQuery = {
  sort: 'new' | 'popular'
  keyword?: string
  category?: Category | null
  authorId?: string
  offset?: number
}

export function listWorks({ sort, keyword = '', category, authorId, offset = 0 }: WorkQuery): Promise<Page<WorkSummary>> {
  let query = supabase.from('works').select(SUMMARY)
  if (category) query = query.eq('category', category)
  if (authorId) query = query.eq('author_id', authorId)
  const words = keyword.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)
  for (const word of words) {
    query = query.ilike('search_text', `%${word.replace(/[\\%_]/g, '\\$&').replace(/\*/g, '_')}%`)
  }
  if (sort === 'popular') query = query.order('like_count', { ascending: false })
  return runPage<WorkSummary>(query.order('created_at', { ascending: false }).order('id'), offset)
}

export const getWork = (id: string) =>
  run<Work | null>(
    supabase.from('works').select(`${SUMMARY},description,url,updated_at`).eq('id', id).maybeSingle(),
  )

async function removeImages(paths: string[]) {
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(IMAGE_BUCKET).remove(paths.slice(i, i + 100))
    if (error) throw error
  }
}

const removeImagesQuietly = (paths: string[]) => removeImages(paths).catch(() => undefined)

export async function cleanUnusedImages() {
  const paths = await run<string[]>(supabase.rpc('list_unused_images'))
  await removeImages(paths)
  return paths.length
}

async function uploadImage(userId: string, image: Blob) {
  await cleanUnusedImages().catch(() => undefined)
  const path = `${userId}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, image, { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw error
  return path
}

export async function createWork(userId: string, input: WorkInput, image: Blob | null) {
  const path = image ? await uploadImage(userId, image) : null
  try {
    const { id } = await run<{ id: string }>(
      supabase.from('works').insert({ ...input, image_path: path }).select('id').single(),
    )
    return id
  } catch (error) {
    if (path) await removeImagesQuietly([path])
    throw error
  }
}

export async function updateWork(work: Work, input: WorkInput, image: Blob | null | undefined) {
  const path = image === undefined ? work.image_path : image ? await uploadImage(work.author.id, image) : null
  try {
    await run(supabase.from('works').update({ ...input, image_path: path }).eq('id', work.id).select('id').single())
  } catch (error) {
    if (image && path) await removeImagesQuietly([path])
    throw error
  }
  if (work.image_path && work.image_path !== path) await removeImagesQuietly([work.image_path])
}

export async function deleteWork(work: { id: string; image_path: string | null }) {
  await run(supabase.from('works').delete().eq('id', work.id).select('id').single())
  if (work.image_path) await removeImagesQuietly([work.image_path])
}

export async function hasLiked(workId: string, userId: string) {
  const rows = await run<unknown[]>(
    supabase.from('likes').select('work_id').eq('work_id', workId).eq('user_id', userId),
  )
  return rows.length > 0
}

export async function setLiked(workId: string, userId: string, liked: boolean) {
  if (!liked) {
    await run(supabase.from('likes').delete().eq('work_id', workId).eq('user_id', userId))
    return
  }
  const { error } = await supabase.from('likes').insert({ work_id: workId })
  if (error && error.code !== '23505') throw error
}

export const listComments = (workId: string, offset = 0): Promise<Page<Comment>> =>
  runPage<Comment>(
    supabase.from('comments').select(COMMENT).eq('work_id', workId).order('created_at', { ascending: false }).order('id'),
    offset,
  )

export const addComment = (workId: string, body: string) =>
  run<Comment>(supabase.from('comments').insert({ work_id: workId, body }).select(COMMENT).single())

export const deleteComment = (id: string) =>
  run(supabase.from('comments').delete().eq('id', id).select('id').single())

export const addReport = (target: { work_id: string } | { comment_id: string }, reason: ReportReason, detail: string) =>
  run(supabase.from('reports').insert({ ...target, reason, detail }))

export const listAnnouncements = (offset = 0): Promise<Page<Announcement>> =>
  runPage<Announcement>(
    supabase.from('announcements').select('id,title,body,created_at').order('created_at', { ascending: false }).order('id'),
    offset,
  )

export const getLatestAnnouncement = () =>
  run<Announcement | null>(
    supabase
      .from('announcements')
      .select('id,title,body,created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )

export const saveAnnouncement = (id: string | null, values: Pick<Announcement, 'title' | 'body'>) =>
  id
    ? run(supabase.from('announcements').update(values).eq('id', id).select('id').single())
    : run(supabase.from('announcements').insert(values))

export const deleteAnnouncement = (id: string) =>
  run(supabase.from('announcements').delete().eq('id', id).select('id').single())

export const listInvites = () =>
  run<Invite[]>(
    supabase
      .from('invites')
      .select('id,code,label,role,max_uses,used_count,expires_at,created_at')
      .order('created_at', { ascending: false })
      .limit(200),
  )

export const createInvite = (values: Pick<Invite, 'label' | 'role' | 'max_uses' | 'expires_at'>) =>
  run<Invite>(
    supabase
      .from('invites')
      .insert(values)
      .select('id,code,label,role,max_uses,used_count,expires_at,created_at')
      .single(),
  )

export const deleteInvite = (id: string) =>
  run(supabase.from('invites').delete().eq('id', id).select('id').single())

export const listUsers = () => run<AdminUser[]>(supabase.rpc('admin_list_users'))
export const listUserLabels = () =>
  run<{ user_id: string; label: string }[]>(supabase.rpc('admin_user_labels'))
export const setUserLabel = (id: string, label: string) =>
  run(supabase.rpc('admin_set_user_label', { target_id: id, new_label: label }))
export const setUserStatus = (id: string, status: 'approved' | 'suspended') =>
  run(supabase.rpc('admin_set_user_status', { target_id: id, new_status: status }))
export const setUserRole = (id: string, role: Role) =>
  run(supabase.rpc('admin_set_user_role', { target_id: id, new_role: role }))
export const resetPassword = (id: string, password: string) =>
  run(supabase.rpc('admin_reset_password', { target_id: id, new_password: password }))

export async function deleteUser(id: string) {
  const works = await run<{ image_path: string }[]>(
    supabase.from('works').select('image_path').eq('author_id', id).not('image_path', 'is', null),
  )
  await run(supabase.rpc('admin_delete_user', { target_id: id }))
  await removeImagesQuietly(works.map((work) => work.image_path))
}

export const setWorkHidden = (id: string, hidden: boolean) =>
  run(supabase.rpc('admin_set_work_hidden', { target_id: id, hidden }))

export const listAllComments = (offset = 0): Promise<Page<AdminComment>> =>
  runPage<AdminComment>(
    supabase
      .from('comments')
      .select(`${COMMENT},work:works!comments_work_id_fkey(id,title)`)
      .order('created_at', { ascending: false })
      .order('id'),
    offset,
  )

export const listReports = (status: Report['status'], offset = 0): Promise<Page<Report>> =>
  runPage<Report>(
    supabase
      .from('reports')
      .select(
        'id,reason,detail,snapshot,status,created_at,handled_at,reporter:profiles!reports_reporter_id_fkey(nickname),work:works(id,title,is_hidden,image_path),comment:comments(id,work_id)',
      )
      .eq('status', status)
      .order('created_at', { ascending: false })
      .order('id'),
    offset,
  )

export const setReportStatus = (id: string, status: Report['status']) =>
  run(supabase.from('reports').update({ status }).eq('id', id).select('id').single())

export const getUsage = () => run<Usage>(supabase.rpc('admin_usage'))

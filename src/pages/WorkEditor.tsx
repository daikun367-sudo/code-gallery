import { ImagePlus, LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useFeedback } from '../components/Feedback'
import { ErrorBox, Field, FormError, Loading } from '../components/ui'
import { createWork, getWork, updateWork } from '../lib/api'
import { useMe } from '../lib/auth'
import { CATEGORIES, CATEGORY_KEYS, DESCRIPTION_MAX, TITLE_MAX, TOOL_MAX, TOOL_SUGGESTIONS, TOOLS_MAX, URL_MAX } from '../lib/constants'
import { toMessage } from '../lib/errors'
import { normalizeUrl } from '../lib/format'
import { useLoad, useTitle } from '../lib/hooks'
import { useSignedImages } from '../lib/signedImages'
import type { Category, Work } from '../lib/types'
import { NotFound } from './NotFound'

const countChars = (text: string) => [...text].length

function ToolPicker({ value, onChange }: { value: string[]; onChange: (tools: string[]) => void }) {
  const [text, setText] = useState('')
  const full = value.length >= TOOLS_MAX
  const options = [...TOOL_SUGGESTIONS, ...value.filter((tool) => !TOOL_SUGGESTIONS.includes(tool))]

  function add() {
    const tool = text.trim()
    if (!tool || full) return
    if (!value.some((item) => item.toLowerCase() === tool.toLowerCase())) onChange([...value, tool])
    setText('')
  }

  return (
    <fieldset>
      <legend className="mb-1 font-bold">
        使用言語・制作ソフト<span className="ml-2 text-sm font-normal text-sub">{TOOLS_MAX}つまで</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((tool) => {
          const selected = value.includes(tool)
          return (
            <button
              key={tool}
              type="button"
              aria-pressed={selected}
              disabled={!selected && full}
              onClick={() => onChange(selected ? value.filter((item) => item !== tool) : [...value, tool])}
              className={`inline-flex min-h-11 items-center gap-1 rounded-xl border-2 px-3 font-bold disabled:opacity-45 ${selected ? 'border-blue bg-blue-soft text-blue' : 'border-line hover:border-blue'}`}
            >
              {tool}
              {selected && <X size={16} aria-hidden />}
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          className="field"
          aria-label="ほかの言語やソフト"
          placeholder="ほかの言語やソフト"
          maxLength={TOOL_MAX}
          disabled={full}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              add()
            }
          }}
        />
        <button type="button" className="btn-plain" disabled={full || !text.trim()} onClick={add}>
          追加
        </button>
      </div>
    </fieldset>
  )
}

function Editor({ work }: { work?: Work }) {
  const me = useMe()
  const navigate = useNavigate()
  const { notify } = useFeedback()
  const fileInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(work?.title ?? '')
  const [description, setDescription] = useState(work?.description ?? '')
  const [category, setCategory] = useState<Category | null>(work?.category ?? null)
  const [tools, setTools] = useState(work?.tools ?? [])
  const [url, setUrl] = useState(work?.url ?? '')
  const [image, setImage] = useState<Blob | null | undefined>(undefined)
  const [preview, setPreview] = useState<string | null>(null)
  const [compressing, setCompressing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const srcOf = useSignedImages([work?.image_path])

  useEffect(() => {
    if (!image) {
      setPreview(null)
      return
    }
    const next = URL.createObjectURL(image)
    setPreview(next)
    return () => URL.revokeObjectURL(next)
  }, [image])

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setCompressing(true)
    setError(null)
    try {
      const { compressImage } = await import('../lib/image')
      setImage(await compressImage(file))
    } catch (cause) {
      setError(toMessage(cause))
    }
    setCompressing(false)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!title.trim()) return setError('作品名を入力してください。')
    if (countChars(title.trim()) > TITLE_MAX) return setError(`作品名は${TITLE_MAX}文字以内にしてください。`)
    if (!category) return setError('カテゴリーをえらんでください。')
    if (!description.trim()) return setError('作品の説明を入力してください。')
    if (countChars(description.trim()) > DESCRIPTION_MAX) return setError(`作品の説明は${DESCRIPTION_MAX}文字以内にしてください。`)
    setSaving(true)
    try {
      const input = { title: title.trim(), description: description.trim(), category, tools, url: normalizeUrl(url) }
      if (work) await updateWork(work, input, image)
      const id = work ? work.id : await createWork(me.id, input, image ?? null)
      notify(work ? '作品を更新しました' : '作品を投稿しました')
      navigate(`/works/${id}`, { replace: true })
    } catch (cause) {
      setError(toMessage(cause))
      setSaving(false)
    }
  }

  const current = preview ?? (image === undefined ? srcOf(work?.image_path) : undefined)
  const hasImage = image === undefined ? Boolean(work?.image_path) : Boolean(image)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl">{work ? '作品を編集' : '作品を投稿'}</h1>
      <form onSubmit={submit} className="panel space-y-7 p-5 sm:p-8" noValidate>
        <div>
          <p className="mb-1 font-bold">作品の写真</p>
          <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="作品の写真" onChange={pick} />
          {hasImage && !compressing ? (
            <>
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-ink">
                {current && <img src={current} alt="えらんだ写真" className="h-full w-full object-contain" />}
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-plain" onClick={() => fileInput.current?.click()}>
                  写真を変える
                </button>
                <button type="button" className="btn-plain" onClick={() => setImage(null)}>
                  写真を消す
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={compressing}
              onClick={() => fileInput.current?.click()}
              className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue bg-blue-soft font-bold text-blue hover:bg-[#d6e1fd]"
            >
              {compressing ? <LoaderCircle size={40} className="animate-spin" aria-hidden /> : <ImagePlus size={40} aria-hidden />}
              {compressing ? '写真を小さくしています' : '写真をえらぶ'}
            </button>
          )}
        </div>

        <Field label="作品名" required count={countChars(title)} max={TITLE_MAX}>
          {(ids) => <input {...ids} className="field" required value={title} onChange={(event) => setTitle(event.target.value)} />}
        </Field>

        <fieldset>
          <legend className="mb-1 font-bold">
            カテゴリー<span className="ml-2 rounded bg-pink-soft px-1.5 py-0.5 text-xs text-pink">必須</span>
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORY_KEYS.map((key) => {
              const { label, icon: Icon, color, soft } = CATEGORIES[key]
              const selected = category === key
              return (
                <label
                  key={key}
                  className="flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 font-bold has-focus-visible:ring-4 has-focus-visible:ring-sun"
                  style={selected ? { borderColor: color, backgroundColor: soft, color } : { borderColor: 'var(--color-line)' }}
                >
                  <input type="radio" name="category" className="sr-only" checked={selected} onChange={() => setCategory(key)} />
                  <Icon className="shrink-0" style={{ color }} aria-hidden />
                  {label}
                </label>
              )
            })}
          </div>
        </fieldset>

        <Field
          label="作品の説明"
          required
          hint="くふうしたところや、遊び方・使い方を書いてみましょう。"
          count={countChars(description)}
          max={DESCRIPTION_MAX}
        >
          {(ids) => (
            <textarea {...ids} className="field" rows={8} required value={description} onChange={(event) => setDescription(event.target.value)} />
          )}
        </Field>

        <ToolPicker value={tools} onChange={setTools} />

        <Field label="作品のURL" hint="Scratchの共有ページなど、作品を見られるページがあれば入れてください。">
          {(ids) => (
            <input
              {...ids}
              type="url"
              inputMode="url"
              className="field"
              placeholder="https://"
              maxLength={URL_MAX}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          )}
        </Field>

        <FormError message={error} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-plain" onClick={() => navigate(-1)}>
            やめる
          </button>
          <button type="submit" className="btn-primary min-w-40" disabled={saving || compressing}>
            {saving ? '保存しています' : work ? '更新する' : '投稿する'}
          </button>
        </div>
      </form>
    </div>
  )
}

export function NewWork() {
  useTitle('作品を投稿')
  return <Editor />
}

export function EditWork() {
  useTitle('作品を編集')
  const id = useParams().id!
  const me = useMe()
  const { data, error, reload } = useLoad(() => getWork(id), [id])
  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (data === undefined) return <Loading />
  if (!data || data.author.id !== me.id) return <NotFound title="作品が見つかりません" />
  return <Editor work={data} />
}

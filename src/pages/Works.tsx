import { Search, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Empty, ErrorBox, Loading, MoreButton } from '../components/ui'
import { WorkGrid } from '../components/WorkCard'
import { listWorks } from '../lib/api'
import { CATEGORIES, CATEGORY_KEYS } from '../lib/constants'
import { usePages, useTitle } from '../lib/hooks'
import type { Category } from '../lib/types'

export function Works() {
  useTitle('作品をさがす')
  const [params, setParams] = useSearchParams()
  const sort = params.get('sort') === 'popular' ? 'popular' : 'new'
  const keyword = params.get('q') ?? ''
  const category = CATEGORY_KEYS.find((key) => key === params.get('category')) ?? null
  const [text, setText] = useState(keyword)
  const pages = usePages((offset) => listWorks({ sort, keyword, category, offset }), [sort, keyword, category])

  useEffect(() => setText(keyword), [keyword])

  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    change({ q: text.trim() })
  }

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3 font-bold whitespace-nowrap ${active ? 'border-blue bg-blue text-white' : 'border-line bg-white hover:border-blue'}`

  return (
    <>
      <h1 className="mb-4 text-2xl">作品をさがす</h1>
      <form onSubmit={submit} role="search" className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            className="field pr-11"
            aria-label="キーワード"
            placeholder="作品名や使ったソフト"
            maxLength={100}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {text && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-sub hover:text-ink"
              aria-label="キーワードを消す"
              onClick={() => {
                setText('')
                change({ q: null })
              }}
            >
              <X size={20} />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary">
          <Search size={20} aria-hidden />
          検索
        </button>
      </form>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="カテゴリー">
        <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => change({ category: null })}>
          すべて
        </button>
        {CATEGORY_KEYS.map((key: Category) => {
          const { label, icon: Icon } = CATEGORIES[key]
          return (
            <button key={key} type="button" className={chip(category === key)} aria-pressed={category === key} onClick={() => change({ category: key })}>
              <Icon size={18} aria-hidden />
              {label}
            </button>
          )
        })}
      </div>

      <div className="mt-4 mb-5 flex gap-5 border-b border-line" role="group" aria-label="ならび順">
        {(['new', 'popular'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={sort === key}
            className={`-mb-px min-h-11 border-b-4 px-1 font-bold ${sort === key ? 'border-blue text-blue' : 'border-transparent text-sub hover:text-ink'}`}
            onClick={() => change({ sort: key === 'popular' ? key : null })}
          >
            {key === 'new' ? '新着順' : '人気順'}
          </button>
        ))}
      </div>

      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items &&
        (pages.items.length ? (
          <WorkGrid works={pages.items} />
        ) : (
          <Empty title="作品が見つかりませんでした">
            {(keyword || category) && (
              <button type="button" className="btn-plain" onClick={() => change({ q: null, category: null })}>
                条件をリセットする
              </button>
            )}
          </Empty>
        ))}
      <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
    </>
  )
}

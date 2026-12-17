import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import { SITE_NAME } from './constants'
import { toMessage } from './errors'
import type { Page } from './api'

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title}｜${SITE_NAME}` : SITE_NAME
  }, [title])
}

export function useLoad<T>(load: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)

  const reload = useCallback(async () => {
    const current = ++version.current
    setError(null)
    try {
      const next = await load()
      if (current === version.current) setData(() => next)
    } catch (cause) {
      if (current === version.current) setError(toMessage(cause))
    }
  }, deps)

  useEffect(() => {
    setData(undefined)
    void reload()
    return () => {
      version.current++
    }
  }, [reload])

  return { data, error, reload, setData }
}

export function usePages<T extends { id: string }>(load: (offset: number) => Promise<Page<T>>, deps: DependencyList) {
  const [items, setItems] = useState<T[]>()
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)

  const fetchPage = useCallback(async (offset: number) => {
    const current = ++version.current
    setError(null)
    setLoadingMore(offset > 0)
    try {
      const page = await load(offset)
      if (current !== version.current) return
      setItems((previous) => {
        const base = offset ? (previous ?? []) : []
        const known = new Set(base.map((item) => item.id))
        return [...base, ...page.items.filter((item) => !known.has(item.id))]
      })
      setHasMore(page.hasMore)
    } catch (cause) {
      if (current === version.current) setError(toMessage(cause))
    } finally {
      if (current === version.current) setLoadingMore(false)
    }
  }, deps)

  useEffect(() => {
    setItems(undefined)
    void fetchPage(0)
    return () => {
      version.current++
    }
  }, [fetchPage])

  return {
    items,
    setItems,
    hasMore,
    loadingMore,
    error,
    reload: () => fetchPage(0),
    loadMore: () => fetchPage(items?.length ?? 0),
  }
}

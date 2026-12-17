import { useEffect, useState } from 'react'
import { IMAGE_BUCKET } from './constants'
import { supabase } from './supabase'

const STORAGE_KEY = 'code-gallery-images'
const LIFETIME = 60 * 60
const MARGIN = 5 * 60 * 1000

type Entry = { url: string; expires: number }

function load(): Map<string, Entry> {
  try {
    const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as [string, Entry][]
    return new Map(entries.filter(([, entry]) => entry.expires > Date.now() + MARGIN))
  } catch {
    return new Map()
  }
}

const cache = load()

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...cache].slice(-300)))
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
}

export function clearSignedImages() {
  cache.clear()
  localStorage.removeItem(STORAGE_KEY)
}

function cached(path: string) {
  const entry = cache.get(path)
  return entry && entry.expires > Date.now() + MARGIN ? entry.url : undefined
}

async function sign(paths: string[]) {
  const missing = paths.filter((path) => !cached(path))
  if (missing.length) {
    const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(missing, LIFETIME)
    if (error) throw error
    const expires = Date.now() + LIFETIME * 1000
    for (const item of data) {
      if (item.path && item.signedUrl) cache.set(item.path, { url: item.signedUrl, expires })
    }
    save()
  }
}

export function useSignedImages(paths: (string | null | undefined)[]) {
  const key = [...new Set(paths.filter((path): path is string => Boolean(path)))].sort().join('|')
  const [, refresh] = useState(0)

  useEffect(() => {
    if (!key) return
    let active = true
    sign(key.split('|'))
      .catch(() => undefined)
      .finally(() => active && refresh((value) => value + 1))
    return () => {
      active = false
    }
  }, [key])

  return (path: string | null | undefined) => (path ? cached(path) : undefined)
}

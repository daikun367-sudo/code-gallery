import { UserError } from './errors'

export const MAX_BYTES = 200 * 1000
const MAX_INPUT_BYTES = 40 * 1000 * 1000
const SIDES = [1280, 1120, 960, 800, 640, 480, 320]
const QUALITIES = [82, 72, 62, 52]

async function decode(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } catch {
    throw new UserError('この写真は読みこめませんでした。JPEGかPNGの写真を選んでください。')
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function encode(canvas: HTMLCanvasElement, quality: number) {
  const native = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality / 100),
  )
  if (native?.type === 'image/webp') return native
  const { default: encodeWebp } = await import('@jsquash/webp/encode').catch(() => {
    throw new UserError('写真の変換機能を読みこめませんでした。ページを読みこみ直してから、もう一度お試しください。')
  })
  const context = canvas.getContext('2d')!
  const buffer = await encodeWebp(context.getImageData(0, 0, canvas.width, canvas.height), { quality })
  return new Blob([buffer], { type: 'image/webp' })
}

export async function compressImage(file: File) {
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) {
    throw new UserError('写真や画像のファイルを選んでください。')
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new UserError('写真が大きすぎます。40MB以下のものを選んでください。')
  }
  const image = await decode(file)
  const longSide = Math.max(image.naturalWidth, image.naturalHeight)
  if (!longSide) throw new UserError('この写真は読みこめませんでした。JPEGかPNGの写真を選んでください。')

  const sides = [...new Set(SIDES.map((side) => Math.min(side, longSide)))]
  for (const side of sides) {
    const scale = side / longSide
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')!
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of QUALITIES) {
      const blob = await encode(canvas, quality)
      if (blob.size <= MAX_BYTES) return blob
    }
  }
  throw new UserError('写真を小さくできませんでした。別の写真を選んでください。')
}

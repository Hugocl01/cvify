/**
 * Reads an image file and returns a resized, compressed data URL.
 *
 * Profile photos are stored inline (base64) in localStorage alongside the rest of
 * the CV, so a raw phone photo (3-5 MB) can easily blow the ~5 MB quota and make
 * every subsequent save throw. Downscaling to a sane max dimension and re-encoding
 * as JPEG keeps a photo well under ~100 KB while staying sharp at CV print sizes.
 */
export async function fileToResizedDataUrl(
  file: File,
  maxDimension = 512,
  quality = 0.85,
): Promise<string> {
  const originalDataUrl = await readFileAsDataUrl(file)

  const img = await loadImage(originalDataUrl)
  const { width, height } = img

  // Nothing to gain from upscaling or re-encoding a tiny image.
  if (width <= maxDimension && height <= maxDimension && file.size < 200 * 1024) {
    return originalDataUrl
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height))
  const targetWidth = Math.round(width * scale)
  const targetHeight = Math.round(height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return originalDataUrl

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  // PNGs with transparency would get a black background from JPEG; keep those as PNG.
  const isPng = file.type === 'image/png'
  return canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality)
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo cargar la imagen'))
    img.src = src
  })
}

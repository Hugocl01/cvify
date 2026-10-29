'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

interface PhotoCropDialogProps {
  /** Source image (data URL). When null the dialog is closed. */
  src: string | null
  onCancel: () => void
  onConfirm: (croppedDataUrl: string) => void
}

const VIEWPORT = 260
const OUTPUT = 400

/** Everything inside the dialog. Keyed by `src` by its parent, so each new photo starts from fresh state instead of resetting it in an effect. */
function CropContent({ src, onCancel, onConfirm }: { src: string; onCancel: () => void; onConfirm: (croppedDataUrl: string) => void }) {
  const t = useTranslations('editor.photoCropDialog')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  // "cover" base scale: the image fills the square viewport at scale = 1
  const base = img ? VIEWPORT / Math.min(img.naturalWidth, img.naturalHeight) : 1

  useEffect(() => {
    let active = true
    const i = new Image()
    i.onload = () => {
      if (!active) return
      setImg(i)
      setScale(1)
      setOffset({ x: 0, y: 0 })
    }
    i.onerror = () => {
      if (!active) return
      setLoadError(true)
    }
    i.src = src
    return () => {
      active = false
    }
  }, [src])

  const clampOffset = useCallback(
    (o: { x: number; y: number }, s: number) => {
      if (!img) return o
      const dispW = img.naturalWidth * base * s
      const dispH = img.naturalHeight * base * s
      const maxX = (dispW - VIEWPORT) / 2
      const maxY = (dispH - VIEWPORT) / 2
      return {
        x: Math.max(-maxX, Math.min(maxX, o.x)),
        y: Math.max(-maxY, Math.min(maxY, o.y)),
      }
    },
    [img, base],
  )

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const next = {
      x: drag.current.ox + (e.clientX - drag.current.x),
      y: drag.current.oy + (e.clientY - drag.current.y),
    }
    setOffset(clampOffset(next, scale))
  }
  const onPointerUp = () => {
    drag.current = null
  }

  const handleScale = ([s]: number[]) => {
    setScale(s)
    setOffset((o) => clampOffset(o, s))
  }

  const handleConfirm = () => {
    if (!img) return
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT
    canvas.height = OUTPUT
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const effective = base * scale
    // Natural-pixel rect currently framed by the viewport
    const srcW = VIEWPORT / effective
    const srcH = VIEWPORT / effective
    const srcX = (img.naturalWidth - srcW) / 2 - offset.x / effective
    const srcY = (img.naturalHeight - srcH) / 2 - offset.y / effective

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, OUTPUT, OUTPUT)
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, OUTPUT, OUTPUT)
    onConfirm(canvas.toDataURL('image/jpeg', 0.9))
  }

  const dispW = img ? img.naturalWidth * base * scale : 0
  const dispH = img ? img.naturalHeight * base * scale : 0

  return (
    <>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4">
          <div
            className="relative overflow-hidden rounded-full border bg-muted touch-none cursor-grab active:cursor-grabbing"
            style={{ width: VIEWPORT, height: VIEWPORT }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {img && (
              <img
                src={img.src}
                alt=""
                draggable={false}
                className="absolute select-none max-w-none"
                style={{
                  width: dispW,
                  height: dispH,
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />
            )}
          </div>

          {loadError ? (
            <p className="text-xs text-destructive text-center">{t('loadError')}</p>
          ) : (
            <>
              <div className="w-full">
                <p className="text-xs text-muted-foreground mb-2">{t('zoom')}</p>
                <Slider label={t('zoom')} value={[scale]} min={1} max={3} step={0.01} onValueChange={handleScale} />
              </div>
              <p className="text-xs text-muted-foreground">{t('dragHint')}</p>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>{t('cancel')}</Button>
          <Button onClick={handleConfirm} disabled={!img}>{t('confirm')}</Button>
        </DialogFooter>
    </>
  )
}

export function PhotoCropDialog({ src, onCancel, onConfirm }: PhotoCropDialogProps) {
  return (
    <Dialog open={src !== null} onOpenChange={(open) => !open && onCancel()}>
      {/* sm: prefix needed to actually override DialogContent's own sm:max-w-lg default — see template-compare-dialog.tsx for why. */}
      <DialogContent className="sm:max-w-sm">
        {src && <CropContent key={src} src={src} onCancel={onCancel} onConfirm={onConfirm} />}
      </DialogContent>
    </Dialog>
  )
}

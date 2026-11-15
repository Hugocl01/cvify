'use client'

import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

/** A QR code as an inline SVG. Always dark on white, whatever the theme: scanners need the contrast. */
export default function SyncQr({ value, label }: { value: string; label: string }) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(value)
    qr.make()
    const count = qr.getModuleCount()
    let d = ''
    for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`
    return { size: count, path: d }
  }, [value])

  const margin = 4 // the quiet zone the format asks for
  return (
    <svg role="img" aria-label={label} viewBox={`${-margin} ${-margin} ${size + margin * 2} ${size + margin * 2}`} className="size-40 shrink-0 rounded-lg" shapeRendering="crispEdges">
      <rect x={-margin} y={-margin} width={size + margin * 2} height={size + margin * 2} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  )
}

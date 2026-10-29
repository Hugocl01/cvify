import { ImageResponse } from 'next/og'

/**
 * The social-sharing card (1200x630), drawn with the app's own look: soft grey canvas, a blue glow, the
 * wordmark, the page's headline, and a stack of miniature CVs. One builder so the Open Graph and Twitter
 * images, and the per-page variants, can't drift apart.
 */
export const OG_SIZE = { width: 1200, height: 630 }

const PAPER_LINES = [88, 72, 80, 56]

function Paper({ color, rotate, x, y, z }: { color: string; rotate: number; x: number; y: number; z: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 250,
        height: 330,
        background: '#ffffff',
        borderRadius: 18,
        border: '1px solid #e5e5ea',
        boxShadow: '0 30px 60px -20px rgba(20,20,40,0.35)',
        transform: `rotate(${rotate}deg)`,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        zIndex: z,
      }}
    >
      <div style={{ height: 56, background: color, display: 'flex', flexDirection: 'column', padding: '14px 20px', gap: 7 }}>
        <div style={{ height: 10, width: 120, borderRadius: 6, background: 'rgba(255,255,255,0.9)', display: 'flex' }} />
        <div style={{ height: 7, width: 80, borderRadius: 6, background: 'rgba(255,255,255,0.55)', display: 'flex' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 20 }}>
        {[0, 1, 2].map((block) => (
          <div key={block} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ height: 6, width: 60, borderRadius: 4, background: color, display: 'flex' }} />
            {PAPER_LINES.slice(0, 3).map((w, i) => (
              <div key={i} style={{ height: 6, width: `${w - block * 4}%`, borderRadius: 4, background: '#e6e6ea', display: 'flex' }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function renderOgImage({ title, subtitle }: { title: string; subtitle: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: '#f5f5f7',
          fontFamily: 'sans-serif',
          color: '#1d1d1f',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', left: -260, top: -300, width: 900, height: 900, background: 'radial-gradient(circle, rgba(47,111,224,0.22) 0%, rgba(47,111,224,0) 65%)', display: 'flex' }} />
        <div style={{ position: 'absolute', right: -260, bottom: -340, width: 900, height: 900, background: 'radial-gradient(circle, rgba(16,185,129,0.18) 0%, rgba(16,185,129,0) 65%)', display: 'flex' }} />

        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 0 64px 72px', width: 700 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: 'linear-gradient(180deg, #3B7BF0, #1E55C4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 24, height: 33, borderRadius: 4, background: '#F6F9FF', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 3, padding: '0 5px 6px' }}>
                <div style={{ height: 3, width: '60%', borderRadius: 2, background: '#2B63D6', display: 'flex' }} />
                <div style={{ height: 2, borderRadius: 1, background: 'rgba(43,99,214,0.5)', display: 'flex' }} />
                <div style={{ height: 2, width: '70%', borderRadius: 1, background: 'rgba(43,99,214,0.35)', display: 'flex' }} />
              </div>
            </div>
            <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1, display: 'flex' }}>CVify</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2.5, display: 'flex', maxWidth: 640 }}>{title}</div>
            <div style={{ fontSize: 28, color: '#626366', lineHeight: 1.35, display: 'flex', maxWidth: 600 }}>{subtitle}</div>
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', flex: 1 }}>
          <Paper color="#0A66C2" rotate={-7} x={30} y={150} z={1} />
          <Paper color="#059669" rotate={5} x={150} y={110} z={2} />
          <Paper color="#1d1d1f" rotate={-1} x={90} y={170} z={3} />
        </div>
      </div>
    ),
    { ...OG_SIZE },
  )
}

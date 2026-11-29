import { useId } from 'react'

// A rubber-stamp impression pressed onto a ticket, drawn as SVG:
// a roughened double border, uneven ink pressure (heavier on the left),
// and speckle where the rubber didn't take. `animate` plays the press once.
export default function Stamp({ kind, animate = false }: { kind: 'claimed' | 'void'; animate?: boolean }) {
  const uid = useId().replace(/:/g, '')
  const word = kind === 'claimed' ? 'CLAIMED' : 'VOID'
  const w = kind === 'claimed' ? 232 : 168
  const h = 70

  return (
    <div className={`stamp stamp-${kind}${animate ? ' stamp-press' : ''}`} aria-hidden="true">
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        <defs>
          {/* wobble the edges like a worn rubber stamp */}
          <filter id={`rough-${uid}`} x="-5%" y="-10%" width="110%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="2" seed={kind === 'claimed' ? 7 : 3} result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          {/* ink pressure: full on the left, fading and breaking up toward the right */}
          <linearGradient id={`press-${uid}`} x1="0" x2="1" y1="0.2" y2="0.8">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.55" />
          </linearGradient>
          <filter id={`speckle-${uid}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={kind === 'claimed' ? 11 : 5} />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 1.9" />
          </filter>
          <mask id={`ink-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
            <rect width={w} height={h} fill={`url(#press-${uid})`} />
            <rect width={w} height={h} filter={`url(#speckle-${uid})`} style={{ mixBlendMode: 'multiply' }} />
          </mask>
        </defs>
        <g mask={`url(#ink-${uid})`} filter={`url(#rough-${uid})`} fill="none" stroke="currentColor">
          <rect x="3" y="3" width={w - 6} height={h - 6} rx="5" strokeWidth="4" />
          <rect x="10" y="10" width={w - 20} height={h - 20} rx="2" strokeWidth="1.6" />
          {/* one heavier edge where the stamp was rocked */}
          <path d={`M4 6 V${h - 6}`} strokeWidth="6.5" strokeLinecap="round" />
          <text x={w / 2} y={h / 2 + 1} textAnchor="middle" dominantBaseline="central" fill="currentColor" stroke="none"
            className="stamp-word">{word}</text>
        </g>
      </svg>
    </div>
  )
}

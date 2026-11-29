// Line illustrations for empty and not-found states: an unclaimed tag on a hook.
export default function EmptyArt({ kind = 'empty' }: { kind?: 'empty' | 'missing' }) {
  return (
    <svg className="empty-art" viewBox="0 0 160 120" width="160" height="120" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {/* desk edge */}
      <path d="M12 104h136" />
      {/* hook */}
      <path d="M80 8v14a8 8 0 1 1-8 8" />
      {/* string */}
      <path d="M72 30 62 46M72 30l20 14" strokeWidth="1.6" />
      {/* tag */}
      <path d="M58 46h40l12 14v32a4 4 0 0 1-4 4H58a4 4 0 0 1-4-4V50a4 4 0 0 1 4-4Z" className="empty-art-tag" />
      <circle cx="98" cy="56" r="3.5" />
      {kind === 'missing' ? (
        <path d="M74 66a8 8 0 1 1 10 7.7c-2 .6-3 2-3 4.3M81 86v.5" strokeWidth="3" />
      ) : (
        <>
          <path d="M66 70h30M66 78h22M66 86h26" strokeWidth="2" strokeDasharray="3 5" />
        </>
      )}
      {/* sparkle */}
      <path d="M128 30v10M123 35h10M30 58v8M26 62h8" strokeWidth="1.8" className="empty-art-spark" />
    </svg>
  )
}

interface TimetableSkeletonProps {
  viewMode?: 'week' | 'day'
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function TimetableSkeleton(_props: TimetableSkeletonProps) {
  return (
    <div 
      className="flex items-center justify-center py-32 text-muted-foreground select-none" 
      role="status" 
      aria-live="polite"
    >
      <span className="text-sm font-medium tracking-wider text-muted-foreground/80 animate-pulse">
        読み込み中…
      </span>
    </div>
  )
}

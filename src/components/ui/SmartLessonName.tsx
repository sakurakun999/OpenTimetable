import React, { useMemo } from 'react'
import { smartSplitLessonName, getSmartLessonFontSize, cn } from '../../lib/utils'

interface SmartLessonNameProps {
  name: string
  spanCount?: number
  context?: 'weekly' | 'daily' | 'admin' | 'panel'
  fontSizeClass?: string
  className?: string
  containerClassName?: string
}

export function SmartLessonName({
  name,
  spanCount = 1,
  context = 'weekly',
  fontSizeClass: customFontSizeClass,
  className = '',
  containerClassName = ''
}: SmartLessonNameProps) {
  const lines = useMemo(() => {
    if (!name) return []
    return name.split('\n').map(l => l.trim()).filter(Boolean)
  }, [name])

  if (lines.length === 0) return null

  const isMultiLine = lines.length > 1

  return (
    <div className={cn('flex flex-col items-center justify-center w-full my-auto', containerClassName)}>
      {lines.map((line, lIdx) => {
        const tokens = smartSplitLessonName(line)
        const fontSizeClass = customFontSizeClass || getSmartLessonFontSize(line.length, spanCount, isMultiLine, context)

        return (
          <span
            key={lIdx}
            className={cn(
              fontSizeClass,
              'tracking-wide leading-snug [word-break:keep-all] [overflow-wrap:anywhere] block w-full text-center px-0.5 text-balance',
              className
            )}
            title={name}
          >
            {tokens.map((token, tIdx) => (
              <React.Fragment key={tIdx}>
                {tIdx > 0 && <wbr />}
                {token}
              </React.Fragment>
            ))}
          </span>
        )
      })}
    </div>
  )
}

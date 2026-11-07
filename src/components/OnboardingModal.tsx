import { useState, useEffect } from 'react'
import { UserSettings } from '../types/database'
import { Check, ShieldAlert, ArrowRight, ArrowLeft } from 'lucide-react'
import { Dialog } from './ui/Dialog'
import { TERMS_LAST_UPDATED, TERMS_SECTIONS } from '../data/terms'

interface OnboardingModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (settings: UserSettings) => void
  currentSettings?: UserSettings | null
  initialStep?: 1 | 2
}

export function OnboardingModal({ isOpen, onClose, onSave, currentSettings, initialStep }: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [agreed, setAgreed] = useState(false)
  const [track, setTrack] = useState<'humanities' | 'sciences' | 'none'>('none')
  const [subTrack, setSubTrack] = useState<'world_history' | 'japanese_history' | 'physics' | 'biology' | undefined>(undefined)
  const [designMode] = useState<'default' | 'warm_cute'>('warm_cute')

  useEffect(() => {
    if (isOpen) {
      if (currentSettings) {
        setAgreed(currentSettings.agreedToTerms)
        setTrack(currentSettings.track)
        setSubTrack(currentSettings.subTrack)
      } else {
        setAgreed(false)
        setTrack('none')
        setSubTrack(undefined)
      }
      setStep(initialStep || 1)
    }
  }, [isOpen, currentSettings, initialStep])

  if (!isOpen) return null

  const handleNext = () => {
    if (step === 1 && agreed) {
      setStep(2)
    }
  }

  const handleBack = () => {
    if (step === 2) {
      setStep(1)
    }
  }

  const handleSaveSettings = () => {
    onSave({
      track,
      subTrack: track === 'none' ? undefined : subTrack,
      agreedToTerms: agreed,
      designMode
    })
    onClose()
  }

  const handleTrackChange = (selectedTrack: 'humanities' | 'sciences' | 'none') => {
    setTrack(selectedTrack)
    if (selectedTrack === 'humanities') {
      setSubTrack('japanese_history')
    } else if (selectedTrack === 'sciences') {
      setSubTrack('physics')
    } else {
      setSubTrack(undefined)
    }
  }

  const handleCloseDialog = () => {
    if (currentSettings?.agreedToTerms) {
      onClose()
    }
  }

  const modalTitle = step === 1 ? '利用規約の確認' : 'マイ時間割の設定'

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleCloseDialog}
      title={modalTitle}
      maxWidth="lg"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <img 
              src="/favicon.svg" 
              alt="OpenTimetable アプリアイコン" 
              width="24" 
              height="24" 
              className="w-6 h-6 rounded-md shadow-xs object-contain"
            />
            <span className="text-xs font-bold text-muted-foreground">
              {step === 1 ? '規約への同意が必要です' : '文系・理系や選択科目を選択'}
            </span>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground font-mono tabular-nums font-bold">
            ステップ {step} / 2
          </span>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100 text-xs flex items-start gap-2.5 shadow-xs">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-1 font-medium">
                <p className="font-bold text-amber-950 dark:text-amber-50">重要：非公式提供と完全自己責任について</p>
                <p>本アプリは<strong>オープンソースの補助ツール</strong>です。時間割情報の正確性・最新性は一切保証されず、急な変更や誤りを含む場合があります。</p>
                <p>一次情報との照合義務はすべて利用者にあり、本アプリの利用・誤謬等により生じた遅刻・欠席・単位不認定・不利益等の一切について開発者は責任を負いません（<strong>利用者の完全自己責任・包括的免責</strong>）。</p>
              </div>
            </div>

            <div className="border border-border/80 rounded-xl p-3.5 bg-muted/20 max-h-[220px] overflow-y-auto text-xs space-y-3 leading-relaxed text-muted-foreground">
              <div>
                <h4 className="font-black text-foreground text-xs tracking-tight mb-0.5">OpenTimetable 利用条件・免責事項</h4>
                <p className="text-[11px] text-muted-foreground/80">最終改定日: {TERMS_LAST_UPDATED}</p>
              </div>
              <p>
                この利用規約（以下「本規約」といいます。）は、OpenTimetable（以下「本ソフトウェア」といいます。）の提供者（以下「開発者」といいます。）が提供する本アプリ、API、ウィジェット等の利用条件を定めるものです。
              </p>
              {TERMS_SECTIONS.map((sec, idx) => (
                <div key={idx} className="space-y-1">
                  <h5 className="font-bold text-foreground text-xs">{sec.title}</h5>
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                  {sec.listItems && (
                    <ul className="list-disc list-inside space-y-0.5 pl-1 text-xs">
                      {sec.listItems.map((li, lIdx) => (
                        <li key={lIdx}>{li}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-border/60">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card/60 hover:bg-secondary/40 transition-colors cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 size-4.5 rounded border-border text-blue-600 focus:ring-blue-500 transition-colors cursor-pointer"
                />
                <span className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                  利用規約をすべて読み、非公式ツールであることおよび自己責任での利用に同意します
                </span>
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <label id="track-label" className="text-xs sm:text-sm font-bold text-foreground block">系統（コース）</label>
              <div role="radiogroup" aria-labelledby="track-label" className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked={track === 'humanities'}
                  onClick={() => handleTrackChange('humanities')}
                  className={`p-3 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                    track === 'humanities'
                      ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30 shadow-xs font-bold'
                      : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  <div className="font-black text-sm sm:text-base text-foreground">文系</div>
                  <div className="text-xs mt-0.5 text-muted-foreground">日本史・世界史等</div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={track === 'sciences'}
                  onClick={() => handleTrackChange('sciences')}
                  className={`p-3 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                    track === 'sciences'
                      ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30 shadow-xs font-bold'
                      : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  <div className="font-black text-sm sm:text-base text-foreground">理系</div>
                  <div className="text-xs mt-0.5 text-muted-foreground">物理・生物等</div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={track === 'none'}
                  onClick={() => handleTrackChange('none')}
                  className={`p-3 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                    track === 'none'
                      ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30 shadow-xs font-bold'
                      : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  <div className="font-black text-sm sm:text-base text-foreground">標準</div>
                  <div className="text-xs mt-0.5 text-muted-foreground">全コマ表示</div>
                </button>
              </div>
            </div>

            {track === 'humanities' && (
              <div className="space-y-2 animate-fade-in">
                <label id="subtrack-hum-label" className="text-xs sm:text-sm font-bold text-foreground block">社会選択科目</label>
                <div role="radiogroup" aria-labelledby="subtrack-hum-label" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={subTrack === 'japanese_history'}
                    onClick={() => setSubTrack('japanese_history')}
                    className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer font-bold text-sm ${
                      subTrack === 'japanese_history'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    日本史
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={subTrack === 'world_history'}
                    onClick={() => setSubTrack('world_history')}
                    className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer font-bold text-sm ${
                      subTrack === 'world_history'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    世界史
                  </button>
                </div>
              </div>
            )}

            {track === 'sciences' && (
              <div className="space-y-2 animate-fade-in">
                <label id="subtrack-sci-label" className="text-xs sm:text-sm font-bold text-foreground block">理科選択科目</label>
                <div role="radiogroup" aria-labelledby="subtrack-sci-label" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={subTrack === 'physics'}
                    onClick={() => setSubTrack('physics')}
                    className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer font-bold text-sm ${
                      subTrack === 'physics'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    物理
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={subTrack === 'biology'}
                    onClick={() => setSubTrack('biology')}
                    className={`p-3 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer font-bold text-sm ${
                      subTrack === 'biology'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-800 dark:text-blue-100 ring-2 ring-blue-500/30'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    生命
                  </button>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground leading-normal border-t border-border/60 pt-3">
              ※ 設定した系統や科目に応じて、時間割内の重なっている授業がマイ時間割として最適に表示されます。この設定はいつでもフッターから変更可能です。
            </p>
          </div>
        )}

        {/* Footer controls */}
        <div className="pt-3 border-t border-border/60 flex items-center justify-between">
          {step === 2 ? (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm text-muted-foreground hover:text-foreground hover:bg-secondary font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              戻る
            </button>
          ) : (
            <div />
          )}

          {step === 1 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!agreed}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                agreed
                  ? 'bg-blue-600 hover:bg-blue-500 text-white hover:opacity-95 active:scale-95 cursor-pointer'
                  : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
              }`}
            >
              同意して設定に進む
              <ArrowRight className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveSettings}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-xs hover:opacity-95 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Check className="size-3.5" />
              設定を完了する
            </button>
          )}
        </div>
      </div>
    </Dialog>
  )
}


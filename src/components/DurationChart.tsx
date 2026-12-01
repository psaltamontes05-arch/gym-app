import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { motion } from 'framer-motion'
import { useState } from 'react'
import type { LogWithSets } from '../types'

function formatMinSec(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return mins > 0 ? `${mins}min ${secs}s` : `${secs}s`
}

export default function DurationChart({ logs }: { logs: LogWithSets[] }) {
  const [selected, setSelected] = useState<number | null>(null)

  const withDuration = logs
    .filter((l) => l.duration_seconds != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10)

  if (withDuration.length === 0) return null

  const durations = withDuration.map((l) => l.duration_seconds as number)
  const max = Math.max(...durations)
  const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
  const avgHeightPct = max > 0 ? (avg / max) * 100 : 0
  const active = selected !== null ? withDuration[selected] : null

  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-white">Duración de entrenos</h2>
        <span className="text-xs text-dim">Media: {formatMinSec(avg)}</span>
      </div>

      <div className="rounded-3xl glass p-4">
        <div className="mb-1 h-5 text-center text-xs font-medium text-white">
          {active ? `${formatMinSec(active.duration_seconds as number)} · ${format(new Date(active.date), 'd MMM', { locale: es })}` : ''}
        </div>
        <div className="relative flex h-28 items-end gap-2">
          <div
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-white/25"
            style={{ bottom: `${avgHeightPct}%` }}
          />
          {withDuration.map((log, i) => {
            const pct = max > 0 ? ((log.duration_seconds as number) / max) * 100 : 0
            return (
              <button
                key={log.id}
                onClick={() => setSelected(selected === i ? null : i)}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <div className="flex h-24 w-full items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(pct, 4)}%` }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: i * 0.03 }}
                    className={`w-full rounded-t-md ${selected === i ? 'bg-white' : 'bg-white/35'}`}
                  />
                </div>
                <span className="text-[9px] text-white/30">{format(new Date(log.date), 'd/M')}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

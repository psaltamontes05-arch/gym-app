import { endOfWeek, format, startOfWeek, subWeeks } from 'date-fns'
import { es } from 'date-fns/locale'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Clock, Dumbbell, Flame, TrendingDown, TrendingUp, Weight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GlassCard, Page } from '../components/ui'
import { listLogsWithSetsInRange, listRoutines } from '../lib/api'
import { getErrorMessage } from '../lib/errors'
import { computeStreakWeeks, summarizeLogs } from '../lib/stats'
import type { LogWithSets, Routine } from '../types'

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function formatDuration(totalSeconds: number) {
  if (totalSeconds < 60) return `${totalSeconds}s`
  const mins = Math.floor(totalSeconds / 60)
  return `${mins}min`
}

function DeltaBadge({ current, previous }: { current: number; previous: number }) {
  if (previous <= 0) return null
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return null
  const up = pct > 0
  return (
    <span className={`flex items-center gap-0.5 text-[11px] ${up ? 'text-emerald-400' : 'text-red-400'}`}>
      {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {Math.abs(pct)}%
    </span>
  )
}

export default function Home() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [logs, setLogs] = useState<LogWithSets[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const today = useMemo(() => new Date(), [])
  const date = useMemo(todayStr, [])

  useEffect(() => {
    const start = format(subWeeks(startOfWeek(today, { weekStartsOn: 1 }), 16), 'yyyy-MM-dd')
    const end = format(today, 'yyyy-MM-dd')
    Promise.all([listRoutines(), listLogsWithSetsInRange(start, end)])
      .then(([r, l]) => {
        setRoutines(r)
        setLogs(l)
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [today])

  const doneTodayIds = useMemo(
    () => new Set(logs.filter((l) => l.date === date && l.routine_id).map((l) => l.routine_id as string)),
    [logs, date],
  )

  const thisWeekStart = startOfWeek(today, { weekStartsOn: 1 })
  const lastWeekStart = subWeeks(thisWeekStart, 1)
  const thisWeekEnd = endOfWeek(today, { weekStartsOn: 1 })

  const thisWeekLogs = logs.filter((l) => new Date(l.date) >= thisWeekStart && new Date(l.date) <= thisWeekEnd)
  const lastWeekLogs = logs.filter((l) => new Date(l.date) >= lastWeekStart && new Date(l.date) < thisWeekStart)

  const thisWeek = summarizeLogs(thisWeekLogs)
  const lastWeek = summarizeLogs(lastWeekLogs)

  const streakWeeks = useMemo(
    () => computeStreakWeeks(new Set(logs.map((l) => l.date)), today),
    [logs, today],
  )

  const recent = useMemo(
    () =>
      [...logs]
        .filter((l) => l.date <= date)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 4),
    [logs, date],
  )

  const todayLabel = today.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <Page>
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-sm capitalize text-dim">{todayLabel}</p>
          <h1 className="text-[28px] font-bold tracking-tight text-white">¿Qué toca hoy?</h1>
        </div>
        {!loading && streakWeeks > 0 && (
          <span className="mt-1 flex items-center gap-1 rounded-full bg-orange-500/15 px-3 py-1.5 text-sm font-medium text-orange-400">
            <Flame size={14} fill="currentColor" /> {streakWeeks}
          </span>
        )}
      </div>

      {loading && <GlassCard className="mb-5 h-20 animate-pulse" />}

      {error && (
        <GlassCard className="mb-5 p-4 text-sm text-red-400">No se pudo cargar: {error}</GlassCard>
      )}

      {!loading && !error && (
        <GlassCard className="mb-5 flex items-center justify-between p-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-dim">
              <Dumbbell size={12} /> Entrenos
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-white">
              {thisWeek.workouts}
              <DeltaBadge current={thisWeek.workouts} previous={lastWeek.workouts} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-dim">
              <Weight size={12} /> Volumen
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-white">
              {Math.round(thisWeek.volume)}kg
              <DeltaBadge current={thisWeek.volume} previous={lastWeek.volume} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-dim">
              <Clock size={12} /> Duración
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-white">
              {formatDuration(thisWeek.duration)}
              <DeltaBadge current={thisWeek.duration} previous={lastWeek.duration} />
            </div>
          </div>
        </GlassCard>
      )}

      {!loading && !error && routines.length === 0 && (
        <GlassCard className="mb-5 flex flex-col items-center gap-3 p-6 text-center">
          <Dumbbell size={28} className="text-white/40" />
          <p className="text-dim">Aún no tienes rutinas.</p>
          <Link to="/entrenamiento/nueva" className="font-medium text-white underline underline-offset-2">
            Crear tu primera rutina
          </Link>
        </GlassCard>
      )}

      <div className="flex flex-col gap-3">
        <AnimatePresence>
          {routines.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link to={`/entrenamiento/${r.id}/log`}>
                <motion.div whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                  <GlassCard className="flex items-center gap-3 p-4">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                      style={{ background: `${r.color}26`, color: r.color }}
                    >
                      <Dumbbell size={18} strokeWidth={2.2} />
                    </span>
                    <span className="font-medium text-white">{r.name}</span>
                    {doneTodayIds.has(r.id) ? (
                      <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
                        <Check size={12} strokeWidth={3} /> Hecho hoy
                      </span>
                    ) : (
                      <ArrowRight size={18} className="ml-auto text-white/40" />
                    )}
                  </GlassCard>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {!loading && recent.length > 0 && (
        <div className="mt-7">
          <h2 className="mb-3 font-semibold text-white">Actividad reciente</h2>
          <div className="flex flex-col gap-2.5">
            {recent.map((log) => {
              const { volume } = summarizeLogs([log])
              return (
                <Link key={log.id} to={`/perfil/entreno/${log.id}`}>
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <GlassCard className="flex items-center gap-3 p-3.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: log.routine?.color ?? '#fff' }}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white">{log.routine?.name ?? 'Entreno'}</div>
                        <div className="text-xs capitalize text-dim">
                          {format(new Date(log.date), 'EEE d MMM', { locale: es })}
                        </div>
                      </div>
                      <div className="text-right text-xs text-dim">
                        {log.duration_seconds != null && <div>{formatDuration(log.duration_seconds)}</div>}
                        <div>{Math.round(volume)}kg</div>
                      </div>
                    </GlassCard>
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </Page>
  )
}

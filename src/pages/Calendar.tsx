import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Flame, LogOut, Moon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DurationChart from '../components/DurationChart'
import { listLogsInRange } from '../lib/api'
import { getErrorMessage } from '../lib/errors'
import { computeRestDays, computeStreakWeeks } from '../lib/stats'
import { supabase } from '../lib/supabase'
import { GlassCard, Page } from '../components/ui'
import type { LogWithSets } from '../types'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export default function Calendar() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [direction, setDirection] = useState(1)
  const [logs, setLogs] = useState<LogWithSets[]>([])
  const [statsLogs, setStatsLogs] = useState<LogWithSets[]>([])
  const [email, setEmail] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days = useMemo(() => eachDayOfInterval({ start: gridStart, end: gridEnd }), [gridStart, gridEnd])

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
  }, [])

  useEffect(() => {
    listLogsInRange(format(gridStart, 'yyyy-MM-dd'), format(gridEnd, 'yyyy-MM-dd'))
      .then(setLogs)
      .catch((err) => setError(getErrorMessage(err)))
  }, [gridStart, gridEnd])

  useEffect(() => {
    const start = format(new Date(Date.now() - 1000 * 60 * 60 * 24 * 120), 'yyyy-MM-dd')
    const end = format(new Date(), 'yyyy-MM-dd')
    listLogsInRange(start, end)
      .then(setStatsLogs)
      .catch((err) => setError(getErrorMessage(err)))
  }, [])

  const logsByDate = useMemo(() => {
    const map: Record<string, LogWithSets> = {}
    for (const log of logs) map[log.date] = log
    return map
  }, [logs])

  const datesWithWorkout = useMemo(() => new Set(statsLogs.map((l) => l.date)), [statsLogs])
  const streakWeeks = useMemo(() => computeStreakWeeks(datesWithWorkout, new Date()), [datesWithWorkout])
  const restDays = useMemo(() => computeRestDays(datesWithWorkout, 30, new Date()), [datesWithWorkout])

  function go(delta: number) {
    setDirection(delta)
    setMonth((m) => (delta > 0 ? addMonths(m, 1) : subMonths(m, 1)))
  }

  return (
    <Page>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Perfil</h1>
        {email && <span className="max-w-[140px] truncate text-xs text-dim">{email}</span>}
      </div>

      {error && (
        <GlassCard className="mb-5 p-4 text-sm text-red-400">No se pudo cargar: {error}</GlassCard>
      )}

      <div className="mb-5 flex gap-3">
        <GlassCard className="flex flex-1 items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500/15 text-orange-400">
            <Flame size={17} fill="currentColor" />
          </span>
          <div>
            <div className="text-[11px] text-dim">Racha</div>
            <div className="font-semibold text-white">{streakWeeks} semanas</div>
          </div>
        </GlassCard>
        <GlassCard className="flex flex-1 items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
            <Moon size={16} fill="currentColor" />
          </span>
          <div>
            <div className="text-[11px] text-dim">Descanso</div>
            <div className="font-semibold text-white">{restDays} días</div>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="overflow-hidden p-4">
        <div className="mb-4 flex items-center justify-between">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => go(-1)} className="p-1 text-white/50">
            <ChevronLeft size={20} />
          </motion.button>
          <span className="font-semibold capitalize text-white">
            {format(month, 'MMMM yyyy', { locale: es })}
          </span>
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => go(1)} className="p-1 text-white/50">
            <ChevronRight size={20} />
          </motion.button>
        </div>

        <div className="grid grid-cols-7 pb-2 text-center">
          {WEEKDAYS.map((d) => (
            <span key={d} className="text-[11px] text-white/30">
              {d}
            </span>
          ))}
        </div>

        <div className="overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={month.toISOString()}
              custom={direction}
              initial={{ x: direction > 0 ? 40 : -40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: direction > 0 ? -40 : 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-7 gap-y-2.5"
            >
              {days.map((day) => {
                const key = format(day, 'yyyy-MM-dd')
                const log = logsByDate[key]
                const inMonth = isSameMonth(day, month)
                return (
                  <motion.div
                    key={key}
                    whileTap={log ? { scale: 0.85 } : undefined}
                    onClick={() => log && navigate(`/perfil/entreno/${log.id}`)}
                    className={`flex flex-col items-center gap-1 ${log ? 'cursor-pointer' : ''}`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm ${
                        log
                          ? 'font-medium text-black'
                          : isToday(day)
                            ? 'border border-white/30 text-white'
                            : inMonth
                              ? 'text-white/70'
                              : 'text-white/15'
                      }`}
                      style={log ? { background: log.routine?.color ?? '#fff' } : undefined}
                    >
                      {day.getDate()}
                    </div>
                    <span className="h-3 max-w-[40px] truncate text-[9px] text-white/35">
                      {log?.routine?.name ?? ''}
                    </span>
                  </motion.div>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </GlassCard>

      <DurationChart logs={statsLogs} />

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => supabase.auth.signOut()}
        className="mt-6 flex items-center gap-2 self-start text-sm text-white/35"
      >
        <LogOut size={14} /> Cerrar sesión
      </motion.button>
    </Page>
  )
}

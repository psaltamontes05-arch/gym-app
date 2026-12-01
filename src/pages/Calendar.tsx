import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { useEffect, useMemo, useState } from 'react'
import { listLogsInRange } from '../lib/api'
import { computeRestDays, computeStreakWeeks } from '../lib/stats'
import { supabase } from '../lib/supabase'
import type { LogWithSets } from '../types'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export default function Calendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [logs, setLogs] = useState<LogWithSets[]>([])
  const [statsLogs, setStatsLogs] = useState<LogWithSets[]>([])
  const [email, setEmail] = useState<string | null>(null)

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days = useMemo(() => eachDayOfInterval({ start: gridStart, end: gridEnd }), [gridStart, gridEnd])

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
  }, [])

  useEffect(() => {
    listLogsInRange(format(gridStart, 'yyyy-MM-dd'), format(gridEnd, 'yyyy-MM-dd')).then(setLogs)
  }, [gridStart, gridEnd])

  useEffect(() => {
    const start = format(new Date(Date.now() - 1000 * 60 * 60 * 24 * 120), 'yyyy-MM-dd')
    const end = format(new Date(), 'yyyy-MM-dd')
    listLogsInRange(start, end).then(setStatsLogs)
  }, [])

  const logsByDate = useMemo(() => {
    const map: Record<string, LogWithSets> = {}
    for (const log of logs) map[log.date] = log
    return map
  }, [logs])

  const datesWithWorkout = useMemo(() => new Set(statsLogs.map((l) => l.date)), [statsLogs])
  const streakWeeks = useMemo(() => computeStreakWeeks(datesWithWorkout, new Date()), [datesWithWorkout])
  const restDays = useMemo(() => computeRestDays(datesWithWorkout, 30, new Date()), [datesWithWorkout])

  return (
    <div className="flex-1 px-5 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">Perfil</h1>
        {email && <span className="text-xs text-gray-500">{email}</span>}
      </div>

      <div className="mb-5 flex overflow-hidden rounded-xl border border-gray-800">
        <div className="flex-1 p-3 text-center">
          <div className="text-sm text-orange-400">🔥 Racha</div>
          <div className="text-lg font-semibold text-white">{streakWeeks} semanas</div>
        </div>
        <div className="w-px bg-gray-800" />
        <div className="flex-1 p-3 text-center">
          <div className="text-sm text-blue-400">🌙 Descanso</div>
          <div className="text-lg font-semibold text-white">{restDays} días</div>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => setMonth((m) => subMonths(m, 1))} className="px-2 text-gray-400">
          ←
        </button>
        <span className="font-medium capitalize text-white">
          {format(month, 'MMMM yyyy', { locale: es })}
        </span>
        <button onClick={() => setMonth((m) => addMonths(m, 1))} className="px-2 text-gray-400">
          →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-2 text-center">
        {WEEKDAYS.map((d) => (
          <span key={d} className="text-xs text-gray-500">
            {d}
          </span>
        ))}

        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd')
          const log = logsByDate[key]
          const inMonth = isSameMonth(day, month)
          return (
            <div key={key} className="flex flex-col items-center gap-1">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm ${
                  log ? 'text-white' : inMonth ? 'text-gray-300' : 'text-gray-700'
                }`}
                style={log ? { background: log.routine?.color ?? '#3b82f6' } : undefined}
              >
                {day.getDate()}
              </div>
              {log && (
                <span className="max-w-[48px] truncate text-[10px] text-gray-400">
                  {log.routine?.name}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <button
        onClick={() => supabase.auth.signOut()}
        className="mt-8 text-sm text-gray-500"
      >
        Cerrar sesión
      </button>
    </div>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Dumbbell } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GlassCard, Page } from '../components/ui'
import { listLogsInRange, listRoutines } from '../lib/api'
import type { Routine } from '../types'

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export default function Home() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [doneTodayIds, setDoneTodayIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const date = useMemo(todayStr, [])

  useEffect(() => {
    Promise.all([listRoutines(), listLogsInRange(date, date)])
      .then(([r, logs]) => {
        setRoutines(r)
        setDoneTodayIds(new Set(logs.filter((l) => l.routine_id).map((l) => l.routine_id as string)))
      })
      .finally(() => setLoading(false))
  }, [date])

  const today = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <Page>
      <p className="text-sm capitalize text-dim">{today}</p>
      <h1 className="mb-6 text-[28px] font-bold tracking-tight text-white">¿Qué toca hoy?</h1>

      {loading && <GlassCard className="h-24 animate-pulse" />}

      {!loading && routines.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-6 text-center">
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
    </Page>
  )
}

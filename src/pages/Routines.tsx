import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Dumbbell, Play, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GlassCard, Page } from '../components/ui'
import { listRoutines } from '../lib/api'
import { getErrorMessage } from '../lib/errors'
import type { Routine } from '../types'

export default function Routines() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listRoutines()
      .then(setRoutines)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <Page>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-tight text-white">Entrenamiento</h1>
        <Link to="/entrenamiento/nueva">
          <motion.div
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white"
          >
            <Plus size={20} strokeWidth={2.5} className="text-black" />
          </motion.div>
        </Link>
      </div>

      {loading && <GlassCard className="h-20 animate-pulse" />}

      {error && (
        <GlassCard className="mb-3 p-4 text-sm text-red-400">No se pudo cargar: {error}</GlassCard>
      )}

      {!loading && !error && routines.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-6 text-center">
          <Dumbbell size={28} className="text-white/40" />
          <p className="text-dim">Crea tu primera rutina para empezar.</p>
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
              <GlassCard className="flex items-center gap-3 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                  style={{ background: `${r.color}26`, color: r.color }}
                >
                  <Dumbbell size={18} strokeWidth={2.2} />
                </span>
                <Link to={`/entrenamiento/${r.id}`} className="flex flex-1 items-center gap-1 font-medium text-white">
                  {r.name}
                  <ChevronRight size={16} className="text-white/30" />
                </Link>
                <Link to={`/entrenamiento/${r.id}/log`}>
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-black"
                  >
                    <Play size={13} fill="black" /> Entrenar
                  </motion.span>
                </Link>
              </GlassCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Page>
  )
}

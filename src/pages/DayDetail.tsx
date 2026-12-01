import { motion } from 'framer-motion'
import { ChevronLeft, Dumbbell, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { GlassCard, Page } from '../components/ui'
import { deleteLog, getLogDetail, getRoutine } from '../lib/api'
import { getErrorMessage } from '../lib/errors'
import type { LogWithSets, WorkoutSet } from '../types'

function formatDuration(totalSeconds: number) {
  if (totalSeconds < 60) return `${totalSeconds}s`
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins}min ${secs}s`
}

export default function DayDetail() {
  const { logId } = useParams()
  const navigate = useNavigate()
  const [log, setLog] = useState<LogWithSets | null>(null)
  const [exerciseOrder, setExerciseOrder] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!logId) return
    ;(async () => {
      try {
        const l = await getLogDetail(logId)
        setLog(l)

        let order: string[] = []
        if (l.routine_id) {
          try {
            const routine = await getRoutine(l.routine_id)
            order = routine.exercises.map((ex) => ex.name)
          } catch {
            order = []
          }
        }
        for (const s of l.sets) {
          if (!order.includes(s.exercise_name)) order.push(s.exercise_name)
        }
        setExerciseOrder(order)
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    })()
  }, [logId])

  async function handleDelete() {
    if (!log) return
    setDeleting(true)
    setError(null)
    try {
      await deleteLog(log.id)
      navigate('/perfil')
    } catch (err) {
      setError(getErrorMessage(err))
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  if (loading) {
    return (
      <Page>
        <GlassCard className="h-24 animate-pulse" />
      </Page>
    )
  }

  if (!log) {
    return (
      <Page>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/perfil')}
          className="mb-4 flex items-center gap-1 text-white/60"
        >
          <ChevronLeft size={20} /> Perfil
        </motion.button>
        <p className="text-sm text-red-400">{error ?? 'No se pudo cargar este entreno.'}</p>
      </Page>
    )
  }

  const setsByExercise: Record<string, WorkoutSet[]> = {}
  for (const s of log.sets) {
    setsByExercise[s.exercise_name] ??= []
    setsByExercise[s.exercise_name].push(s)
  }
  for (const rows of Object.values(setsByExercise)) rows.sort((a, b) => a.set_number - b.set_number)

  return (
    <Page>
      <div className="mb-4 flex items-center justify-between">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/perfil')}
          className="flex items-center gap-1 text-white/60"
        >
          <ChevronLeft size={20} /> Perfil
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setConfirmingDelete(true)}
          disabled={deleting}
          className="flex items-center gap-1.5 rounded-full bg-red-400/10 px-3 py-1.5 text-sm text-red-400 disabled:opacity-50"
        >
          <Trash2 size={14} /> {deleting ? 'Eliminando...' : 'Eliminar'}
        </motion.button>
      </div>
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      <ConfirmDialog
        open={confirmingDelete}
        title="¿Eliminar este entreno?"
        description="Se borrarán todas sus series guardadas. Esto no se puede deshacer."
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />

      <div className="mb-1 flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: `${log.routine?.color ?? '#fff'}26`, color: log.routine?.color ?? '#fff' }}
        >
          <Dumbbell size={20} strokeWidth={2.2} />
        </span>
        <h1 className="text-[26px] font-bold tracking-tight text-white">{log.routine?.name ?? 'Entreno'}</h1>
      </div>
      <p className="mb-6 ml-14 text-sm capitalize text-dim">
        {new Date(log.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
        {log.duration_seconds != null && ` · ${formatDuration(log.duration_seconds)}`}
      </p>

      <div className="flex flex-col gap-6">
        {exerciseOrder.map((name) => {
          const rows = setsByExercise[name]
          if (!rows?.length) return null
          return (
            <div key={name}>
              <h2 className="mb-2.5 font-medium text-white">{name}</h2>
              <GlassCard className="overflow-hidden p-0">
                <div className="grid grid-cols-[48px_1fr_1fr] bg-white/5 px-4 py-2.5 text-[11px] font-medium tracking-wide text-white/35">
                  <span>SERIE</span>
                  <span>KG</span>
                  <span>REPS</span>
                </div>
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-[48px_1fr_1fr] items-center border-t border-white/5 px-4 py-2.5"
                  >
                    <span className={row.failed ? 'font-semibold text-red-400' : 'text-white'}>
                      {row.failed ? 'F' : row.set_number}
                    </span>
                    <span className="text-white/80">{row.kg ?? '—'}</span>
                    <span className="text-white/80">{row.reps ?? '—'}</span>
                  </div>
                ))}
              </GlassCard>
            </div>
          )
        })}
      </div>
    </Page>
  )
}

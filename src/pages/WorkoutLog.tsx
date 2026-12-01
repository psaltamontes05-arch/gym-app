import { AnimatePresence, motion } from 'framer-motion'
import { Check, Dumbbell, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import RestTimer from '../components/RestTimer'
import { GlassCard, Page, PrimaryButton } from '../components/ui'
import { getRoutine, listSetsForLog, startOrGetLogForDate, upsertSet } from '../lib/api'
import type { RoutineWithExercises, WorkoutSet } from '../types'

type SetRow = { set_number: number; kg: string; reps: string; failed: boolean }

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export default function WorkoutLog() {
  const { routineId } = useParams()
  const navigate = useNavigate()
  const [routine, setRoutine] = useState<RoutineWithExercises | null>(null)
  const [logId, setLogId] = useState<string | null>(null)
  const [setsByExercise, setSetsByExercise] = useState<Record<string, SetRow[]>>({})
  const [loading, setLoading] = useState(true)
  const [savedPulse, setSavedPulse] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const date = useMemo(todayStr, [])

  useEffect(() => {
    if (!routineId) return
    ;(async () => {
      const r = await getRoutine(routineId)
      setRoutine(r)
      const log = await startOrGetLogForDate(routineId, date)
      setLogId(log.id)
      const existing = await listSetsForLog(log.id)

      const map: Record<string, SetRow[]> = {}
      for (const ex of r.exercises) {
        const existingForEx = existing
          .filter((s: WorkoutSet) => s.exercise_name === ex.name)
          .sort((a, b) => a.set_number - b.set_number)
        const rows: SetRow[] = []
        const count = Math.max(ex.target_sets, existingForEx.length)
        for (let i = 1; i <= count; i++) {
          const found = existingForEx.find((s) => s.set_number === i)
          rows.push({
            set_number: i,
            kg: found?.kg != null ? String(found.kg) : '',
            reps: found?.reps != null ? String(found.reps) : '',
            failed: found?.failed ?? false,
          })
        }
        map[ex.name] = rows
      }
      setSetsByExercise(map)
      setLoading(false)
    })()
  }, [routineId, date])

  async function persist(exerciseName: string, row: SetRow) {
    if (!logId) return
    await upsertSet({
      log_id: logId,
      exercise_name: exerciseName,
      set_number: row.set_number,
      kg: row.kg === '' ? null : Number(row.kg),
      reps: row.reps === '' ? null : Number(row.reps),
      failed: row.failed,
    })
    const key = `${exerciseName}-${row.set_number}`
    setSavedPulse(key)
    setTimeout(() => setSavedPulse((p) => (p === key ? null : p)), 500)
  }

  function updateRow(exerciseName: string, setNumber: number, patch: Partial<SetRow>) {
    setSetsByExercise((prev) => {
      const rows = prev[exerciseName].map((r) =>
        r.set_number === setNumber ? { ...r, ...patch } : r,
      )
      return { ...prev, [exerciseName]: rows }
    })
  }

  function addSetRow(exerciseName: string) {
    setSetsByExercise((prev) => {
      const rows = prev[exerciseName]
      const nextNumber = rows.length + 1
      return {
        ...prev,
        [exerciseName]: [...rows, { set_number: nextNumber, kg: '', reps: '', failed: true }],
      }
    })
  }

  function handleFinish() {
    if (navigator.vibrate) navigator.vibrate([30, 40, 60])
    setFinished(true)
    setTimeout(() => navigate('/'), 1400)
  }

  if (loading || !routine) {
    return (
      <Page>
        <GlassCard className="h-24 animate-pulse" />
      </Page>
    )
  }

  return (
    <Page>
      <div className="mb-1 flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: `${routine.color}26`, color: routine.color }}
        >
          <Dumbbell size={20} strokeWidth={2.2} />
        </span>
        <h1 className="text-[26px] font-bold tracking-tight text-white">{routine.name}</h1>
      </div>
      <p className="mb-6 ml-14 text-sm capitalize text-dim">
        {new Date(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>

      <div className="flex flex-col gap-6">
        {routine.exercises.map((ex) => (
          <div key={ex.id}>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-medium text-white">{ex.name}</h2>
              <RestTimer seconds={ex.rest_seconds} />
            </div>

            <GlassCard className="overflow-hidden p-0">
              <div className="grid grid-cols-[52px_1fr_1fr] bg-white/5 px-4 py-2.5 text-[11px] font-medium tracking-wide text-white/35">
                <span>SERIE</span>
                <span>KG</span>
                <span>REPS</span>
              </div>
              <AnimatePresence initial={false}>
                {setsByExercise[ex.name]?.map((row) => {
                  const key = `${ex.name}-${row.set_number}`
                  return (
                    <motion.div
                      key={row.set_number}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{
                        opacity: 1,
                        height: 'auto',
                        backgroundColor: savedPulse === key ? 'rgba(52,211,153,0.08)' : 'rgba(255,255,255,0)',
                      }}
                      transition={{ duration: 0.35 }}
                      className="grid grid-cols-[52px_1fr_1fr] items-center border-t border-white/5 px-4 py-2.5"
                    >
                      <span className={row.failed ? 'font-semibold text-red-400' : 'text-white'}>
                        {row.failed ? 'F' : row.set_number}
                      </span>
                      <input
                        inputMode="decimal"
                        placeholder="0"
                        value={row.kg}
                        onChange={(e) => updateRow(ex.name, row.set_number, { kg: e.target.value })}
                        onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                        className="w-16 bg-transparent text-white placeholder:text-white/20 outline-none"
                      />
                      <input
                        inputMode="numeric"
                        placeholder="0"
                        value={row.reps}
                        onChange={(e) => updateRow(ex.name, row.set_number, { reps: e.target.value })}
                        onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                        className="w-16 bg-transparent text-white placeholder:text-white/20 outline-none"
                      />
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </GlassCard>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => addSetRow(ex.name)}
              className="mt-2 flex items-center gap-1 text-sm text-white/35"
            >
              <Plus size={14} /> serie extra / fallo
            </motion.button>
          </div>
        ))}
      </div>

      <PrimaryButton onClick={handleFinish} className="mt-8">
        Terminar entreno
      </PrimaryButton>

      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              className="flex flex-col items-center gap-4"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 15 }}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-400"
              >
                <Check size={36} strokeWidth={3} className="text-black" />
              </motion.div>
              <p className="font-semibold text-white">¡Entreno guardado!</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Page>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, Dumbbell, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import RestTimer from '../components/RestTimer'
import RestTimerOverlay from '../components/RestTimerOverlay'
import { GlassCard } from '../components/ui'
import { getErrorMessage } from '../lib/errors'
import {
  getPreviousLog,
  getRoutine,
  listSetsForLog,
  setLogDuration,
  startOrGetLogForDate,
  upsertSet,
} from '../lib/api'
import type { RoutineWithExercises, WorkoutSet } from '../types'

type SetRow = { set_number: number; kg: string; reps: string; failed: boolean; completed: boolean }
type PreviousMap = Record<string, Record<number, { kg: number | null; reps: number | null }>>

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function formatDuration(totalSeconds: number) {
  if (totalSeconds < 60) return `${totalSeconds}s`
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export default function WorkoutLog() {
  const { routineId } = useParams()
  const navigate = useNavigate()
  const [routine, setRoutine] = useState<RoutineWithExercises | null>(null)
  const [logId, setLogId] = useState<string | null>(null)
  const [setsByExercise, setSetsByExercise] = useState<Record<string, SetRow[]>>({})
  const [previous, setPrevious] = useState<PreviousMap>({})
  const [loading, setLoading] = useState(true)
  const [savedPulse, setSavedPulse] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [activeRest, setActiveRest] = useState<{ exerciseName: string; seconds: number; token: number } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const restTokenRef = useRef(0)
  const date = useMemo(todayStr, [])

  useEffect(() => {
    const started = Date.now()
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!routineId) return
    ;(async () => {
      try {
        const r = await getRoutine(routineId)
        setRoutine(r)
        const log = await startOrGetLogForDate(routineId, date)
        setLogId(log.id)
        const existing = await listSetsForLog(log.id)
        const prevLog = await getPreviousLog(routineId, date)

        const prevMap: PreviousMap = {}
        for (const s of prevLog?.sets ?? []) {
          prevMap[s.exercise_name] ??= {}
          prevMap[s.exercise_name][s.set_number] = { kg: s.kg, reps: s.reps }
        }
        setPrevious(prevMap)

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
              completed: found?.completed ?? false,
            })
          }
          map[ex.name] = rows
        }
        setSetsByExercise(map)
      } catch (err) {
        setLoadError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    })()
  }, [routineId, date])

  async function persist(exerciseName: string, row: SetRow) {
    if (!logId) return
    try {
      await upsertSet({
        log_id: logId,
        exercise_name: exerciseName,
        set_number: row.set_number,
        kg: row.kg === '' ? null : Number(row.kg),
        reps: row.reps === '' ? null : Number(row.reps),
        failed: row.failed,
        completed: row.completed,
      })
    } catch (err) {
      setSaveError(getErrorMessage(err))
      return
    }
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

  function toggleComplete(exerciseName: string, row: SetRow) {
    const prevForRow = previous[exerciseName]?.[row.set_number]
    const willComplete = !row.completed
    const patch: Partial<SetRow> = { completed: willComplete }
    if (willComplete && row.kg === '' && prevForRow?.kg != null) patch.kg = String(prevForRow.kg)
    if (willComplete && row.reps === '' && prevForRow?.reps != null) patch.reps = String(prevForRow.reps)
    const nextRow = { ...row, ...patch }
    updateRow(exerciseName, row.set_number, patch)
    if (navigator.vibrate) navigator.vibrate(willComplete ? 20 : 10)
    persist(exerciseName, nextRow)
    if (willComplete) {
      const restSeconds = routine?.exercises.find((e) => e.name === exerciseName)?.rest_seconds ?? 90
      openRest(exerciseName, restSeconds)
    }
  }

  function openRest(exerciseName: string, seconds: number) {
    restTokenRef.current += 1
    setActiveRest({ exerciseName, seconds, token: restTokenRef.current })
  }

  function toggleFailed(exerciseName: string, row: SetRow) {
    const nextRow = { ...row, failed: !row.failed }
    updateRow(exerciseName, row.set_number, { failed: nextRow.failed })
    persist(exerciseName, nextRow)
  }

  function addSetRow(exerciseName: string) {
    setSetsByExercise((prev) => {
      const rows = prev[exerciseName]
      const nextNumber = rows.length + 1
      return {
        ...prev,
        [exerciseName]: [...rows, { set_number: nextNumber, kg: '', reps: '', failed: false, completed: false }],
      }
    })
  }

  async function handleFinish() {
    if (navigator.vibrate) navigator.vibrate([30, 40, 60])
    if (logId) {
      try {
        await setLogDuration(logId, elapsed)
      } catch (err) {
        setSaveError(getErrorMessage(err))
      }
    }
    setFinished(true)
    setTimeout(() => navigate('/'), 1400)
  }

  const { volumeKg, seriesDone } = useMemo(() => {
    let volume = 0
    let series = 0
    for (const rows of Object.values(setsByExercise)) {
      for (const row of rows) {
        if (row.kg === '' || row.reps === '') continue
        series++
        volume += (Number(row.kg) || 0) * (Number(row.reps) || 0)
      }
    }
    return { volumeKg: volume, seriesDone: series }
  }, [setsByExercise])

  if (loading) {
    return (
      <div className="flex-1 px-5 py-6">
        <GlassCard className="h-24 animate-pulse" />
      </div>
    )
  }

  if (!routine) {
    return <div className="flex-1 px-5 py-6 text-sm text-red-400">{loadError ?? 'No se pudo cargar el entreno.'}</div>
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="sticky top-0 z-20 bg-[#050505]/90 px-5 pb-3 pt-5 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/entrenamiento')}
            className="flex items-center gap-0.5 text-white/60"
          >
            <ChevronLeft size={20} />
            <span className="font-medium text-white">{routine.name}</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleFinish}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
          >
            Terminar
          </motion.button>
        </div>

        <GlassCard className="flex items-center justify-between px-4 py-3">
          <div>
            <div className="text-[11px] text-dim">Duración</div>
            <div className="font-semibold text-white">{formatDuration(elapsed)}</div>
          </div>
          <div>
            <div className="text-[11px] text-dim">Volumen</div>
            <div className="font-semibold text-white">{volumeKg} kg</div>
          </div>
          <div>
            <div className="text-[11px] text-dim">Series</div>
            <div className="font-semibold text-white">{seriesDone}</div>
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => navigate('/entrenamiento')}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-white/40"
          >
            <X size={16} />
          </motion.button>
        </GlassCard>
        {saveError && (
          <p className="mt-2 rounded-xl bg-red-400/10 px-3 py-2 text-xs text-red-400">
            No se pudo guardar: {saveError}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-6 px-5 pb-6">
        {routine.exercises.map((ex) => (
          <div key={ex.id}>
            <div className="mb-2.5 flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{ background: `${routine.color}26`, color: routine.color }}
              >
                <Dumbbell size={14} strokeWidth={2.2} />
              </span>
              <h2 className="flex-1 font-medium text-white">{ex.name}</h2>
              <RestTimer seconds={ex.rest_seconds} onOpen={() => openRest(ex.name, ex.rest_seconds)} />
            </div>

            <GlassCard className="overflow-hidden p-0">
              <div className="grid grid-cols-[32px_1fr_52px_52px_32px] items-center gap-2 bg-white/5 px-3 py-2 text-[10px] font-medium tracking-wide text-white/35">
                <span>SERIE</span>
                <span>ANTERIOR</span>
                <span>KG</span>
                <span>REPS</span>
                <span />
              </div>
              <AnimatePresence initial={false}>
                {setsByExercise[ex.name]?.map((row) => {
                  const key = `${ex.name}-${row.set_number}`
                  const prevForRow = previous[ex.name]?.[row.set_number]
                  return (
                    <motion.div
                      key={row.set_number}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{
                        opacity: 1,
                        height: 'auto',
                        backgroundColor: row.completed
                          ? 'rgba(52,211,153,0.07)'
                          : savedPulse === key
                            ? 'rgba(255,255,255,0.06)'
                            : 'rgba(255,255,255,0)',
                      }}
                      transition={{ duration: 0.3 }}
                      className="grid grid-cols-[32px_1fr_52px_52px_32px] items-center gap-2 border-t border-white/5 px-3 py-2"
                    >
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => toggleFailed(ex.name, row)}
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          row.failed ? 'bg-red-400/15 text-red-400' : 'text-white/70'
                        }`}
                      >
                        {row.failed ? 'F' : row.set_number}
                      </motion.button>
                      <span className="truncate text-xs text-white/30">
                        {prevForRow && prevForRow.kg != null ? `${prevForRow.kg}kg x ${prevForRow.reps}` : '—'}
                      </span>
                      <input
                        inputMode="decimal"
                        placeholder="0"
                        value={row.kg}
                        onChange={(e) => updateRow(ex.name, row.set_number, { kg: e.target.value })}
                        onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                        className="w-full rounded-lg bg-white/5 px-2 py-1.5 text-center text-white placeholder:text-white/20 outline-none"
                      />
                      <input
                        inputMode="numeric"
                        placeholder="0"
                        value={row.reps}
                        onChange={(e) => updateRow(ex.name, row.set_number, { reps: e.target.value })}
                        onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                        className="w-full rounded-lg bg-white/5 px-2 py-1.5 text-center text-white placeholder:text-white/20 outline-none"
                      />
                      <motion.button
                        whileTap={{ scale: 0.8 }}
                        onClick={() => toggleComplete(ex.name, row)}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                          row.completed ? 'bg-emerald-400 text-black' : 'bg-white/5 text-white/25'
                        }`}
                      >
                        <Check size={14} strokeWidth={3} />
                      </motion.button>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </GlassCard>
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => addSetRow(ex.name)}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white/5 py-2.5 text-sm text-white/50"
            >
              <Plus size={14} /> Agregar serie
            </motion.button>
          </div>
        ))}
      </div>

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

      <AnimatePresence>
        {activeRest && (
          <RestTimerOverlay
            key={activeRest.token}
            exerciseName={activeRest.exerciseName}
            seconds={activeRest.seconds}
            onClose={() => setActiveRest(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getRoutine, listSetsForLog, startOrGetLogForDate, upsertSet } from '../lib/api'
import RestTimer from '../components/RestTimer'
import type { RoutineWithExercises, WorkoutSet } from '../types'

type SetRow = { set_number: number; kg: string; reps: string; failed: boolean }

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export default function WorkoutLog() {
  const { routineId } = useParams()
  const [routine, setRoutine] = useState<RoutineWithExercises | null>(null)
  const [logId, setLogId] = useState<string | null>(null)
  const [setsByExercise, setSetsByExercise] = useState<Record<string, SetRow[]>>({})
  const [loading, setLoading] = useState(true)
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

  if (loading || !routine) {
    return <div className="flex-1 px-5 py-6 text-gray-400">Cargando...</div>
  }

  return (
    <div className="flex-1 px-5 py-6">
      <h1 className="mb-1 text-2xl font-semibold text-white">{routine.name}</h1>
      <p className="mb-6 text-sm text-gray-400">
        {new Date(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>

      <div className="flex flex-col gap-6">
        {routine.exercises.map((ex) => (
          <div key={ex.id}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-medium text-blue-400">{ex.name}</h2>
              <RestTimer seconds={ex.rest_seconds} />
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-800">
              <div className="grid grid-cols-[48px_1fr_1fr] bg-gray-900/60 px-3 py-2 text-xs text-gray-500">
                <span>SERIE</span>
                <span>KG</span>
                <span>REPS</span>
              </div>
              {setsByExercise[ex.name]?.map((row) => (
                <div
                  key={row.set_number}
                  className="grid grid-cols-[48px_1fr_1fr] items-center border-t border-gray-800 px-3 py-2"
                >
                  <span className={row.failed ? 'font-medium text-red-400' : 'text-white'}>
                    {row.failed ? 'F' : row.set_number}
                  </span>
                  <input
                    inputMode="decimal"
                    value={row.kg}
                    onChange={(e) => updateRow(ex.name, row.set_number, { kg: e.target.value })}
                    onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                    className="w-16 rounded bg-gray-900 px-2 py-1 text-white outline-none"
                  />
                  <input
                    inputMode="numeric"
                    value={row.reps}
                    onChange={(e) => updateRow(ex.name, row.set_number, { reps: e.target.value })}
                    onBlur={() => persist(ex.name, setsByExercise[ex.name].find((r) => r.set_number === row.set_number)!)}
                    className="w-16 rounded bg-gray-900 px-2 py-1 text-white outline-none"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => addSetRow(ex.name)}
              className="mt-2 text-sm text-gray-500"
            >
              + serie extra / fallo
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

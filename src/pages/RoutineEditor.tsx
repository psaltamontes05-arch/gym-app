import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addExercise,
  createRoutine,
  deleteExercise,
  deleteRoutine,
  getRoutine,
  updateExercise,
} from '../lib/api'
import type { RoutineWithExercises } from '../types'

const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4']

export default function RoutineEditor() {
  const { routineId } = useParams()
  const navigate = useNavigate()
  const isNew = !routineId

  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [routine, setRoutine] = useState<RoutineWithExercises | null>(null)
  const [newExerciseName, setNewExerciseName] = useState('')
  const [loading, setLoading] = useState(!isNew)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!routineId) return
    getRoutine(routineId)
      .then(setRoutine)
      .finally(() => setLoading(false))
  }, [routineId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    try {
      const created = await createRoutine(name.trim(), color)
      navigate(`/entrenamiento/${created.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear la rutina')
    }
  }

  async function handleAddExercise(e: React.FormEvent) {
    e.preventDefault()
    if (!newExerciseName.trim() || !routine) return
    setError(null)
    let exercise
    try {
      const position = routine.exercises.length
      exercise = await addExercise(routine.id, newExerciseName.trim(), position)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al añadir el ejercicio')
      return
    }
    setRoutine({ ...routine, exercises: [...routine.exercises, exercise] })
    setNewExerciseName('')
  }

  async function handleUpdateRest(exerciseId: string, seconds: number) {
    await updateExercise(exerciseId, { rest_seconds: seconds })
    setRoutine((r) =>
      r
        ? {
            ...r,
            exercises: r.exercises.map((ex) =>
              ex.id === exerciseId ? { ...ex, rest_seconds: seconds } : ex,
            ),
          }
        : r,
    )
  }

  async function handleUpdateSets(exerciseId: string, sets: number) {
    await updateExercise(exerciseId, { target_sets: sets })
    setRoutine((r) =>
      r
        ? {
            ...r,
            exercises: r.exercises.map((ex) =>
              ex.id === exerciseId ? { ...ex, target_sets: sets } : ex,
            ),
          }
        : r,
    )
  }

  async function handleDeleteExercise(exerciseId: string) {
    await deleteExercise(exerciseId)
    setRoutine((r) => (r ? { ...r, exercises: r.exercises.filter((ex) => ex.id !== exerciseId) } : r))
  }

  async function handleDeleteRoutine() {
    if (!routine) return
    if (!confirm(`¿Eliminar la rutina "${routine.name}"? Esto no se puede deshacer.`)) return
    await deleteRoutine(routine.id)
    navigate('/entrenamiento', { replace: true })
  }

  if (isNew) {
    return (
      <div className="flex-1 px-5 py-6">
        <h1 className="mb-6 text-2xl font-semibold text-white">Nueva rutina</h1>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <input
            autoFocus
            placeholder="Nombre (ej. Pecho Day)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-full"
                style={{ background: c, outline: color === c ? '2px solid white' : 'none' }}
              />
            ))}
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" className="rounded-lg bg-blue-600 py-3 font-medium text-white">
            Crear rutina
          </button>
        </form>
      </div>
    )
  }

  if (loading || !routine) {
    return <div className="flex-1 px-5 py-6 text-gray-400">Cargando...</div>
  }

  return (
    <div className="flex-1 px-5 py-6">
      <div className="mb-6 flex items-center gap-2">
        <span className="h-3 w-3 rounded-full" style={{ background: routine.color }} />
        <h1 className="text-2xl font-semibold text-white">{routine.name}</h1>
      </div>

      <div className="flex flex-col gap-3">
        {routine.exercises.map((ex) => (
          <div key={ex.id} className="rounded-xl border border-gray-800 bg-gray-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-medium text-blue-400">{ex.name}</span>
              <button
                onClick={() => handleDeleteExercise(ex.id)}
                className="text-sm text-gray-500"
              >
                Eliminar
              </button>
            </div>
            <div className="flex gap-4 text-sm text-gray-400">
              <label className="flex items-center gap-2">
                Series
                <input
                  type="number"
                  min={1}
                  value={ex.target_sets}
                  onChange={(e) => handleUpdateSets(ex.id, Number(e.target.value))}
                  className="w-14 rounded border border-gray-700 bg-gray-900 px-2 py-1 text-white"
                />
              </label>
              <label className="flex items-center gap-2">
                Descanso (s)
                <input
                  type="number"
                  min={0}
                  step={15}
                  value={ex.rest_seconds}
                  onChange={(e) => handleUpdateRest(ex.id, Number(e.target.value))}
                  className="w-16 rounded border border-gray-700 bg-gray-900 px-2 py-1 text-white"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddExercise} className="mt-4 flex gap-2">
        <input
          placeholder="Nombre del ejercicio"
          value={newExerciseName}
          onChange={(e) => setNewExerciseName(e.target.value)}
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none focus:border-blue-500"
        />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 font-medium text-white">
          +
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

      <button onClick={handleDeleteRoutine} className="mt-8 text-sm text-red-400">
        Eliminar rutina
      </button>
    </div>
  )
}

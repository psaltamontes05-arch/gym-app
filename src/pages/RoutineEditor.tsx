import { AnimatePresence, motion } from 'framer-motion'
import { Check, Clock, Dumbbell, ListChecks, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { GlassCard, Page, PrimaryButton, TextInput } from '../components/ui'
import {
  addExercise,
  createRoutine,
  deleteExercise,
  deleteRoutine,
  getRoutine,
  updateExercise,
} from '../lib/api'
import { getErrorMessage } from '../lib/errors'
import type { RoutineWithExercises } from '../types'

const COLORS = ['#ffffff', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4']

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
  const [creating, setCreating] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!routineId) return
    getRoutine(routineId)
      .then(setRoutine)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [routineId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    setCreating(true)
    try {
      const created = await createRoutine(name.trim(), color)
      navigate(`/entrenamiento/${created.id}`, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setCreating(false)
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
      setError(getErrorMessage(err))
      return
    }
    setRoutine({ ...routine, exercises: [...routine.exercises, exercise] })
    setNewExerciseName('')
  }

  async function handleUpdateRest(exerciseId: string, seconds: number) {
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
    try {
      await updateExercise(exerciseId, { rest_seconds: seconds })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function handleUpdateSets(exerciseId: string, sets: number) {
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
    try {
      await updateExercise(exerciseId, { target_sets: sets })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function handleDeleteExercise(exerciseId: string) {
    setError(null)
    try {
      await deleteExercise(exerciseId)
      setRoutine((r) => (r ? { ...r, exercises: r.exercises.filter((ex) => ex.id !== exerciseId) } : r))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function handleDeleteRoutine() {
    if (!routine) return
    setDeleting(true)
    setError(null)
    try {
      await deleteRoutine(routine.id)
      navigate('/entrenamiento', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  if (isNew) {
    return (
      <Page>
        <h1 className="mb-6 text-[28px] font-bold tracking-tight text-white">Nueva rutina</h1>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <TextInput
            autoFocus
            placeholder="Nombre (ej. Pecho Day)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex gap-3">
            {COLORS.map((c) => (
              <motion.button
                key={c}
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => setColor(c)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: c }}
              >
                {color === c && <Check size={16} strokeWidth={3} className={c === '#ffffff' ? 'text-black' : 'text-white'} />}
              </motion.button>
            ))}
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <PrimaryButton type="submit" disabled={creating} className="mt-2">
            {creating ? 'Creando...' : 'Crear rutina'}
          </PrimaryButton>
        </form>
      </Page>
    )
  }

  if (loading) {
    return (
      <Page>
        <GlassCard className="h-24 animate-pulse" />
      </Page>
    )
  }

  if (!routine) {
    return (
      <Page>
        <p className="text-sm text-red-400">{error ?? 'No se pudo cargar esta rutina.'}</p>
      </Page>
    )
  }

  return (
    <Page>
      <div className="mb-6 flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: `${routine.color}26`, color: routine.color }}
        >
          <Dumbbell size={20} strokeWidth={2.2} />
        </span>
        <h1 className="text-[26px] font-bold tracking-tight text-white">{routine.name}</h1>
      </div>

      <div className="flex flex-col gap-3">
        <AnimatePresence>
          {routine.exercises.map((ex) => (
            <motion.div
              key={ex.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
            >
              <GlassCard className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium text-white">{ex.name}</span>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => handleDeleteExercise(ex.id)}
                    className="text-white/30"
                  >
                    <Trash2 size={16} />
                  </motion.button>
                </div>
                <div className="flex gap-3 text-sm text-dim">
                  <label className="flex flex-1 items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                    <ListChecks size={15} />
                    <input
                      type="number"
                      min={1}
                      value={ex.target_sets}
                      onChange={(e) => handleUpdateSets(ex.id, Number(e.target.value))}
                      className="w-10 bg-transparent text-white outline-none"
                    />
                    series
                  </label>
                  <label className="flex flex-1 items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                    <Clock size={15} />
                    <input
                      type="number"
                      min={0}
                      step={15}
                      value={ex.rest_seconds}
                      onChange={(e) => handleUpdateRest(ex.id, Number(e.target.value))}
                      className="w-12 bg-transparent text-white outline-none"
                    />
                    seg
                  </label>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form onSubmit={handleAddExercise} className="mt-4 flex gap-2">
        <TextInput
          placeholder="Nombre del ejercicio"
          value={newExerciseName}
          onChange={(e) => setNewExerciseName(e.target.value)}
          className="flex-1"
        />
        <motion.button
          type="submit"
          whileTap={{ scale: 0.9 }}
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-white"
        >
          <Plus size={20} strokeWidth={2.5} className="text-black" />
        </motion.button>
      </form>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => setConfirmingDelete(true)}
        className="mt-8 self-start text-sm text-red-400"
      >
        Eliminar rutina
      </motion.button>

      <ConfirmDialog
        open={confirmingDelete}
        title={`¿Eliminar "${routine.name}"?`}
        description={deleting ? 'Eliminando...' : 'Se borrará la rutina y sus ejercicios. Esto no se puede deshacer.'}
        onConfirm={handleDeleteRoutine}
        onCancel={() => setConfirmingDelete(false)}
      />
    </Page>
  )
}

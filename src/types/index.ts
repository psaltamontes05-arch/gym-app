export type Routine = {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
}

export type RoutineExercise = {
  id: string
  routine_id: string
  name: string
  target_sets: number
  rest_seconds: number
  position: number
}

export type WorkoutLog = {
  id: string
  user_id: string
  routine_id: string | null
  date: string
  created_at: string
  duration_seconds: number | null
}

export type WorkoutSet = {
  id: string
  log_id: string
  exercise_name: string
  set_number: number
  kg: number | null
  reps: number | null
  failed: boolean
  completed: boolean
}

export type RoutineWithExercises = Routine & { exercises: RoutineExercise[] }

export type LogWithSets = WorkoutLog & { sets: WorkoutSet[]; routine?: Routine | null }

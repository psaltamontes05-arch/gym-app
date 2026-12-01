import { supabase } from './supabase'
import type { LogWithSets, Routine, RoutineExercise, RoutineWithExercises, WorkoutSet } from '../types'

export async function listRoutines(): Promise<Routine[]> {
  const { data, error } = await supabase.from('routines').select('*').order('created_at')
  if (error) throw error
  return data
}

export async function getRoutine(routineId: string): Promise<RoutineWithExercises> {
  const { data: routine, error: routineError } = await supabase
    .from('routines')
    .select('*')
    .eq('id', routineId)
    .single()
  if (routineError) throw routineError

  const { data: exercises, error: exError } = await supabase
    .from('routine_exercises')
    .select('*')
    .eq('routine_id', routineId)
    .order('position')
  if (exError) throw exError

  return { ...routine, exercises }
}

export async function createRoutine(name: string, color: string): Promise<Routine> {
  const { data, error } = await supabase.from('routines').insert({ name, color }).select().single()
  if (error) throw error
  return data
}

export async function deleteRoutine(routineId: string) {
  const { error } = await supabase.from('routines').delete().eq('id', routineId)
  if (error) throw error
}

export async function addExercise(
  routineId: string,
  name: string,
  position: number,
): Promise<RoutineExercise> {
  const { data, error } = await supabase
    .from('routine_exercises')
    .insert({ routine_id: routineId, name, position })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateExercise(id: string, patch: Partial<RoutineExercise>) {
  const { error } = await supabase.from('routine_exercises').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteExercise(id: string) {
  const { error } = await supabase.from('routine_exercises').delete().eq('id', id)
  if (error) throw error
}

export async function startOrGetLogForDate(routineId: string, date: string) {
  const { data: existing, error: findError } = await supabase
    .from('workout_logs')
    .select('*')
    .eq('routine_id', routineId)
    .eq('date', date)
    .maybeSingle()
  if (findError) throw findError
  if (existing) return existing

  const { data, error } = await supabase
    .from('workout_logs')
    .insert({ routine_id: routineId, date })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function listSetsForLog(logId: string): Promise<WorkoutSet[]> {
  const { data, error } = await supabase
    .from('workout_sets')
    .select('*')
    .eq('log_id', logId)
    .order('set_number')
  if (error) throw error
  return data
}

export async function upsertSet(set: Partial<WorkoutSet> & { log_id: string; exercise_name: string; set_number: number }) {
  const { data, error } = await supabase
    .from('workout_sets')
    .upsert(set, { onConflict: 'log_id,exercise_name,set_number' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setLogDuration(logId: string, durationSeconds: number) {
  const { error } = await supabase
    .from('workout_logs')
    .update({ duration_seconds: durationSeconds })
    .eq('id', logId)
  if (error) throw error
}

export async function getPreviousLog(routineId: string, beforeDate: string): Promise<LogWithSets | null> {
  const { data: log, error } = await supabase
    .from('workout_logs')
    .select('*')
    .eq('routine_id', routineId)
    .lt('date', beforeDate)
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!log) return null
  const sets = await listSetsForLog(log.id)
  return { ...log, sets }
}

export async function deleteLog(logId: string) {
  const { error } = await supabase.from('workout_logs').delete().eq('id', logId)
  if (error) throw error
}

export async function getLogDetail(logId: string): Promise<LogWithSets> {
  const { data: log, error } = await supabase
    .from('workout_logs')
    .select('*, routine:routines(*)')
    .eq('id', logId)
    .single()
  if (error) throw error
  const sets = await listSetsForLog(logId)
  return { ...log, sets } as unknown as LogWithSets
}

export async function listLogsInRange(startDate: string, endDate: string): Promise<LogWithSets[]> {
  const { data, error } = await supabase
    .from('workout_logs')
    .select('*, routine:routines(*)')
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date')
  if (error) throw error
  return data as unknown as LogWithSets[]
}

export async function listLogsWithSetsInRange(startDate: string, endDate: string): Promise<LogWithSets[]> {
  const { data, error } = await supabase
    .from('workout_logs')
    .select('*, routine:routines(*), sets:workout_sets(*)')
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date')
  if (error) throw error
  return data as unknown as LogWithSets[]
}

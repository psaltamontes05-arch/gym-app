import { differenceInCalendarWeeks, isSameWeek, startOfWeek, subDays } from 'date-fns'
import type { LogWithSets } from '../types'

export function summarizeLogs(logs: LogWithSets[]) {
  let volume = 0
  let duration = 0
  for (const log of logs) {
    for (const s of log.sets ?? []) {
      volume += (s.kg ?? 0) * (s.reps ?? 0)
    }
    duration += log.duration_seconds ?? 0
  }
  return { workouts: logs.length, volume, duration }
}

export function computeStreakWeeks(datesWithWorkout: Set<string>, today: Date): number {
  let streak = 0
  let cursor = startOfWeek(today, { weekStartsOn: 1 })

  while (true) {
    const hasWorkout = [...datesWithWorkout].some((d) =>
      isSameWeek(new Date(d), cursor, { weekStartsOn: 1 }),
    )
    const isCurrentWeek = isSameWeek(cursor, today, { weekStartsOn: 1 })
    if (!hasWorkout) {
      if (isCurrentWeek) {
        cursor = subDays(cursor, 7)
        continue
      }
      break
    }
    streak++
    cursor = subDays(cursor, 7)
    if (differenceInCalendarWeeks(today, cursor) > 104) break
  }

  return streak
}

export function computeRestDays(datesWithWorkout: Set<string>, windowDays: number, today: Date): number {
  let restDays = 0
  for (let i = 0; i < windowDays; i++) {
    const d = subDays(today, i)
    const key = d.toISOString().slice(0, 10)
    if (!datesWithWorkout.has(key)) restDays++
  }
  return restDays
}

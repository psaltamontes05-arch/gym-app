import { useEffect, useRef, useState } from 'react'

export default function RestTimer({ seconds }: { seconds: number }) {
  const [remaining, setRemaining] = useState<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (remaining === null) return
    if (remaining <= 0) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      return
    }
    intervalRef.current = setInterval(() => {
      setRemaining((r) => (r !== null ? r - 1 : r))
    }, 1000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [remaining])

  const mins = remaining !== null ? Math.floor(remaining / 60) : Math.floor(seconds / 60)
  const secs = remaining !== null ? remaining % 60 : seconds % 60

  return (
    <button
      type="button"
      onClick={() => setRemaining(seconds)}
      className="flex items-center gap-1.5 text-sm text-gray-400"
    >
      ⏱️ Descanso: {mins}min {secs}s
      {remaining !== null && remaining > 0 && (
        <span className="ml-1 text-blue-400">
          ({mins}:{String(secs).padStart(2, '0')})
        </span>
      )}
    </button>
  )
}

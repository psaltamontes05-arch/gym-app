import { AnimatePresence, motion } from 'framer-motion'
import { Clock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const SIZE = 22
const STROKE = 3
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function RestTimer({ seconds, autoStart }: { seconds: number; autoStart?: number }) {
  const [remaining, setRemaining] = useState<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [done, setDone] = useState(false)
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (autoStart === undefined) return
    setDone(false)
    setRemaining(seconds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart])

  useEffect(() => {
    if (remaining === null) return
    if (remaining <= 0) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setDone(true)
      if (navigator.vibrate) navigator.vibrate([40, 60, 40])
      const t = setTimeout(() => {
        setRemaining(null)
        setDone(false)
      }, 1200)
      return () => clearTimeout(t)
    }
    intervalRef.current = setInterval(() => {
      setRemaining((r) => (r !== null ? r - 1 : r))
    }, 1000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [remaining])

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  const progress = remaining !== null ? remaining / seconds : 1

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={() => {
        setDone(false)
        setRemaining(seconds)
      }}
      className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs text-dim"
    >
      <AnimatePresence mode="wait">
        {remaining === null ? (
          <motion.span key="idle" className="flex items-center gap-1.5">
            <Clock size={13} />
            {mins}min {secs}s
          </motion.span>
        ) : (
          <motion.span
            key="running"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: done ? 1.15 : 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={`flex items-center gap-1.5 font-medium ${done ? 'text-emerald-400' : 'text-white'}`}
          >
            <svg width={SIZE} height={SIZE} className="-rotate-90">
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                strokeWidth={STROKE}
                stroke="rgba(255,255,255,0.15)"
                fill="none"
              />
              <motion.circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                strokeWidth={STROKE}
                stroke={done ? '#34d399' : '#fff'}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - progress) }}
                transition={{ duration: 1, ease: 'linear' }}
              />
            </svg>
            {done ? '¡Listo!' : `${Math.floor((remaining ?? 0) / 60)}:${String((remaining ?? 0) % 60).padStart(2, '0')}`}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

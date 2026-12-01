import { motion } from 'framer-motion'
import { Minus, Pause, Play, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export default function RestTimerOverlay({
  exerciseName,
  seconds,
  onClose,
}: {
  exerciseName: string
  seconds: number
  onClose: () => void
}) {
  const [remaining, setRemaining] = useState(seconds)
  const [paused, setPaused] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (paused || remaining <= 0) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      return
    }
    intervalRef.current = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [paused, remaining])

  useEffect(() => {
    if (remaining > 0) return
    if (navigator.vibrate) navigator.vibrate([40, 60, 40])
    const t = setTimeout(onClose, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining <= 0])

  const clamped = Math.max(remaining, 0)
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-12 bg-black px-6"
    >
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={onClose}
        className="absolute right-5 top-[calc(env(safe-area-inset-top)+16px)] flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/60"
      >
        <X size={18} />
      </motion.button>

      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-dim">Descansando · {exerciseName}</p>
        <div className="font-mono text-[84px] font-bold leading-none tracking-tight text-white tabular-nums">
          {mins}:{String(secs).padStart(2, '0')}
        </div>
      </div>

      <div className="flex items-center gap-6">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setRemaining((r) => Math.max(0, r - 10))}
          className="glass flex h-14 w-14 flex-col items-center justify-center rounded-full text-white"
        >
          <Minus size={18} />
          <span className="text-[10px] text-dim">10s</span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setPaused((p) => !p)}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-black"
        >
          {paused ? <Play size={28} fill="black" /> : <Pause size={28} fill="black" />}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setRemaining((r) => r + 10)}
          className="glass flex h-14 w-14 flex-col items-center justify-center rounded-full text-white"
        >
          <Plus size={18} />
          <span className="text-[10px] text-dim">10s</span>
        </motion.button>
      </div>
    </motion.div>
  )
}

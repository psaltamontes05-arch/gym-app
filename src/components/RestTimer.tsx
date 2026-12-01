import { motion } from 'framer-motion'
import { Clock } from 'lucide-react'

export default function RestTimer({ seconds, onOpen }: { seconds: number; onOpen: () => void }) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={onOpen}
      className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs text-dim"
    >
      <Clock size={13} />
      {mins}min {secs}s
    </motion.button>
  )
}

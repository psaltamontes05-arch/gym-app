import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export function Page({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-1 flex-col px-5 py-6"
    >
      {children}
    </motion.div>
  )
}

export function GlassCard({
  children,
  className = '',
  strong = false,
}: {
  children?: ReactNode
  className?: string
  strong?: boolean
}) {
  return <div className={`${strong ? 'glass-strong' : 'glass'} rounded-3xl ${className}`}>{children}</div>
}

type MotionButtonProps = React.ComponentProps<typeof motion.button>

export function PrimaryButton({ children, className = '', ...props }: MotionButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`rounded-2xl bg-white py-3.5 font-semibold text-black disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}

export function GhostButton({ children, className = '', ...props }: MotionButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`glass rounded-2xl py-3.5 font-medium text-white ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`glass rounded-2xl px-4 py-3.5 text-white placeholder:text-white/30 focus:border-white/25 ${props.className ?? ''}`}
    />
  )
}

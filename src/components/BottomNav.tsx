import { motion } from 'framer-motion'
import { Dumbbell, House, User } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

const items = [
  { to: '/', label: 'Inicio', Icon: House },
  { to: '/entrenamiento', label: 'Entrenamiento', Icon: Dumbbell },
  { to: '/perfil', label: 'Perfil', Icon: User },
]

function isActivePath(pathname: string, to: string) {
  if (to === '/') return pathname === '/'
  return pathname.startsWith(to)
}

export default function BottomNav() {
  const { pathname } = useLocation()

  return (
    <div className="sticky bottom-0 px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-2">
      <nav className="glass-strong relative flex rounded-3xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
        {items.map((item) => {
          const active = isActivePath(pathname, item.to)
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="relative z-10 flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px]"
            >
              {active && (
                <motion.div
                  layoutId="nav-pill"
                  className="absolute inset-0 -z-10 rounded-2xl bg-white"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <item.Icon
                size={20}
                strokeWidth={2.2}
                className={active ? 'text-black' : 'text-white/55'}
              />
              <span className={active ? 'font-medium text-black' : 'text-white/55'}>
                {item.label}
              </span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

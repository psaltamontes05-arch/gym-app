import { motion } from 'framer-motion'
import { Dumbbell } from 'lucide-react'
import { useState } from 'react'
import { PrimaryButton, TextInput } from '../components/ui'
import { getErrorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)

    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })

    setLoading(false)

    if (error) {
      setError(getErrorMessage(error))
      return
    }

    if (mode === 'signup') {
      setInfo('Cuenta creada. Si pide confirmación, revisa tu correo.')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-1 flex-col justify-center px-6"
    >
      <div className="mx-auto mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-white">
        <Dumbbell size={28} strokeWidth={2.2} className="text-black" />
      </div>
      <h1 className="mb-1 text-center text-2xl font-bold tracking-tight text-white">Gym App</h1>
      <p className="mb-8 text-center text-sm text-dim">
        {mode === 'login' ? 'Inicia sesión para ver tus rutinas' : 'Crea tu cuenta'}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <TextInput
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextInput
          type="password"
          required
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="text-sm text-red-400">{error}</p>}
        {info && <p className="text-sm text-emerald-400">{info}</p>}

        <PrimaryButton type="submit" disabled={loading} className="mt-2">
          {loading ? 'Cargando...' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
        </PrimaryButton>
      </form>

      <button
        className="mt-5 text-sm text-dim underline underline-offset-2"
        onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
      >
        {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
      </button>
    </motion.div>
  )
}

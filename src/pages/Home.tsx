import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listRoutines } from '../lib/api'
import type { Routine } from '../types'

export default function Home() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listRoutines()
      .then(setRoutines)
      .finally(() => setLoading(false))
  }, [])

  const today = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="flex-1 px-5 py-6">
      <p className="text-sm capitalize text-gray-400">{today}</p>
      <h1 className="mb-6 text-2xl font-semibold text-white">¿Qué toca hoy?</h1>

      {loading && <p className="text-gray-400">Cargando...</p>}

      {!loading && routines.length === 0 && (
        <div className="rounded-xl border border-gray-800 p-5 text-center text-gray-400">
          Aún no tienes rutinas.
          <Link to="/entrenamiento/nueva" className="mt-3 block font-medium text-blue-500">
            Crear tu primera rutina →
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {routines.map((r) => (
          <Link
            key={r.id}
            to={`/entrenamiento/${r.id}/log`}
            className="flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-900/40 p-4"
          >
            <span className="h-3 w-3 rounded-full" style={{ background: r.color }} />
            <span className="font-medium text-white">{r.name}</span>
            <span className="ml-auto text-gray-500">Empezar →</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

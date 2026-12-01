import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listRoutines } from '../lib/api'
import type { Routine } from '../types'

export default function Routines() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listRoutines()
      .then(setRoutines)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex-1 px-5 py-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">Entrenamiento</h1>
        <Link
          to="/entrenamiento/nueva"
          className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white"
        >
          + Rutina
        </Link>
      </div>

      {loading && <p className="text-gray-400">Cargando...</p>}

      <div className="flex flex-col gap-3">
        {routines.map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-900/40 p-4"
          >
            <span className="h-3 w-3 rounded-full" style={{ background: r.color }} />
            <Link to={`/entrenamiento/${r.id}`} className="flex-1 font-medium text-white">
              {r.name}
            </Link>
            <Link
              to={`/entrenamiento/${r.id}/log`}
              className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm text-white"
            >
              Entrenar
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}

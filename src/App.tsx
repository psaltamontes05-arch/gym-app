import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Calendar from './pages/Calendar'
import DayDetail from './pages/DayDetail'
import Home from './pages/Home'
import Login from './pages/Login'
import RoutineEditor from './pages/RoutineEditor'
import Routines from './pages/Routines'
import WorkoutLog from './pages/WorkoutLog'

function AppShell() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white" />
      </div>
    )
  }

  if (!session) {
    return <Login />
  }

  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/entrenamiento" element={<Routines />} />
          <Route path="/entrenamiento/nueva" element={<RoutineEditor />} />
          <Route path="/entrenamiento/:routineId" element={<RoutineEditor />} />
          <Route path="/entrenamiento/:routineId/log" element={<WorkoutLog />} />
          <Route path="/perfil" element={<Calendar />} />
          <Route path="/perfil/entreno/:logId" element={<DayDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <BottomNav />
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App

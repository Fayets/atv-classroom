import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  useLocation,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { setUnauthorizedHandler } from './api/client'
import HerramientasEquipo from './components/mac/HerramientasEquipo'
import AdminRoute from './components/AdminRoute'
import EquipoRoute from './components/EquipoRoute'
import ConsultasPage from './pages/ConsultasPage'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import { PausaSync } from './components/Pausa'
import FotoObligatoria from './components/FotoObligatoria'
import { CierreSync } from './components/CierreMes'
import AlertasSync from './components/AlertasSync'
import { OnboardingEquipoSync } from './components/OnboardingEquipo'
import CuentaPage from './pages/CuentaPage'
import { AuthProvider, useAuth } from './context/AuthContext'
import { useEscritorio } from './context/EscritorioContext'
import { MensajeriaProvider } from './context/MensajeriaContext'
import Actualizaciones from './components/Actualizaciones'
import VigiaPantalla from './components/VigiaPantalla'
import AdminPage from './pages/AdminPage'
import CerebroPage from './pages/CerebroPage'
import EquipoPage from './pages/EquipoPage'
import AvisosPage from './pages/AvisosPage'
import FrentePage from './pages/FrentePage'
import FlexPage from './pages/FlexPage'
import HomePage from './pages/HomePage'
import LeveragePage from './pages/LeveragePage'
import LoginPage from './pages/LoginPage'
import MensajesPage from './pages/MensajesPage'
import PlaceholderPage from './pages/PlaceholderPage'
import ProgramaDetailPage from './pages/ProgramaDetailPage'
import ProgramasGridPage from './pages/ProgramasGridPage'
import RoadmapPage from './pages/RoadmapPage'
import ToolsPage from './pages/ToolsPage'

function UnauthorizedSync() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout()
      navigate('/login', { replace: true })
    })

    return () => setUnauthorizedHandler(null)
  }, [logout, navigate])

  return null
}

function LegacyProgramaRedirect() {
  const { programaId } = useParams()
  return <Navigate to={`/classroom/${programaId}`} replace />
}

// En el escritorio, Mensajes vive en su propia ventana permanente (ver Escritorio).
function RutaMensajes() {
  return useEscritorio() ? null : <MensajesPage />
}

// El equipo ya no trabaja en el escritorio de macOS (components/mac/Escritorio.jsx, quedó sin usar): navega con la
// barra lateral como el cliente, y sus carpetas (Clientes, Biblioteca, etc.) se abren desde ahí (HerramientasEquipo):
// en PC y tablet como carpetas flotantes y en el celular subiendo desde abajo.
function MarcoEquipo({ children }) {
  const { isEquipo, isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  if (!isAuthenticated || !isEquipo || pathname.startsWith('/login')) return children
  return (
    <>
      {children}
      <HerramientasEquipo />
    </>
  )
}

// La barra lateral (components/Sidebar.jsx), para el cliente y el equipo. Se monta una sola vez para que la
// píldora se deslice entre pantallas.
function BarraLateral() {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  if (!isAuthenticated || pathname.startsWith('/login') || pathname.startsWith('/leverage')) return null
  return <Sidebar />
}

function AppRoutes() {
  return (
    <>
      <UnauthorizedSync />
      <BarraLateral />
      <PausaSync />
      <FotoObligatoria />
      <CierreSync />
      <AlertasSync />
      <OnboardingEquipoSync />
      <MarcoEquipo>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/leverage/conectar" element={<LeveragePage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="/mensajes"
          element={
            <ProtectedRoute>
              <RutaMensajes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consultas"
          element={
            <EquipoRoute>
              <ConsultasPage />
            </EquipoRoute>
          }
        />
        <Route
          path="/admin/cerebro"
          element={
            <AdminRoute>
              <CerebroPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/avisos"
          element={
            <AdminRoute>
              <AvisosPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/equipo"
          element={
            <AdminRoute>
              <EquipoPage />
            </AdminRoute>
          }
        />
        <Route
          path="/tools"
          element={
            <ProtectedRoute>
              <ToolsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/classroom"
          element={
            <ProtectedRoute>
              <ProgramasGridPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/classroom/:programaId"
          element={
            <ProtectedRoute>
              <ProgramaDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/frentes/:slug"
          element={
            <ProtectedRoute>
              <FrentePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute>
              <RoadmapPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/flex"
          element={
            <ProtectedRoute>
              <FlexPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/flex/:clienteId"
          element={
            <ProtectedRoute>
              <FlexPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cuenta"
          element={
            <ProtectedRoute>
              <CuentaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recursos"
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Recursos" activeTab="recursos" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/comunidad"
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Comunidad" activeTab="comunidad" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <PlaceholderPage title="Conversación" />
            </ProtectedRoute>
          }
        />
        <Route path="/programas" element={<Navigate to="/classroom" replace />} />
        <Route path="/programas/:programaId" element={<LegacyProgramaRedirect />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </MarcoEquipo>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MensajeriaProvider>
          <AppRoutes />
        </MensajeriaProvider>
        <Actualizaciones />
        <VigiaPantalla />
      </AuthProvider>
    </BrowserRouter>
  )
}

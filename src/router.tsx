import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { Loader2 } from "lucide-react";

// Layouts
import PacienteLayout from "@/components/layout/PacienteLayout";
import StaffLayout from "@/components/layout/StaffLayout";

// Eager-loaded pages (small, critical path)
import HomePage from "@/pages/public/HomePage";
import LoginPage from "@/pages/public/LoginPage";

// Lazy-loaded pages
const PacienteDashboard = lazy(() => import("@/pages/paciente/PacienteDashboard"));
const HistorialEstudios = lazy(() => import("@/pages/paciente/HistorialEstudios"));
const DetalleResultado = lazy(() => import("@/pages/paciente/DetalleResultado"));
const StaffHome = lazy(() => import("@/pages/staff/StaffHome"));
const RegistroOrden = lazy(() => import("@/pages/staff/RegistroOrden"));
const Worklist = lazy(() => import("@/pages/staff/Worklist"));
const CapturaResultados = lazy(() => import("@/pages/staff/CapturaResultados"));
const AdminDashboard = lazy(() => import("@/pages/staff/AdminDashboard"));
const VerificacionPage = lazy(() => import("@/pages/public/VerificacionPage"));
const UserManagement = lazy(() => import("@/pages/staff/UserManagement"));

// Stub pages — replace with real implementations
const StubPage = ({ title }: { title: string }) => (
  <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
    {title} — pendiente de implementar
  </div>
);

const Fallback = () => (
  <div className="flex items-center justify-center h-64">
    <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
  </div>
);

const router = createBrowserRouter([
  // ==================== PUBLIC ====================
  { path: "/", element: <HomePage /> },
  { path: "/login", element: <LoginPage /> },
  {
    path: "/verificar/:folio",
    element: (
      <Suspense fallback={<Fallback />}>
        <VerificacionPage />
      </Suspense>
    ),
  },

  // ==================== PACIENTE ====================
  {
    path: "/paciente",
    element: (
      <ProtectedRoute roles={["PACIENTE"]}>
        <PacienteLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<Fallback />}>
            <PacienteDashboard />
          </Suspense>
        ),
      },
      {
        path: "historial",
        element: (
          <Suspense fallback={<Fallback />}>
            <HistorialEstudios />
          </Suspense>
        ),
      },
      {
        path: "ordenes/:ordenId",
        element: (
          <Suspense fallback={<Fallback />}>
            <DetalleResultado />
          </Suspense>
        ),
      },
    ],
  },

  // ==================== STAFF ====================
  {
    path: "/staff",
    element: (
      <ProtectedRoute roles={["RECEPCION", "TECNICO", "QUIMICO", "ADMIN"]}>
        <StaffLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<Fallback />}>
            <StaffHome />
          </Suspense>
        ),
      },
      {
        path: "recepcion",
        element: (
          <Suspense fallback={<Fallback />}>
            <RegistroOrden />
          </Suspense>
        ),
      },
      {
        path: "worklist",
        element: (
          <Suspense fallback={<Fallback />}>
            <Worklist />
          </Suspense>
        ),
      },
      {
        path: "captura/:ordenId",
        element: (
          <Suspense fallback={<Fallback />}>
            <CapturaResultados />
          </Suspense>
        ),
      },
      {
        path: "validacion",
        element: <StubPage title="Validación de resultados" />,
      },
      {
        path: "admin",
        element: (
          <Suspense fallback={<Fallback />}>
            <AdminDashboard />
          </Suspense>
        ),
      },
      {
        path: "catalogos",
        element: <StubPage title="Gestión de catálogos" />,
      },
      {
        path: "usuarios",
        element: (
          <Suspense fallback={<Fallback />}>
            <UserManagement />
          </Suspense>
        ),
      },
    ],
  },

  // ==================== 404 ====================
  {
    path: "*",
    element: (
      <div className="flex items-center justify-center h-screen text-center">
        <div>
          <div className="text-6xl font-bold text-gray-200 mb-2">404</div>
          <p className="text-gray-500 mb-4">Página no encontrada</p>
          <a href="/" className="btn-primary text-sm">
            Ir al inicio
          </a>
        </div>
      </div>
    ),
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}

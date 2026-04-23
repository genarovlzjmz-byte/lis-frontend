import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { FlaskConical, Search, MapPin, ArrowRight } from "lucide-react";

export default function HomePage() {
  const { isAuthenticated, isPaciente, isStaff } = useAuth();
  const navigate = useNavigate();

  const handleConsultarResultados = () => {
    if (isAuthenticated) {
      navigate(isPaciente ? "/paciente" : "/staff");
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <header className="border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-brand-600 rounded-lg flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-brand-800">
              Laboratorio Clínico
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#sucursales" className="text-sm text-gray-600 hover:text-gray-900">
              Sucursales
            </a>
            {isAuthenticated ? (
              <button
                onClick={() => navigate(isStaff ? "/staff" : "/paciente")}
                className="btn-primary text-sm"
              >
                Ir al portal
              </button>
            ) : (
              <button onClick={() => navigate("/login")} className="btn-primary text-sm">
                Iniciar sesión
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
          Tus resultados de laboratorio,
          <br />
          <span className="text-brand-600">siempre disponibles</span>
        </h1>
        <p className="text-lg text-gray-500 mb-8 max-w-2xl mx-auto">
          Consulta tus estudios clínicos en línea, descarga reportes en PDF y
          accede a tu historial médico desde cualquier dispositivo.
        </p>
        <button
          onClick={handleConsultarResultados}
          className="btn-primary text-base px-8 py-3"
        >
          Consultar resultados
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Quick features */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-12 h-12 bg-brand-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6 text-brand-600" />
            </div>
            <h3 className="font-medium mb-1">Resultados en línea</h3>
            <p className="text-sm text-gray-500">
              Consulta tus estudios desde el momento en que son validados.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <FlaskConical className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-medium mb-1">Alertas inteligentes</h3>
            <p className="text-sm text-gray-500">
              Indicadores visuales para valores fuera de rango o críticos.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <MapPin className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="font-medium mb-1">Múltiples sucursales</h3>
            <p className="text-sm text-gray-500">
              Encuentra la sucursal más cercana para tu toma de muestra.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

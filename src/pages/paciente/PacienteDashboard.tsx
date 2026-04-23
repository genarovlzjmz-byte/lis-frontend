import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { useOrdenesRecientes } from "@/api/hooks/useOrdenes";
import { ClipboardList, ArrowRight, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function PacienteDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: ordenes, isLoading } = useOrdenesRecientes();

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold mb-1">
        Hola, {user?.name?.split(" ")[0]}
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        Aquí puedes consultar tus últimos estudios clínicos.
      </p>

      {/* Recent orders */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-medium">Últimas órdenes</h2>
          <button
            onClick={() => navigate("/paciente/historial")}
            className="text-sm text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            Ver historial <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : ordenes && ordenes.length > 0 ? (
          <div className="space-y-3">
            {ordenes.map((orden) => (
              <button
                key={orden.id}
                onClick={() => navigate(`/paciente/ordenes/${orden.id}`)}
                className="w-full flex items-center justify-between p-3 rounded-lg
                           border border-gray-100 hover:border-brand-200 hover:bg-brand-50/50
                           transition-colors text-left"
              >
                <div>
                  <div className="text-sm font-medium">{orden.folio}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {new Date(orden.createdAt).toLocaleDateString("es-MX", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · {orden.totalEstudios} estudio
                    {orden.totalEstudios !== 1 ? "s" : ""}
                  </div>
                </div>
                <StatusBadge status={orden.status} />
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-gray-400">
            <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No tienes órdenes recientes.</p>
          </div>
        )}
      </div>
    </div>
  );
}

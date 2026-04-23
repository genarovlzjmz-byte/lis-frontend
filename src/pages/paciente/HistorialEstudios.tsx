import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useHistorialOrdenes } from "@/api/hooks/useOrdenes";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Loader2, ChevronLeft, ChevronRight, Search } from "lucide-react";

export default function HistorialEstudios() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const { data, isLoading } = useHistorialOrdenes(page, 10);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold mb-1">Historial de estudios</h1>
      <p className="text-sm text-gray-500 mb-6">
        Todas tus órdenes de laboratorio.
      </p>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : data && data.content.length > 0 ? (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">
                    Folio
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">
                    Fecha
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">
                    Estudios
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">
                    Estado
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((orden) => (
                  <tr
                    key={orden.id}
                    onClick={() => navigate(`/paciente/ordenes/${orden.id}`)}
                    className="border-b border-gray-100 last:border-b-0
                               hover:bg-brand-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium">{orden.folio}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(orden.createdAt).toLocaleDateString("es-MX", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {orden.totalEstudios}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={orden.status} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      ${orden.total.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {data.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
                <span className="text-xs text-gray-500">
                  {data.totalElements} resultado{data.totalElements !== 1 ? "s" : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="p-1.5 rounded border border-gray-300 disabled:opacity-30 hover:bg-gray-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-gray-600">
                    {page + 1} / {data.totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setPage((p) => Math.min(data.totalPages - 1, p + 1))
                    }
                    disabled={page >= data.totalPages - 1}
                    className="p-1.5 rounded border border-gray-300 disabled:opacity-30 hover:bg-gray-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <Search className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No se encontraron estudios.</p>
          </div>
        )}
      </div>
    </div>
  );
}

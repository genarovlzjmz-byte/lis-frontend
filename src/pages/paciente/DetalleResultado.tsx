import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import apiClient from "../../api/api-client";

// ---- Types ----
interface ResultadoDto {
  id: string;
  parametroNombre: string;
  parametroClave: string;
  unidad: string;
  valorNumerico: number | null;
  valorTexto: string | null;
  alerta: "NORMAL" | "BAJO" | "ALTO" | "CRITICO_BAJO" | "CRITICO_ALTO";
  status: string;
  rangoMin: number | null;
  rangoMax: number | null;
  rangoCriticoMin: number | null;
  rangoCriticoMax: number | null;
  observacion: string | null;
}

interface OrdenEstudioDto {
  ordenDetalleId: string;
  estudioClave: string;
  estudioNombre: string;
  area: string;
  precioCobrado: number;
  resultados: ResultadoDto[];
}

interface OrdenDetalleDto {
  id: string;
  folio: string;
  status: string;
  paciente: {
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    numeroExpediente: string;
  };
  sucursalNombre: string;
  medicoSolicitante: string | null;
  fechaValidacion: string | null;
  estudios: OrdenEstudioDto[];
}

// ---- Alert helpers ----
const ALERTA_CONFIG = {
  NORMAL: { label: "Normal", color: "text-green-600", bg: "", dot: "bg-green-500" },
  BAJO: { label: "Bajo", color: "text-amber-600", bg: "", dot: "bg-amber-500" },
  ALTO: { label: "Alto", color: "text-amber-600", bg: "", dot: "bg-amber-500" },
  CRITICO_BAJO: {
    label: "Crítico bajo",
    color: "text-red-600 font-semibold",
    bg: "bg-red-50",
    dot: "bg-red-500",
  },
  CRITICO_ALTO: {
    label: "Crítico alto",
    color: "text-red-600 font-semibold",
    bg: "bg-red-50",
    dot: "bg-red-500",
  },
} as const;

function isCritico(alerta: string) {
  return alerta === "CRITICO_BAJO" || alerta === "CRITICO_ALTO";
}

// ---- Component ----
export default function DetalleResultado() {
  const { ordenId } = useParams<{ ordenId: string }>();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);

  const {
    data: orden,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<OrdenDetalleDto>({
    queryKey: ["ordenes", ordenId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/paciente/me/ordenes/${ordenId}`);
      return data;
    },
    enabled: !!ordenId,
    staleTime: 60_000,
  });

  // ---- Loading state ----
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="mt-6 space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---- Error state ----
  if (isError) {
    const status = (error as any)?.response?.status;
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <svg
            className="mx-auto mb-3 text-red-500"
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4m0 4h.01" />
          </svg>
          <h3 className="text-lg font-medium text-red-800 mb-1">
            {status === 403
              ? "Sin acceso"
              : status === 404
              ? "Orden no encontrada"
              : "Error al cargar resultados"}
          </h3>
          <p className="text-sm text-red-600 mb-4">
            {status === 403
              ? "No tienes permisos para ver esta orden."
              : status === 404
              ? "La orden solicitada no existe o fue eliminada."
              : "Ocurrió un error al consultar tus resultados. Intenta de nuevo."}
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => refetch()}
              className="px-4 py-2 text-sm bg-white border border-red-300 rounded-lg hover:bg-red-50"
            >
              Reintentar
            </button>
            <button
              onClick={() => navigate("/paciente/historial")}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Volver al historial
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!orden) return null;

  // ---- Compute stats ----
  const allResultados = orden.estudios.flatMap((e) => e.resultados);
  const stats = {
    normal: allResultados.filter((r) => r.alerta === "NORMAL").length,
    fueraRango: allResultados.filter(
      (r) => r.alerta === "BAJO" || r.alerta === "ALTO"
    ).length,
    critico: allResultados.filter((r) => isCritico(r.alerta)).length,
  };

  // ---- PDF download ----
  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const response = await apiClient.get(
        `/paciente/me/ordenes/${ordenId}/pdf`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `Resultados-${orden.folio}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert("Error al descargar el PDF. Intenta de nuevo.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-medium mb-1">Resultados de laboratorio</h1>
          <div className="text-sm text-gray-500 space-y-0.5">
            <p>
              Folio: {orden.folio}{" "}
              <span
                className={`inline-block ml-2 text-xs px-2.5 py-0.5 rounded-md font-medium ${
                  orden.status === "VALIDADA" || orden.status === "ENTREGADA"
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {orden.status}
              </span>
            </p>
            <p>
              {orden.paciente.nombre} {orden.paciente.apellidoPaterno}{" "}
              {orden.paciente.apellidoMaterno} · Exp:{" "}
              {orden.paciente.numeroExpediente}
            </p>
            <p>
              Sucursal: {orden.sucursalNombre}
              {orden.medicoSolicitante && ` · Médico: ${orden.medicoSolicitante}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadPdf}
            disabled={downloading || orden.status === "EN_PROCESO"}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium 
                       bg-blue-50 text-blue-700 border border-blue-200 rounded-lg 
                       hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading ? (
              <span className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
            )}
            Descargar PDF
          </button>
          <button
            onClick={() => navigate("/paciente/historial")}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Volver
          </button>
        </div>
      </div>

      {/* Critical alert banner */}
      {stats.critico > 0 && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          {stats.critico} valor{stats.critico > 1 ? "es" : ""} crítico
          {stats.critico > 1 ? "s" : ""} detectado
          {stats.critico > 1 ? "s" : ""}. Consulte a su médico.
        </div>
      )}

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-green-600">{stats.normal}</div>
          <div className="text-xs text-gray-500">Normal</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-amber-600">{stats.fueraRango}</div>
          <div className="text-xs text-gray-500">Fuera de rango</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-red-600">{stats.critico}</div>
          <div className="text-xs text-gray-500">Crítico</div>
        </div>
      </div>

      {/* Results by study */}
      {orden.estudios.map((estudio) => (
        <div
          key={estudio.ordenDetalleId}
          className="bg-white border border-gray-200 rounded-lg mb-3 overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 font-medium text-sm">
            {estudio.estudioNombre}
            <span className="ml-2 text-xs text-gray-400 font-normal">
              {estudio.estudioClave} · {estudio.area.replace("_", " ")}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-4 py-2 font-medium text-xs text-gray-500 w-[28%]">
                    Parámetro
                  </th>
                  <th className="text-left px-3 py-2 font-medium text-xs text-gray-500 w-[16%]">
                    Resultado
                  </th>
                  <th className="text-left px-3 py-2 font-medium text-xs text-gray-500 w-[12%]">
                    Unidad
                  </th>
                  <th className="text-left px-3 py-2 font-medium text-xs text-gray-500 w-[22%]">
                    Referencia
                  </th>
                  <th className="text-left px-3 py-2 font-medium text-xs text-gray-500 w-[22%]">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody>
                {estudio.resultados.map((resultado) => {
                  const config = ALERTA_CONFIG[resultado.alerta];
                  return (
                    <tr
                      key={resultado.id}
                      className={`border-b border-gray-50 last:border-b-0 ${config.bg}`}
                    >
                      <td className={`px-4 py-2 ${isCritico(resultado.alerta) ? "font-medium" : ""}`}>
                        {resultado.parametroNombre}
                      </td>
                      <td className={`px-3 py-2 font-medium tabular-nums ${config.color}`}>
                        {resultado.valorNumerico !== null
                          ? resultado.valorNumerico.toFixed(
                              resultado.valorNumerico % 1 === 0 ? 0 : 1
                            )
                          : resultado.valorTexto ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-gray-400 text-xs">
                        {resultado.unidad}
                      </td>
                      <td className="px-3 py-2 text-gray-400 text-xs">
                        {resultado.rangoMin !== null && resultado.rangoMax !== null
                          ? `${resultado.rangoMin} - ${resultado.rangoMax}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`inline-block w-2 h-2 rounded-full ${config.dot}`}
                          />
                          <span className={`text-xs ${config.color}`}>
                            {config.label}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Footer - validation info */}
      {orden.fechaValidacion && (
        <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-500 leading-relaxed">
          Validado el{" "}
          {new Date(orden.fechaValidacion).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
          <br />
          Este documento es de carácter informativo. Consulte a su médico para la
          interpretación de sus resultados.
        </div>
      )}
    </div>
  );
}

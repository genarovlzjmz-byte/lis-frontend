import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/api/api-client";
import { useAuth } from "@/auth/AuthProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Loader2, RefreshCw } from "lucide-react";
import clsx from "clsx";
import type { OrdenResumenDto, PageResponse, AreaLab } from "@/types";

const AREAS: { key: AreaLab; label: string }[] = [
  { key: "HEMATOLOGIA", label: "Hematología" },
  { key: "QUIMICA_CLINICA", label: "Química" },
  { key: "INMUNOLOGIA", label: "Inmunología" },
  { key: "MICROBIOLOGIA", label: "Microbiología" },
  { key: "URINALISIS", label: "Urianálisis" },
  { key: "COAGULACION", label: "Coagulación" },
  { key: "HORMONAS", label: "Hormonas" },
  { key: "MARCADORES_TUMORALES", label: "Marcadores" },
  { key: "SEROLOGIA", label: "Serología" },
];

function calcTatMinutes(createdAt: string): number {
  return Math.round((Date.now() - new Date(createdAt).getTime()) / 60_000);
}

function formatTat(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type TatLevel = "ok" | "warn" | "critical";

function getTatLevel(mins: number, tatLimitHrs = 4): TatLevel {
  const limitMins = tatLimitHrs * 60;
  if (mins > limitMins) return "critical";
  if (mins > limitMins * 0.75) return "warn";
  return "ok";
}

const TAT_STYLES: Record<TatLevel, string> = {
  ok: "text-gray-500",
  warn: "text-amber-600 font-medium",
  critical: "text-red-600 font-medium",
};

const PRIO_STYLES: Record<TatLevel, string> = {
  ok: "bg-green-500",
  warn: "bg-amber-500",
  critical: "bg-red-500",
};

export default function Worklist() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [area, setArea] = useState<AreaLab>("HEMATOLOGIA");
  const [page, setPage] = useState(0);

  const sucursalId = user?.sucursalId ?? "";

  const {
    data,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<PageResponse<OrdenResumenDto>>({
    queryKey: ["worklist", area, sucursalId, page],
    queryFn: async () => {
      const { data } = await apiClient.get("/worklist", {
        params: { area, sucursalId, page, size: 20 },
      });
      return data;
    },
    enabled: !!sucursalId,
    refetchInterval: 15_000, // Auto-refresh every 15s
  });

  // Stats computed from current page data
  const stats = useMemo(() => {
    if (!data) return { pending: 0, inProcess: 0, overdue: 0 };
    const orders = data.content;
    return {
      pending: orders.filter(
        (o) => o.status === "MUESTRA_TOMADA"
      ).length,
      inProcess: orders.filter(
        (o) => o.status === "EN_PROCESO" || o.status === "PARCIAL"
      ).length,
      overdue: orders.filter((o) => {
        const tat = calcTatMinutes(o.createdAt);
        return getTatLevel(tat) === "critical";
      }).length,
    };
  }, [data]);

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold">Cola de trabajo</h1>
          <p className="text-sm text-gray-500 flex items-center gap-2 mt-0.5">
            {AREAS.find((a) => a.key === area)?.label}
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-gray-400">Auto-refresh 15s</span>
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn-secondary text-xs py-1.5 px-3"
        >
          <RefreshCw
            className={clsx("w-3.5 h-3.5", isFetching && "animate-spin")}
          />
          Actualizar
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-blue-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-blue-700">
            {stats.pending}
          </div>
          <div className="text-xs text-blue-600">Pendientes</div>
        </div>
        <div className="bg-amber-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-amber-700">
            {stats.inProcess}
          </div>
          <div className="text-xs text-amber-600">En proceso</div>
        </div>
        <div className="bg-red-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-medium text-red-700">
            {stats.overdue}
          </div>
          <div className="text-xs text-red-600">Retrasadas</div>
        </div>
      </div>

      {/* Area filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {AREAS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => {
              setArea(key);
              setPage(0);
            }}
            className={clsx(
              "text-xs px-3 py-1.5 rounded-md border transition-colors",
              key === area
                ? "bg-blue-50 border-blue-200 text-blue-700 font-medium"
                : "border-gray-300 text-gray-500 hover:bg-gray-50"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : data && data.content.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="w-1 px-2" />
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  Folio
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  Paciente
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  Estudios
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  Status
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  Recibida
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-medium text-gray-500">
                  TAT
                </th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.content.map((orden) => {
                const tatMins = calcTatMinutes(orden.createdAt);
                const tatLevel = getTatLevel(tatMins);

                return (
                  <tr
                    key={orden.id}
                    className={clsx(
                      "border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors",
                      tatLevel === "critical" && "bg-red-50/50"
                    )}
                  >
                    <td className="px-2">
                      <div
                        className={clsx(
                          "w-1 h-7 rounded-sm",
                          PRIO_STYLES[tatLevel]
                        )}
                      />
                    </td>
                    <td className="px-3 py-2.5 font-medium">{orden.folio}</td>
                    <td className="px-3 py-2.5 text-gray-600">
                      {orden.pacienteNombre}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="badge badge-neutral">
                        {orden.totalEstudios} estudio
                        {orden.totalEstudios !== 1 ? "s" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={orden.status} />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-gray-400 tabular-nums">
                      {new Date(orden.createdAt).toLocaleTimeString("es-MX", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td
                      className={clsx(
                        "px-3 py-2.5 text-xs tabular-nums",
                        TAT_STYLES[tatLevel]
                      )}
                    >
                      {formatTat(tatMins)}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() =>
                          navigate(`/staff/captura/${orden.id}`)
                        }
                        className="text-xs px-3 py-1.5 rounded-md font-medium
                                   bg-blue-50 text-blue-700 border border-blue-200
                                   hover:bg-blue-100 transition-colors"
                      >
                        {orden.status === "PARCIAL" ? "Continuar" : "Capturar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm">No hay órdenes pendientes en esta área.</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {data && data.totalElements > 0 && (
        <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
          <span>
            {data.totalElements} orden{data.totalElements !== 1 ? "es" : ""}
          </span>
          <span>Ordenado por TAT (mayor primero)</span>
        </div>
      )}
    </div>
  );
}

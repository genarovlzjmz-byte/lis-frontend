import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/api/api-client";
import { Loader2, AlertTriangle, Save, ArrowLeft } from "lucide-react";
import clsx from "clsx";
import toast from "react-hot-toast";
import type { ResultadoDto, CapturaResultadoRequest, AlertaTipo } from "@/types";

// ---- Alert evaluation (mirrors backend logic) ----
function evaluateAlert(
  value: number | null,
  rMin: number | null,
  rMax: number | null,
  cMin: number | null,
  cMax: number | null
): AlertaTipo {
  if (value === null) return "NORMAL";
  if (cMin !== null && value < cMin) return "CRITICO_BAJO";
  if (cMax !== null && value > cMax) return "CRITICO_ALTO";
  if (rMin !== null && value < rMin) return "BAJO";
  if (rMax !== null && value > rMax) return "ALTO";
  return "NORMAL";
}

const ALERT_UI: Record<
  AlertaTipo,
  { label: string; badge: string; inputClass: string; rowBg: string }
> = {
  NORMAL: {
    label: "Normal",
    badge: "bg-green-50 text-green-700",
    inputClass: "",
    rowBg: "",
  },
  BAJO: {
    label: "Bajo",
    badge: "bg-amber-50 text-amber-700",
    inputClass: "border-amber-400 bg-amber-50",
    rowBg: "",
  },
  ALTO: {
    label: "Alto",
    badge: "bg-amber-50 text-amber-700",
    inputClass: "border-amber-400 bg-amber-50",
    rowBg: "",
  },
  CRITICO_BAJO: {
    label: "Crítico bajo",
    badge: "bg-red-50 text-red-700",
    inputClass: "border-red-400 bg-red-50",
    rowBg: "bg-red-50/60",
  },
  CRITICO_ALTO: {
    label: "Crítico alto",
    badge: "bg-red-50 text-red-700",
    inputClass: "border-red-400 bg-red-50",
    rowBg: "bg-red-50/60",
  },
};

function isCritico(a: AlertaTipo) {
  return a === "CRITICO_BAJO" || a === "CRITICO_ALTO";
}

// ---- Local state per row ----
interface RowState {
  resultado: ResultadoDto;
  localValue: string;
  localObs: string;
  localAlert: AlertaTipo;
  dirty: boolean;
}

export default function CapturaResultados() {
  const { ordenId } = useParams<{ ordenId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // ---- Fetch results ----
  const {
    data: resultados,
    isLoading,
    isError,
  } = useQuery<ResultadoDto[]>({
    queryKey: ["worklist", "resultados", ordenId],
    queryFn: async () => {
      const { data } = await apiClient.get(
        `/worklist/ordenes/${ordenId}/resultados`
      );
      return data;
    },
    enabled: !!ordenId,
  });

  // ---- Local editable state ----
  const [rows, setRows] = useState<RowState[]>([]);

  useEffect(() => {
    if (!resultados) return;
    setRows(
      resultados.map((r) => ({
        resultado: r,
        localValue:
          r.valorNumerico !== null
            ? String(r.valorNumerico)
            : r.valorTexto ?? "",
        localObs: r.observacion ?? "",
        localAlert: r.alerta,
        dirty: false,
      }))
    );
  }, [resultados]);

  // ---- Update a row value ----
  const updateRowValue = useCallback(
    (index: number, value: string) => {
      setRows((prev) => {
        const next = [...prev];
        const row = { ...next[index] };
        row.localValue = value;
        row.dirty = true;

        // Evaluate alert client-side
        const numVal = value === "" ? null : parseFloat(value);
        const r = row.resultado;
        row.localAlert = evaluateAlert(
          numVal,
          r.rangoMin,
          r.rangoMax,
          r.rangoCriticoMin,
          r.rangoCriticoMax
        );

        next[index] = row;
        return next;
      });
    },
    []
  );

  const updateRowObs = useCallback((index: number, obs: string) => {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], localObs: obs, dirty: true };
      return next;
    });
  }, []);

  // ---- Keyboard nav: Enter moves to next row ----
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const nextInput = inputRefs.current[index + 1];
        if (nextInput) nextInput.focus();
      }
    },
    []
  );

  // ---- Save mutation ----
  const saveMutation = useMutation({
    mutationFn: async (requests: CapturaResultadoRequest[]) => {
      const { data } = await apiClient.post(
        "/worklist/resultados/captura",
        requests
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["worklist", "resultados", ordenId],
      });
      queryClient.invalidateQueries({ queryKey: ["worklist"] });
      toast.success("Resultados guardados correctamente");
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ?? "Error al guardar resultados";
      toast.error(msg);
    },
  });

  // ---- Build save payload ----
  const handleSave = () => {
    const dirtyRows = rows.filter((r) => r.dirty);
    if (dirtyRows.length === 0) {
      toast("No hay cambios por guardar", { icon: "ℹ️" });
      return;
    }

    // Confirm if there are critical values
    const criticals = dirtyRows.filter((r) => isCritico(r.localAlert));
    if (criticals.length > 0) {
      const names = criticals
        .map((r) => r.resultado.parametroNombre)
        .join(", ");
      if (
        !window.confirm(
          `Se detectaron ${criticals.length} valor(es) crítico(s): ${names}.\n\n¿Confirmas que los valores son correctos y deseas guardar?`
        )
      ) {
        return;
      }
    }

    const requests: CapturaResultadoRequest[] = dirtyRows.map((r) => {
      const numVal = r.localValue === "" ? null : parseFloat(r.localValue);
      return {
        resultadoId: r.resultado.id,
        valorNumerico: isNaN(numVal as number) ? null : numVal,
        valorTexto: isNaN(numVal as number) ? r.localValue || null : null,
        observacion: r.localObs || "",
      };
    });

    saveMutation.mutate(requests);
  };

  // ---- Computed ----
  const progress = useMemo(() => {
    const filled = rows.filter((r) => r.localValue !== "").length;
    return { filled, total: rows.length, pct: rows.length > 0 ? Math.round((filled / rows.length) * 100) : 0 };
  }, [rows]);

  const criticalAlerts = useMemo(
    () => rows.filter((r) => isCritico(r.localAlert)),
    [rows]
  );

  // ---- Loading ----
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (isError || !resultados) {
    return (
      <div className="card p-8 text-center">
        <p className="text-red-600 mb-3">Error al cargar los resultados.</p>
        <button
          onClick={() => navigate("/staff/worklist")}
          className="btn-secondary text-sm"
        >
          Volver a worklist
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <button
            onClick={() => navigate("/staff/worklist")}
            className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="w-3 h-3" /> Volver a worklist
          </button>
          <h1 className="text-xl font-semibold">Captura de resultados</h1>
        </div>
      </div>

      {/* Critical alert banner */}
      {criticalAlerts.length > 0 && (
        <div className="flex gap-3 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-medium text-red-800 mb-0.5">
              {criticalAlerts.length} valor
              {criticalAlerts.length !== 1 ? "es" : ""} crítico
              {criticalAlerts.length !== 1 ? "s" : ""} detectado
              {criticalAlerts.length !== 1 ? "s" : ""}
            </div>
            <div className="text-xs text-red-600">
              {criticalAlerts.map((r) => r.resultado.parametroNombre).join(", ")}
              . Se requiere confirmación al guardar.
            </div>
          </div>
        </div>
      )}

      {/* Progress */}
      <div className="flex items-center gap-3 mb-4 text-sm text-gray-500">
        <span>
          Progreso: {progress.filled}/{progress.total} parámetros
        </span>
        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={clsx(
              "h-full rounded-full transition-all duration-300",
              progress.pct === 100 ? "bg-green-500" : "bg-blue-500"
            )}
            style={{ width: `${progress.pct}%` }}
          />
        </div>
        <span
          className={clsx(
            "text-xs font-medium",
            progress.pct === 100 ? "text-green-600" : "text-gray-400"
          )}
        >
          {progress.pct}%
        </span>
      </div>

      {/* Capture grid */}
      <div className="card overflow-hidden mb-4">
        {/* Header row */}
        <div className="grid grid-cols-[180px_110px_60px_120px_120px_1fr] gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
          <span>Parámetro</span>
          <span className="text-right">Valor</span>
          <span>Unidad</span>
          <span>Referencia</span>
          <span>Alerta</span>
          <span>Observación</span>
        </div>

        {/* Data rows */}
        {rows.map((row, i) => {
          const ui = ALERT_UI[row.localAlert];
          return (
            <div
              key={row.resultado.id}
              className={clsx(
                "grid grid-cols-[180px_110px_60px_120px_120px_1fr] gap-2 px-4 py-2 items-center border-b border-gray-100 last:border-b-0 text-sm",
                ui.rowBg
              )}
            >
              <span
                className={clsx(
                  "font-medium",
                  isCritico(row.localAlert) && "text-red-700"
                )}
              >
                {row.resultado.parametroNombre}
              </span>

              <input
                ref={(el) => { inputRefs.current[i] = el; }}
                type="number"
                step="any"
                value={row.localValue}
                onChange={(e) => updateRowValue(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                placeholder="—"
                className={clsx(
                  "w-full px-2 py-1.5 text-right text-sm border rounded-md tabular-nums",
                  "focus:outline-none focus:ring-2 focus:ring-blue-500",
                  ui.inputClass || "border-gray-300"
                )}
              />

              <span className="text-xs text-gray-400">
                {row.resultado.unidad}
              </span>

              <span className="text-xs text-gray-400">
                {row.resultado.rangoMin !== null &&
                row.resultado.rangoMax !== null
                  ? `${row.resultado.rangoMin} - ${row.resultado.rangoMax}`
                  : "—"}
              </span>

              <span>
                {row.localValue !== "" && (
                  <span
                    className={clsx(
                      "inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium",
                      ui.badge
                    )}
                  >
                    {isCritico(row.localAlert) && (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {ui.label}
                  </span>
                )}
              </span>

              <input
                type="text"
                value={row.localObs}
                onChange={(e) => updateRowObs(i, e.target.value)}
                placeholder="—"
                className={clsx(
                  "w-full px-2 py-1.5 text-sm border rounded-md",
                  "focus:outline-none focus:ring-2 focus:ring-blue-500",
                  isCritico(row.localAlert)
                    ? "border-red-300 text-red-700"
                    : "border-gray-200"
                )}
              />
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">
          Tip: presiona Enter para avanzar al siguiente parámetro
        </span>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/staff/worklist")}
            className="btn-secondary text-sm"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending || progress.filled === 0}
            className="btn-primary text-sm"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Guardar resultados
          </button>
        </div>
      </div>
    </div>
  );
}

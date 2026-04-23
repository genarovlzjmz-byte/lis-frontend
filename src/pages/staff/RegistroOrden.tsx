import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import apiClient from "../../api/api-client";

// ---- Types ----
interface Paciente {
  id: string;
  numeroExpediente: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string;
  sexo: string;
  curp: string;
}

interface Estudio {
  id: string;
  clave: string;
  nombre: string;
  nombreCorto: string;
  area: string;
  esPerfil: boolean;
  precio: number;
  tiempoEntregaHrs: number;
  requiereAyuno: boolean;
}

interface CrearOrdenRequest {
  pacienteId: string;
  sucursalId: string;
  medicoSolicitante: string;
  diagnosticoPresuntivo: string;
  observaciones: string;
  descuentoPct: number;
  estudioIds: string[];
}

// ---- Steps ----
const STEPS = ["Paciente", "Estudios", "Datos clínicos", "Confirmar"] as const;

const AREA_LABELS: Record<string, string> = {
  HEMATOLOGIA: "Hematología",
  QUIMICA_CLINICA: "Química",
  INMUNOLOGIA: "Inmunología",
  MICROBIOLOGIA: "Microbiología",
  URINALISIS: "Urianálisis",
  COAGULACION: "Coagulación",
  HORMONAS: "Hormonas",
  MARCADORES_TUMORALES: "Marcadores",
  SEROLOGIA: "Serología",
};

// ---- Helper: calculate age ----
function calcularEdad(fechaNac: string): number {
  const hoy = new Date();
  const nac = new Date(fechaNac);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

// ---- Component ----
export default function RegistroOrden() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // State
  const [step, setStep] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState<Paciente | null>(null);
  const [estudiosSeleccionados, setEstudiosSeleccionados] = useState<Estudio[]>([]);
  const [areaFiltro, setAreaFiltro] = useState<string | null>(null);
  const [descuentoPct, setDescuentoPct] = useState(0);
  const [medicoSolicitante, setMedicoSolicitante] = useState("");
  const [diagnostico, setDiagnostico] = useState("");
  const [observaciones, setObservaciones] = useState("");

  // ---- Queries ----

  // Búsqueda de pacientes (debounced via enabled)
  const {
    data: pacientesResult,
    isLoading: buscandoPaciente,
  } = useQuery<{ content: Paciente[] }>({
    queryKey: ["pacientes", "buscar", busqueda],
    queryFn: async () => {
      const { data } = await apiClient.get("/recepcion/pacientes/buscar", {
        params: { query: busqueda, page: 0, size: 5 },
      });
      return data;
    },
    enabled: busqueda.length >= 3,
    staleTime: 10_000,
  });

  // Catálogo de estudios
  const { data: estudios = [], isLoading: cargandoEstudios } = useQuery<Estudio[]>({
    queryKey: ["estudios", "catalogo"],
    queryFn: async () => {
      const { data } = await apiClient.get("/catalogos/estudios");
      return data;
    },
    staleTime: 300_000, // 5 min cache — el catálogo cambia poco
  });

  // ---- Mutation: Crear orden ----
  const crearOrden = useMutation({
    mutationFn: async (req: CrearOrdenRequest) => {
      const { data } = await apiClient.post("/recepcion/ordenes", req);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["ordenes"] });
      navigate(`/staff/recepcion/orden/${data.id}/confirmacion`);
    },
  });

  // ---- Computed values ----
  const estudiosFiltrados = useMemo(() => {
    if (!areaFiltro) return estudios;
    return estudios.filter((e) => e.area === areaFiltro);
  }, [estudios, areaFiltro]);

  const areas = useMemo(
    () => [...new Set(estudios.map((e) => e.area))].sort(),
    [estudios]
  );

  const subtotal = useMemo(
    () => estudiosSeleccionados.reduce((sum, e) => sum + e.precio, 0),
    [estudiosSeleccionados]
  );

  const total = useMemo(
    () => subtotal * (1 - descuentoPct / 100),
    [subtotal, descuentoPct]
  );

  const tiempoEntregaMax = useMemo(
    () => Math.max(0, ...estudiosSeleccionados.map((e) => e.tiempoEntregaHrs)),
    [estudiosSeleccionados]
  );

  const requiereAyuno = useMemo(
    () => estudiosSeleccionados.some((e) => e.requiereAyuno),
    [estudiosSeleccionados]
  );

  // ---- Actions ----
  const toggleEstudio = useCallback(
    (estudio: Estudio) => {
      setEstudiosSeleccionados((prev) => {
        const exists = prev.find((e) => e.id === estudio.id);
        if (exists) return prev.filter((e) => e.id !== estudio.id);
        return [...prev, estudio];
      });
    },
    []
  );

  const handleSubmit = () => {
    if (!pacienteSeleccionado) return;
    crearOrden.mutate({
      pacienteId: pacienteSeleccionado.id,
      sucursalId: "TODO-FROM-CONTEXT", // Viene del JWT claim sucursal_id
      medicoSolicitante,
      diagnosticoPresuntivo: diagnostico,
      observaciones,
      descuentoPct,
      estudioIds: estudiosSeleccionados.map((e) => e.id),
    });
  };

  // ---- Validation per step ----
  const canAdvance = () => {
    switch (step) {
      case 0: return pacienteSeleccionado !== null;
      case 1: return estudiosSeleccionados.length > 0;
      case 2: return true; // Datos clínicos son opcionales
      case 3: return true;
      default: return false;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <h1 className="text-xl font-medium mb-1">Nueva orden de estudio</h1>
      <p className="text-sm text-gray-500 mb-4">
        Sucursal: Laboratorio Central
      </p>

      {/* Stepper */}
      <div className="flex mb-6 border-b border-gray-200">
        {STEPS.map((label, i) => (
          <button
            key={label}
            onClick={() => i < step && setStep(i)}
            className={`flex-1 text-center py-2.5 text-sm border-b-2 transition-colors ${
              i === step
                ? "border-blue-500 text-blue-600 font-medium"
                : i < step
                ? "border-green-500 text-green-600 cursor-pointer"
                : "border-transparent text-gray-400 cursor-default"
            }`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        {/* Main content area */}
        <div>
          {/* Step 0: Paciente */}
          {step === 0 && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h2 className="text-base font-medium mb-3">Buscar paciente</h2>
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  width="16" height="16" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="text"
                  placeholder="Buscar por CURP, expediente o nombre..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm
                             focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Search results */}
              {buscandoPaciente && (
                <div className="mt-3 text-sm text-gray-500 animate-pulse">
                  Buscando...
                </div>
              )}
              {pacientesResult?.content && pacientesResult.content.length > 0 && !pacienteSeleccionado && (
                <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden">
                  {pacientesResult.content.map((pac) => (
                    <button
                      key={pac.id}
                      onClick={() => setPacienteSeleccionado(pac)}
                      className="w-full text-left px-4 py-3 border-b border-gray-100 last:border-b-0
                                 hover:bg-blue-50 transition-colors flex items-center gap-3"
                    >
                      <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center
                                      text-xs font-medium text-blue-600 shrink-0">
                        {pac.nombre[0]}{pac.apellidoPaterno[0]}
                      </div>
                      <div>
                        <div className="text-sm font-medium">
                          {pac.nombre} {pac.apellidoPaterno} {pac.apellidoMaterno}
                        </div>
                        <div className="text-xs text-gray-500">
                          {pac.numeroExpediente} · {pac.sexo} ·{" "}
                          {calcularEdad(pac.fechaNacimiento)} años · CURP: {pac.curp}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected patient card */}
              {pacienteSeleccionado && (
                <div className="mt-3 p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center
                                    text-sm font-medium text-blue-700">
                      {pacienteSeleccionado.nombre[0]}
                      {pacienteSeleccionado.apellidoPaterno[0]}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-blue-800">
                        {pacienteSeleccionado.nombre} {pacienteSeleccionado.apellidoPaterno}{" "}
                        {pacienteSeleccionado.apellidoMaterno}
                      </div>
                      <div className="text-xs text-blue-600">
                        {pacienteSeleccionado.numeroExpediente} ·{" "}
                        {pacienteSeleccionado.sexo} ·{" "}
                        {calcularEdad(pacienteSeleccionado.fechaNacimiento)} años
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setPacienteSeleccionado(null);
                      setBusqueda("");
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1"
                  >
                    Cambiar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step 1: Estudios */}
          {step === 1 && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h2 className="text-base font-medium mb-3">Catálogo de estudios</h2>

              {/* Area filters */}
              <div className="flex gap-2 mb-3 flex-wrap">
                <button
                  onClick={() => setAreaFiltro(null)}
                  className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${
                    !areaFiltro
                      ? "bg-blue-50 border-blue-200 text-blue-700"
                      : "border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  Todos
                </button>
                {areas.map((area) => (
                  <button
                    key={area}
                    onClick={() => setAreaFiltro(area === areaFiltro ? null : area)}
                    className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${
                      area === areaFiltro
                        ? "bg-blue-50 border-blue-200 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {AREA_LABELS[area] ?? area}
                  </button>
                ))}
              </div>

              {/* Study list */}
              {cargandoEstudios ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="max-h-[400px] overflow-y-auto border border-gray-100 rounded-lg">
                  {estudiosFiltrados.map((estudio) => {
                    const isSelected = estudiosSeleccionados.some(
                      (e) => e.id === estudio.id
                    );
                    return (
                      <button
                        key={estudio.id}
                        onClick={() => toggleEstudio(estudio)}
                        className={`w-full text-left flex items-center justify-between px-3 py-2.5 
                                    border-b border-gray-100 last:border-b-0 transition-colors text-sm ${
                          isSelected
                            ? "bg-blue-50"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={isSelected ? "font-medium text-blue-700" : ""}>
                            {estudio.nombre}
                          </span>
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                            {AREA_LABELS[estudio.area] ?? estudio.area}
                          </span>
                          {estudio.requiereAyuno && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600">
                              Ayuno
                            </span>
                          )}
                          {estudio.esPerfil && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-600">
                              Perfil
                            </span>
                          )}
                        </div>
                        <span className={`shrink-0 tabular-nums ${isSelected ? "font-medium" : ""}`}>
                          ${estudio.precio.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Datos clínicos */}
          {step === 2 && (
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
              <h2 className="text-base font-medium mb-1">Datos clínicos</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Médico solicitante
                  </label>
                  <input
                    type="text"
                    placeholder="Dr. nombre..."
                    value={medicoSolicitante}
                    onChange={(e) => setMedicoSolicitante(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm
                               focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Diagnóstico presuntivo
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional..."
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm
                               focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Observaciones (alergias, medicamentos)
                </label>
                <textarea
                  placeholder="Información relevante para el laboratorio..."
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-y
                             focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* Step 3: Confirmación */}
          {step === 3 && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h2 className="text-base font-medium mb-3">Confirmar orden</h2>
              <div className="space-y-3 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="font-medium mb-1">Paciente</div>
                  <div className="text-gray-600">
                    {pacienteSeleccionado?.nombre} {pacienteSeleccionado?.apellidoPaterno}{" "}
                    ({pacienteSeleccionado?.numeroExpediente})
                  </div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="font-medium mb-1">
                    {estudiosSeleccionados.length} estudio
                    {estudiosSeleccionados.length !== 1 ? "s" : ""}
                  </div>
                  {estudiosSeleccionados.map((e) => (
                    <div key={e.id} className="text-gray-600">
                      {e.nombre} — ${e.precio.toFixed(2)}
                    </div>
                  ))}
                </div>
                {medicoSolicitante && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="font-medium">Médico: {medicoSolicitante}</div>
                    {diagnostico && (
                      <div className="text-gray-600">Dx: {diagnostico}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Order summary */}
        <div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 sticky top-4">
            <h3 className="text-sm font-medium mb-3 pb-2 border-b border-gray-200">
              Resumen de orden
            </h3>

            {estudiosSeleccionados.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">
                Selecciona estudios del catálogo
              </p>
            ) : (
              <div className="space-y-2 mb-3">
                {estudiosSeleccionados.map((estudio) => (
                  <div
                    key={estudio.id}
                    className="flex items-center justify-between p-2 bg-blue-50 rounded-md text-sm"
                  >
                    <div>
                      <div className="font-medium text-blue-800 text-xs">
                        {estudio.nombreCorto || estudio.clave}
                      </div>
                      <div className="text-[11px] text-blue-600">
                        {estudio.tiempoEntregaHrs}h
                        {estudio.requiereAyuno && " · Ayuno"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs">${estudio.precio.toFixed(2)}</span>
                      <button
                        onClick={() => toggleEstudio(estudio)}
                        className="text-blue-400 hover:text-red-500 text-base px-1"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Totals */}
            <div className="border-t border-gray-200 pt-2 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-gray-500">
                <span>Descuento</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={descuentoPct}
                    onChange={(e) =>
                      setDescuentoPct(Math.min(100, Math.max(0, Number(e.target.value))))
                    }
                    className="w-12 text-center text-xs py-0.5 border border-gray-300 rounded"
                  />
                  <span className="text-xs">%</span>
                </div>
              </div>
              <div className="flex justify-between font-medium text-lg pt-2 border-t border-gray-200">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Warnings */}
            {requiereAyuno && (
              <div className="mt-3 p-2 bg-amber-50 rounded-md text-xs text-amber-700 flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                Estudios requieren ayuno
              </div>
            )}

            {/* Navigation buttons */}
            <div className="mt-4 space-y-2">
              {step < 3 ? (
                <button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!canAdvance()}
                  className="w-full py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg
                             hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={crearOrden.isPending}
                  className="w-full py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg
                             hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                >
                  {crearOrden.isPending && (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  )}
                  Generar orden
                </button>
              )}
              {step > 0 && (
                <button
                  onClick={() => setStep((s) => s - 1)}
                  className="w-full py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Anterior
                </button>
              )}
            </div>

            {tiempoEntregaMax > 0 && (
              <div className="text-center text-xs text-gray-400 mt-2">
                Entrega estimada: {tiempoEntregaMax} horas
              </div>
            )}

            {/* Mutation error */}
            {crearOrden.isError && (
              <div className="mt-3 p-2 bg-red-50 rounded-md text-xs text-red-600">
                Error al crear la orden:{" "}
                {(crearOrden.error as any)?.response?.data?.message ??
                  "Intenta de nuevo."}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

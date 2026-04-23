import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/api/api-client";
import { FlaskConical, ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";

interface VerificacionResponse {
  documentoValido: boolean;
  folio: string;
  pacienteIniciales: string | null;
  sucursal: string | null;
  status: string | null;
  fechaValidacion: string | null;
  mensaje: string;
}

export default function VerificacionPage() {
  const { folio } = useParams<{ folio: string }>();

  const { data, isLoading, isError } = useQuery<VerificacionResponse>({
    queryKey: ["verificar", folio],
    queryFn: async () => {
      const { data } = await apiClient.get(`/public/verificar/${folio}`);
      return data;
    },
    enabled: !!folio,
    staleTime: Infinity, // Resultado no cambia
  });

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 bg-brand-600 rounded-lg flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-lg text-brand-800">
            Laboratorio Clínico LIS
          </span>
        </div>

        {isLoading && (
          <div className="card p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600 mx-auto mb-3" />
            <p className="text-sm text-gray-500">Verificando documento...</p>
          </div>
        )}

        {isError && (
          <div className="card p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-red-500 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-red-800 mb-2">
              Error de verificación
            </h2>
            <p className="text-sm text-gray-500">
              No se pudo conectar con el servidor de verificación.
              Intenta de nuevo más tarde.
            </p>
          </div>
        )}

        {data && data.documentoValido && (
          <div className="card p-8 text-center border-2 border-green-200">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-lg font-semibold text-green-800 mb-1">
              Documento válido
            </h2>
            <p className="text-sm text-gray-600 mb-6">{data.mensaje}</p>

            <div className="bg-gray-50 rounded-lg p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Folio</span>
                <span className="font-medium">{data.folio}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Paciente</span>
                <span className="font-medium">{data.pacienteIniciales}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sucursal</span>
                <span className="font-medium">{data.sucursal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Validado</span>
                <span className="font-medium">
                  {data.fechaValidacion
                    ? new Date(data.fechaValidacion).toLocaleDateString("es-MX", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Estado</span>
                <span className="badge badge-success">{data.status}</span>
              </div>
            </div>
          </div>
        )}

        {data && !data.documentoValido && (
          <div className="card p-8 text-center border-2 border-red-200">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-lg font-semibold text-red-800 mb-1">
              Documento no verificado
            </h2>
            <p className="text-sm text-gray-600 mb-4">{data.mensaje}</p>
            <p className="text-xs text-gray-400">
              Folio consultado: {data.folio}
            </p>
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-6">
          Sistema de verificación de documentos — Laboratorio Clínico LIS
        </p>
      </div>
    </div>
  );
}

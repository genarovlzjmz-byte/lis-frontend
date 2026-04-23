import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import apiClient from "@/api/api-client";
import { Loader2, Shield, ShieldCheck, ShieldOff, X, Smartphone } from "lucide-react";
import toast from "react-hot-toast";

interface OtpSetupResponse {
  secret: string;
  qrCodeBase64: string;
  otpAuthUri: string;
}

export default function OtpSetupModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"intro" | "scan" | "verify" | "done">("intro");
  const [setupData, setSetupData] = useState<OtpSetupResponse | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Generate QR
  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post("/auth/otp/setup");
      return data as OtpSetupResponse;
    },
    onSuccess: (data) => {
      setSetupData(data);
      setStep("scan");
    },
    onError: () => toast.error("Error al generar el código QR"),
  });

  // Verify code
  const verifyMutation = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post("/auth/otp/verify", {
        secret: setupData?.secret,
        code,
      });
      return data as { success: boolean; message: string };
    },
    onSuccess: (data) => {
      if (data.success) {
        setStep("done");
        toast.success("Verificación en dos pasos activada");
      } else {
        setError(data.message);
        setCode("");
      }
    },
    onError: () => setError("Error al verificar. Intenta de nuevo."),
  });

  // Disable OTP
  const disableMutation = useMutation({
    mutationFn: async () => {
      await apiClient.delete("/auth/otp");
    },
    onSuccess: () => {
      toast.success("Verificación en dos pasos desactivada");
      onClose();
    },
    onError: () => toast.error("Error al desactivar"),
  });

  const handleClose = () => {
    setStep("intro");
    setSetupData(null);
    setCode("");
    setError(null);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-semibold">Verificación en dos pasos</h2>
          </div>
          <button onClick={handleClose} className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4">
          {/* STEP: Intro */}
          {step === "intro" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Smartphone className="w-8 h-8 text-brand-600" />
              </div>
              <h3 className="text-lg font-medium mb-2">Protege tu cuenta</h3>
              <p className="text-sm text-gray-500 mb-6">
                La verificación en dos pasos agrega una capa extra de seguridad.
                Cada vez que inicies sesión, necesitarás un código de 6 dígitos
                de Google Authenticator además de tu contraseña.
              </p>
              <div className="space-y-2">
                <button
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="btn-primary w-full"
                >
                  {generateMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  Activar verificación en dos pasos
                </button>
                <button
                  onClick={() => {
                    if (confirm("¿Seguro que quieres desactivar la verificación en dos pasos?")) {
                      disableMutation.mutate();
                    }
                  }}
                  disabled={disableMutation.isPending}
                  className="w-full text-sm text-gray-400 hover:text-red-500 py-2"
                >
                  {disableMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin inline mr-1" />
                  ) : (
                    <ShieldOff className="w-3.5 h-3.5 inline mr-1" />
                  )}
                  Desactivar (si ya está activa)
                </button>
              </div>
            </div>
          )}

          {/* STEP: Scan QR */}
          {step === "scan" && setupData && (
            <div className="text-center">
              <h3 className="text-base font-medium mb-2">Escanea el código QR</h3>
              <p className="text-sm text-gray-500 mb-4">
                Abre Google Authenticator en tu celular, toca el botón + y escanea este código:
              </p>

              {/* QR Code */}
              <div className="flex justify-center mb-4">
                <img
                  src={setupData.qrCodeBase64}
                  alt="QR code para Google Authenticator"
                  className="w-56 h-56 border border-gray-200 rounded-lg p-2"
                />
              </div>

              {/* Manual entry fallback */}
              <details className="text-left mb-4">
                <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
                  No puedes escanear? Ingresa el código manual
                </summary>
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Clave secreta:</p>
                  <code className="text-xs font-mono text-gray-700 break-all select-all">
                    {setupData.secret}
                  </code>
                </div>
              </details>

              <button
                onClick={() => setStep("verify")}
                className="btn-primary w-full"
              >
                Ya escaneé el código
              </button>
            </div>
          )}

          {/* STEP: Verify code */}
          {step === "verify" && (
            <div className="text-center">
              <h3 className="text-base font-medium mb-2">Ingresa el código de verificación</h3>
              <p className="text-sm text-gray-500 mb-4">
                Escribe el código de 6 dígitos que muestra Google Authenticator:
              </p>

              {error && (
                <div className="p-2 mb-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  {error}
                </div>
              )}

              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ""));
                  setError(null);
                }}
                placeholder="000000"
                autoFocus
                className="input text-center text-3xl tracking-[0.6em] font-mono mb-4"
              />

              <div className="space-y-2">
                <button
                  onClick={() => verifyMutation.mutate()}
                  disabled={code.length !== 6 || verifyMutation.isPending}
                  className="btn-primary w-full"
                >
                  {verifyMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Verificar y activar"
                  )}
                </button>
                <button
                  onClick={() => { setStep("scan"); setCode(""); setError(null); }}
                  className="w-full text-sm text-gray-500 hover:text-gray-700 py-1"
                >
                  Volver a ver el QR
                </button>
              </div>
            </div>
          )}

          {/* STEP: Done */}
          {step === "done" && (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-medium text-green-800 mb-2">MFA activado</h3>
              <p className="text-sm text-gray-500 mb-6">
                Tu cuenta ahora está protegida con verificación en dos pasos.
                Cada vez que inicies sesión se te pedirá el código de Google Authenticator.
              </p>
              <button onClick={handleClose} className="btn-primary w-full">
                Entendido
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import {
  quimiosLoginStep1,
  quimiosVerifyMfa,
  type LoginStep1Response,
} from "@/auth/auth-service";
import { FlaskConical, Loader2, Eye, EyeOff, AlertCircle, Mail, ArrowLeft } from "lucide-react";

type Step = "credentials" | "verify-code";

export default function LoginPage() {
  const { login, isAuthenticated, isPaciente, isStaff } = useAuth();
  const navigate = useNavigate();

  // Form state
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Flow state
  const [step, setStep] = useState<Step>("credentials");
  const [step1Data, setStep1Data] = useState<LoginStep1Response | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      if (isStaff) navigate("/staff", { replace: true });
      else if (isPaciente) navigate("/paciente", { replace: true });
      else navigate("/", { replace: true });
    }
  }, [isAuthenticated, isStaff, isPaciente, navigate]);

  const redirectByRole = (loggedUser: any) => {
    const roles = loggedUser.roles ?? [];
    if (roles.some((r: string) => ["RECEPCION", "TECNICO", "QUIMICO", "ADMIN"].includes(r))) {
      navigate("/staff", { replace: true });
    } else {
      navigate("/paciente", { replace: true });
    }
  };

  // ---- STEP 1: Login con credenciales → envía código MFA ----
  const handleStep1 = async () => {
    setError(null);
    if (!usuario.trim() || !password.trim()) {
      setError("Ingresa tu usuario y contraseña");
      return;
    }

    setLoading(true);
    try {
      const result = await quimiosLoginStep1(usuario.trim(), password);
      setStep1Data(result);
      setStep("verify-code");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---- STEP 2: Verificar MFA → obtener datos de usuario → login ----
  const handleStep2 = async () => {
    setError(null);
    if (!code.trim() || code.trim().length !== 6) {
      setError("Ingresa el código de 6 dígitos");
      return;
    }

    setLoading(true);
    try {
      // 1. Verificar MFA → obtener token de Quimios (via findIdUsuario)
      const quimiosToken = await quimiosVerifyMfa(
        step1Data!.usuario,
        step1Data!.idUsuario,
        code.trim(),
      );

      // 2. Usar el token de Quimios para obtener JWT de Keycloak
      const loggedUser = await login(step1Data!.usuario, quimiosToken);

      // 3. Redirect por rol
      redirectByRole(loggedUser);
    } catch (err: any) {
      setError(err.message);
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "credentials") handleStep1();
    else handleStep2();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-brand-700 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg">Laboratorio Clínico LIS</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Sistema de gestión<br />de estudios clínicos
          </h1>
          <p className="text-brand-200 text-lg max-w-md">
            Consulta resultados, gestiona órdenes y administra tu laboratorio
            desde una sola plataforma.
          </p>
        </div>
        <div className="text-brand-300 text-sm">
          Av. Reforma 123, Col. Centro, CDMX<br />
          COFEPRIS: 19-TR-09-015-0001
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="w-10 h-10 bg-brand-600 rounded-lg flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-lg text-brand-800">LIS</span>
          </div>

          {/* ---- STEP 1: Credentials ---- */}
          {step === "credentials" && (
            <>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Iniciar sesión</h2>
              <p className="text-sm text-gray-500 mb-8">
                Ingresa tus credenciales para acceder al sistema
              </p>
            </>
          )}

          {/* ---- STEP 2: Verify code ---- */}
          {step === "verify-code" && (
            <>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Verificación de seguridad</h2>
              <p className="text-sm text-gray-500 mb-4">
                {step1Data?.mensaje}
              </p>
              <div className="flex items-center gap-2 p-3 mb-6 bg-blue-50 border border-blue-200 rounded-lg">
                <Mail className="w-4 h-4 text-blue-500 shrink-0" />
                <p className="text-sm text-blue-700">
                  Revisa tu bandeja de entrada. El código expira en 5 minutos.
                </p>
              </div>
            </>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 mb-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* STEP 1 fields */}
            {step === "credentials" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Usuario</label>
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder="usuario"
                    autoComplete="username"
                    autoFocus
                    disabled={loading}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Tu contraseña"
                      autoComplete="current-password"
                      disabled={loading}
                      className="input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* STEP 2 fields */}
            {step === "verify-code" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Código de verificación
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  autoFocus
                  disabled={loading}
                  className="input text-center text-2xl tracking-[0.5em] font-mono"
                />
              </div>
            )}

            {/* Submit */}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {step === "credentials" ? "Verificando..." : "Validando código..."}
                </>
              ) : (
                step === "credentials" ? "Iniciar sesión" : "Verificar código"
              )}
            </button>

            {/* Step 2 actions */}
            {step === "verify-code" && (
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { setStep("credentials"); setCode(""); setError(null); }}
                  className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver
                </button>
              </div>
            )}
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">Laboratorio Clínico LIS v1.0</p>
        </div>
      </div>
    </div>
  );
}

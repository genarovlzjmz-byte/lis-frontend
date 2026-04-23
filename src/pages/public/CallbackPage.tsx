import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/useAuth";
import { Loader2 } from "lucide-react";

export default function CallbackPage() {
  const { isAuthenticated, isPaciente, isStaff } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return;
    if (isStaff) {
      navigate("/staff", { replace: true });
    } else if (isPaciente) {
      navigate("/paciente", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, isPaciente, isStaff, navigate]);

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600 mx-auto mb-3" />
        <p className="text-sm text-gray-500">Iniciando sesión...</p>
      </div>
    </div>
  );
}

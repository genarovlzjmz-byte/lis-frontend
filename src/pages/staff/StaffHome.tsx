import { useAuth } from "@/auth/AuthProvider";
import { useNavigate } from "react-router-dom";
import {
  UserPlus,
  ListChecks,
  ShieldCheck,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import type { LisRole } from "@/types";

interface QuickAction {
  label: string;
  description: string;
  icon: React.ElementType;
  to: string;
  roles: LisRole[];
  color: string;
}

const ACTIONS: QuickAction[] = [
  {
    label: "Nueva orden",
    description: "Registrar paciente y crear orden de estudio",
    icon: UserPlus,
    to: "/staff/recepcion",
    roles: ["RECEPCION"],
    color: "bg-blue-50 text-blue-600",
  },
  {
    label: "Worklist",
    description: "Ver órdenes pendientes de captura",
    icon: ListChecks,
    to: "/staff/worklist",
    roles: ["TECNICO", "QUIMICO"],
    color: "bg-amber-50 text-amber-600",
  },
  {
    label: "Validar resultados",
    description: "Revisar y validar resultados capturados",
    icon: ShieldCheck,
    to: "/staff/validacion",
    roles: ["QUIMICO"],
    color: "bg-green-50 text-green-600",
  },
  {
    label: "Dashboard",
    description: "Métricas y control de la sucursal",
    icon: BarChart3,
    to: "/staff/admin",
    roles: ["ADMIN"],
    color: "bg-purple-50 text-purple-600",
  },
];

export default function StaffHome() {
  const { user, hasAnyRole } = useAuth();
  const navigate = useNavigate();

  const available = ACTIONS.filter((a) => hasAnyRole(...a.roles));

  return (
    <div>
      <h1 className="text-xl font-semibold mb-1">
        Bienvenido, {user?.name?.split(" ")[0]}
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        Accesos rápidos según tu rol.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {available.map((action) => (
          <button
            key={action.to}
            onClick={() => navigate(action.to)}
            className="card p-5 text-left hover:border-brand-300 transition-colors group"
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${action.color}`}
              >
                <action.icon className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="font-medium flex items-center gap-2">
                  {action.label}
                  <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-brand-500 transition-colors" />
                </div>
                <div className="text-sm text-gray-500 mt-0.5">
                  {action.description}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

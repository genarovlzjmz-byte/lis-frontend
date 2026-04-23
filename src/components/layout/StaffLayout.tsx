import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import clsx from "clsx";
import OtpSetupModal from "@/components/ui/OtpSetupModal";
import {
  LayoutDashboard,
  UserPlus,
  ListChecks,
  FlaskConical,
  ShieldCheck,
  BarChart3,
  Settings,
  Users,
  LogOut,
  User,
} from "lucide-react";
import type { LisRole } from "@/types";

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  roles: LisRole[];
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: "/staff",
    icon: LayoutDashboard,
    label: "Inicio",
    roles: ["RECEPCION", "TECNICO", "QUIMICO", "ADMIN"],
    end: true,
  },
  {
    to: "/staff/recepcion",
    icon: UserPlus,
    label: "Recepción",
    roles: ["RECEPCION"],
  },
  {
    to: "/staff/worklist",
    icon: ListChecks,
    label: "Worklist",
    roles: ["TECNICO", "QUIMICO"],
  },
  {
    to: "/staff/validacion",
    icon: ShieldCheck,
    label: "Validación",
    roles: ["QUIMICO"],
  },
  {
    to: "/staff/admin",
    icon: BarChart3,
    label: "Dashboard",
    roles: ["ADMIN"],
  },
  {
    to: "/staff/catalogos",
    icon: Settings,
    label: "Catálogos",
    roles: ["ADMIN", "QUIMICO"],
  },
  {
    to: "/staff/usuarios",
    icon: Users,
    label: "Usuarios",
    roles: ["ADMIN"],
  },
];

export default function StaffLayout() {
  const { user, logout, hasAnyRole } = useAuth();
  const [showOtpModal, setShowOtpModal] = useState(false);

  // Filter nav items by current user roles
  const visibleItems = NAV_ITEMS.filter((item) =>
    hasAnyRole(...item.roles)
  );

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-60 bg-gray-900 text-gray-300 flex flex-col shrink-0">
        {/* Logo */}
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-gray-800">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
            <FlaskConical className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">LIS</div>
            <div className="text-[11px] text-gray-500 -mt-0.5">Intranet</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {visibleItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-brand-600/20 text-brand-200 font-medium"
                    : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
                )
              }
            >
              <Icon className="w-[18px] h-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-3 px-3 py-2">
            <div
              className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center
                          text-xs font-medium text-gray-300"
            >
              {user?.name
                ?.split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase() ?? <User className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-200 truncate">
                {user?.name}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {user?.roles.join(", ")}
              </div>
            </div>
            <button
              onClick={() => setShowOtpModal(true)}
              className="p-1.5 text-gray-500 hover:text-brand-400 rounded transition-colors"
              title="Configurar MFA"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <button
              onClick={() => logout()}
              className="p-1.5 text-gray-500 hover:text-red-400 rounded transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <OtpSetupModal open={showOtpModal} onClose={() => setShowOtpModal(false)} />

      {/* Main */}
      <main className="flex-1 overflow-y-auto bg-gray-50">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <div className="text-sm text-gray-500">
            Sucursal: <span className="font-medium text-gray-700">Laboratorio Central</span>
          </div>
          <div className="text-xs text-gray-400">
            {new Date().toLocaleDateString("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </header>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

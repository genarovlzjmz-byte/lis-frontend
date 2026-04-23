import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import {
  LayoutDashboard,
  ClipboardList,
  LogOut,
  User,
  FlaskConical,
} from "lucide-react";
import clsx from "clsx";

const NAV_ITEMS = [
  { to: "/paciente", icon: LayoutDashboard, label: "Inicio", end: true },
  { to: "/paciente/historial", icon: ClipboardList, label: "Mis estudios" },
] as const;

export default function PacienteLayout() {
  const { user, logout, isStaff } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col shrink-0">
        {/* Logo */}
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-gray-200">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <FlaskConical className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-brand-800">LIS</div>
            <div className="text-[11px] text-gray-400 -mt-0.5">
              Portal paciente
            </div>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label, ...rest }) => (
            <NavLink
              key={to}
              to={to}
              end={"end" in rest}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700 font-medium"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                )
              }
            >
              <Icon className="w-[18px] h-[18px]" />
              {label}
            </NavLink>
          ))}

          {/* Link to staff portal if user has staff roles */}
          {isStaff && (
            <button
              onClick={() => navigate("/staff")}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm
                         text-gray-400 hover:bg-gray-50 hover:text-gray-600 w-full mt-4"
            >
              <LayoutDashboard className="w-[18px] h-[18px]" />
              Ir al portal staff
            </button>
          )}
        </nav>

        {/* User footer */}
        <div className="p-3 border-t border-gray-200">
          <div className="flex items-center gap-3 px-3 py-2">
            <div
              className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center
                            text-xs font-medium text-brand-700"
            >
              {user?.name
                ?.split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase() ?? <User className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user?.name}</div>
              <div className="text-xs text-gray-400 truncate">{user?.email}</div>
            </div>
            <button
              onClick={() => logout()}
              className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-gray-50">
        <Outlet />
      </main>
    </div>
  );
}

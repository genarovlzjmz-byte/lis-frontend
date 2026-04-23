import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/api/api-client";
import { useAuth } from "@/auth/AuthProvider";
import { Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react";
import clsx from "clsx";
import type { DashboardAdminDto, OrdenResumenDto } from "@/types";

// ---- Types for additional dashboard endpoints ----
interface HourlyData {
  hour: number;
  recibidas: number;
  validadas: number;
}

interface AreaDistribution {
  area: string;
  count: number;
}

interface TatByArea {
  area: string;
  avgHrs: number;
  metaHrs: number;
}

interface RevenueDay {
  date: string;
  total: number;
}

interface DashboardFull {
  kpis: DashboardAdminDto;
  hourly: HourlyData[];
  areaDistribution: AreaDistribution[];
  tatByArea: TatByArea[];
  revenueWeek: RevenueDay[];
  recentValidated: OrdenResumenDto[];
  deltaOrdenesVsAyer: number;
  deltaIngresosVsAyer: number;
}

// ---- Chart colors ----
const AREA_COLORS: Record<string, string> = {
  HEMATOLOGIA: "#378ADD",
  QUIMICA_CLINICA: "#1D9E75",
  INMUNOLOGIA: "#7F77DD",
  HORMONAS: "#EF9F27",
  URINALISIS: "#D85A30",
  MICROBIOLOGIA: "#D4537E",
  COAGULACION: "#5DCAA5",
  SEROLOGIA: "#E24B4A",
  MARCADORES_TUMORALES: "#888780",
};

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

// ---- KPI delta indicator ----
function DeltaIndicator({
  value,
  suffix = "vs ayer",
  invertColors = false,
}: {
  value: number;
  suffix?: string;
  invertColors?: boolean;
}) {
  const isPositive = value > 0;
  const isGood = invertColors ? !isPositive : isPositive;
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;

  return (
    <div
      className={clsx(
        "flex items-center gap-1 text-xs mt-1",
        isGood ? "text-green-600" : value === 0 ? "text-gray-400" : "text-red-600"
      )}
    >
      <Icon className="w-3 h-3" />
      {value > 0 ? "+" : ""}
      {value}% {suffix}
    </div>
  );
}

// ---- Chart component (rendered after mount via useEffect) ----
function useChartJs() {
  // Chart.js loaded via CDN in index.html or dynamically
  return (window as any).Chart;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const sucursalId = user?.sucursalId ?? "";

  const { data, isLoading, isError } = useQuery<DashboardFull>({
    queryKey: ["admin", "dashboard", sucursalId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/admin/dashboard/${sucursalId}/full`);
      return data;
    },
    enabled: !!sucursalId,
    refetchInterval: 60_000, // Refresh every minute
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="card p-8 text-center text-red-600">
        Error al cargar el dashboard. Verifica tu conexión.
      </div>
    );
  }

  const { kpis } = data;
  const formatMoney = (n: number) =>
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n);

  return (
    <div>
      {/* Header */}
      <div className="flex items-end justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold">Dashboard de control</h1>
          <p className="text-sm text-gray-500">
            {new Date().toLocaleDateString("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="flex gap-1.5">
          {["Hoy", "7 días", "30 días"].map((label, i) => (
            <button
              key={label}
              className={clsx(
                "text-xs px-3 py-1.5 rounded-md border transition-colors",
                i === 0
                  ? "bg-blue-50 border-blue-200 text-blue-700 font-medium"
                  : "border-gray-300 text-gray-500 hover:bg-gray-50"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="card p-4">
          <div className="text-xs text-gray-500 mb-1">Órdenes hoy</div>
          <div className="text-2xl font-medium text-blue-600 tabular-nums">
            {kpis.ordenesHoy}
          </div>
          <DeltaIndicator value={data.deltaOrdenesVsAyer} />
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-500 mb-1">Ingresos del día</div>
          <div className="text-2xl font-medium tabular-nums">
            {formatMoney(kpis.ingresosHoy)}
          </div>
          <DeltaIndicator value={data.deltaIngresosVsAyer} />
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-500 mb-1">TAT promedio</div>
          <div className="text-2xl font-medium tabular-nums">
            {kpis.tiempoPromedioHrs.toFixed(1)}h
          </div>
          <DeltaIndicator value={5} suffix="vs meta" invertColors />
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-500 mb-1">Pendientes ahora</div>
          <div className="text-2xl font-medium text-amber-600 tabular-nums">
            {kpis.ordenesPendientes}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {kpis.ordenesValidadas} validadas hoy
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-3 mb-3">
        {/* Orders per hour */}
        <div className="card p-4">
          <div className="text-sm font-medium mb-3">Órdenes por hora</div>
          <HourlyChart data={data.hourly} />
        </div>

        {/* Area distribution */}
        <div className="card p-4">
          <div className="text-sm font-medium mb-3">Distribución por área</div>
          <AreaChart data={data.areaDistribution} />
        </div>
      </div>

      {/* Revenue + TAT */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-3 mb-3">
        <div className="card p-4">
          <div className="text-sm font-medium mb-3">Ingresos últimos 7 días</div>
          <RevenueChart data={data.revenueWeek} />
        </div>

        <div className="card p-4">
          <div className="text-sm font-medium mb-3">TAT por área (hoy)</div>
          <TatTable data={data.tatByArea} />
        </div>
      </div>

      {/* Recent validated */}
      <div className="card p-4">
        <div className="text-sm font-medium mb-3">
          Últimas órdenes validadas
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-medium text-gray-500">
                Folio
              </th>
              <th className="text-left py-2 text-xs font-medium text-gray-500">
                Paciente
              </th>
              <th className="text-left py-2 text-xs font-medium text-gray-500">
                Estudios
              </th>
              <th className="text-left py-2 text-xs font-medium text-gray-500">
                Hora
              </th>
              <th className="text-right py-2 text-xs font-medium text-gray-500">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {data.recentValidated.map((orden) => (
              <tr
                key={orden.id}
                className="border-b border-gray-100 last:border-b-0"
              >
                <td className="py-2 font-medium">{orden.folio}</td>
                <td className="py-2 text-gray-600">{orden.pacienteNombre}</td>
                <td className="py-2">
                  <span className="badge badge-neutral">
                    {orden.totalEstudios}
                  </span>
                </td>
                <td className="py-2 text-gray-500 tabular-nums text-xs">
                  {new Date(orden.createdAt).toLocaleTimeString("es-MX", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {formatMoney(orden.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================
// Chart sub-components (use Recharts — already in package.json)
// ============================================================

// NOTE: These use inline Recharts imports since it's available in
// the project. For the mockup widget above, we used Chart.js via CDN.

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart as RechartsAreaChart,
} from "recharts";

function HourlyChart({ data }: { data: HourlyData[] }) {
  const chartData = data.map((d) => ({
    hour: `${d.hour}:00`,
    Recibidas: d.recibidas,
    Validadas: d.validadas,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-tertiary)" vertical={false} />
        <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "#888" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#888" }} axisLine={false} tickLine={false} width={30} />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
        <Bar dataKey="Recibidas" fill="#378ADD" radius={[3, 3, 0, 0]} />
        <Bar dataKey="Validadas" fill="#1D9E75" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function AreaChart({ data }: { data: AreaDistribution[] }) {
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
        {data.map((d) => (
          <span key={d.area} className="flex items-center gap-1.5 text-xs text-gray-500">
            <span
              className="inline-block w-2.5 h-2.5 rounded-sm"
              style={{ background: AREA_COLORS[d.area] ?? "#888" }}
            />
            {AREA_LABELS[d.area] ?? d.area} {total > 0 ? Math.round((d.count / total) * 100) : 0}%
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="area"
            cx="50%"
            cy="50%"
            innerRadius="55%"
            outerRadius="85%"
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((d) => (
              <Cell key={d.area} fill={AREA_COLORS[d.area] ?? "#888"} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value} (${total > 0 ? Math.round((value / total) * 100) : 0}%)`,
              AREA_LABELS[name] ?? name,
            ]}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function RevenueChart({ data }: { data: RevenueDay[] }) {
  const chartData = data.map((d) => ({
    date: new Date(d.date).toLocaleDateString("es-MX", { day: "numeric", month: "short" }),
    Ingresos: d.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <RechartsAreaChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-tertiary)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#888" }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 11, fill: "#888" }}
          axisLine={false}
          tickLine={false}
          width={45}
          tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
        />
        <Tooltip
          formatter={(value: number) => [
            new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 0 }).format(value),
            "Ingresos",
          ]}
          contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
        />
        <Area
          type="monotone"
          dataKey="Ingresos"
          stroke="#378ADD"
          fill="rgba(55,138,221,0.08)"
          strokeWidth={2}
          dot={{ r: 3, fill: "#378ADD" }}
        />
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
}

function TatTable({ data }: { data: TatByArea[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-gray-200">
          <th className="text-left py-1.5 text-xs font-medium text-gray-500">Área</th>
          <th className="text-left py-1.5 text-xs font-medium text-gray-500">TAT prom.</th>
          <th className="text-left py-1.5 text-xs font-medium text-gray-500">Meta</th>
          <th className="py-1.5 w-20" />
        </tr>
      </thead>
      <tbody>
        {data.map((row) => {
          const pct = Math.min(100, Math.round((row.avgHrs / row.metaHrs) * 100));
          const over = row.avgHrs > row.metaHrs;
          return (
            <tr key={row.area} className="border-b border-gray-100 last:border-b-0">
              <td className={clsx("py-1.5", over && "text-red-600 font-medium")}>
                {AREA_LABELS[row.area] ?? row.area}
              </td>
              <td className={clsx("py-1.5 tabular-nums", over && "text-red-600 font-medium")}>
                {row.avgHrs.toFixed(1)}h
              </td>
              <td className="py-1.5 text-xs text-gray-400">{row.metaHrs}h</td>
              <td className="py-1.5">
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={clsx(
                      "h-full rounded-full transition-all",
                      over ? "bg-red-500" : pct > 85 ? "bg-amber-500" : "bg-green-500"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

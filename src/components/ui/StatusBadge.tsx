import clsx from "clsx";
import type { OrdenStatus } from "@/types";

const STATUS_MAP: Record<
  OrdenStatus,
  { label: string; className: string }
> = {
  REGISTRADA: { label: "Registrada", className: "badge-neutral" },
  PAGADA: { label: "Pagada", className: "badge-info" },
  MUESTRA_TOMADA: { label: "Muestra tomada", className: "badge-info" },
  EN_PROCESO: { label: "En proceso", className: "badge-warning" },
  PARCIAL: { label: "Parcial", className: "badge-warning" },
  COMPLETADA: { label: "Completada", className: "badge-info" },
  VALIDADA: { label: "Validada", className: "badge-success" },
  ENTREGADA: { label: "Entregada", className: "badge-success" },
};

interface Props {
  status: OrdenStatus;
  className?: string;
}

export function StatusBadge({ status, className }: Props) {
  const config = STATUS_MAP[status] ?? {
    label: status,
    className: "badge-neutral",
  };
  return (
    <span className={clsx("badge", config.className, className)}>
      {config.label}
    </span>
  );
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api-client";
import type {
  OrdenResumenDto,
  OrdenDetalleDto,
  PageResponse,
  CrearOrdenRequest,
} from "@/types";

// ---- Patient Portal ----

export function useOrdenesRecientes() {
  return useQuery<OrdenResumenDto[]>({
    queryKey: ["ordenes", "recientes"],
    queryFn: async () => {
      const { data } = await apiClient.get("/paciente/me/ordenes/recientes");
      return data;
    },
    staleTime: 30_000,
  });
}

export function useHistorialOrdenes(page = 0, size = 10) {
  return useQuery<PageResponse<OrdenResumenDto>>({
    queryKey: ["ordenes", "historial", page, size],
    queryFn: async () => {
      const { data } = await apiClient.get("/paciente/me/ordenes", {
        params: { page, size, sort: "createdAt,desc" },
      });
      return data;
    },
    staleTime: 30_000,
  });
}

export function useOrdenDetalle(ordenId: string | undefined) {
  return useQuery<OrdenDetalleDto>({
    queryKey: ["ordenes", ordenId],
    queryFn: async () => {
      const { data } = await apiClient.get(
        `/paciente/me/ordenes/${ordenId}`
      );
      return data;
    },
    enabled: !!ordenId,
    staleTime: 60_000,
  });
}

// ---- Staff: Recepción ----

export function useCrearOrden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (req: CrearOrdenRequest) => {
      const { data } = await apiClient.post("/recepcion/ordenes", req);
      return data as OrdenDetalleDto;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordenes"] });
    },
  });
}

// ---- Staff: Worklist ----

export function useWorklist(
  area: string,
  sucursalId: string,
  page = 0,
  size = 20
) {
  return useQuery<PageResponse<OrdenResumenDto>>({
    queryKey: ["worklist", area, sucursalId, page],
    queryFn: async () => {
      const { data } = await apiClient.get("/worklist", {
        params: { area, sucursalId, page, size },
      });
      return data;
    },
    enabled: !!area && !!sucursalId,
    refetchInterval: 15_000, // Auto-refresh worklist cada 15s
  });
}

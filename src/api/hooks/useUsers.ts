import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api-client";

export interface KeycloakUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  roles: string[];
}

export interface CreateUserRequest {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  temporary: boolean;
  roles: string[];
}

export function useSearchUsers(query: string, max = 20) {
  return useQuery<KeycloakUser[]>({
    queryKey: ["admin", "users", query],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin/users", {
        params: { query, max },
      });
      return data;
    },
    enabled: query.length >= 1,
    staleTime: 10_000,
  });
}

export function useAllUsers() {
  return useQuery<KeycloakUser[]>({
    queryKey: ["admin", "users", "all"],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin/users", {
        params: { query: "", max: 100 },
      });
      return data;
    },
    staleTime: 15_000,
  });
}

export function useUserDetail(userId: string | null) {
  return useQuery<KeycloakUser>({
    queryKey: ["admin", "users", userId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/admin/users/${userId}`);
      return data;
    },
    enabled: !!userId,
  });
}

export function useAvailableRoles() {
  return useQuery<string[]>({
    queryKey: ["admin", "roles"],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin/users/roles");
      return data;
    },
    staleTime: 300_000,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: CreateUserRequest) => {
      const { data } = await apiClient.post("/admin/users", req);
      return data as { id: string; message: string };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, ...body }: Partial<KeycloakUser> & { userId: string }) => {
      await apiClient.put(`/admin/users/${userId}`, body);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useDisableUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.put(`/admin/users/${userId}/disable`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiClient.delete(`/admin/users/${userId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({
      userId,
      newPassword,
      temporary,
    }: {
      userId: string;
      newPassword: string;
      temporary: boolean;
    }) => {
      await apiClient.put(`/admin/users/${userId}/reset-password`, {
        newPassword,
        temporary,
      });
    },
  });
}

export function useAssignRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, roles }: { userId: string; roles: string[] }) => {
      await apiClient.post(`/admin/users/${userId}/roles`, { roles });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useRemoveRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, roles }: { userId: string; roles: string[] }) => {
      await apiClient.delete(`/admin/users/${userId}/roles`, { data: { roles } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

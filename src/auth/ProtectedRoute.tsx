import { Navigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import type { LisRole } from "@/types";
import { Loader2 } from "lucide-react";

interface Props {
  children: React.ReactNode;
  roles?: LisRole[];
  fallback?: string;
}

export function ProtectedRoute({
  children,
  roles,
  fallback = "/",
}: Props) {
  const { isAuthenticated, isLoading, hasAnyRole } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0 && !hasAnyRole(...roles)) {
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}

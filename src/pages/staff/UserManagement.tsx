import { useState, useMemo } from "react";
import {
  useAllUsers,
  useSearchUsers,
  useCreateUser,
  useUpdateUser,
  useDisableUser,
  useDeleteUser,
  useResetPassword,
  useAssignRoles,
  useRemoveRoles,
  useAvailableRoles,
  type KeycloakUser,
  type CreateUserRequest,
} from "@/api/hooks/useUsers";
import {
  Loader2,
  Search,
  Plus,
  Pencil,
  KeyRound,
  UserX,
  Trash2,
  Shield,
  X,
  Check,
  AlertTriangle,
} from "lucide-react";
import clsx from "clsx";
import toast from "react-hot-toast";

// ---- Role color mapping ----
const ROLE_COLORS: Record<string, string> = {
  ADMIN: "bg-purple-50 text-purple-700 border-purple-200",
  QUIMICO: "bg-green-50 text-green-700 border-green-200",
  TECNICO: "bg-blue-50 text-blue-700 border-blue-200",
  RECEPCION: "bg-amber-50 text-amber-700 border-amber-200",
  PACIENTE: "bg-gray-50 text-gray-600 border-gray-200",
  SUPER_ADMIN: "bg-red-50 text-red-700 border-red-200",
  STAFF_BASICO: "bg-teal-50 text-teal-700 border-teal-200",
  STAFF_CLINICO: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

function RoleBadge({ role }: { role: string }) {
  const colors = ROLE_COLORS[role] ?? "bg-gray-50 text-gray-600 border-gray-200";
  return (
    <span className={`inline-block text-[11px] px-2 py-0.5 rounded-md border font-medium ${colors}`}>
      {role}
    </span>
  );
}

// ---- Modal wrapper ----
function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`bg-white rounded-xl w-full ${width} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function UserManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<KeycloakUser | null>(null);
  const [rolesUser, setRolesUser] = useState<KeycloakUser | null>(null);
  const [passwordUser, setPasswordUser] = useState<KeycloakUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<KeycloakUser | null>(null);

  const { data: allUsers, isLoading } = useAllUsers();
  const { data: searchResults } = useSearchUsers(searchQuery);
  const { data: availableRoles = [] } = useAvailableRoles();

  const displayUsers = searchQuery.length >= 1 ? searchResults : allUsers;

  // Filter out internal Keycloak service accounts
  const users = useMemo(
    () => (displayUsers ?? []).filter((u) => !u.username.startsWith("service-account-")),
    [displayUsers]
  );

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold">Gestión de usuarios</h1>
          <p className="text-sm text-gray-500">
            Administra usuarios, roles y contraseñas de Keycloak
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary text-sm">
          <Plus className="w-4 h-4" />
          Nuevo usuario
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por nombre, email o username..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Users table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : users.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 text-xs font-medium text-gray-500">Usuario</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-gray-500">Email</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-gray-500">Roles</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-gray-500">Estado</th>
                <th className="px-4 py-2.5 text-xs font-medium text-gray-500 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={clsx(
                          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium shrink-0",
                          user.enabled
                            ? "bg-brand-50 text-brand-700"
                            : "bg-gray-100 text-gray-400"
                        )}
                      >
                        {(user.firstName?.[0] ?? "").toUpperCase()}
                        {(user.lastName?.[0] ?? "").toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="text-xs text-gray-400">{user.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{user.email}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(user.roles ?? []).map((role) => (
                        <RoleBadge key={role} role={role} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        "badge",
                        user.enabled ? "badge-success" : "badge-danger"
                      )}
                    >
                      {user.enabled ? "Activo" : "Deshabilitado"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded hover:bg-blue-50"
                        title="Editar"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setRolesUser(user)}
                        className="p-1.5 text-gray-400 hover:text-purple-600 rounded hover:bg-purple-50"
                        title="Gestionar roles"
                      >
                        <Shield className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setPasswordUser(user)}
                        className="p-1.5 text-gray-400 hover:text-amber-600 rounded hover:bg-amber-50"
                        title="Resetear password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(user)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-16 text-gray-400 text-sm">
            No se encontraron usuarios.
          </div>
        )}
      </div>

      <div className="text-xs text-gray-400 mt-2">
        {users.length} usuario{users.length !== 1 ? "s" : ""}
      </div>

      {/* Modals */}
      <CreateUserModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        availableRoles={availableRoles}
      />
      <EditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
      />
      <RolesModal
        user={rolesUser}
        onClose={() => setRolesUser(null)}
        availableRoles={availableRoles}
      />
      <PasswordModal
        user={passwordUser}
        onClose={() => setPasswordUser(null)}
      />
      <DeleteConfirmModal
        user={confirmDelete}
        onClose={() => setConfirmDelete(null)}
      />
    </div>
  );
}

// ============================================================
// CREATE USER MODAL
// ============================================================

function CreateUserModal({
  open,
  onClose,
  availableRoles,
}: {
  open: boolean;
  onClose: () => void;
  availableRoles: string[];
}) {
  const [form, setForm] = useState<CreateUserRequest>({
    username: "",
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    temporary: false,
    roles: [],
  });

  const createUser = useCreateUser();

  const handleSubmit = () => {
    if (!form.username || !form.email || !form.password) {
      toast.error("Username, email y password son obligatorios");
      return;
    }
    createUser.mutate(form, {
      onSuccess: () => {
        toast.success(`Usuario ${form.username} creado`);
        setForm({ username: "", email: "", firstName: "", lastName: "", password: "", temporary: false, roles: [] });
        onClose();
      },
      onError: (err: any) => {
        toast.error(err?.response?.data?.message ?? "Error al crear usuario");
      },
    });
  };

  const toggleRole = (role: string) => {
    setForm((prev) => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter((r) => r !== role)
        : [...prev.roles, role],
    }));
  };

  return (
    <Modal open={open} onClose={onClose} title="Crear nuevo usuario">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nombre</label>
            <input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Apellido</label>
            <input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Username *</label>
          <input className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="ej: recepcion.nueva" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Email *</label>
          <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Contraseña *</label>
          <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={form.temporary} onChange={(e) => setForm({ ...form, temporary: e.target.checked })} className="rounded" />
          Forzar cambio de contraseña en primer login
        </label>
        <div>
          <label className="block text-xs text-gray-500 mb-2">Roles</label>
          <div className="flex flex-wrap gap-2">
            {availableRoles.map((role) => (
              <button
                key={role}
                onClick={() => toggleRole(role)}
                className={clsx(
                  "text-xs px-3 py-1.5 rounded-md border transition-colors",
                  form.roles.includes(role)
                    ? "bg-brand-50 border-brand-300 text-brand-700 font-medium"
                    : "border-gray-300 text-gray-500 hover:bg-gray-50"
                )}
              >
                {form.roles.includes(role) && <Check className="w-3 h-3 inline mr-1" />}
                {role}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-200">
        <button onClick={onClose} className="btn-secondary text-sm">Cancelar</button>
        <button onClick={handleSubmit} disabled={createUser.isPending} className="btn-primary text-sm">
          {createUser.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Crear usuario
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// EDIT USER MODAL
// ============================================================

function EditUserModal({ user, onClose }: { user: KeycloakUser | null; onClose: () => void }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
  const updateUser = useUpdateUser();

  // Sync form when user changes
  useState(() => {
    if (user) setForm({ firstName: user.firstName, lastName: user.lastName, email: user.email });
  });

  if (!user) return null;

  const handleSave = () => {
    updateUser.mutate(
      { userId: user.id, firstName: form.firstName, lastName: form.lastName, email: form.email, enabled: user.enabled, emailVerified: user.emailVerified },
      {
        onSuccess: () => { toast.success("Usuario actualizado"); onClose(); },
        onError: () => toast.error("Error al actualizar"),
      }
    );
  };

  return (
    <Modal open={!!user} onClose={onClose} title={`Editar: ${user.username}`}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nombre</label>
            <input className="input" defaultValue={user.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Apellido</label>
            <input className="input" defaultValue={user.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Email</label>
          <input className="input" type="email" defaultValue={user.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-200">
        <button onClick={onClose} className="btn-secondary text-sm">Cancelar</button>
        <button onClick={handleSave} disabled={updateUser.isPending} className="btn-primary text-sm">
          {updateUser.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// ROLES MODAL
// ============================================================

function RolesModal({
  user,
  onClose,
  availableRoles,
}: {
  user: KeycloakUser | null;
  onClose: () => void;
  availableRoles: string[];
}) {
  const assignRoles = useAssignRoles();
  const removeRoles = useRemoveRoles();

  if (!user) return null;

  const userRoles = user.roles ?? [];

  const handleToggle = (role: string) => {
    if (userRoles.includes(role)) {
      removeRoles.mutate(
        { userId: user.id, roles: [role] },
        { onSuccess: () => toast.success(`Rol ${role} removido`), onError: () => toast.error("Error") }
      );
    } else {
      assignRoles.mutate(
        { userId: user.id, roles: [role] },
        { onSuccess: () => toast.success(`Rol ${role} asignado`), onError: () => toast.error("Error") }
      );
    }
  };

  const isPending = assignRoles.isPending || removeRoles.isPending;

  return (
    <Modal open={!!user} onClose={onClose} title={`Roles: ${user.firstName} ${user.lastName}`}>
      <p className="text-sm text-gray-500 mb-4">
        Click en un rol para asignarlo o removerlo. Los cambios se aplican inmediatamente.
      </p>
      <div className="space-y-2">
        {availableRoles.map((role) => {
          const hasRole = userRoles.includes(role);
          return (
            <button
              key={role}
              onClick={() => handleToggle(role)}
              disabled={isPending}
              className={clsx(
                "w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-colors text-sm",
                hasRole
                  ? "bg-brand-50 border-brand-200 text-brand-700"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={clsx(
                    "w-5 h-5 rounded border-2 flex items-center justify-center",
                    hasRole ? "bg-brand-600 border-brand-600" : "border-gray-300"
                  )}
                >
                  {hasRole && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className={hasRole ? "font-medium" : ""}>{role}</span>
              </div>
              <RoleBadge role={role} />
            </button>
          );
        })}
      </div>
      <div className="flex justify-end mt-5 pt-4 border-t border-gray-200">
        <button onClick={onClose} className="btn-secondary text-sm">Cerrar</button>
      </div>
    </Modal>
  );
}

// ============================================================
// PASSWORD RESET MODAL
// ============================================================

function PasswordModal({ user, onClose }: { user: KeycloakUser | null; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [temporary, setTemporary] = useState(true);
  const resetPassword = useResetPassword();

  if (!user) return null;

  const handleReset = () => {
    if (password.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    resetPassword.mutate(
      { userId: user.id, newPassword: password, temporary },
      {
        onSuccess: () => {
          toast.success("Contraseña actualizada");
          setPassword("");
          onClose();
        },
        onError: () => toast.error("Error al resetear contraseña"),
      }
    );
  };

  return (
    <Modal open={!!user} onClose={onClose} title={`Resetear contraseña: ${user.username}`}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Nueva contraseña</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={temporary}
            onChange={(e) => setTemporary(e.target.checked)}
            className="rounded"
          />
          Forzar cambio en el siguiente login
        </label>
      </div>
      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-200">
        <button onClick={onClose} className="btn-secondary text-sm">Cancelar</button>
        <button onClick={handleReset} disabled={resetPassword.isPending} className="btn-primary text-sm">
          {resetPassword.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Resetear
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// DELETE CONFIRM MODAL
// ============================================================

function DeleteConfirmModal({ user, onClose }: { user: KeycloakUser | null; onClose: () => void }) {
  const disableUser = useDisableUser();
  const deleteUser = useDeleteUser();

  if (!user) return null;

  const handleDisable = () => {
    disableUser.mutate(user.id, {
      onSuccess: () => { toast.success("Usuario deshabilitado"); onClose(); },
      onError: () => toast.error("Error"),
    });
  };

  const handleDelete = () => {
    deleteUser.mutate(user.id, {
      onSuccess: () => { toast.success("Usuario eliminado permanentemente"); onClose(); },
      onError: () => toast.error("Error"),
    });
  };

  return (
    <Modal open={!!user} onClose={onClose} title={`Eliminar: ${user.username}`}>
      <div className="flex gap-3 p-3 bg-amber-50 rounded-lg mb-4">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          Puedes deshabilitar al usuario (se puede reactivar después) o eliminarlo permanentemente de Keycloak.
        </div>
      </div>
      <div className="text-sm text-gray-600 mb-4">
        Usuario: <span className="font-medium">{user.firstName} {user.lastName}</span> ({user.username})
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
        <button onClick={onClose} className="btn-secondary text-sm">Cancelar</button>
        <button
          onClick={handleDisable}
          disabled={disableUser.isPending}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 disabled:opacity-50"
        >
          {disableUser.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          <UserX className="w-4 h-4" />
          Deshabilitar
        </button>
        <button
          onClick={handleDelete}
          disabled={deleteUser.isPending}
          className="btn-danger text-sm"
        >
          {deleteUser.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          <Trash2 className="w-4 h-4" />
          Eliminar
        </button>
      </div>
    </Modal>
  );
}

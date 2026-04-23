// ---- Auth ----
export type LisRole = "PACIENTE" | "RECEPCION" | "TECNICO" | "QUIMICO" | "ADMIN";

export interface LisUser {
  id: string;
  email: string;
  name: string;
  roles: LisRole[];
  sucursalId?: string;
}

// ---- Enums ----
export type OrdenStatus =
  | "REGISTRADA"
  | "PAGADA"
  | "MUESTRA_TOMADA"
  | "EN_PROCESO"
  | "PARCIAL"
  | "COMPLETADA"
  | "VALIDADA"
  | "ENTREGADA";

export type AlertaTipo = "NORMAL" | "BAJO" | "ALTO" | "CRITICO_BAJO" | "CRITICO_ALTO";
export type ResultadoStatus = "PENDIENTE" | "CAPTURADO" | "VALIDADO" | "RECHAZADO";
export type Sexo = "M" | "F" | "OTRO";
export type AreaLab =
  | "HEMATOLOGIA"
  | "QUIMICA_CLINICA"
  | "INMUNOLOGIA"
  | "MICROBIOLOGIA"
  | "URINALISIS"
  | "COAGULACION"
  | "HORMONAS"
  | "MARCADORES_TUMORALES"
  | "SEROLOGIA";

// ---- DTOs ----
export interface PacienteDto {
  id: string;
  numeroExpediente: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  fechaNacimiento: string;
  sexo: Sexo;
  curp: string | null;
  email: string | null;
  telefono: string | null;
}

export interface OrdenResumenDto {
  id: string;
  folio: string;
  status: OrdenStatus;
  pacienteNombre: string;
  sucursalNombre: string;
  total: number;
  createdAt: string;
  totalEstudios: number;
}

export interface ResultadoDto {
  id: string;
  parametroNombre: string;
  parametroClave: string;
  unidad: string;
  valorNumerico: number | null;
  valorTexto: string | null;
  alerta: AlertaTipo;
  status: ResultadoStatus;
  rangoMin: number | null;
  rangoMax: number | null;
  rangoCriticoMin: number | null;
  rangoCriticoMax: number | null;
  observacion: string | null;
}

export interface OrdenEstudioDto {
  ordenDetalleId: string;
  estudioClave: string;
  estudioNombre: string;
  area: AreaLab;
  precioCobrado: number;
  resultados: ResultadoDto[];
}

export interface OrdenDetalleDto {
  id: string;
  folio: string;
  status: OrdenStatus;
  paciente: PacienteDto;
  sucursalNombre: string;
  medicoSolicitante: string | null;
  diagnosticoPresuntivo: string | null;
  total: number;
  createdAt: string;
  fechaValidacion: string | null;
  estudios: OrdenEstudioDto[];
}

export interface EstudioDto {
  id: string;
  clave: string;
  nombre: string;
  nombreCorto: string;
  area: AreaLab;
  esPerfil: boolean;
  precio: number;
  tiempoEntregaHrs: number;
  requiereAyuno: boolean;
}

export interface DashboardAdminDto {
  ordenesHoy: number;
  ordenesPendientes: number;
  ordenesValidadas: number;
  ingresosHoy: number;
  tiempoPromedioHrs: number;
}

// ---- API Response ----
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

// ---- Requests ----
export interface CrearOrdenRequest {
  pacienteId: string;
  sucursalId: string;
  medicoSolicitante: string;
  diagnosticoPresuntivo: string;
  observaciones: string;
  descuentoPct: number;
  estudioIds: string[];
}

export interface CapturaResultadoRequest {
  resultadoId: string;
  valorNumerico: number | null;
  valorTexto: string | null;
  observacion: string;
}

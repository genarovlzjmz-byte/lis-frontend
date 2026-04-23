import axios from "axios";

const QUIMIOS_BASE = import.meta.env.VITE_QUIMIOS_API || "/lmp/api";
const QUIMIOS_API_KEY = import.meta.env.VITE_QUIMIOS_API_KEY || "QZMTARXPLB";
const SISTEMA = import.meta.env.VITE_QUIMIOS_SISTEMA || "L2L";

const KEYCLOAK_URL = import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8180/realms/synlab";
const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "lis-frontend";
const TOKEN_URL = `${KEYCLOAK_URL}/protocol/openid-connect/token`;
const LOGOUT_URL = `${KEYCLOAK_URL}/protocol/openid-connect/logout`;

const QUIMIOS_HEADERS = {
  "Content-Type": "application/json",
  "x-api-key": QUIMIOS_API_KEY,
};

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
}

export interface LoginStep1Response {
  codRespuesta: number;
  exito: boolean;
  idUsuario: number;
  usuario: string;
  estatus: string;
  mensaje: string;
}

// ============================================================
// STEP 1: Login contra QUIMIOS (valida credenciales + envía código email)
// ============================================================

export async function quimiosLoginStep1(
  usuario: string,
  contrasena: string,
): Promise<LoginStep1Response> {
  try {
    const { data } = await axios.post(
      `${QUIMIOS_BASE}/acceso/login`,
      { usuario, contrasena, sistema: SISTEMA },
      { headers: QUIMIOS_HEADERS },
    );
    if (!data.exito) throw new Error(data.mensaje || "Credenciales incorrectas");
    return data as LoginStep1Response;
  } catch (error: any) {
    if (error.response?.data?.mensaje) throw new Error(error.response.data.mensaje);
    throw error;
  }
}

// ============================================================
// STEP 2: Verificar MFA → findIdUsuario → retorna token para Keycloak
// ============================================================

export async function quimiosVerifyMfa(
  usuario: string,
  idUsuario: number,
  mfa: string,
): Promise<string> {
  try {
    await axios.get(`${QUIMIOS_BASE}/acceso/validamfa`, {
      params: { usuario, sistema: SISTEMA, mfa },
      headers: QUIMIOS_HEADERS,
    });
  } catch (error: any) {
    throw new Error(error.response?.data?.mensaje || "Código MFA incorrecto");
  }

  try {
    const { data } = await axios.get(
      `${QUIMIOS_BASE}/acceso/findIdUsuario/${idUsuario}`,
      { headers: QUIMIOS_HEADERS },
    );
    // Extraer el token del usuario devuelto por Quimios
    const token: string = data?.token ?? data?.data?.token ?? "";
    if (!token) throw new Error("No se recibió token de autenticación");
    return token;
  } catch (error: any) {
    if (error.message) throw error;
    throw new Error("Error al obtener información del usuario");
  }
}

// ============================================================
// STEP 3: Login contra Keycloak usando el token de QUIMIOS como password
// ============================================================

export async function keycloakLoginWithQuimiosToken(
  username: string,
  quimiosToken: string,
): Promise<AuthTokens> {
  const params = new URLSearchParams();
  params.append("grant_type", "password");
  params.append("client_id", CLIENT_ID);
  params.append("username", username);
  params.append("password", quimiosToken);
  params.append("scope", "openid profile email");

  try {
    const { data } = await axios.post<AuthTokens>(TOKEN_URL, params, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    return data;
  } catch (error: any) {
    const errorDesc = error?.response?.data?.error_description ?? "";
    console.error("[LIS Auth] Keycloak login error:", errorDesc);
    throw new Error("Error al completar la autenticación. Intenta de nuevo.");
  }
}

// ============================================================
// TOKEN REFRESH & LOGOUT
// ============================================================

export async function refreshToken(rt: string): Promise<AuthTokens> {
  const params = new URLSearchParams();
  params.append("grant_type", "refresh_token");
  params.append("client_id", CLIENT_ID);
  params.append("refresh_token", rt);
  const { data } = await axios.post<AuthTokens>(TOKEN_URL, params, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
}

export async function logoutDirect(rt: string): Promise<void> {
  const params = new URLSearchParams();
  params.append("client_id", CLIENT_ID);
  params.append("refresh_token", rt);
  try {
    await axios.post(LOGOUT_URL, params, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  } catch { /* not critical */ }
}

export function decodeJwtPayload(token: string): Record<string, any> {
  try {
    const base64 = token.split(".")[1];
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return {};
  }
}

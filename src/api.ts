import { config } from "./config";
import type { Brand, NotificationType } from "./constants";

export interface AvailableDate {
  isoDate: string;
  formattedDate: string;
}

// `name` não vem nos tipos por arquivo (lanzamiento), só o telefone.
export interface Contact {
  name?: string;
  phone: string;
}

interface ListResponse<T> {
  length: number;
  data: T[];
}

// As chaves são os motivos (optOut, subscribed…); novos motivos podem surgir.
export type Excluded = Record<string, ListResponse<Contact>>;

export interface AudienceResponse extends ListResponse<Contact> {
  excluded?: Excluded;
}

export type ApiErrorKind = "unauthorized" | "forbidden" | "invalid" | "tooLarge" | "server" | "network";

// A mensagem exibida é traduzida na interface a partir do `kind`.
// `detail` guarda a mensagem da API no 400 (lista os parâmetros inválidos).
export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    public readonly detail?: string,
    public readonly status?: number,
  ) {
    super(detail ?? kind);
  }
}

export interface AudienceQuery {
  notificationType: NotificationType;
  eventId: number;
  isoDate?: string;
  brand?: Brand;
  provinces?: string[];
}

// lanzamiento: UserIds do relatório da Blip. reenganche: base da convocatoria (nome e telefone),
// o evento, a data e o hash do link do redirect.
export type FileAudienceBody =
  | { notificationType: NotificationType; brand: Brand; userIds: string[] }
  | { notificationType: NotificationType; eventId: number; isoDate: string; hashId: string; contacts: Contact[] };

async function request<T>(path: string, init: RequestInit, token: string | null) {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}${path}`, { ...init, headers });
  } catch (err) {
    if (init.signal?.aborted) throw err;
    throw new ApiError("network");
  }

  if (res.ok) return (await res.json()) as T;

  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  switch (res.status) {
    case 400:
      throw new ApiError("invalid", body?.message, 400);
    case 401:
      throw new ApiError("unauthorized", undefined, 401);
    case 403:
      throw new ApiError("forbidden", undefined, 403);
    case 413:
      throw new ApiError("tooLarge", undefined, 413);
    default:
      throw new ApiError("server", undefined, res.status);
  }
}

export type LoginErrorKind = "invalidCredentials" | "tooManyAttempts" | "invalid" | "network" | "server";

// Erros do login são tratados à parte: aqui um 401 é senha errada, não sessão expirada.
export class LoginError extends Error {
  constructor(
    public readonly kind: LoginErrorKind,
    public readonly detail?: string,
    /** Só no tooManyAttempts: segundos até poder tentar de novo (header Retry-After). */
    public readonly retryAfterSeconds?: number,
  ) {
    super(detail ?? kind);
  }
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: { email: string };
}

export async function loginWithPassword(email: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new LoginError("network");
  }

  if (res.ok) return (await res.json()) as LoginResponse;

  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  switch (res.status) {
    case 400:
      throw new LoginError("invalid", body?.message);
    case 401:
      throw new LoginError("invalidCredentials");
    case 429:
      throw new LoginError("tooManyAttempts", undefined, Number(res.headers.get("Retry-After")) || undefined);
    default:
      throw new LoginError("server");
  }
}

export function fetchAvailableDates(eventId: number, token: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({ eventId: String(eventId) });
  return request<ListResponse<AvailableDate>>(`/audience-available-dates?${params}`, { signal }, token);
}

export function fetchAudience(query: AudienceQuery, token: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({
    notificationType: query.notificationType,
    eventId: String(query.eventId),
  });
  if (query.isoDate) params.set("isoDate", query.isoDate);
  if (query.brand) params.set("brand", query.brand);
  // Várias províncias = parâmetro repetido (nunca separado por vírgula).
  query.provinces?.forEach(p => params.append("provinces", p));

  return request<AudienceResponse>(`/audience?${params}`, { signal }, token);
}

// Tipos cuja base vem de arquivo: envia a base já limpa no front, a API valida de novo e trata o resto.
export function postFileAudience(body: FileAudienceBody, token: string | null, signal?: AbortSignal) {
  return request<AudienceResponse>(
    "/audience",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal },
    token,
  );
}

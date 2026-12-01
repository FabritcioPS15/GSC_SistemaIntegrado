export interface AuditActor {
  id: string;
  full_name?: string;
  email?: string;
  role?: string;
}

const SENSITIVE_KEYS = new Set([
  'password',
  'new_password',
  'confirm_password',
  'auth_code',
  'token',
  'secret',
  'apikey',
]);

const SKIPPED_TABLES = new Set([
  'audit_logs',
  'rpc',
  'conversation_participants',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let currentActor: AuditActor | null = null;

export function setCurrentAuditActor(actor: AuditActor | null) {
  currentActor = actor
    ? {
        id: actor.id,
        full_name: actor.full_name,
        email: actor.email,
        role: actor.role,
      }
    : null;
}

export function getCurrentAuditActor(): AuditActor | null {
  if (currentActor?.id) return currentActor;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_user') : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.id) {
      return {
        id: parsed.id,
        full_name: parsed.full_name,
        email: parsed.email,
        role: parsed.role,
      };
    }
  } catch {
    // Ignorar error de parseo de localStorage
  }
  return null;
}

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[objeto]';

  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) return '[imagen base64]';
    return value.length > 400 ? `${value.slice(0, 400)}…` : value;
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map(item => sanitizeValue(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '***';
      } else {
        out[k] = sanitizeValue(v, depth + 1);
      }
    }
    return out;
  }

  return value;
}

function extractSummary(payload: any, resJson: any): string | undefined {
  const candidates = [
    Array.isArray(resJson) ? resJson[0] : resJson,
    Array.isArray(payload) ? payload[0] : payload,
  ].filter(Boolean);

  const summaryFields = [
    'full_name',
    'name',
    'nombre',
    'title',
    'titulo',
    'placa',
    'codigo_interno',
    'label',
    'role',
    'sede',
    'email',
    'ticket_number',
    'tracking_number',
    'description',
  ];

  for (const obj of candidates) {
    if (typeof obj !== 'object') continue;
    for (const field of summaryFields) {
      const val = obj[field];
      if (typeof val === 'string' && val.trim()) {
        return val.trim().slice(0, 120);
      }
    }
  }
  return undefined;
}

function getHeaderValue(headers: HeadersInit | undefined, name: string): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  if (headers instanceof Headers) {
    return headers.get(name) || '';
  }
  if (Array.isArray(headers)) {
    const found = headers.find(([k]) => k.toLowerCase() === target);
    return found ? found[1] : '';
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return String(v);
  }
  return '';
}

function extractEntityIdFromQuery(searchParams: URLSearchParams): string | null {
  const idParam = searchParams.get('id');
  if (idParam && idParam.startsWith('eq.')) {
    const candidate = idParam.slice(3);
    if (UUID_REGEX.test(candidate)) return candidate;
  }
  return null;
}

async function postAuditLog(
  supabaseUrl: string,
  supabaseAnonKey: string,
  entry: {
    user_id: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: Record<string, unknown>;
  }
) {
  if (!supabaseUrl || !supabaseAnonKey) return;

  const endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/audit_logs`;
  const headers = {
    'Content-Type': 'application/json',
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    Prefer: 'return=minimal',
  };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(entry),
    });

    // Si user_id ya no existe en public.users (FK 23503), reintentar sin user_id
    if (!res.ok && entry.user_id) {
      await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...entry, user_id: null }),
      });
    }
  } catch {
    // No interrumpir flujo principal si falla el registro de auditoría
  }
}

export async function logSystemAudit(params: {
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: Record<string, unknown>;
  actor?: AuditActor | null;
}) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const actor = params.actor ?? getCurrentAuditActor();
  const validUserId = actor?.id && UUID_REGEX.test(actor.id) ? actor.id : null;
  const validEntityId = params.entity_id && UUID_REGEX.test(params.entity_id) ? params.entity_id : null;

  await postAuditLog(supabaseUrl, supabaseAnonKey, {
    user_id: validUserId,
    action: params.action,
    entity_type: params.entity_type,
    entity_id: validEntityId,
    details: {
      ...(params.details || {}),
      actor_name: actor?.full_name || null,
      actor_email: actor?.email || null,
      actor_role: actor?.role || null,
    },
  });
}

export function createAuditedFetch(supabaseUrl: string, supabaseAnonKey: string): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    const isMutatingRest =
      ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) && url.includes('/rest/v1/');

    let tableName: string | undefined;
    let parsedUrl: URL | null = null;
    if (isMutatingRest) {
      try {
        parsedUrl = new URL(url);
        const match = parsedUrl.pathname.match(/\/rest\/v1\/([^/?#]+)/);
        tableName = match?.[1];
      } catch {
        // URL inválida
      }
    }

    const shouldAudit = Boolean(tableName && !SKIPPED_TABLES.has(tableName));
    const rawBody = shouldAudit && typeof init?.body === 'string' ? init.body : null;
    const preferHeader = shouldAudit ? getHeaderValue(init?.headers, 'Prefer') : '';

    const response = await fetch(input, init);

    if (shouldAudit && response.ok && tableName && parsedUrl) {
      const contentType = response.headers.get('content-type') || '';
      const clonedResponse = contentType.includes('application/json') ? response.clone() : null;

      void (async () => {
        try {
          let parsedBody: any = null;
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = null;
            }
          }

          let resJson: any = null;
          if (clonedResponse) {
            try {
              resJson = await clonedResponse.json();
            } catch {
              resJson = null;
            }
          }

          let action = 'UPDATE';
          if (method === 'POST') {
            action = preferHeader.includes('resolution=merge-duplicates') ? 'UPSERT' : 'CREATE';
          } else if (method === 'DELETE') {
            action = 'DELETE';
          }

          const firstRes = Array.isArray(resJson) ? resJson[0] : resJson;
          const firstBody = Array.isArray(parsedBody) ? parsedBody[0] : parsedBody;

          let entityId = extractEntityIdFromQuery(parsedUrl.searchParams);
          if (!entityId && firstRes?.id && UUID_REGEX.test(String(firstRes.id))) {
            entityId = String(firstRes.id);
          }
          if (!entityId && firstBody?.id && UUID_REGEX.test(String(firstBody.id))) {
            entityId = String(firstBody.id);
          }

          const queryEntries: Record<string, string> = {};
          parsedUrl.searchParams.forEach((v, k) => {
            if (k !== 'select') queryEntries[k] = v;
          });

          const actor = getCurrentAuditActor();
          const summary = extractSummary(parsedBody, resJson);
          const sanitizedPayload = parsedBody ? sanitizeValue(parsedBody) : undefined;
          const affectedCount = Array.isArray(resJson)
            ? resJson.length
            : Array.isArray(parsedBody)
            ? parsedBody.length
            : 1;

          const details: Record<string, unknown> = {
            actor_name: actor?.full_name || null,
            actor_email: actor?.email || null,
            actor_role: actor?.role || null,
          };

          if (summary) details.summary = summary;
          if (affectedCount > 1) details.affected_count = affectedCount;
          if (Object.keys(queryEntries).length > 0) details.filters = queryEntries;
          if (sanitizedPayload !== undefined) details.changes = sanitizedPayload;
          if (firstBody?.role && !entityId) details.record_key = firstBody.role;

          await postAuditLog(supabaseUrl, supabaseAnonKey, {
            user_id: actor?.id && UUID_REGEX.test(actor.id) ? actor.id : null,
            action,
            entity_type: tableName,
            entity_id: entityId,
            details,
          });
        } catch {
          // Silenciar errores secundarios de auditoría
        }
      })();
    }

    return response;
  };
}

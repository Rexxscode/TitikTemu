const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/+$/, '')

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | null | undefined>
  voterToken?: string | null
  moderatorToken?: string | null
  signal?: AbortSignal
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly errors: Record<string, string[]>
  readonly context: Record<string, unknown>

  constructor(
    message: string,
    status: number,
    code: string,
    errors: Record<string, string[]> = {},
    context: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
    this.context = context
  }
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const search = params.toString()
  return search ? `${url}?${search}` : url
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, voterToken, moderatorToken, signal } = options
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (voterToken) headers['X-Voter-Token'] = voterToken
  if (moderatorToken) headers['X-Moderator-Token'] = moderatorToken

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Tidak dapat terhubung ke server.', 0, 'NETWORK_ERROR')
  }

  const raw = await response.text()
  let data: unknown = null
  if (raw) {
    try {
      data = JSON.parse(raw) as unknown
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const payload = (data ?? {}) as Record<string, unknown>
    const message = typeof payload.message === 'string' ? payload.message : `HTTP ${response.status}`
    const code = typeof payload.code === 'string' ? payload.code : `HTTP_${response.status}`
    const errors =
      payload.errors && typeof payload.errors === 'object'
        ? (payload.errors as Record<string, string[]>)
        : {}
    const context: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(payload)) {
      if (key !== 'message' && key !== 'code' && key !== 'errors') context[key] = value
    }
    throw new ApiError(message, response.status, code, errors, context)
  }

  return data as T
}

export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.code === 'NETWORK_ERROR') return fallback
    return error.message || fallback
  }
  return fallback
}

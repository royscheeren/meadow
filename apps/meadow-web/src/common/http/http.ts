import { env } from '../../env.js'

export interface HttpOptions {
  headers?: Record<string, string>
  body?: Record<string, unknown>
}

const base = (fetch: typeof globalThis.fetch) =>
  async <T>(method: string, path: string, options?: HttpOptions): Promise<T | null> => {
    const response = await fetch(`${env.API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    })

    if (response.status === 204) return null

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result?.error ?? result?.message ?? `HTTP ${response.status}`)
    }

    return (result?.data ?? null) as T
  }

export const httpGet = (fetch: typeof globalThis.fetch) =>
  <T>(path: string) => base(fetch)<T>('GET', path)

export const httpPost = (fetch: typeof globalThis.fetch) =>
  <T>(path: string, options?: HttpOptions) => base(fetch)<T>('POST', path, options)

export const httpPatch = (fetch: typeof globalThis.fetch) =>
  <T>(path: string, options?: HttpOptions) => base(fetch)<T>('PATCH', path, options)

export const httpDelete = (fetch: typeof globalThis.fetch) =>
  <T>(path: string) => base(fetch)<T>('DELETE', path)

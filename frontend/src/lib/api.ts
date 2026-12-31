import type {
  ContributionCalendar,
  Fact,
  RepositoryObject,
  SearchResult,
  WritingDetail,
  WritingObject,
} from "@/lib/types"
import { EDITION } from "@/lib/cv-year"

const BASE = "/api"

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

type Query = Record<string, string | number | undefined>

function buildUrl(path: string, query?: Query) {
  const url = new URL(`${BASE}${path}`, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }
  return `${url.pathname}${url.search}`
}

async function request<T>(
  path: string,
  { query, ...init }: RequestInit & { query?: Query } = {},
): Promise<T> {
  const res = await fetch(buildUrl(path, query), init)
  if (!res.ok) {
    // The backend answers errors with { error: "..." }; prefer that message.
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new ApiError(res.status, body?.error ?? `Request to ${path} failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

/** True when a fetch rejection is the result of an intentional abort. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

type Paginated<T> = { results: T[]; totalPages: number }

/** What `/search` may be narrowed to; an empty filter searches everything. */
export type SearchKind = "repos" | "writings"

export const api = {
  getWritings: (signal?: AbortSignal) =>
    request<Paginated<WritingObject>>("/writings/get_page", {
      query: { pagesize: 100, page: 1, until: EDITION },
      signal,
    }),

  syncWritings: (signal?: AbortSignal) =>
    request<unknown>("/writings/sync/", { signal }),

  getWriting: (slug: string, signal?: AbortSignal) =>
    request<WritingDetail>(`/writings/${slug}`, { query: { until: EDITION }, signal }),

  syncWriting: (slug: string, signal?: AbortSignal) =>
    request<unknown>(`/writings/sync/${slug}`, { signal }),

  getRepositories: (signal?: AbortSignal) =>
    request<{ repositories: RepositoryObject[] }>("/github/repositories", {
      query: { until: EDITION },
      signal,
    }),

  syncRepositories: (signal?: AbortSignal) =>
    request<unknown>("/github/repositories/sync", { signal }),

  getContributions: (signal?: AbortSignal) =>
    request<ContributionCalendar>("/github/contributions", { query: { until: EDITION }, signal }),

  search: (q: string, filter: SearchKind[], page: number, pageSize: number, signal?: AbortSignal) =>
    request<Paginated<SearchResult>>("/search", {
      query: { q, filter: filter.join(",") || undefined, page, pagesize: pageSize, until: EDITION },
      signal,
    }),

  getRandomFact: (signal?: AbortSignal) => request<Fact>("/facts", { signal }),

  /** Compiles LaTeX on the backend; resolves to the URL the PDF is served at. */
  generateCv: (body: { latexContent: string; filename: string; type: string; mode: string; theme: string }) =>
    request<{ pdfUrl: string }>("/pdf/generate-cv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
}

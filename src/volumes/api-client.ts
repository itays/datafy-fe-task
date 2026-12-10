import type {
  ApiError,
  ApiErrorCode,
  ReviewResponse,
  Tier,
  VolumeListResponse,
} from "./model"

/** A failed API call. `status` is 0 when the request never reached the server. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode | "network" | "unknown",
    message: string
  ) {
    super(message)
  }

  /** Network failures and 5xx responses may succeed on a second try. */
  get retryable(): boolean {
    return this.status === 0 || this.status >= 500
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new ApiRequestError(0, "network", "The server could not be reached.")
  }
  // Our own server answers with ApiError JSON; anything else is unknown.
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = (body as ApiError | null)?.error
    throw new ApiRequestError(
      response.status,
      error?.code ?? "unknown",
      error?.message ?? `Request failed with status ${response.status}.`
    )
  }
  return body as T
}

export const volumesKey = (tier?: Tier) => ["volumes", tier ?? "all"] as const

export function fetchVolumes(tier?: Tier): Promise<VolumeListResponse> {
  const query = tier ? `?tier=${encodeURIComponent(tier)}` : ""
  return request(`/api/volumes${query}`)
}

export function saveReview(
  volumeId: string,
  note: string
): Promise<ReviewResponse> {
  return request(`/api/volumes/${encodeURIComponent(volumeId)}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note }),
  })
}

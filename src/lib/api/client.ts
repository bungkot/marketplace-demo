function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function requestApi<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(input, init);

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiRequestError(
      "The server returned an invalid response.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : null;
    throw new ApiRequestError(
      typeof error?.message === "string"
        ? error.message
        : `The request failed (${response.status}).`,
      response.status,
      typeof error?.code === "string" ? error.code : "REQUEST_FAILED",
    );
  }

  if (!isRecord(body) || !("data" in body)) {
    throw new ApiRequestError(
      "The server returned an unexpected response.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  return body as T;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "The request could not be completed.";
}

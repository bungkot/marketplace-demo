import { unstable_rethrow } from "next/navigation";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiHandler<Context extends unknown[]> = (
  request: Request,
  ...args: [...Context, responseHeaders: Headers]
) => Promise<Response>;

export type ApiRouteContext = {
  params: Promise<Record<string, string>>;
};

export function apiHandler<Context extends unknown[]>(
  handler: ApiHandler<Context>,
): (request: Request, ...args: Context) => Promise<Response> {
  return async (request, ...args) => {
    const responseHeaders = new Headers();

    try {
      return await handler(request, ...args, responseHeaders);
    } catch (error) {
      unstable_rethrow(error);

      if (error instanceof ApiError) {
        return jsonResponse(
          { error: { code: error.code, message: error.message } },
          error.status,
          responseHeaders,
        );
      }

      console.error("Unhandled API route error", error);
      return jsonResponse(
        {
          error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred.",
          },
        },
        500,
        responseHeaders,
      );
    }
  };
}

export function apiHandlerWithoutRouteContext(
  handler: ApiHandler<[]>,
): (
  request: Request,
  routeContext?: ApiRouteContext,
) => Promise<Response> {
  const handleRequest = apiHandler<[]>(handler);
  return async (request) => handleRequest(request);
}

export function jsonResponse(
  body: unknown,
  status = 200,
  headers?: HeadersInit,
): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "private, no-store");
  responseHeaders.set("X-Content-Type-Options", "nosniff");

  return Response.json(body, { status, headers: responseHeaders });
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) {
    throw new ApiError(403, "FORBIDDEN", "This request origin is not allowed.");
  }

  let originValue: string;
  let requestOrigin: string;
  try {
    originValue = new URL(origin).origin;
    requestOrigin = new URL(request.url).origin;
  } catch {
    throw new ApiError(403, "FORBIDDEN", "This request origin is not allowed.");
  }

  if (originValue.toLowerCase() !== requestOrigin.toLowerCase()) {
    throw new ApiError(403, "FORBIDDEN", "This request origin is not allowed.");
  }
}

export function assertContentLengthAtMost(
  request: Request,
  maximumBytes: number,
): void {
  const header = request.headers.get("content-length");
  if (header === null) {
    return;
  }

  if (!/^\d+$/.test(header)) {
    throw new ApiError(400, "INVALID_CONTENT_LENGTH", "Invalid Content-Length.");
  }

  if (Number(header) > maximumBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "The request body is too large.");
  }
}

export async function readJsonBody(
  request: Request,
  maximumBytes = 32 * 1024,
): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Send the request body as application/json.",
    );
  }

  const body = await readBodyBytes(request, maximumBytes);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(body);
  } catch {
    throw new ApiError(400, "INVALID_BODY", "The request body is not valid UTF-8.");
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
}

export async function readBodyBytes(
  request: Request,
  maximumBytes: number,
): Promise<Uint8Array> {
  assertContentLengthAtMost(request, maximumBytes);

  const reader = request.body?.getReader();
  if (!reader) {
    throw new ApiError(400, "INVALID_BODY", "A request body is required.");
  }

  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    byteLength += value.byteLength;
    if (byteLength > maximumBytes) {
      try {
        await reader.cancel();
      } catch (error) {
        console.error("Unable to cancel oversized API request body", error);
      }
      throw new ApiError(
        413,
        "PAYLOAD_TOO_LARGE",
        "The request body is too large.",
      );
    }

    chunks.push(value);
  }

  const body = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export function throwSupabaseError(
  error: {
    code?: string | undefined;
    status?: number | undefined;
    statusCode?: string | undefined;
  },
  operation: string,
): never {
  console.error("Supabase operation failed", {
    operation,
    code: error.code ?? "unknown",
    status: error.status ?? error.statusCode ?? "unknown",
  });

  if (error.code === "42501" || error.status === 403) {
    throw new ApiError(403, "FORBIDDEN", "You are not allowed to perform this action.");
  }

  if (error.status === 401) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sign in to perform this action.");
  }

  if (error.code === "23505" || error.status === 409) {
    throw new ApiError(409, "CONFLICT", "The requested resource already exists.");
  }

  if (error.status === 413) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "The uploaded file is too large.");
  }

  if (error.code === "23514") {
    throw new ApiError(409, "CONFLICT", "The requested change conflicts with a resource limit.");
  }

  if (["22P02", "23503"].includes(error.code ?? "")) {
    throw new ApiError(400, "INVALID_REQUEST", "The request violates a data constraint.");
  }

  throw new ApiError(
    502,
    "DATA_SERVICE_ERROR",
    "The data service could not complete the request.",
  );
}

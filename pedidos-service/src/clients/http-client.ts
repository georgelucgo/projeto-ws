
export class HttpTimeoutError extends Error {
  constructor() {
    super("Tempo limite da requisição excedido");
    this.name = "HttpTimeoutError";
  }
}

export async function fetchComTimeout(
  url: string,
  options: RequestInit
): Promise<Response> {
  const timeoutMs = Number(process.env.HTTP_TIMEOUT_MS) || 2000;
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new HttpTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

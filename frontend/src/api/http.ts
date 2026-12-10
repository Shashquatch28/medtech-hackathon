import type { Api, Quality } from "../types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly quality?: Quality,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError("Cannot reach the screening service. Check that it is running.", "offline");
  }
  const body = await response.json().catch(() => null);
  if (response.ok && body !== null) return body as T;

  const detail = body?.detail;
  if (Array.isArray(detail)) {
    const fields = detail.map((d) => d.loc?.at(-1)).join(", ");
    throw new ApiError(`Check these values: ${fields}`, "invalid_input");
  }
  if (detail?.message) throw new ApiError(detail.message, detail.error, detail.quality);
  throw new ApiError("Cannot reach the screening service. Check that it is running.", "offline");
}

const post = <T>(path: string, body: unknown) =>
  call<T>(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

export const httpApi: Api = {
  qualityCheck(file) {
    const form = new FormData();
    form.append("image", file);
    return call("/quality-check", { method: "POST", body: form });
  },
  analyze: (image, biomarkers) => post("/analyze", { image, biomarkers }),
  whatIf: (screening_id, modified) => post("/whatif", { screening_id, modified }),
  report: (screening_id, language) => post("/report", { screening_id, language }),
  screenings: () => call("/screenings"),
  screening: (id) => call(`/screenings/${encodeURIComponent(id)}`),
};

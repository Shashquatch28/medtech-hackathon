/* API client for the §5 contract. Two adapters:
   - mock (default): runs entirely in the browser, no backend.
   - http: set NEXT_PUBLIC_API_BASE=http://localhost:8000 to call the FastAPI service. */
import type { AnalyzeRequest, AnalyzeResponse, QualityCheckResponse, ReportRequest, ReportResponse, WhatIfRequest, WhatIfResponse } from "../types";
import { mockApi } from "./mock";
import { httpApi } from "./http";

export interface Api {
  mode: "mock" | "http";
  qualityCheck(image: Blob, fileName?: string): Promise<QualityCheckResponse>;
  /** fileName is only used by the mock to choose a demo scenario */
  analyze(req: AnalyzeRequest, fileName?: string): Promise<AnalyzeResponse>;
  whatIf(req: WhatIfRequest): Promise<WhatIfResponse>;
  report(req: ReportRequest): Promise<ReportResponse>;
}

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";
export const api: Api = API_BASE ? httpApi(API_BASE) : mockApi;

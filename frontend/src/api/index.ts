import type { Api } from "../types";
import { httpApi } from "./http";
import { mockApi } from "./mock";

export { ApiError } from "./http";
export const usingMocks = import.meta.env.VITE_USE_MOCKS === "1";
export const api: Api = usingMocks ? mockApi : httpApi;

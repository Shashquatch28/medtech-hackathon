import type { Api } from "./index";

async function post<T>(url: string, body: BodyInit, json = true): Promise<T> {
  const res = await fetch(url, { method: "POST", body, headers: json ? { "Content-Type": "application/json" } : undefined });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json() as Promise<T>;
}

export function httpApi(base: string): Api {
  const u = (p: string) => `${base.replace(/\/$/, "")}/api/${p}`;
  return {
    mode: "http",
    qualityCheck(image) {
      const fd = new FormData();
      fd.append("image", image);
      return post(u("quality-check"), fd, false);
    },
    analyze: (req) => post(u("analyze"), JSON.stringify(req)),
    whatIf: (req) => post(u("whatif"), JSON.stringify(req)),
    report: (req) => post(u("report"), JSON.stringify(req)),
  };
}

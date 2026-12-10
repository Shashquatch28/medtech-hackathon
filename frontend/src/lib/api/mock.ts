import type { Api } from "./index";
import { heuristicQuality } from "../quality";
import { screeningStore } from "../store";
import { bandOf } from "../clinical";
import { mockAnalyze, scenarioFor, biomarkerProb, fuse } from "@/mocks/model";
import { mockReport } from "@/mocks/report";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function toBase64(path: string) {
  const blob = await (await fetch(path)).blob();
  return new Promise<string>((res) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(",")[1]);
    fr.readAsDataURL(blob);
  });
}

export const mockApi: Api = {
  mode: "mock",
  async qualityCheck(image) {
    await wait(700);
    return heuristicQuality(image);
  },
  async analyze(req, fileName) {
    await wait(1800);
    const id = screeningStore.nextId();
    const scenario = scenarioFor(fileName);
    const draft = mockAnalyze(id, scenario, req.biomarkers);
    return { ...draft, heatmap: await toBase64(draft.heatmap) };
  },
  async whatIf({ screening_id, modified }) {
    await wait(250);
    const rec = screeningStore.get(screening_id);
    if (!rec) throw new Error("unknown screening");
    const bio = biomarkerProb({ ...rec.biomarkers, ...modified });
    const next = fuse(rec.result.risk.image_prob, bio);
    return { new_fused_score: next, delta: Math.round((next - rec.result.risk.fused_score) * 100) / 100, band: bandOf(next) };
  },
  async report({ screening_id, language }) {
    await wait(500);
    const rec = screeningStore.get(screening_id);
    if (!rec) throw new Error("unknown screening");
    return mockReport(rec, language);
  },
};

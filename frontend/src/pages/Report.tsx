import { useState } from "react";
import { api } from "../api";
import { ErrorNote, Loading } from "../components/common";
import type { Language } from "../types";
import { useLoad } from "../useLoad";
import { useScreening } from "./ResultLayout";

const LANGUAGES: [Language, string][] = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["mr", "मराठी"],
];

function Document({ title, text, language }: { title: string; text: string; language: Language }) {
  const [copied, setCopied] = useState<string>();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setCopied(undefined);
    }
  }
  return (
    <section className="panel space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2>{title}</h2>
        <button type="button" onClick={copy} className="btn-quiet no-print">
          {copied === text ? "Copied" : "Copy"}
        </button>
      </div>
      <p lang={language} className="max-w-prose whitespace-pre-wrap">
        {text}
      </p>
    </section>
  );
}

export function Report() {
  const { result } = useScreening();
  const [language, setLanguage] = useState<Language>("en");
  const { data, error } = useLoad(() => api.report(result.screening_id, language), [result.screening_id, language]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-end gap-3">
        <label>
          Language
          <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
            {LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => window.print()} disabled={!data}>
          Print
        </button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <Document title="For the patient" text={data.patient_summary} language={language} />
          <Document title="Referral letter" text={data.referral_letter} language={language} />
        </>
      )}
    </div>
  );
}

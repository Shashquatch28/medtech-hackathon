import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, usingMocks } from "../api";
import { BiomarkerForm, toBiomarkers } from "../components/BiomarkerForm";
import { ErrorNote } from "../components/common";
import { QUALITY_ISSUES } from "../labels";
import type { Quality } from "../types";

const MAX_BYTES = 15 * 1024 * 1024;

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });

function QualityStatus({ quality }: { quality: Quality }) {
  if (quality.gradable)
    return <p className="font-bold text-low">✓ Photo is clear enough to grade.</p>;
  return (
    <div role="alert" className="rounded-md bg-defer p-4">
      <p className="font-bold">Retake this photo. It cannot be graded.</p>
      <ul className="mt-1 list-disc pl-5">
        {quality.issues.map((issue) => (
          <li key={issue}>{QUALITY_ISSUES[issue] ?? issue}</li>
        ))}
      </ul>
    </div>
  );
}

export function NewScreening() {
  const navigate = useNavigate();
  const [image, setImage] = useState<string>();
  const [quality, setQuality] = useState<Quality>();
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState<"checking" | "analyzing">();
  const [error, setError] = useState<string>();
  const latest = useRef(0);

  async function choose(file: File | undefined) {
    const ticket = ++latest.current;
    setImage(undefined);
    setQuality(undefined);
    setError(undefined);
    setBusy(undefined);
    if (!file) return;
    if (file.size > MAX_BYTES) return setError("That photo is over 15 MB. Choose a smaller one.");
    setBusy("checking");
    try {
      const [data, checked] = await Promise.all([readDataUrl(file), api.qualityCheck(file)]);
      if (ticket !== latest.current) return; // a newer photo was chosen meanwhile
      setImage(data);
      setQuality(checked);
    } catch (e) {
      if (ticket === latest.current) setError((e as Error).message);
    }
    if (ticket === latest.current) setBusy(undefined);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!image || !quality?.gradable) return;
    setBusy("analyzing");
    setError(undefined);
    try {
      const result = await api.analyze(image, toBiomarkers(values));
      navigate(`/result/${result.screening_id}`);
    } catch (e) {
      if (e instanceof ApiError && e.quality) setQuality(e.quality);
      setError((e as Error).message);
      setBusy(undefined);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <h1>New screening</h1>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[2fr_3fr]">
        <section className="panel space-y-3">
          <h2>Retina photo</h2>
          <label className="block">
            <span className="sr-only">Choose or capture a retina photo</span>
            <input
              type="file"
              accept="image/png,image/jpeg"
              capture="environment"
              onChange={(e) => choose(e.target.files?.[0])}
              className="w-full file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-action file:bg-white file:px-4 file:py-2 file:font-bold file:text-action"
            />
          </label>
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-full bg-well">
            {image ? (
              <img src={image} alt="Chosen retina photo" className="max-h-full max-w-full" />
            ) : (
              <span className="px-8 text-center text-white/80">
                {busy === "checking" ? "Checking photo quality…" : "No photo yet"}
              </span>
            )}
          </div>
          {quality && <QualityStatus quality={quality} />}
          {usingMocks && (
            <p className="text-sm text-muted">Sample data mode: a file named with "bad" fails the quality check.</p>
          )}
        </section>

        <section className="panel space-y-3">
          <h2>Health readings</h2>
          <p className="text-muted">All optional. With none, the score uses the photo only.</p>
          <BiomarkerForm values={values} onChange={setValues} />
        </section>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" className="btn" disabled={!quality?.gradable || busy !== undefined}>
        {busy === "analyzing" ? "Analyzing…" : "Analyze photo"}
      </button>
    </form>
  );
}

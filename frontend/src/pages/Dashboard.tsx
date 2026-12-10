import { Link } from "react-router-dom";
import { api } from "../api";
import { BandLabel, ErrorNote, Loading, Outcome } from "../components/common";
import { dateTime } from "../labels";
import type { ScreeningSummary } from "../types";
import { useLoad } from "../useLoad";

export function ScreeningTable({ items }: { items: ScreeningSummary[] }) {
  return (
    <div className="panel overflow-x-auto p-0">
      <table className="w-full min-w-[40rem] text-left">
        <thead>
          <tr className="border-b border-line text-muted">
            <th className="px-5 py-3">Screening</th>
            <th className="px-5 py-3">Taken</th>
            <th className="px-5 py-3">Result</th>
            <th className="px-5 py-3">Combined risk</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.screening_id} className="border-b border-line last:border-0">
              <td className="px-5 py-3">
                <Link className="font-bold text-action underline" to={`/result/${item.screening_id}`}>
                  {item.screening_id}
                </Link>
                {item.mode === "demo" && <span className="ml-2 text-muted">(demo)</span>}
              </td>
              <td className="px-5 py-3">{dateTime(item.created_at)}</td>
              <td className="px-5 py-3">
                <Outcome item={item} />
              </td>
              <td className="px-5 py-3">
                {/* A deferred reading must not feed a risk label either. */}
                {item.defer ? <span className="text-muted">held for review</span> : <BandLabel band={item.band} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dashboard() {
  const { data, error } = useLoad(() => api.screenings(), []);
  const deferred = data?.filter((s) => s.defer).length ?? 0;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Screenings</h1>
        <Link to="/screen" className="btn">
          Start a screening
        </Link>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {deferred > 0 && (
        <p className="rounded-md bg-defer px-4 py-3 font-bold">
          {deferred} {deferred === 1 ? "case needs" : "cases need"} a specialist.{" "}
          <Link to="/review" className="underline">
            Open the review queue
          </Link>
        </p>
      )}
      {data?.length === 0 && <p className="panel">No screenings yet. Start one to see it here.</p>}
      {data && data.length > 0 && <ScreeningTable items={data} />}
    </div>
  );
}

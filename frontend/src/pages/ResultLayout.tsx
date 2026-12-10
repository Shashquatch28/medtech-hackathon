import { NavLink, Outlet, useOutletContext, useParams } from "react-router-dom";
import { api } from "../api";
import { DemoNotice, ErrorNote, Loading } from "../components/common";
import { dateTime, DEFER_REASONS, percent } from "../labels";
import type { ScreeningDetail } from "../types";
import { useLoad } from "../useLoad";

export const useScreening = () => useOutletContext<ScreeningDetail>();

const tab = ({ isActive }: { isActive: boolean }) =>
  `border-b-4 px-1 py-2 font-bold ${isActive ? "border-action text-ink" : "border-transparent text-action"}`;

/** Loads the screening once for all three result pages and keeps the warnings on each. */
export function ResultLayout() {
  const { id = "" } = useParams();
  const { data, error } = useLoad(() => api.screening(id), [id]);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const { uncertainty, mode, screening_id } = data.result;

  return (
    <div className="space-y-5">
      {uncertainty.defer && (
        <section role="alert" className="rounded-lg border-4 border-ink bg-defer p-6">
          <p className="text-3xl leading-tight font-bold">Send this patient to a specialist</p>
          <p className="mt-2 max-w-prose font-bold">
            Do not rely on the grade below. {DEFER_REASONS[uncertainty.reason] ?? uncertainty.reason}{" "}
            Confidence {percent(uncertainty.confidence)}.
          </p>
        </section>
      )}
      {mode === "demo" && <DemoNotice />}
      <div className="no-print flex flex-wrap items-end justify-between gap-3 border-b border-line">
        <div className="pb-2">
          <h1>Screening {screening_id}</h1>
          <p className="text-muted">{dateTime(data.created_at)}</p>
        </div>
        <nav className="flex gap-6">
          <NavLink to="." end className={tab}>
            Result
          </NavLink>
          <NavLink to="risk" className={tab}>
            What if
          </NavLink>
          <NavLink to="report" className={tab}>
            Report
          </NavLink>
        </nav>
      </div>
      <Outlet context={data} />
    </div>
  );
}

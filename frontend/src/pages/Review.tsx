import { api } from "../api";
import { ErrorNote, Loading } from "../components/common";
import { useLoad } from "../useLoad";
import { ScreeningTable } from "./Dashboard";

export function Review() {
  const { data, error } = useLoad(() => api.screenings(), []);
  const queue = data?.filter((s) => s.defer);
  return (
    <div className="space-y-5">
      <h1>Review queue</h1>
      <p className="max-w-prose">
        The model would not commit on these. A specialist needs to grade each photo by eye.
      </p>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {queue?.length === 0 && <p className="panel">Nothing is waiting for review.</p>}
      {queue && queue.length > 0 && <ScreeningTable items={queue} />}
    </div>
  );
}

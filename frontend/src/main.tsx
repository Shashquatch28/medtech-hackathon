import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/700.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { usingMocks } from "./api";
import "./index.css";
import { Dashboard } from "./pages/Dashboard";
import { NewScreening } from "./pages/NewScreening";
import { Report } from "./pages/Report";
import { Result } from "./pages/Result";
import { ResultLayout } from "./pages/ResultLayout";
import { Review } from "./pages/Review";
import { WhatIf } from "./pages/WhatIf";

const nav = ({ isActive }: { isActive: boolean }) =>
  `rounded px-3 py-1.5 font-bold ${isActive ? "bg-white text-action-dark" : "text-white hover:bg-white/15"}`;

function App() {
  return (
    <>
      <header className="no-print bg-action-dark text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-xl font-bold">
            Retina screening
          </Link>
          <nav className="flex gap-1">
            <NavLink to="/" end className={nav}>
              Screenings
            </NavLink>
            <NavLink to="/screen" className={nav}>
              New
            </NavLink>
            <NavLink to="/review" className={nav}>
              Review
            </NavLink>
          </nav>
        </div>
      </header>
      {usingMocks && (
        <p className="no-print bg-ink px-4 py-1 text-center text-sm text-white">
          Sample data mode. Nothing shown here is a real result.
        </p>
      )}
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/screen" element={<NewScreening />} />
          <Route path="/result/:id" element={<ResultLayout />}>
            <Route index element={<Result />} />
            <Route path="risk" element={<WhatIf />} />
            <Route path="report" element={<Report />} />
          </Route>
          <Route path="/review" element={<Review />} />
          <Route path="*" element={<p>Page not found. <Link className="text-action underline" to="/">Go to screenings</Link></p>} />
        </Routes>
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-6 text-sm text-muted">
        A screening aid for trained staff. It does not replace an eye examination.
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

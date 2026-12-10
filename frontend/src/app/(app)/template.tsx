/** Re-mounts on every top-level app navigation: a 200 ms fade, nothing more. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-in">{children}</div>;
}

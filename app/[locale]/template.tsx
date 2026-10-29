/** Re-mounts on every navigation, so each page gets a soft CSS entrance (no JS needed to reveal it). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>
}

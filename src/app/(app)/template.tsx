/** Re-mounts on every navigation inside the app, so each page arrives with the same short rise. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}

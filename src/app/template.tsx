// Re-mounts on every navigation, so each page fades in like the original site's page transitions.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 animate-fade-in flex-col">{children}</div>;
}

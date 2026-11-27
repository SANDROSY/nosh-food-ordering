// Shared Tailwind class strings so buttons, inputs and cards look the same everywhere.
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-accent text-accent-fg hover:bg-accent-strong`;
export const btnSecondary = `${btn} border border-line bg-background hover:bg-subtle`;
export const btnDanger = `${btn} border border-bad/40 text-bad hover:bg-bad/10`;
export const btnSmall =
  "inline-flex items-center justify-center rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:bg-subtle disabled:opacity-50";
export const input =
  "w-full rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";
export const label = "flex flex-col gap-1.5 text-sm font-medium";
export const card = "rounded-xl border border-line bg-background";
export const container = "mx-auto w-full max-w-6xl px-4";

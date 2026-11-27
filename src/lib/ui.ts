// Shared Tailwind class strings so buttons, inputs and cards look the same everywhere.
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-[15px] font-semibold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-accent text-accent-fg shadow-lg shadow-accent/25 hover:-translate-y-0.5 hover:bg-accent-strong`;
export const btnSecondary = `${btn} border border-line bg-background hover:bg-subtle`;
/** Outline button for use on dark photo backgrounds. */
export const btnOnDark = `${btn} border border-white/40 text-white backdrop-blur hover:-translate-y-0.5 hover:bg-white/10`;
export const btnDanger = `${btn} border border-bad/40 text-bad hover:bg-bad/10`;
export const btnSmall =
  "inline-flex items-center justify-center rounded-md border border-line px-2.5 py-1 text-xs font-semibold hover:bg-subtle disabled:opacity-50";
export const input =
  "w-full rounded-lg border border-line bg-background px-3 py-2.5 text-[15px] outline-none transition-shadow focus:border-accent focus:ring-2 focus:ring-accent/30";
export const label = "flex flex-col gap-1.5 text-sm font-semibold";
export const card = "rounded-2xl border border-line bg-background shadow-sm";
export const container = "mx-auto w-full max-w-6xl px-4";

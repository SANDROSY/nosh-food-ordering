import Image from "next/image";
import { Reveal } from "@/components/reveal";
import { site } from "@/config/site";
import { btnPrimary, container } from "@/lib/ui";

const dev = site.developer;

export function GitHubIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

/** "Meet the developer" section on the home page. */
export function MeetTheDeveloper() {
  const [main, second] = dev.photos;
  const initials = dev.name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("");
  return (
    <section className="py-20">
      <div
        className={`${container} grid items-center gap-14 md:grid-cols-[minmax(0,400px)_1fr] md:gap-16`}
      >
        <Reveal>
          <div className="relative mx-auto w-full max-w-xs sm:max-w-sm">
            <div aria-hidden className="absolute -inset-3 rotate-3 rounded-3xl bg-accent/20" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl">
              {main ? (
                <Image
                  src={main}
                  alt={`${dev.name}, ${dev.title}`}
                  fill
                  sizes="(min-width: 768px) 400px, 90vw"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />
              ) : (
                // Shown until her photos are added in site.ts.
                <div
                  role="img"
                  aria-label={dev.name}
                  className="grid size-full place-items-center bg-gradient-to-br from-accent via-accent-strong to-ink"
                >
                  <span className="font-script text-8xl text-white drop-shadow-lg">{initials}</span>
                </div>
              )}
            </div>
            {second && (
              <div className="absolute -bottom-6 -right-6 hidden size-36 overflow-hidden rounded-2xl border-4 border-background shadow-xl sm:block">
                <Image src={second} alt="" fill sizes="144px" className="object-cover" />
              </div>
            )}
          </div>
        </Reveal>

        <Reveal delay={150}>
          <div className="flex flex-col items-start gap-4">
            <p className="font-script text-3xl text-accent">Meet the developer</p>
            <h2 className="text-4xl font-bold tracking-tight">{dev.name}</h2>
            <p className="text-lg font-semibold text-muted">{dev.title}</p>
            <p className="max-w-xl text-muted">{dev.bio}</p>
            <ul className="flex flex-wrap gap-2" aria-label="Built with">
              {dev.stack.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-line px-3 py-1 text-sm font-semibold"
                >
                  {tech}
                </li>
              ))}
            </ul>
            <a href={dev.github} target="_blank" rel="noopener noreferrer" className={btnPrimary}>
              <GitHubIcon />
              View on GitHub
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** One-line credit for the footer. */
export function FooterCredit() {
  return (
    <span>
      Designed &amp; built by{" "}
      <a
        href={dev.github}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline"
      >
        {dev.name}
        <GitHubIcon className="size-3.5" />
      </a>
    </span>
  );
}

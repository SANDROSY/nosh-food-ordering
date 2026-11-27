import Link from "next/link";
import { btnPrimary } from "@/lib/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-5xl font-bold text-accent">404</p>
      <h1 className="text-xl font-semibold">We couldn&apos;t find that page</h1>
      <Link href="/" className={btnPrimary}>
        Back to the store
      </Link>
    </div>
  );
}

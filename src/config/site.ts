// Single place for brand, locale and credit settings.
export const site = {
  name: "Nosh",
  tagline: "Food from local restaurants, delivered.",
  currency: "USD",
  locale: "en-US",
  developer: {
    name: "Sandra Mukwati",
    title: "Full-Stack Developer",
    github: "https://github.com/SANDROSY",
    // Photos live in public/images/team/; the first is the main portrait.
    // Until photos are added, the section shows her initials instead.
    // e.g. ["/images/team/sandra-1.jpg", "/images/team/sandra-2.jpg"]
    photos: [] as string[],
    bio: "Sandra designed and built Nosh: the storefront customers order from, the admin panel restaurants are managed in, and a secure Supabase database that checks every price and permission on the server.",
    stack: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL", "Tailwind CSS"],
  },
} as const;

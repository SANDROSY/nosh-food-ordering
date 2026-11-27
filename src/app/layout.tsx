import type { Metadata } from "next";
import { Give_You_Glory, Source_Sans_3 } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { site } from "@/config/site";
import "./globals.css";

const body = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});

// Hand-written accent font for big headings, as on the original site.
const script = Give_You_Glory({
  variable: "--font-glory",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${script.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-[17px]">
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <SiteHeader />
        <main className="flex flex-1 flex-col">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

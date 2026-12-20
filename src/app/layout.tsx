import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Film } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MoodFlix — Ruh Haline Göre Spoiler'sız Film Önerileri",
    template: "%s | MoodFlix",
  },
  description:
    "Ruh halini anlat, sana uygun doğrulanmış film önerileri al ve izlemeden önce spoiler vermeyen asistanla sohbet et.",
  applicationName: "MoodFlix",
  openGraph: {
    title: "MoodFlix — Ruh Haline Göre Spoiler'sız Film Önerileri",
    description:
      "Ruh haline göre film önerileri ve izlemeden önce spoiler vermeyen sinema sohbeti.",
    locale: "tr_TR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfbf8" },
    { media: "(prefers-color-scheme: dark)", color: "#12131a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-md"
        >
          İçeriğe atla
        </a>
        <header className="sticky top-0 z-10 border-b border-border/80 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-lg font-bold tracking-tight text-foreground"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Film className="size-5" aria-hidden="true" />
              </span>
              <span>MoodFlix</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 flex-col">{children}</div>

        <footer className="border-t border-border/70 py-6 text-center text-xs text-muted-foreground">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            MoodFlix — Ruh haline göre film keşfi ve spoiler&apos;sız sohbet.
          </div>
        </footer>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "API Guardian — Predict Breakage. Migrate Smarter. Deploy Safer.",
  description:
    "An intelligent developer workspace that detects API risks, maps dependencies, automates migrations, and helps teams ship safer integrations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-canvas text-ink-primary selection:bg-accent-violet/30 selection:text-ink-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

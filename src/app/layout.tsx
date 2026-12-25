import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Host_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "react-hot-toast";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-host",
  display: "swap",
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-atkinson-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CV Analyzer, resume against the role",
  description:
    "Compare a PDF resume against a job description on your own Gemini or OpenRouter API key, stored in per-account folders on a Go backend.",
};

const colourwayScript = `
(function() {
  try {
    var saved = localStorage.getItem('cv_console_colourway');
    if (saved === 'paper') {
      document.documentElement.setAttribute('data-colourway', 'paper');
    } else {
      document.documentElement.setAttribute('data-colourway', 'graphite');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-colourway="graphite"
      suppressHydrationWarning
      className={cn("h-full", hostGrotesk.variable, atkinsonMono.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: colourwayScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--color-paper-2)",
              color: "var(--color-ink)",
              border: "1px solid var(--color-rule-2)",
              borderRadius: "6px",
              boxShadow: "none",
              fontSize: "0.875rem",
            },
          }}
        />
      </body>
    </html>
  );
}

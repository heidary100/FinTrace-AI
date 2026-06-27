import type { Metadata } from "next";
import { Inter, IBM_Plex_Serif, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { Header, Footer } from "@/features/layout";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const plexSerif = IBM_Plex_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FinTrace AI — Evidence-Based Autonomous Financial Intelligence",
  description:
    "An autonomous financial intelligence platform by [University] AI Lab. Retrieves SEC filings, extracts structured financial data, performs quantitative analysis, and generates transparent evidence-backed research reports. Not a chatbot — a research-grade analysis system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plexSerif.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Header />
        <main className="flex flex-1 flex-col animate-page-load">{children}</main>
        <Footer />
        <Toaster
          position="bottom-right"
          theme="dark"
          toastOptions={{
            className: "text-sm",
          }}
        />
      </body>
    </html>
  );
}

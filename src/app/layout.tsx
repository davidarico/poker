import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { GameProvider } from "@/context/GameContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Poker Chips",
  description: "Track chips and actions for in-person poker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-stone-950 text-stone-100`}
      >
        <GameProvider>
          <nav className="border-b border-stone-700 px-4 py-3 flex items-center justify-between">
            <Link href="/" className="text-lg font-semibold text-amber-400">
              Poker Chips
            </Link>
            <Link
              href="/admin"
              className="text-sm text-stone-400 hover:text-stone-200"
            >
              Admin
            </Link>
          </nav>
          {children}
        </GameProvider>
      </body>
    </html>
  );
}

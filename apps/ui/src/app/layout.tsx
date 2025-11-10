import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Plans → Estimate",
  description: "Blueprint takeoffs with epoxy and cove base estimating",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <html lang="en">
        <body className={`${geistSans.variable} ${geistMono.variable} bg-slate-100 antialiased`}>
          <div className="min-h-screen">
            <header className="border-b bg-white/90 backdrop-blur">
              <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                <a href="/" className="text-lg font-semibold text-foreground">
                  Plans → Estimate
                </a>
                <div className="flex gap-4 text-sm font-medium text-muted-foreground">
                  <a href="/" className="hover:text-primary">Home</a>
                  <a href="/measure" className="hover:text-primary">Measure</a>
                  <a href="/estimate" className="hover:text-primary">Estimate</a>
                  <a href="/settings" className="hover:text-primary">Settings</a>
                </div>
              </nav>
            </header>
            {children}
          </div>
        </body>
      </html>
  );
}

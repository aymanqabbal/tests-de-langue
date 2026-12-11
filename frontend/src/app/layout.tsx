import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: {
    default: "Réservation de tests de langue",
    template: "%s · Réservation de tests de langue",
  },
  description:
    "Consultez les sessions de tests de langue, réservez votre place et gérez vos réservations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* Browser extensions add attributes to <body>: don't report them as hydration errors */}
      <body className="flex min-h-full flex-col bg-zinc-50 font-sans text-zinc-900" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

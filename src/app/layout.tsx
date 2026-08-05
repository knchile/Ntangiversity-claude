import type { Metadata } from "next";
import { Archivo, Source_Serif_4, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const display = Archivo({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});
const body = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-body",
  display: "swap",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ntangiversity — Learn AI, digital skills, and how to earn from them",
  description:
    "An online learning academy for AI, digital skills, entrepreneurship, and income generation, built for Zambia and Africa.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unreadCount = user
    ? await prisma.notificationLog.count({ where: { userId: user.id, readAt: null } })
    : 0;
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        {/* Safety net for the <Reveal> scroll-fade-in component: if JS never
            runs (disabled, blocked, failed to load), content wrapped in
            `.reveal` would otherwise stay permanently at opacity:0. */}
        <noscript>
          <style>{`.reveal { opacity: 1 !important; transform: none !important; }`}</style>
        </noscript>
      </head>
      <body className="font-body min-h-screen flex flex-col">
        <Nav user={user ? { fullName: user.fullName, role: user.role } : null} unreadCount={unreadCount} />
        <main className="flex-1">{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}

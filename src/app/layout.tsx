import type { Metadata } from "next";
import { Suspense } from "react";
import Script from "next/script";
import { Archivo, Source_Serif_4, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
import { AutoRefresh } from "@/components/AutoRefresh";
import { MetaPixelPageviews } from "@/components/MetaPixelPageviews";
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

// Meta (Facebook) Pixel — not a secret, it's visible in every page's source
// to anyone who looks, so it's hardcoded here rather than pulled from an
// env var (same approach as the WhatsApp community link elsewhere in the
// app). Only loaded in production so local dev and preview deployments
// don't pollute the Ads Manager / Events Manager data with test traffic.
const META_PIXEL_ID = "1353808230202112";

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
        {process.env.NODE_ENV === "production" && (
          <>
            <Script id="meta-pixel" strategy="afterInteractive">
              {`
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${META_PIXEL_ID}');
                fbq('track', 'PageView');
              `}
            </Script>
            <noscript>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                height="1"
                width="1"
                alt=""
                style={{ display: "none" }}
                src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
              />
            </noscript>
            <Suspense fallback={null}>
              <MetaPixelPageviews />
            </Suspense>
          </>
        )}
        {/* Keeps the notification bell (new chat messages, escalations, etc.)
            live-updating while an admin browses anywhere on the site, not
            just after they next navigate — so a new live-chat message
            actually surfaces without them needing to already be watching
            /admin/chats. */}
        {user?.role === "admin" && <AutoRefresh intervalMs={20000} />}
        <Nav user={user ? { fullName: user.fullName, role: user.role } : null} unreadCount={unreadCount} />
        <main className="flex-1">{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}

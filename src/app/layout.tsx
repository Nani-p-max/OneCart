import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LaunchSplash } from "@/components/LaunchSplash";
import { Providers } from "@/components/Providers";
import { PwaProvider } from "@/components/PwaRegistrar";
import { SPLASH_SESSION_KEY } from "@/lib/launch-splash";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneCart — Every store cart in one place",
  description:
    "Save product links from Amazon, Myntra, Flipkart, Zara, and any online store into one searchable cart.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "OneCart",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f2ed",
  width: "device-width",
  initialScale: 1,
};

const PREPAINT_SPLASH_SCRIPT = `(function(){try{var p=window.location.pathname;if(p!=="/")return;var q=new URLSearchParams(window.location.search);var sp=q.get("splash")==="1";var ps=q.get("source")==="pwa";var st=window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||Boolean(navigator.standalone);var played=sessionStorage.getItem("${SPLASH_SESSION_KEY}")==="1";if(sp||((st||ps)&&!played)){document.documentElement.dataset.launchSplash="pending";}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: PREPAINT_SPLASH_SCRIPT }}
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <div aria-hidden="true" className="launch-splash-prepaint" />
        <Providers>
          <PwaProvider>
            <LaunchSplash />
            {children}
          </PwaProvider>
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { RegisterServiceWorker } from "@/components/register-sw";
import { DEFAULT_THEME, THEME_SCRIPT } from "@/lib/themes";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ja Morant",
  description: "Your weekly workout plan, saved on your phone.",
  appleWebApp: {
    capable: true,
    title: "Ja Morant",
    statusBarStyle: "black-translucent",
  },
  // Stops iOS turning numbers like "3 10 45" into phone links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#110e11",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below changes data-theme before React loads, hence suppressHydrationWarning.
    <html lang="en" data-theme={DEFAULT_THEME} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <div aria-hidden className="glow fixed inset-x-0 top-0 h-[400px]" />
        {/* Keeps scrolled content from showing behind the iPhone status bar. */}
        <div
          aria-hidden
          className="glow fixed inset-x-0 top-0 z-30 h-safe-t"
        />
        <div className="relative mx-auto max-w-[430px] pl-[max(var(--gutter),env(safe-area-inset-left))] pr-[max(var(--gutter),env(safe-area-inset-right))] pt-safe-t md:max-w-3xl lg:max-w-5xl">
          {children}
        </div>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { RegisterServiceWorker } from "@/components/register-sw";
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
  themeColor: "#0c0f0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <div aria-hidden className="glow fixed inset-x-0 top-0 h-[400px]" />
        {/* Keeps scrolled content from showing behind the iPhone status bar. */}
        <div
          aria-hidden
          className="glow fixed inset-x-0 top-0 z-30 h-safe-t"
        />
        <div className="relative mx-auto max-w-[430px] px-4 pt-safe-t">{children}</div>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}

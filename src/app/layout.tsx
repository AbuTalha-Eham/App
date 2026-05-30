import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "OpsPilot AI — AI Operations Assistant for Service Businesses",
    template: "%s · OpsPilot AI",
  },
  description:
    "OpsPilot AI helps painters, tree care, landscapers, roofers, cleaners, and contractors win more jobs with AI estimates, scheduling, invoicing, and follow-ups.",
  keywords: [
    "field service software",
    "AI estimates",
    "contractor CRM",
    "job scheduling",
    "invoicing",
  ],
  openGraph: {
    title: "OpsPilot AI",
    description:
      "The AI Operations Assistant for small service businesses.",
    url: appUrl,
    siteName: "OpsPilot AI",
    type: "website",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1018" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

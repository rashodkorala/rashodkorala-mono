import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://cms.rashodkorala.com"),
  title: "Personal CMS",
  description: "A personal content management system for managing projects and photography",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Personal CMS",
    description: "A personal content management system",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Personal CMS",
    description: "A personal content management system",
  },
};

// Not the geist package: vinext leaves its relative font path unresolved, so the font 404s.
const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark" style={{ colorScheme: "dark" }}>
      <body className={`${geistSans.variable} ${geistSans.className} antialiased bg-background text-foreground`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
          storageKey="theme-preference"
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

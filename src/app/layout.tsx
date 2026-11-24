import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ThemeKeeper } from "@/components/theme-keeper";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "APVID.COM — the central repository for AI video",
    template: "%s · APVID.COM",
  },
  description:
    "A collection of AI video tools and creators, ranked by verified visitor clicks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
      // The theme script adds `.dark` and `color-scheme` before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="flex min-h-full flex-col"
        // Extensions such as Grammarly add attributes to <body> before React hydrates.
        // Only this element's own attributes are ignored, not its children.
        suppressHydrationWarning
      >
        <ThemeKeeper />
        {children}
      </body>
    </html>
  );
}

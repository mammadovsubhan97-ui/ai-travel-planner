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

const title = "AI Travel Planner | Personalized Day-by-Day Itineraries";
const description =
  "Plan a trip with AI. Get a personalized day-by-day itinerary with activities, meals, maps, live weather, and budget estimates.";

export const metadata: Metadata = {
  metadataBase: new URL("https://ai-travel-planner-subhan.vercel.app"),
  title: {
    default: title,
    template: "%s | AI Travel Planner",
  },
  description,
  applicationName: "AI Travel Planner",
  authors: [
    {
      name: "Subhan Mammadov",
      url: "https://github.com/mammadovsubhan97-ui",
    },
  ],
  creator: "Subhan Mammadov",
  openGraph: {
    type: "website",
    siteName: "AI Travel Planner",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

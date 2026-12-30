import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { FeedbackRoot } from "@/components/ui/feedback";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HireReady — AI Resume Builder & ATS Checker",
  description: "Build an ATS-friendly resume, check it against any job description, and improve every bullet point with AI.",
  openGraph: {
    title: "HireReady — AI Resume Builder & ATS Checker",
    description: "See your ATS score for a real job, find missing keywords, and fix weak bullet points with AI. Free for students.",
    type: "website",
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

// Runs before first paint so the saved theme never flashes (see Next.js "Preventing flash" guide).
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <FeedbackRoot />
      </body>
    </html>
  );
}

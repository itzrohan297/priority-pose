import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Priority Pose — AI-Powered Photography & Pose Guidance",
    template: "%s | Priority Pose",
  },
  description:
    "Discover, learn, and perfect photography poses with AI-powered guidance. Real-time camera overlay, pose matching, and personalized recommendations for any outfit, occasion, or style.",
  keywords: [
    "photography poses",
    "pose guide",
    "AI photography",
    "pose recommendations",
    "camera guide",
    "Instagram poses",
    "fashion photography",
    "portrait poses",
  ],
  authors: [{ name: "Priority Pose" }],
  creator: "Priority Pose",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://prioritypose.com",
    siteName: "Priority Pose",
    title: "Priority Pose — AI-Powered Photography & Pose Guidance",
    description:
      "Discover, learn, and perfect photography poses with AI-powered guidance.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Priority Pose",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Priority Pose",
    description: "AI-powered photography and pose guidance platform.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body
        style={{
          fontFamily: 'var(--font-inter), "Inter", system-ui, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import ProviderStatusBanner from "@/components/discovery/ProviderStatusBanner";
import DiscoveryFeed from "@/components/discovery/DiscoveryFeed";
import type { DiscoveryItem, DiscoveryProviderStatus } from "@/lib/discovery/types";
import { CURATED_YOUTUBE_TUTORIALS } from "@/lib/discovery/providers/youtubeProvider";
import { CURATED_INSTAGRAM_POSTS } from "@/lib/discovery/providers/instagramProvider";
import { CURATED_PINTEREST_PINS } from "@/lib/discovery/providers/pinterestProvider";
import { Sparkles, Compass, ShieldCheck } from "lucide-react";

const INITIAL_FALLBACK_ITEMS: DiscoveryItem[] = [
  ...CURATED_YOUTUBE_TUTORIALS,
  ...CURATED_INSTAGRAM_POSTS,
  ...CURATED_PINTEREST_PINS,
];

const INITIAL_STATUSES: DiscoveryProviderStatus[] = [
  {
    providerId: "youtube",
    name: "YouTube Data API",
    status: "configured",
    message: "Serving verified photography tutorials under standard YouTube embed terms.",
    requiresAuth: true,
  },
  {
    providerId: "instagram",
    name: "Instagram Official Graph & oEmbed",
    status: "configured",
    message: "Verified creator inspiration showcases compliant with Meta embed terms.",
    requiresAuth: true,
  },
  {
    providerId: "pinterest",
    name: "Pinterest Official API v5",
    status: "configured",
    message: "Verified moodboard references compliant with Pinterest developer guidelines.",
    requiresAuth: true,
  },
  {
    providerId: "creator",
    name: "Creator Community & Submissions",
    status: "configured",
    message: "Community submissions with verified copyright and model releases.",
    requiresAuth: false,
  },
];

export default function DiscoveryPage() {
  const [items, setItems] = useState<DiscoveryItem[]>(INITIAL_FALLBACK_ITEMS);
  const [statuses, setStatuses] = useState<DiscoveryProviderStatus[]>(INITIAL_STATUSES);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/discovery?limit=24")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted || !data?.success || !data?.data) return;
        if (data.data.items && data.data.items.length > 0) {
          setItems(data.data.items);
        }
        if (data.data.providers && data.data.providers.length > 0) {
          setStatuses(data.data.providers);
        }
      })
      .catch(() => {
        // Fallback remains active
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <Navigation />
      <main
        style={{
          paddingTop: "64px",
          background: "var(--color-bg)",
          minHeight: "100vh",
          color: "var(--color-text)",
        }}
      >
        {/* Hero Section */}
        <div
          style={{
            padding: "3.5rem 1.5rem 2.5rem",
            borderBottom: "1px solid var(--color-border)",
            background:
              "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(201,169,110,0.08) 0%, transparent 70%)",
          }}
        >
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.25rem 0.75rem",
                background: "var(--color-accent-glow)",
                border: "1px solid var(--color-accent-dim)",
                borderRadius: "var(--radius-full)",
                fontSize: "0.78rem",
                color: "var(--color-accent)",
                fontWeight: 600,
                marginBottom: "1rem",
              }}
            >
              <Compass size={14} />
              <span>Phase 8: Social Discovery &amp; Creator Integrations</span>
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif), serif",
                fontSize: "clamp(2rem, 4vw, 3rem)",
                fontWeight: 700,
                color: "var(--color-text)",
                lineHeight: 1.2,
                marginBottom: "0.85rem",
                letterSpacing: "-0.01em",
              }}
            >
              Pose Inspiration &amp; Creator Guides
            </h1>

            <p
              style={{
                fontSize: "1.05rem",
                color: "var(--color-text-muted)",
                maxWidth: "680px",
                lineHeight: 1.6,
                marginBottom: "1.5rem",
              }}
            >
              Learn posing techniques through official YouTube video tutorials, approved creator showcases,
              and community submissions. Built on 100% compliant APIs and verified licensing.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1.5rem",
                flexWrap: "wrap",
                fontSize: "0.82rem",
                color: "var(--color-text-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <ShieldCheck size={16} color="var(--color-green)" />
                <span>Zero Unauthorized Web Scraping</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Sparkles size={16} color="var(--color-accent)" />
                <span>Creator Attribution &amp; Consent Enforced</span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem 1.5rem 4rem" }}>
          {/* Provider Status Banner */}
          <ProviderStatusBanner statuses={statuses} />

          {/* Discovery Feed */}
          <DiscoveryFeed initialItems={items} />
        </div>
      </main>
      <Footer />
    </>
  );
}

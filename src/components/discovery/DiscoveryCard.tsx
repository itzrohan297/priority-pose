"use client";

import React from "react";
import { Play, Eye, Bookmark } from "lucide-react";
import type { DiscoveryItem } from "@/lib/discovery/types";

interface DiscoveryCardProps {
  item: DiscoveryItem;
  onClick: (item: DiscoveryItem) => void;
}

export default function DiscoveryCard({ item, onClick }: DiscoveryCardProps) {
  const isVideo = item.contentType === "tutorial" || !!item.embedUrl;

  const getPlatformBadge = () => {
    switch (item.platform) {
      case "youtube":
        return { label: "YouTube", bg: "rgba(224, 82, 82, 0.15)", color: "var(--color-red)" };
      case "instagram":
        return { label: "Instagram", bg: "rgba(180, 50, 160, 0.15)", color: "#d62976" };
      case "pinterest":
        return { label: "Pinterest", bg: "rgba(230, 0, 35, 0.15)", color: "#e60023" };
      default:
        return { label: "Community", bg: "rgba(201, 169, 110, 0.15)", color: "var(--color-accent)" };
    }
  };

  const badge = getPlatformBadge();

  return (
    <div
      onClick={() => onClick(item)}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = "var(--color-accent-dim)";
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.5)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "var(--color-border)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* Thumbnail Container */}
      <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", background: "var(--color-surface-2)", overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.mediaUrl}
          alt={item.title}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            transition: "transform 0.3s ease",
          }}
          loading="lazy"
        />

        {/* Platform Badge Overlay */}
        <div style={{ position: "absolute", top: "0.6rem", left: "0.6rem" }}>
          <span
            style={{
              fontSize: "0.68rem",
              fontWeight: 700,
              padding: "0.2rem 0.45rem",
              borderRadius: "4px",
              background: badge.bg,
              color: badge.color,
              backdropFilter: "blur(4px)",
              textTransform: "uppercase",
              letterSpacing: "0.03em",
              border: `1px solid ${badge.color}33`,
            }}
          >
            {badge.label}
          </span>
        </div>

        {/* Video / Play Overlay */}
        {isVideo && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "50%",
                background: "rgba(10, 10, 10, 0.8)",
                border: "1px solid rgba(255,255,255,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-white)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
              }}
            >
              <Play size={18} fill="currentColor" style={{ marginLeft: "2px" }} />
            </div>
          </div>
        )}

        {/* Duration Badge */}
        {item.duration && (
          <div style={{ position: "absolute", bottom: "0.5rem", right: "0.5rem" }}>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                padding: "0.15rem 0.35rem",
                borderRadius: "4px",
                background: "rgba(0,0,0,0.8)",
                color: "var(--color-cream)",
                fontFamily: "var(--font-mono), monospace",
              }}
            >
              {item.duration}
            </span>
          </div>
        )}
      </div>

      {/* Card Info */}
      <div style={{ padding: "1rem", display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
            <span
              style={{
                fontSize: "0.7rem",
                color: "var(--color-accent)",
                fontWeight: 600,
                textTransform: "capitalize",
              }}
            >
              {item.poseCategory || "General"}
            </span>

            {item.stats?.views && (
              <span style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", display: "flex", alignItems: "center", gap: "0.2rem" }}>
                <Eye size={12} />
                {(item.stats.views / 1000).toFixed(0)}k
              </span>
            )}
            {item.stats?.saves && (
              <span style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", display: "flex", alignItems: "center", gap: "0.2rem" }}>
                <Bookmark size={12} />
                {item.stats.saves}
              </span>
            )}
          </div>

          <h3
            style={{
              fontSize: "0.95rem",
              fontWeight: 600,
              color: "var(--color-text)",
              marginBottom: "0.4rem",
              lineHeight: 1.4,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.title}
          </h3>

          <p
            style={{
              fontSize: "0.8rem",
              color: "var(--color-text-muted)",
              lineHeight: 1.5,
              marginBottom: "0.75rem",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.description}
          </p>
        </div>

        {/* Creator & License Footer */}
        <div
          style={{
            paddingTop: "0.6rem",
            borderTop: "1px solid var(--color-border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "0.75rem",
          }}
        >
          <span style={{ color: "var(--color-cream)", fontWeight: 500 }}>
            {item.creator.name}
          </span>
          <span
            style={{
              color: "var(--color-text-subtle)",
              textTransform: "uppercase",
              fontSize: "0.65rem",
              letterSpacing: "0.02em",
            }}
          >
            {item.attribution.license}
          </span>
        </div>
      </div>
    </div>
  );
}

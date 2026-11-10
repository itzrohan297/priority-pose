"use client";

import React, { useState } from "react";
import { Info, CheckCircle2, AlertTriangle, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";
import type { DiscoveryProviderStatus } from "@/lib/discovery/types";

interface ProviderStatusBannerProps {
  statuses: DiscoveryProviderStatus[];
}

export default function ProviderStatusBanner({ statuses }: ProviderStatusBannerProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "1rem 1.25rem",
        marginBottom: "2rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          cursor: "pointer",
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "6px",
              background: "var(--color-accent-glow)",
              border: "1px solid var(--color-accent-dim)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--color-accent)",
            }}
          >
            <ShieldCheck size={16} />
          </div>
          <div>
            <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--color-text)" }}>
              Official Platform Integrations & Licensing Status
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
              Compliant API embeds & verified creator submissions only. No unauthorized web scraping.
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-label={expanded ? "Collapse provider status" : "Expand provider status"}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--color-text-muted)",
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            fontSize: "0.8rem",
            cursor: "pointer",
          }}
        >
          <span>{expanded ? "Hide Details" : "View Status"}</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {expanded && (
        <div
          style={{
            marginTop: "1.25rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "0.75rem",
          }}
        >
          {statuses.map((p) => {
            const isConfigured = p.status === "configured";
            const isRateLimited = p.status === "rate_limited";
            return (
              <div
                key={p.providerId}
                style={{
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.75rem 1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--color-text)" }}>
                    {p.name}
                  </span>
                  <span
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      padding: "0.15rem 0.45rem",
                      borderRadius: "4px",
                      textTransform: "uppercase",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      background: isConfigured
                        ? "rgba(82, 196, 122, 0.15)"
                        : isRateLimited
                        ? "rgba(245, 166, 35, 0.15)"
                        : "rgba(201, 169, 110, 0.12)",
                      color: isConfigured
                        ? "var(--color-green)"
                        : isRateLimited
                        ? "#f5a623"
                        : "var(--color-accent)",
                    }}
                  >
                    {isConfigured ? (
                      <CheckCircle2 size={12} />
                    ) : isRateLimited ? (
                      <AlertTriangle size={12} />
                    ) : (
                      <Info size={12} />
                    )}
                    {p.status}
                  </span>
                </div>
                <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", lineHeight: 1.4 }}>
                  {p.message}
                </p>
                {p.quotaRemainingEstimated && (
                  <span style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", fontStyle: "italic" }}>
                    Quota: {p.quotaRemainingEstimated}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

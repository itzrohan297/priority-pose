"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { X, ExternalLink, Camera, ShieldCheck, CheckCircle } from "lucide-react";
import type { DiscoveryItem } from "@/lib/discovery/types";

interface TutorialModalProps {
  item: DiscoveryItem | null;
  onClose: () => void;
}

export default function TutorialModal({ item, onClose }: TutorialModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (item) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-xl)",
          maxWidth: "840px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
          boxShadow: "0 20px 50px rgba(0,0,0,0.8)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          style={{
            position: "absolute",
            top: "1rem",
            right: "1rem",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid var(--color-border)",
            borderRadius: "50%",
            width: "36px",
            height: "36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--color-text)",
            cursor: "pointer",
            zIndex: 10,
            transition: "all 0.15s ease",
          }}
        >
          <X size={18} />
        </button>

        {/* Video Player or Media Embed */}
        <div style={{ position: "relative", width: "100%", background: "#000", borderTopLeftRadius: "var(--radius-xl)", borderTopRightRadius: "var(--radius-xl)", overflow: "hidden" }}>
          {item.embedUrl ? (
            <div style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}>
              <iframe
                src={item.embedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  border: 0,
                }}
              />
            </div>
          ) : (
            <div style={{ maxHeight: "420px", display: "flex", justifyContent: "center", background: "#050505" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.mediaUrl}
                alt={item.title}
                style={{ maxHeight: "420px", width: "auto", objectFit: "contain" }}
              />
            </div>
          )}
        </div>

        {/* Content Body */}
        <div style={{ padding: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                padding: "0.2rem 0.5rem",
                borderRadius: "4px",
                textTransform: "uppercase",
                background:
                  item.platform === "youtube"
                    ? "rgba(224, 82, 82, 0.15)"
                    : item.platform === "instagram"
                    ? "rgba(180, 50, 160, 0.15)"
                    : item.platform === "pinterest"
                    ? "rgba(230, 0, 35, 0.15)"
                    : "rgba(201, 169, 110, 0.15)",
                color:
                  item.platform === "youtube"
                    ? "var(--color-red)"
                    : item.platform === "instagram"
                    ? "#d62976"
                    : item.platform === "pinterest"
                    ? "#e60023"
                    : "var(--color-accent)",
              }}
            >
              {item.platform}
            </span>

            {item.duration && (
              <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                ⏱ {item.duration}
              </span>
            )}

            {item.poseCategory && (
              <span
                style={{
                  fontSize: "0.72rem",
                  background: "var(--color-surface-2)",
                  color: "var(--color-cream)",
                  padding: "0.2rem 0.5rem",
                  borderRadius: "4px",
                  border: "1px solid var(--color-border)",
                  textTransform: "capitalize",
                }}
              >
                {item.poseCategory}
              </span>
            )}
          </div>

          <h2
            style={{
              fontFamily: "var(--font-serif), serif",
              fontSize: "1.4rem",
              fontWeight: 700,
              color: "var(--color-text)",
              marginBottom: "0.5rem",
            }}
          >
            {item.title}
          </h2>

          <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
            {item.description}
          </p>

          {/* Creator & Attribution Card */}
          <div
            style={{
              background: "var(--color-surface-2)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              padding: "1rem",
              marginBottom: "1.25rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "var(--color-accent-dim)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--color-text)",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                  }}
                >
                  {item.creator.name.charAt(0)}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--color-text)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    {item.creator.name}
                    {item.creator.verified && <CheckCircle size={13} color="var(--color-accent)" />}
                  </div>
                  {item.creator.handle && (
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                      {item.creator.handle}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    fontSize: "0.8rem",
                    color: "var(--color-accent)",
                    textDecoration: "none",
                    padding: "0.35rem 0.65rem",
                    borderRadius: "4px",
                    background: "var(--color-accent-glow)",
                    border: "1px solid var(--color-accent-dim)",
                  }}
                >
                  <span>Open Original</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>

            {/* Legal Notice */}
            <div
              style={{
                marginTop: "0.75rem",
                paddingTop: "0.75rem",
                borderTop: "1px solid var(--color-border)",
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
                fontSize: "0.75rem",
                color: "var(--color-text-subtle)",
              }}
            >
              <ShieldCheck size={14} color="var(--color-text-muted)" style={{ marginTop: "2px", flexShrink: 0 }} />
              <div>
                <strong>{item.attribution.authorText}</strong>. License:{" "}
                <span style={{ textTransform: "uppercase" }}>{item.attribution.license}</span>.{" "}
                {item.attribution.disclaimer}
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {item.tags.map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: "0.72rem",
                    background: "var(--color-surface-3)",
                    color: "var(--color-text-muted)",
                    padding: "0.2rem 0.5rem",
                    borderRadius: "4px",
                  }}
                >
                  #{t}
                </span>
              ))}
            </div>

            {item.relatedPoseSlug ? (
              <Link
                href={`/camera?pose=${item.relatedPoseSlug}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  background: "var(--color-accent)",
                  color: "var(--color-bg)",
                  padding: "0.5rem 1rem",
                  borderRadius: "var(--radius-md)",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  textDecoration: "none",
                }}
              >
                <Camera size={16} />
                <span>Practice in Camera Studio</span>
              </Link>
            ) : (
              <Link
                href="/camera"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  background: "var(--color-accent)",
                  color: "var(--color-bg)",
                  padding: "0.5rem 1rem",
                  borderRadius: "var(--radius-md)",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  textDecoration: "none",
                }}
              >
                <Camera size={16} />
                <span>Open Camera Studio</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

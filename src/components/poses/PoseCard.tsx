"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Camera, Heart, Star } from "lucide-react";
import type { Pose } from "@/types";

interface PoseCardProps {
  pose: Pose;
  index?: number;
  compact?: boolean;
}

const difficultyColors: Record<string, string> = {
  beginner: "#52c47a",
  intermediate: "#c9a96e",
  advanced: "#e05252",
};

export default function PoseCard({ pose, index = 0, compact = false }: PoseCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "12px",
        overflow: "hidden",
        transition: "all 0.2s",
        cursor: "pointer",
      }}
      onHoverStart={(e) => {
        (e.target as HTMLElement).style?.setProperty?.("border-color", "var(--color-accent)");
      }}
      whileHover={{ y: -2 }}
    >
      {/* Illustration / Photography Area */}
      <Link href={`/poses/${pose.slug}`}>
        <div
          style={{
            aspectRatio: compact ? "4/3" : "3/4",
            background: "var(--color-surface-2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            overflow: "hidden",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          {pose.imageUrl && !imageError ? (
            <>
              <Image
                src={pose.imageUrl}
                alt={pose.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                style={{ objectFit: "cover", transition: "transform 0.3s ease" }}
                onError={() => setImageError(true)}
                priority={index < 4}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 40%)",
                  pointerEvents: "none",
                }}
              />
            </>
          ) : pose.svgIllustration ? (
            <div
              style={{ width: "60%", height: "80%", opacity: 0.9 }}
              dangerouslySetInnerHTML={{ __html: pose.svgIllustration }}
            />
          ) : (
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                border: "2px dashed var(--color-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-text-subtle)",
              }}
            >
              <Camera size={28} />
            </div>
          )}

          {/* Badges */}
          <div style={{ position: "absolute", top: "0.75rem", left: "0.75rem", display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
            {pose.featured && (
              <span style={{
                fontSize: "0.65rem", fontWeight: 700, background: "var(--color-accent)", color: "#0a0a0a",
                padding: "0.15rem 0.4rem", borderRadius: "4px", letterSpacing: "0.06em", textTransform: "uppercase",
              }}>
                Featured
              </span>
            )}
            {pose.trending && (
              <span style={{
                fontSize: "0.65rem", fontWeight: 700, background: "rgba(201,169,110,0.2)", color: "var(--color-accent)",
                padding: "0.15rem 0.4rem", borderRadius: "4px", letterSpacing: "0.06em", textTransform: "uppercase",
                border: "1px solid rgba(201,169,110,0.3)",
              }}>
                Trending
              </span>
            )}
          </div>

          {/* Difficulty */}
          <div style={{ position: "absolute", top: "0.75rem", right: "0.75rem" }}>
            <span style={{
              fontSize: "0.65rem", fontWeight: 600,
              color: difficultyColors[pose.difficulty],
              background: `${difficultyColors[pose.difficulty]}22`,
              padding: "0.15rem 0.4rem", borderRadius: "4px",
              textTransform: "capitalize",
              border: `1px solid ${difficultyColors[pose.difficulty]}44`,
            }}>
              {pose.difficulty}
            </span>
          </div>

          {/* Gender badge */}
          <div style={{ position: "absolute", bottom: "0.75rem", right: "0.75rem" }}>
            <span style={{
              fontSize: "0.65rem", fontWeight: 500, color: "var(--color-text-muted)",
              background: "rgba(0,0,0,0.6)", padding: "0.15rem 0.4rem", borderRadius: "4px",
              textTransform: "capitalize",
            }}>
              {pose.gender}
            </span>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: compact ? "0.875rem" : "1rem" }}>
          <h3
            style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: compact ? "0.9rem" : "1rem",
              fontWeight: 600,
              color: "var(--color-text)",
              marginBottom: "0.375rem",
              lineHeight: 1.3,
            }}
          >
            {pose.name}
          </h3>

          {!compact && (
            <p style={{
              fontSize: "0.8rem",
              color: "var(--color-text-muted)",
              lineHeight: 1.5,
              marginBottom: "0.75rem",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}>
              {pose.description}
            </p>
          )}

          {/* Tags */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginBottom: "0.75rem" }}>
            {pose.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: "0.7rem",
                  color: "var(--color-text-subtle)",
                  background: "var(--color-surface-3)",
                  padding: "0.1rem 0.4rem",
                  borderRadius: "4px",
                  textTransform: "capitalize",
                }}
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Footer */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", display: "flex", alignItems: "center", gap: "0.2rem" }}>
                <Heart size={11} /> {pose.saveCount || 0}
              </span>
              <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", display: "flex", alignItems: "center", gap: "0.2rem" }}>
                <Star size={11} /> {pose.viewCount ? (pose.viewCount / 1000).toFixed(1) + "K" : "0"}
              </span>
            </div>
            <span style={{
              fontSize: "0.75rem",
              color: "var(--color-accent)",
              fontWeight: 500,
            }}>
              {pose.cameraDistance?.replace("-", " ")} →
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

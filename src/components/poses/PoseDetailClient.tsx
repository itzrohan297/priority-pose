"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Camera, ChevronRight,
  Bookmark, AlignLeft, Eye, Info
} from "lucide-react";
import type { Pose } from "@/types";
import PoseCard from "./PoseCard";

interface PoseDetailClientProps {
  pose: Pose;
  similarPoses: Pose[];
}

const difficultyColors: Record<string, string> = {
  beginner: "#52c47a",
  intermediate: "#c9a96e",
  advanced: "#e05252",
};

export default function PoseDetailClient({ pose, similarPoses }: PoseDetailClientProps) {
  const [activeTab, setActiveTab] = useState<"instructions" | "photographer" | "details">("instructions");
  const [saved, setSaved] = useState(false);
  const [imageError, setImageError] = useState(false);

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "2rem", fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
        <Link href="/" style={{ color: "var(--color-text-muted)" }}>Home</Link>
        <ChevronRight size={12} />
        <Link href="/explore" style={{ color: "var(--color-text-muted)" }}>Explore</Link>
        <ChevronRight size={12} />
        <span style={{ color: "var(--color-text)" }}>{pose.name}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "3rem", alignItems: "start" }} className="pose-detail-grid">
        {/* Left: Illustration */}
        <div>
          {/* Pose Illustration */}
          <div style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "16px",
            aspectRatio: "3/4",
            display: "flex", alignItems: "center", justifyContent: "center",
            position: "relative", overflow: "hidden",
            marginBottom: "1rem",
          }}>
            {pose.imageUrl && !imageError ? (
              <>
                <Image
                  src={pose.imageUrl}
                  alt={pose.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{ objectFit: "cover" }}
                  onError={() => setImageError(true)}
                  priority
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 40%)",
                    pointerEvents: "none",
                  }}
                />
              </>
            ) : pose.svgIllustration ? (
              <div
                style={{ width: "55%", height: "75%", opacity: 0.95 }}
                dangerouslySetInnerHTML={{ __html: pose.svgIllustration }}
              />
            ) : (
              <Camera size={64} style={{ color: "var(--color-text-subtle)" }} />
            )}
            {/* Badges */}
            <div style={{ position: "absolute", top: "1rem", left: "1rem", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
              <span style={{
                fontSize: "0.7rem", fontWeight: 700,
                color: difficultyColors[pose.difficulty],
                background: `${difficultyColors[pose.difficulty]}22`,
                padding: "0.2rem 0.5rem", borderRadius: "5px",
                border: `1px solid ${difficultyColors[pose.difficulty]}44`,
                textTransform: "capitalize",
              }}>
                {pose.difficulty}
              </span>
              <span style={{
                fontSize: "0.7rem", fontWeight: 600, color: "var(--color-text-muted)",
                background: "rgba(0,0,0,0.6)", padding: "0.2rem 0.5rem", borderRadius: "5px",
                textTransform: "capitalize",
              }}>
                {pose.gender}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <Link
              href={`/camera?pose=${pose.slug}`}
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                padding: "0.75rem",
                background: "var(--color-accent)", color: "#0a0a0a",
                borderRadius: "10px", fontWeight: 600, fontSize: "0.875rem",
              }}
            >
              <Camera size={16} />
              Camera Studio
            </Link>
            <button
              onClick={() => setSaved(!saved)}
              style={{
                width: "44px", height: "44px",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: saved ? "rgba(201,169,110,0.15)" : "var(--color-surface)",
                border: `1px solid ${saved ? "var(--color-accent)" : "var(--color-border)"}`,
                borderRadius: "10px", cursor: "pointer",
                color: saved ? "var(--color-accent)" : "var(--color-text-muted)",
              }}
            >
              <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
            </button>
            <Link
              href={`/face-preview?pose=${pose.slug}`}
              style={{
                width: "44px", height: "44px",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "10px", cursor: "pointer",
                color: "var(--color-text-muted)",
              }}
            >
              <Eye size={16} />
            </Link>
          </div>

          {/* Quick Info */}
          <div style={{
            marginTop: "1.25rem",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "12px",
            padding: "1.25rem",
            display: "grid", gridTemplateColumns: "1fr 1fr",
            gap: "0.875rem",
          }}>
            {[
              { label: "Camera Angle", value: pose.cameraAngle?.replace("-", " ") },
              { label: "Distance", value: pose.cameraDistance?.replace("-", " ") },
              { label: "Occasion", value: pose.occasion[0] },
              { label: "Categories", value: pose.categories.slice(0, 2).join(", ") },
            ].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.2rem" }}>
                  {label}
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--color-text)", textTransform: "capitalize" }}>
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Content */}
        <div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <h1 style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "clamp(1.75rem, 3vw, 2.25rem)",
              fontWeight: 700, color: "var(--color-text)",
              marginBottom: "0.875rem", lineHeight: 1.2,
            }}>
              {pose.name}
            </h1>
            <p style={{ fontSize: "0.95rem", color: "var(--color-text-muted)", lineHeight: 1.75, marginBottom: "1.5rem" }}>
              {pose.description}
            </p>

            {/* Tags */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem", marginBottom: "2rem" }}>
              {pose.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: "0.75rem", color: "var(--color-text-muted)",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    padding: "0.2rem 0.625rem", borderRadius: "9999px",
                    textTransform: "capitalize",
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: "0", borderBottom: "1px solid var(--color-border)", marginBottom: "2rem" }}>
              {[
                { id: "instructions", label: "Instructions", icon: AlignLeft },
                { id: "photographer", label: "For Photographer", icon: Camera },
                { id: "details", label: "Details", icon: Info },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id as typeof activeTab)}
                  style={{
                    display: "flex", alignItems: "center", gap: "0.375rem",
                    padding: "0.75rem 1.25rem",
                    background: "none", border: "none", cursor: "pointer",
                    fontSize: "0.85rem", fontWeight: 500,
                    color: activeTab === id ? "var(--color-accent)" : "var(--color-text-muted)",
                    borderBottom: `2px solid ${activeTab === id ? "var(--color-accent)" : "transparent"}`,
                    marginBottom: "-1px",
                    transition: "all 0.15s",
                  }}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === "instructions" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {/* Body Instructions */}
                <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem" }}>
                  Body Positioning
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "2rem" }}>
                  {Object.entries(pose.bodyInstructions).map(([key, value]) => (
                    <div key={key} style={{
                      padding: "0.875rem",
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "10px",
                    }}>
                      <div style={{ fontSize: "0.68rem", color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.25rem" }}>
                        {key.replace(/([A-Z])/g, " $1").trim()}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                        {value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Step by step */}
                <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem" }}>
                  Step-by-Step Guide
                </h3>
                <ol style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem", listStyle: "none" }}>
                  {pose.stepByStep.map((step, i) => (
                    <li key={i} style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
                      <span style={{
                        flexShrink: 0, width: "26px", height: "26px",
                        background: "rgba(201,169,110,0.15)",
                        border: "1px solid rgba(201,169,110,0.3)",
                        borderRadius: "50%",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.75rem", fontWeight: 700, color: "var(--color-accent)",
                      }}>
                        {i + 1}
                      </span>
                      <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{step}</p>
                    </li>
                  ))}
                </ol>

                {/* Common Mistakes */}
                <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem" }}>
                  Common Mistakes to Avoid
                </h3>
                <ul style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  {pose.commonMistakes.map((mistake, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                      <div style={{ width: "8px", height: "8px", flexShrink: 0, marginTop: "6px", borderRadius: "50%", background: "var(--color-red)" }} />
                      <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{mistake}</p>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {activeTab === "photographer" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div style={{
                  padding: "1.5rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "12px",
                  marginBottom: "1.5rem",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <Camera size={16} style={{ color: "var(--color-accent)" }} />
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-accent)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      Photographer Notes
                    </span>
                  </div>
                  <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", lineHeight: 1.75 }}>
                    {pose.photographerInstructions}
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div style={{ padding: "1.25rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "12px" }}>
                    <h4 style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-accent)", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Lighting
                    </h4>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{pose.lightingTips}</p>
                  </div>
                  <div style={{ padding: "1.25rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "12px" }}>
                    <h4 style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-accent)", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Background
                    </h4>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{pose.backgroundSuggestions}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "details" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {[
                    { label: "Camera Angle", value: pose.cameraAngle?.replace("-", " ") },
                    { label: "Camera Distance", value: pose.cameraDistance?.replace("-", " ") },
                    { label: "Difficulty", value: pose.difficulty },
                    { label: "Gender Suitability", value: pose.gender },
                    { label: "Outfit Recommendations", value: pose.outfitTags.join(", ") },
                    { label: "Occasions", value: pose.occasion.join(", ") },
                    { label: "Categories", value: pose.categories.join(", ") },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      display: "flex", gap: "1rem",
                      padding: "0.875rem 1rem",
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "8px",
                    }}>
                      <span style={{ width: "160px", flexShrink: 0, fontSize: "0.8rem", color: "var(--color-text-subtle)", textTransform: "capitalize" }}>{label}</span>
                      <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", textTransform: "capitalize" }}>{value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Similar Poses */}
      {similarPoses.length > 0 && (
        <div style={{ marginTop: "5rem" }}>
          <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
            Similar Poses
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.25rem" }}>
            {similarPoses.map((p, i) => (
              <PoseCard key={p.id} pose={p} index={i} />
            ))}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .pose-detail-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

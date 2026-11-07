"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Calendar, Globe, Camera, Shirt, Lightbulb, Users,
  MapPin, Sparkles, ChevronDown, ChevronUp, Info
} from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import type { Festival, FestivalPose, FestivalOutfitRecommendation } from "@/types";
import {
  FESTIVAL_REGION_LABELS,
  FESTIVAL_CATEGORY_LABELS,
  FESTIVAL_MONTHS,
} from "@/data/festivals";

interface Props {
  festival: Festival;
}

const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  unisex: "Unisex",
  couple: "Couple",
  group: "Group & Family",
};

const GENDER_ICONS: Record<string, string> = {
  male: "👔",
  female: "👗",
  unisex: "🌟",
  couple: "💑",
  group: "👨‍👩‍👧‍👦",
};

export default function FestivalDetailClient({ festival }: Props) {
  const [expandedSection, setExpandedSection] = useState<string | null>("poses");
  const [selectedGender, setSelectedGender] = useState<string>("all");

  const monthLabel = festival.dateInfo.month
    ? FESTIVAL_MONTHS.find((m) => m.value === festival.dateInfo.month)?.label
    : null;

  // Group poses by gender
  const posesByGender = {
    male: festival.poses.filter((p) => p.gender === "male"),
    female: festival.poses.filter((p) => p.gender === "female"),
    unisex: festival.poses.filter((p) => p.gender === "unisex"),
    couple: festival.poses.filter((p) => p.gender === "couple"),
    group: festival.poses.filter((p) => p.gender === "group"),
  };

  const genderCounts = Object.entries(posesByGender).filter(([, poses]) => poses.length > 0);

  const filteredPoses =
    selectedGender === "all"
      ? festival.poses
      : festival.poses.filter((p) => p.gender === selectedGender);

  const toggleSection = (id: string) => {
    setExpandedSection(expandedSection === id ? null : id);
  };

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>

        {/* Hero Banner */}
        <div style={{
          background: festival.coverColor || "var(--color-surface-2)",
          position: "relative", overflow: "hidden",
          padding: "3rem 1.5rem",
        }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)" }} />
          <div style={{ maxWidth: "1280px", margin: "0 auto", position: "relative", zIndex: 1 }}>
            <Link
              href="/festivals"
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.5rem",
                fontSize: "0.8rem", color: "rgba(255,255,255,0.6)",
                marginBottom: "1.5rem",
              }}
            >
              <ArrowLeft size={14} /> All Festivals
            </Link>

            <div style={{ display: "flex", alignItems: "flex-end", gap: "1.5rem", flexWrap: "wrap" }}>
              <div style={{ fontSize: "3.5rem", lineHeight: 1 }}>{festival.emoji || "🎉"}</div>
              <div>
                <h1 style={{
                  fontFamily: "var(--font-playfair), serif",
                  fontSize: "clamp(1.75rem, 4vw, 2.75rem)",
                  fontWeight: 700, color: "#fff", marginBottom: "0.375rem",
                }}>
                  {festival.name}
                </h1>
                {festival.localName && (
                  <p style={{ fontSize: "1rem", color: "rgba(255,255,255,0.5)", marginBottom: "0.5rem" }}>
                    {festival.localName}
                  </p>
                )}
                <p style={{ fontSize: "0.95rem", color: "rgba(255,255,255,0.7)", maxWidth: "600px", lineHeight: 1.6 }}>
                  {festival.description}
                </p>
              </div>
            </div>

            {/* Meta badges */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1.5rem" }}>
              {monthLabel && (
                <span style={{ display: "flex", alignItems: "center", gap: "0.35rem", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)", padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", color: "rgba(255,255,255,0.8)" }}>
                  <Calendar size={12} /> {monthLabel}
                  {festival.dateInfo.isVariable && <span style={{ opacity: 0.6 }}>(variable)</span>}
                </span>
              )}
              {festival.region.slice(0, 3).map((r) => (
                <span key={r} style={{ display: "flex", alignItems: "center", gap: "0.35rem", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)", padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", color: "rgba(255,255,255,0.8)" }}>
                  <Globe size={11} /> {FESTIVAL_REGION_LABELS[r] || r}
                </span>
              ))}
              {festival.category.slice(0, 2).map((c) => (
                <span key={c} style={{ background: "rgba(201,169,110,0.25)", border: "1px solid rgba(201,169,110,0.4)", padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", color: "var(--color-accent)", textTransform: "capitalize" }}>
                  {FESTIVAL_CATEGORY_LABELS[c] || c}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "2rem" }} className="festival-detail-grid">

            {/* Left: Main content */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

              {/* About */}
              <SectionCard
                id="about"
                title="About this Festival"
                icon={<Info size={16} style={{ color: "var(--color-accent)" }} />}
                expanded={expandedSection === "about"}
                onToggle={toggleSection}
              >
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.75 }}>
                  {festival.longDescription}
                </p>
                {festival.dateInfo.isVariable && (
                  <div style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: "rgba(201,169,110,0.07)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: "8px", fontSize: "0.8rem", color: "var(--color-text-muted)", display: "flex", gap: "0.5rem" }}>
                    <Info size={13} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "1px" }} />
                    <span><strong style={{ color: "var(--color-accent)" }}>Variable date:</strong> {festival.dateInfo.note}</span>
                  </div>
                )}
              </SectionCard>

              {/* Poses */}
              <SectionCard
                id="poses"
                title={`Festival Poses (${festival.poses.length})`}
                icon={<Users size={16} style={{ color: "var(--color-accent)" }} />}
                expanded={expandedSection === "poses"}
                onToggle={toggleSection}
              >
                {/* Gender filter tabs */}
                <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
                  <GenderTab label="All" value="all" count={festival.poses.length} current={selectedGender} onClick={setSelectedGender} />
                  {genderCounts.map(([gender, poses]) => (
                    <GenderTab key={gender} label={`${GENDER_ICONS[gender] || ""} ${GENDER_LABELS[gender] || gender}`} value={gender} count={poses.length} current={selectedGender} onClick={setSelectedGender} />
                  ))}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                  {filteredPoses.map((pose) => (
                    <PoseItem key={pose.id} pose={pose} festivalSlug={festival.slug} />
                  ))}
                  {filteredPoses.length === 0 && (
                    <p style={{ fontSize: "0.875rem", color: "var(--color-text-subtle)", textAlign: "center", padding: "1.5rem" }}>
                      No poses found for this filter.
                    </p>
                  )}
                </div>
              </SectionCard>

              {/* Photography Tips */}
              <SectionCard
                id="photography"
                title="Photography Tips"
                icon={<Camera size={16} style={{ color: "var(--color-accent)" }} />}
                expanded={expandedSection === "photography"}
                onToggle={toggleSection}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  {festival.photographyTips.map((tip, i) => (
                    <div key={i} style={{ display: "flex", gap: "0.75rem", fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                      <span style={{ color: "var(--color-accent)", fontWeight: 700, flexShrink: 0, marginTop: "1px" }}>{i + 1}.</span>
                      {tip}
                    </div>
                  ))}
                </div>

                {/* Lighting */}
                <div style={{ marginTop: "1.25rem", padding: "1rem", background: "var(--color-surface-2)", borderRadius: "10px", border: "1px solid var(--color-border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                    <Lightbulb size={14} style={{ color: "var(--color-accent)" }} />
                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Lighting</span>
                  </div>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{festival.lightingTips}</p>
                </div>

                {/* Camera angles */}
                <div style={{ marginTop: "1rem" }}>
                  <p style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
                    Recommended Camera Angles
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                    {festival.cameraAngleSuggestions.map((angle) => (
                      <span key={angle} style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.25rem 0.625rem", borderRadius: "6px" }}>
                        {angle}
                      </span>
                    ))}
                  </div>
                </div>
              </SectionCard>

              {/* Backgrounds */}
              <SectionCard
                id="backgrounds"
                title="Photography Backgrounds"
                icon={<MapPin size={16} style={{ color: "var(--color-accent)" }} />}
                expanded={expandedSection === "backgrounds"}
                onToggle={toggleSection}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {festival.backgroundSuggestions.map((bg) => (
                    <span key={bg} style={{ fontSize: "0.825rem", color: "var(--color-text-muted)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.375rem 0.75rem", borderRadius: "8px" }}>
                      {bg}
                    </span>
                  ))}
                </div>
              </SectionCard>
            </div>

            {/* Right sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

              {/* Quick actions */}
              <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Festival Shooting Guide</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  <Link
                    href={`/camera?festival=${festival.slug}`}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.625rem",
                      padding: "0.75rem 1rem",
                      background: "var(--color-accent)", color: "#0a0a0a",
                      borderRadius: "10px", fontSize: "0.875rem", fontWeight: 600,
                    }}
                  >
                    <Camera size={15} />
                    Open Camera Studio
                  </Link>
                  <Link
                    href={`/ai-finder?q=${encodeURIComponent(`${festival.name} poses`)}`}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.625rem",
                      padding: "0.75rem 1rem",
                      background: "var(--color-surface-2)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "10px", fontSize: "0.875rem", fontWeight: 500,
                      color: "var(--color-text-muted)",
                    }}
                  >
                    <Sparkles size={15} />
                    AI Pose Finder for {festival.name}
                  </Link>
                </div>
              </div>

              {/* Outfit Recommendations */}
              <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                  <Shirt size={15} style={{ color: "var(--color-accent)" }} />
                  <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)" }}>Outfit Guide</h3>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {festival.outfitRecommendations.map((outfit) => (
                    <OutfitBlock key={outfit.gender} outfit={outfit} />
                  ))}
                </div>
              </div>

              {/* Accessories */}
              {festival.accessories.length > 0 && (
                <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.875rem" }}>Props & Accessories</h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                    {festival.accessories.map((acc) => (
                      <span key={acc} style={{ fontSize: "0.775rem", color: "var(--color-text-muted)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.25rem 0.625rem", borderRadius: "6px" }}>
                        {acc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Festival Tags */}
              <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.875rem" }}>Tags</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                  {festival.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/festivals?q=${encodeURIComponent(tag)}`}
                      style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.2rem 0.5rem", borderRadius: "4px" }}
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </main>

      <style>{`
        @media (max-width: 900px) {
          .festival-detail-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({
  id, title, icon, expanded, onToggle, children,
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  expanded: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "14px",
      overflow: "hidden",
    }}>
      <button
        onClick={() => onToggle(id)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "1.125rem 1.25rem",
          background: "none", border: "none", cursor: "pointer", textAlign: "left",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
          {icon}
          <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--color-text)" }}>{title}</span>
        </div>
        {expanded ? <ChevronUp size={15} style={{ color: "var(--color-text-subtle)" }} /> : <ChevronDown size={15} style={{ color: "var(--color-text-subtle)" }} />}
      </button>
      {expanded && (
        <div style={{ padding: "0 1.25rem 1.25rem" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function PoseItem({ pose, festivalSlug }: { pose: FestivalPose; festivalSlug: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{
      background: "var(--color-surface-2)",
      border: "1px solid var(--color-border)",
      borderRadius: "10px",
      overflow: "hidden",
    }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: "0.75rem",
          padding: "0.875rem 1rem",
          background: "none", border: "none", cursor: "pointer", textAlign: "left",
        }}
      >
        <div style={{
          width: "32px", height: "32px", flexShrink: 0, borderRadius: "8px",
          background: "rgba(201,169,110,0.12)", border: "1px solid rgba(201,169,110,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "0.85rem",
        }}>
          {GENDER_ICONS[pose.gender] || "📸"}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", lineHeight: 1.3 }}>{pose.name}</div>
          <div style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", textTransform: "capitalize", marginTop: "0.15rem" }}>
            {GENDER_LABELS[pose.gender] || pose.gender}
          </div>
        </div>
        {open ? <ChevronUp size={14} style={{ color: "var(--color-text-subtle)", flexShrink: 0 }} /> : <ChevronDown size={14} style={{ color: "var(--color-text-subtle)", flexShrink: 0 }} />}
      </button>

      {open && (
        <div style={{ padding: "0 1rem 1rem" }}>
          <p style={{ fontSize: "0.825rem", color: "var(--color-text-muted)", lineHeight: 1.6, marginBottom: "0.75rem" }}>
            {pose.description}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {pose.background && (
              <div style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>
                <span style={{ color: "var(--color-accent)", fontWeight: 500 }}>Background: </span>{pose.background}
              </div>
            )}
          </div>

          {pose.cameraAngle && (
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", marginTop: "0.375rem" }}>
              <span style={{ color: "var(--color-accent)", fontWeight: 500 }}>Camera: </span>{pose.cameraAngle}
            </div>
          )}

          {pose.expression && (
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", marginTop: "0.375rem" }}>
              <span style={{ color: "var(--color-accent)", fontWeight: 500 }}>Expression: </span>{pose.expression}
            </div>
          )}

          {pose.props && pose.props.length > 0 && (
            <div style={{ marginTop: "0.75rem", display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
              {pose.props.map((prop) => (
                <span key={prop} style={{ fontSize: "0.72rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", padding: "0.15rem 0.5rem", borderRadius: "4px", color: "var(--color-text-subtle)" }}>
                  {prop}
                </span>
              ))}
            </div>
          )}

          {pose.linkedPoseSlug && (
            <Link
              href={`/poses/${pose.linkedPoseSlug}`}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", marginTop: "0.75rem", fontSize: "0.78rem", color: "var(--color-accent)" }}
            >
              View reference pose →
            </Link>
          )}

          <Link
            href={`/camera?festival=${festivalSlug}`}
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.4rem",
              marginTop: "0.75rem", marginLeft: "0.75rem",
              fontSize: "0.78rem", color: "var(--color-text-muted)",
            }}
          >
            <Camera size={12} />
            Try in Camera Studio
          </Link>
        </div>
      )}
    </div>
  );
}

function OutfitBlock({ outfit }: { outfit: FestivalOutfitRecommendation }) {
  const genderLabel = outfit.gender === "male" ? "Men" : outfit.gender === "female" ? "Women" : "Unisex";
  const genderIcon = outfit.gender === "male" ? "👔" : outfit.gender === "female" ? "👗" : "🌟";

  return (
    <div>
      <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
        {genderIcon} {genderLabel}
      </p>

      {outfit.traditional.length > 0 && (
        <div style={{ marginBottom: "0.375rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", marginBottom: "0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Traditional</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {outfit.traditional.map((item) => (
              <span key={item} style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", background: "rgba(201,169,110,0.08)", border: "1px solid rgba(201,169,110,0.2)", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {outfit.modern.length > 0 && (
        <div style={{ marginBottom: "0.375rem" }}>
          <p style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", marginBottom: "0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Contemporary</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {outfit.modern.map((item) => (
              <span key={item} style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {outfit.colours.length > 0 && (
        <div>
          <p style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", marginBottom: "0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Colours</p>
          <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
            {outfit.colours.join(" · ")}
          </p>
        </div>
      )}

      {outfit.notes && (
        <p style={{ marginTop: "0.375rem", fontSize: "0.72rem", color: "var(--color-text-subtle)", fontStyle: "italic", lineHeight: 1.5 }}>
          {outfit.notes}
        </p>
      )}
    </div>
  );
}

function GenderTab({ label, value, count, current, onClick }: {
  label: string; value: string; count: number; current: string; onClick: (v: string) => void;
}) {
  const active = current === value;
  return (
    <button
      onClick={() => onClick(value)}
      style={{
        display: "flex", alignItems: "center", gap: "0.35rem",
        padding: "0.35rem 0.75rem", borderRadius: "9999px",
        background: active ? "rgba(201,169,110,0.15)" : "var(--color-surface-2)",
        border: `1px solid ${active ? "var(--color-accent)" : "var(--color-border)"}`,
        color: active ? "var(--color-accent)" : "var(--color-text-muted)",
        fontSize: "0.78rem", fontWeight: active ? 600 : 400, cursor: "pointer",
      }}
    >
      {label}
      <span style={{ fontSize: "0.68rem", opacity: 0.7 }}>({count})</span>
    </button>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar, Info } from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import { FESTIVALS, FESTIVAL_MONTHS, FESTIVAL_REGION_LABELS } from "@/data/festivals";

export default function FestivalCalendarPage() {
  const [selectedRegion, setSelectedRegion] = useState("");

  const filteredFestivals = selectedRegion
    ? FESTIVALS.filter((f) => f.region.includes(selectedRegion as never))
    : FESTIVALS;

  // Group by month (including festivals without a specific month under "Variable")
  const byMonth: Record<number | "variable", typeof FESTIVALS> = {
    variable: [],
    1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    7: [], 8: [], 9: [], 10: [], 11: [], 12: [],
  };

  for (const f of filteredFestivals) {
    if (f.dateInfo.month) {
      byMonth[f.dateInfo.month].push(f);
    } else {
      byMonth["variable"].push(f);
    }
  }

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>

        {/* Header */}
        <div style={{
          padding: "2.5rem 1.5rem",
          borderBottom: "1px solid var(--color-border)",
        }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <Link href="/festivals" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: "1.25rem" }}>
              <ArrowLeft size={13} /> Festival Pose Studio
            </Link>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1.5rem" }}>
              <div>
                <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.5rem, 3vw, 2.25rem)", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <Calendar size={24} style={{ color: "var(--color-accent)" }} />
                  Festival Calendar
                </h1>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Browse festivals by month. Variable dates (lunar and religious calendars) are estimates.
                </p>
              </div>
            </div>

            {/* Region filter */}
            <div style={{ marginTop: "1.25rem", display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
              <button
                onClick={() => setSelectedRegion("")}
                style={{
                  padding: "0.3rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", cursor: "pointer",
                  background: !selectedRegion ? "rgba(201,169,110,0.15)" : "var(--color-surface)",
                  border: `1px solid ${!selectedRegion ? "var(--color-accent)" : "var(--color-border)"}`,
                  color: !selectedRegion ? "var(--color-accent)" : "var(--color-text-muted)",
                }}
              >All Regions</button>
              {(["india-north", "india-south", "india-east", "india-west", "east-asia", "europe", "north-america", "global"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRegion(r === selectedRegion ? "" : r)}
                  style={{
                    padding: "0.3rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", cursor: "pointer",
                    background: selectedRegion === r ? "rgba(201,169,110,0.15)" : "var(--color-surface)",
                    border: `1px solid ${selectedRegion === r ? "var(--color-accent)" : "var(--color-border)"}`,
                    color: selectedRegion === r ? "var(--color-accent)" : "var(--color-text-muted)",
                  }}
                >
                  {FESTIVAL_REGION_LABELS[r]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem 1.5rem" }}>

          {/* Disclaimer */}
          <div style={{
            display: "flex", gap: "0.75rem", alignItems: "flex-start",
            padding: "0.875rem 1rem",
            background: "rgba(201,169,110,0.06)", border: "1px solid rgba(201,169,110,0.15)",
            borderRadius: "10px", marginBottom: "2rem",
            fontSize: "0.8rem", color: "var(--color-text-muted)", lineHeight: 1.6,
          }}>
            <Info size={15} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "1px" }} />
            <span>
              Festival dates marked as <strong style={{ color: "var(--color-accent)" }}>variable</strong> follow lunar, religious or regional calendars and change each year.
              Months shown are approximate. Always verify current year dates from official or community sources.
              Priority Pose does not guarantee the accuracy of any festival date.
            </span>
          </div>

          {/* Calendar Grid */}
          <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
            {FESTIVAL_MONTHS.map((month) => {
              const festivals = byMonth[month.value];
              if (festivals.length === 0) return null;
              return (
                <motion.section
                  key={month.value}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <h2 style={{
                    fontFamily: "var(--font-playfair), serif",
                    fontSize: "1.25rem", fontWeight: 700, color: "var(--color-text)",
                    marginBottom: "1rem",
                    display: "flex", alignItems: "center", gap: "0.75rem",
                  }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", background: "rgba(201,169,110,0.1)", border: "1px solid rgba(201,169,110,0.2)", padding: "0.2rem 0.6rem", borderRadius: "6px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      {month.label}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)" }}>
                      {festivals.length} festival{festivals.length !== 1 ? "s" : ""}
                    </span>
                  </h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                    {festivals.map((festival) => (
                      <CalendarRow key={festival.id} festival={festival} />
                    ))}
                  </div>
                </motion.section>
              );
            })}

            {/* Variable date festivals */}
            {byMonth["variable"].length > 0 && (
              <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.25rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.2rem 0.6rem", borderRadius: "6px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                    Variable / Multiple Months
                  </span>
                  <span style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)" }}>
                    {byMonth["variable"].length} festivals
                  </span>
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  {byMonth["variable"].map((festival) => (
                    <CalendarRow key={festival.id} festival={festival} />
                  ))}
                </div>
              </motion.section>
            )}
          </div>
        </div>

        <Footer />
      </main>
    </>
  );
}

function CalendarRow({ festival }: { festival: (typeof FESTIVALS)[number] }) {
  return (
    <Link
      href={`/festivals/${festival.slug}`}
      style={{
        display: "flex", alignItems: "center", gap: "1rem",
        padding: "0.875rem 1rem",
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(201,169,110,0.35)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-border)"; }}
    >
      <span style={{ fontSize: "1.5rem", flexShrink: 0, width: "36px", textAlign: "center" }}>{festival.emoji || "🎉"}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)" }}>{festival.name}</span>
          {festival.localName && (
            <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>{festival.localName}</span>
          )}
          {festival.dateInfo.isVariable && (
            <span style={{ fontSize: "0.68rem", color: "var(--color-text-subtle)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.1rem 0.4rem", borderRadius: "3px" }}>variable date</span>
          )}
        </div>
        <p style={{ fontSize: "0.775rem", color: "var(--color-text-subtle)", marginTop: "0.2rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {festival.dateInfo.note}
        </p>
      </div>
      <div style={{ flexShrink: 0, display: "flex", gap: "0.375rem", alignItems: "center" }}>
        <span style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "0.15rem 0.5rem", borderRadius: "4px" }}>
          {festival.country.slice(0, 2).join(", ")}
        </span>
        <span style={{ fontSize: "0.7rem", color: "var(--color-accent)" }}>
          {festival.poses.length} poses →
        </span>
      </div>
    </Link>
  );
}

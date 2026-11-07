"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Search, X, Calendar, Globe, Filter } from "lucide-react";
import Link from "next/link";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import {
  FESTIVALS,
  searchFestivals,
  getFestivalsByMonth,
  getFestivalsByRegion,
  getFestivalsByCategory,
  FESTIVAL_MONTHS,
  FESTIVAL_REGION_LABELS,
  FESTIVAL_CATEGORY_LABELS,
} from "@/data/festivals";
import type { Festival } from "@/types";

const FEATURED_REGIONS = [
  { value: "", label: "All Regions" },
  { value: "india-north", label: "North India" },
  { value: "india-south", label: "South India" },
  { value: "india-east", label: "East India" },
  { value: "india-west", label: "West India" },
  { value: "east-asia", label: "East Asia" },
  { value: "europe", label: "Europe" },
  { value: "north-america", label: "North America" },
  { value: "global", label: "Global" },
];

const CATEGORY_FILTERS = [
  { value: "", label: "All" },
  { value: "religious", label: "Religious" },
  { value: "cultural", label: "Cultural" },
  { value: "harvest", label: "Harvest" },
  { value: "seasonal", label: "Seasonal" },
  { value: "lights", label: "Lights" },
  { value: "colours", label: "Colours" },
  { value: "music-dance", label: "Dance" },
  { value: "family", label: "Family" },
  { value: "love", label: "Love" },
];

function FestivalsContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Compute filtered list
  let results: Festival[] = FESTIVALS;
  if (query.trim()) {
    results = searchFestivals(query);
  }
  if (selectedRegion) {
    results = getFestivalsByRegion(selectedRegion).filter((f) =>
      results.some((r) => r.id === f.id)
    );
  }
  if (selectedCategory) {
    results = getFestivalsByCategory(selectedCategory).filter((f) =>
      results.some((r) => r.id === f.id)
    );
  }
  if (selectedMonth) {
    results = getFestivalsByMonth(selectedMonth).filter((f) =>
      results.some((r) => r.id === f.id)
    );
  }

  const featuredFestivals = FESTIVALS.filter((f) => f.featured);

  const clearFilters = () => {
    setQuery("");
    setSelectedRegion("");
    setSelectedCategory("");
    setSelectedMonth(null);
  };

  const activeFilterCount = [selectedRegion, selectedCategory, selectedMonth ? "1" : ""].filter(Boolean).length;

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>

        {/* Hero Header */}
        <div style={{
          padding: "3.5rem 1.5rem 2.5rem",
          borderBottom: "1px solid var(--color-border)",
          background: "linear-gradient(180deg, rgba(201,169,110,0.04) 0%, transparent 100%)",
        }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1.5rem", marginBottom: "2rem" }}>
              <div>
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: "0.5rem",
                  background: "rgba(201,169,110,0.1)", border: "1px solid rgba(201,169,110,0.25)",
                  padding: "0.3rem 0.75rem", borderRadius: "9999px", marginBottom: "1rem",
                }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 500, letterSpacing: "0.04em" }}>
                    NEW — FESTIVAL POSE STUDIO
                  </span>
                </div>
                <h1 style={{
                  fontFamily: "var(--font-playfair), serif",
                  fontSize: "clamp(1.75rem, 4vw, 2.75rem)",
                  fontWeight: 700, color: "var(--color-text)",
                  marginBottom: "0.75rem",
                }}>
                  Festival Pose Studio
                </h1>
                <p style={{ fontSize: "0.95rem", color: "var(--color-text-muted)", maxWidth: "540px", lineHeight: 1.7 }}>
                  Discover the perfect poses, traditional outfits and photography styles for every major festival — from Diwali and Navratri to Christmas and Cherry Blossom Season.
                </p>
              </div>
              <Link
                href="/festivals/calendar"
                style={{
                  display: "flex", alignItems: "center", gap: "0.5rem",
                  padding: "0.75rem 1.25rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "10px",
                  color: "var(--color-text-muted)",
                  fontSize: "0.875rem", fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                <Calendar size={15} />
                Festival Calendar
              </Link>
            </div>

            {/* Search + Filters */}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <div style={{
                flex: 1, minWidth: "260px",
                display: "flex", alignItems: "center", gap: "0.75rem",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "10px", padding: "0 1rem",
                height: "44px",
              }}>
                <Search size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search festivals — Diwali, Christmas, Holi..."
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    fontSize: "0.875rem", color: "var(--color-text)",
                  }}
                />
                {query && (
                  <button onClick={() => setQuery("")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)" }}>
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                style={{
                  display: "flex", alignItems: "center", gap: "0.5rem",
                  height: "44px", padding: "0 1rem",
                  background: showFilters ? "var(--color-surface-2)" : "var(--color-surface)",
                  border: `1px solid ${showFilters ? "var(--color-accent)" : "var(--color-border)"}`,
                  borderRadius: "10px", cursor: "pointer",
                  color: showFilters ? "var(--color-accent)" : "var(--color-text-muted)",
                  fontSize: "0.875rem", fontWeight: 500,
                }}
              >
                <Filter size={14} />
                Filters
                {activeFilterCount > 0 && (
                  <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: "var(--color-accent)", color: "#0a0a0a", fontSize: "0.7rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Expanded Filters */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  marginTop: "1rem",
                  padding: "1.25rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "12px",
                  display: "flex", flexWrap: "wrap", gap: "1.5rem",
                }}
              >
                {/* Region */}
                <div>
                  <p style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "0.5rem" }}>Region</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                    {FEATURED_REGIONS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => setSelectedRegion(r.value)}
                        style={{
                          padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", cursor: "pointer",
                          background: selectedRegion === r.value ? "rgba(201,169,110,0.15)" : "var(--color-surface-2)",
                          border: `1px solid ${selectedRegion === r.value ? "var(--color-accent)" : "var(--color-border)"}`,
                          color: selectedRegion === r.value ? "var(--color-accent)" : "var(--color-text-muted)",
                        }}
                      >{r.label}</button>
                    ))}
                  </div>
                </div>

                {/* Category */}
                <div>
                  <p style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "0.5rem" }}>Category</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                    {CATEGORY_FILTERS.map((c) => (
                      <button
                        key={c.value}
                        onClick={() => setSelectedCategory(c.value)}
                        style={{
                          padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", cursor: "pointer",
                          background: selectedCategory === c.value ? "rgba(201,169,110,0.15)" : "var(--color-surface-2)",
                          border: `1px solid ${selectedCategory === c.value ? "var(--color-accent)" : "var(--color-border)"}`,
                          color: selectedCategory === c.value ? "var(--color-accent)" : "var(--color-text-muted)",
                        }}
                      >{c.label}</button>
                    ))}
                  </div>
                </div>

                {/* Month */}
                <div>
                  <p style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "0.5rem" }}>Month</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                    {FESTIVAL_MONTHS.map((m) => (
                      <button
                        key={m.value}
                        onClick={() => setSelectedMonth(selectedMonth === m.value ? null : m.value)}
                        style={{
                          padding: "0.25rem 0.6rem", borderRadius: "9999px", fontSize: "0.75rem", cursor: "pointer",
                          background: selectedMonth === m.value ? "rgba(201,169,110,0.15)" : "var(--color-surface-2)",
                          border: `1px solid ${selectedMonth === m.value ? "var(--color-accent)" : "var(--color-border)"}`,
                          color: selectedMonth === m.value ? "var(--color-accent)" : "var(--color-text-muted)",
                        }}
                      >{m.label.slice(0, 3)}</button>
                    ))}
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <button onClick={clearFilters} style={{ alignSelf: "flex-end", fontSize: "0.78rem", color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer", padding: "0.25rem 0" }}>
                    Clear all
                  </button>
                )}
              </motion.div>
            )}
          </div>
        </div>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>

          {/* Featured Festivals (shown when no search/filter active) */}
          {!query && !selectedRegion && !selectedCategory && !selectedMonth && (
            <section style={{ marginBottom: "3.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.35rem", fontWeight: 700, color: "var(--color-text)" }}>
                  Featured Festivals
                </h2>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
                {featuredFestivals.map((festival, i) => (
                  <FestivalCard key={festival.id} festival={festival} index={i} featured />
                ))}
              </div>
            </section>
          )}

          {/* All / Filtered Results */}
          <section>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.35rem", fontWeight: 700, color: "var(--color-text)" }}>
                {query || selectedRegion || selectedCategory || selectedMonth
                  ? `${results.length} festival${results.length !== 1 ? "s" : ""} found`
                  : `All Festivals (${FESTIVALS.length})`}
              </h2>
            </div>

            {results.length === 0 ? (
              <div style={{ textAlign: "center", padding: "4rem 1rem" }}>
                <p style={{ color: "var(--color-text-muted)", fontSize: "1rem", marginBottom: "1rem" }}>No festivals found for your search.</p>
                <button onClick={clearFilters} style={{ color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer", fontSize: "0.875rem" }}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.25rem" }}>
                {results.map((festival, i) => (
                  <FestivalCard key={festival.id} festival={festival} index={i} />
                ))}
              </div>
            )}
          </section>

          {/* Browse by Region Section */}
          {!query && !selectedRegion && !selectedCategory && !selectedMonth && (
            <section style={{ marginTop: "4rem" }}>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.35rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                Browse by Region
              </h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                {Object.entries(FESTIVAL_REGION_LABELS).map(([value, label]) => {
                  const count = FESTIVALS.filter((f) => f.region.includes(value as never)).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={value}
                      onClick={() => { setSelectedRegion(value); setShowFilters(false); }}
                      style={{
                        display: "flex", alignItems: "center", gap: "0.5rem",
                        padding: "0.625rem 1rem",
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "10px", cursor: "pointer",
                        fontSize: "0.875rem", color: "var(--color-text-muted)",
                      }}
                    >
                      <Globe size={13} style={{ color: "var(--color-accent)" }} />
                      {label}
                      <span style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", background: "var(--color-surface-2)", padding: "0.1rem 0.4rem", borderRadius: "4px" }}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <Footer />
      </main>
    </>
  );
}

function FestivalCard({ festival, index, featured = false }: { festival: Festival; index: number; featured?: boolean }) {
  const monthLabel = festival.dateInfo.month
    ? FESTIVAL_MONTHS.find((m) => m.value === festival.dateInfo.month)?.label
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Link
        href={`/festivals/${festival.slug}`}
        style={{
          display: "block",
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "14px",
          overflow: "hidden",
          textDecoration: "none",
          transition: "border-color 0.15s, transform 0.15s",
          height: "100%",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLAnchorElement).style.borderColor = "rgba(201,169,110,0.4)";
          (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(-2px)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-border)";
          (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(0)";
        }}
      >
        {/* Color band header */}
        <div style={{
          height: featured ? "80px" : "56px",
          background: festival.coverColor || "var(--color-surface-2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: featured ? "2.5rem" : "2rem",
          position: "relative",
          overflow: "hidden",
        }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.25)" }} />
          <span style={{ position: "relative", zIndex: 1 }}>{festival.emoji || "🎉"}</span>
          {festival.featured && (
            <div style={{
              position: "absolute", top: "0.5rem", right: "0.5rem",
              background: "var(--color-accent)", color: "#0a0a0a",
              fontSize: "0.65rem", fontWeight: 700, padding: "0.15rem 0.4rem",
              borderRadius: "4px", letterSpacing: "0.04em",
            }}>
              FEATURED
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ padding: "1rem 1.125rem 1.25rem" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
            <h3 style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "1.05rem", fontWeight: 700,
              color: "var(--color-text)", lineHeight: 1.3,
            }}>
              {festival.name}
            </h3>
          </div>

          {festival.localName && (
            <p style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)", marginBottom: "0.5rem" }}>
              {festival.localName}
            </p>
          )}

          <p style={{ fontSize: "0.825rem", color: "var(--color-text-muted)", lineHeight: 1.5, marginBottom: "0.875rem" }}>
            {festival.description}
          </p>

          {/* Meta row */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
            {monthLabel && (
              <span style={{
                fontSize: "0.72rem", color: "var(--color-text-subtle)",
                background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                padding: "0.15rem 0.5rem", borderRadius: "4px",
                display: "flex", alignItems: "center", gap: "0.3rem",
              }}>
                <Calendar size={10} />
                {monthLabel}
              </span>
            )}
            {festival.category.slice(0, 2).map((cat) => (
              <span key={cat} style={{
                fontSize: "0.72rem", color: "var(--color-text-subtle)",
                background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                padding: "0.15rem 0.5rem", borderRadius: "4px", textTransform: "capitalize",
              }}>
                {FESTIVAL_CATEGORY_LABELS[cat] || cat}
              </span>
            ))}
            <span style={{
              fontSize: "0.72rem", color: "var(--color-text-subtle)",
              background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
              padding: "0.15rem 0.5rem", borderRadius: "4px",
              display: "flex", alignItems: "center", gap: "0.3rem",
            }}>
              {festival.poses.length} poses
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function FestivalsPage() {
  return (
    <Suspense fallback={<div style={{ background: "#0a0a0a", minHeight: "100vh", paddingTop: "64px" }} />}>
      <FestivalsContent />
    </Suspense>
  );
}

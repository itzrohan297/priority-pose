"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, X, ChevronDown } from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import PoseCard from "@/components/poses/PoseCard";
import { POSES, POSE_CATEGORIES, filterPoses, searchPoses } from "@/data/poses";
import type { Pose } from "@/types";

const DIFFICULTY_OPTIONS = [
  { value: "", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const GENDER_OPTIONS = [
  { value: "", label: "All Genders" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "unisex", label: "Unisex" },
];

const CAMERA_ANGLE_OPTIONS = [
  { value: "", label: "All Angles" },
  { value: "front", label: "Front" },
  { value: "three-quarter", label: "Three-Quarter" },
  { value: "side", label: "Side" },
  { value: "overhead", label: "Overhead" },
  { value: "low-angle", label: "Low Angle" },
];

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "trending", label: "Trending" },
  { value: "popular", label: "Most Popular" },
  { value: "name", label: "Name (A-Z)" },
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [selectedGender, setSelectedGender] = useState(searchParams.get("gender") || "");
  const [selectedDifficulty, setSelectedDifficulty] = useState("");
  const [selectedCameraAngle, setSelectedCameraAngle] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const POSES_PER_PAGE = 12;

  const filteredPoses = useMemo<Pose[]>(() => {
    let results = POSES;

    // Text search
    if (query.trim()) {
      results = searchPoses(query);
    }

    // Apply filters
    results = filterPoses(results, {
      gender: selectedGender || undefined,
      difficulty: selectedDifficulty || undefined,
      category: selectedCategory || undefined,
      cameraAngle: selectedCameraAngle || undefined,
    });

    // Featured/trending filter from URL
    const featured = searchParams.get("featured");
    const sort = searchParams.get("sort");
    if (featured === "true") results = results.filter((p) => p.featured);
    if (sort === "trending") results = results.filter((p) => p.trending);

    // Sort
    return [...results].sort((a, b) => {
      if (sortBy === "trending") return (b.trending ? 1 : 0) - (a.trending ? 1 : 0);
      if (sortBy === "popular") return (b.viewCount || 0) - (a.viewCount || 0);
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [query, selectedCategory, selectedGender, selectedDifficulty, selectedCameraAngle, sortBy, searchParams]);

  // Derive a stable filter key — when it changes, page resets to 1
  const filterKey = `${query}|${selectedCategory}|${selectedGender}|${selectedDifficulty}|${selectedCameraAngle}|${sortBy}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  const effectivePage = filterKey !== lastFilterKey ? 1 : page;

  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
  }

  const paginatedPoses = filteredPoses.slice(0, effectivePage * POSES_PER_PAGE);
  const hasMore = filteredPoses.length > effectivePage * POSES_PER_PAGE;

  const clearFilters = () => {
    setQuery("");
    setSelectedCategory("");
    setSelectedGender("");
    setSelectedDifficulty("");
    setSelectedCameraAngle("");
    setSortBy("featured");
  };

  const activeFilterCount = [selectedCategory, selectedGender, selectedDifficulty, selectedCameraAngle].filter(Boolean).length;

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ borderBottom: "1px solid var(--color-border)", padding: "2.5rem 1.5rem" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ marginBottom: "1.5rem" }}>
              <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 4vw, 2.5rem)", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>
                Explore Poses
              </h1>
              <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)" }}>
                {filteredPoses.length} poses across {POSE_CATEGORIES.length} categories
              </p>
            </div>

            {/* Search */}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <div style={{
                flex: 1, minWidth: "280px",
                display: "flex", alignItems: "center", gap: "0.75rem",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "10px", padding: "0 1rem",
                height: "44px",
              }}>
                <Search size={16} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search poses..."
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    fontSize: "0.875rem", color: "var(--color-text)",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                />
                {query && (
                  <button onClick={() => setQuery("")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)" }}>
                    <X size={14} />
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
                  borderRadius: "10px", color: showFilters ? "var(--color-accent)" : "var(--color-text-muted)",
                  cursor: "pointer", fontSize: "0.875rem", fontWeight: 500,
                }}
              >
                <SlidersHorizontal size={15} />
                Filters
                {activeFilterCount > 0 && (
                  <span style={{
                    width: "18px", height: "18px", borderRadius: "50%",
                    background: "var(--color-accent)", color: "#0a0a0a",
                    fontSize: "0.7rem", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  height: "44px", padding: "0 0.75rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "10px", color: "var(--color-text)",
                  fontSize: "0.875rem", cursor: "pointer",
                  outline: "none",
                }}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} style={{ background: "#111" }}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 1.5rem" }}>
          <div style={{ display: "flex", gap: "2rem", paddingTop: "2rem" }}>
            {/* Sidebar */}
            {showFilters && (
              <motion.aside
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                style={{
                  width: "240px",
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "1.5rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-subtle)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Filters</span>
                  {activeFilterCount > 0 && (
                    <button onClick={clearFilters} style={{ fontSize: "0.75rem", color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer" }}>
                      Clear all
                    </button>
                  )}
                </div>

                {/* Category Filter */}
                <FilterSection title="Category">
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", maxHeight: "200px", overflowY: "auto" }}>
                    <FilterOption value="" label="All Categories" current={selectedCategory} onChange={setSelectedCategory} />
                    {POSE_CATEGORIES.slice(0, 12).map((cat) => (
                      <FilterOption key={cat.id} value={cat.id} label={cat.name} current={selectedCategory} onChange={setSelectedCategory} />
                    ))}
                  </div>
                </FilterSection>

                {/* Gender Filter */}
                <FilterSection title="Gender">
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {GENDER_OPTIONS.map((opt) => (
                      <FilterOption key={opt.value} value={opt.value} label={opt.label} current={selectedGender} onChange={setSelectedGender} />
                    ))}
                  </div>
                </FilterSection>

                {/* Difficulty Filter */}
                <FilterSection title="Difficulty">
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {DIFFICULTY_OPTIONS.map((opt) => (
                      <FilterOption key={opt.value} value={opt.value} label={opt.label} current={selectedDifficulty} onChange={setSelectedDifficulty} />
                    ))}
                  </div>
                </FilterSection>

                {/* Camera Angle Filter */}
                <FilterSection title="Camera Angle">
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {CAMERA_ANGLE_OPTIONS.map((opt) => (
                      <FilterOption key={opt.value} value={opt.value} label={opt.label} current={selectedCameraAngle} onChange={setSelectedCameraAngle} />
                    ))}
                  </div>
                </FilterSection>
              </motion.aside>
            )}

            {/* Main Grid */}
            <div style={{ flex: 1 }}>
              {/* Category Pills */}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
                <button
                  onClick={() => setSelectedCategory("")}
                  style={{
                    padding: "0.35rem 0.875rem",
                    borderRadius: "9999px",
                    border: `1px solid ${selectedCategory === "" ? "var(--color-accent)" : "var(--color-border)"}`,
                    background: selectedCategory === "" ? "rgba(201,169,110,0.12)" : "transparent",
                    color: selectedCategory === "" ? "var(--color-accent)" : "var(--color-text-muted)",
                    fontSize: "0.8rem", fontWeight: 500, cursor: "pointer",
                  }}
                >
                  All
                </button>
                {POSE_CATEGORIES.slice(0, 8).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(selectedCategory === cat.id ? "" : cat.id)}
                    style={{
                      padding: "0.35rem 0.875rem",
                      borderRadius: "9999px",
                      border: `1px solid ${selectedCategory === cat.id ? "var(--color-accent)" : "var(--color-border)"}`,
                      background: selectedCategory === cat.id ? "rgba(201,169,110,0.12)" : "transparent",
                      color: selectedCategory === cat.id ? "var(--color-accent)" : "var(--color-text-muted)",
                      fontSize: "0.8rem", fontWeight: 500, cursor: "pointer",
                    }}
                  >
                    {cat.icon} {cat.name.replace(" Poses", "").replace(" Photography", "")}
                  </button>
                ))}
              </div>

              {filteredPoses.length === 0 ? (
                <div style={{ textAlign: "center", padding: "5rem 1rem" }}>
                  <p style={{ fontSize: "1.1rem", color: "var(--color-text-muted)", marginBottom: "1rem" }}>No poses found</p>
                  <button onClick={clearFilters} style={{ color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer", fontSize: "0.875rem" }}>
                    Clear all filters
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.25rem" }}>
                    {paginatedPoses.map((pose, i) => (
                      <PoseCard key={pose.id} pose={pose} index={i} />
                    ))}
                  </div>

                  {hasMore && (
                    <div style={{ textAlign: "center", marginTop: "3rem" }}>
                      <button
                        onClick={() => setPage(effectivePage + 1)}
                        style={{
                          padding: "0.75rem 2rem",
                          background: "var(--color-surface)",
                          border: "1px solid var(--color-border)",
                          borderRadius: "10px",
                          color: "var(--color-text)",
                          fontSize: "0.875rem",
                          cursor: "pointer",
                          fontWeight: 500,
                        }}
                      >
                        Load More Poses ({filteredPoses.length - effectivePage * POSES_PER_PAGE} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ marginTop: "5rem" }}>
          <Footer />
        </div>
      </main>
    </>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          width: "100%", background: "none", border: "none", cursor: "pointer",
          marginBottom: "0.75rem",
        }}
      >
        <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-subtle)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          {title}
        </span>
        <ChevronDown size={14} style={{ color: "var(--color-text-subtle)", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
      </button>
      {open && children}
    </div>
  );
}

function FilterOption({ value, label, current, onChange }: { value: string; label: string; current: string; onChange: (v: string) => void }) {
  const selected = current === value;
  return (
    <button
      onClick={() => onChange(value)}
      style={{
        display: "flex", alignItems: "center", gap: "0.5rem",
        padding: "0.35rem 0.5rem",
        borderRadius: "6px",
        background: selected ? "rgba(201,169,110,0.1)" : "transparent",
        border: "none",
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <div style={{
        width: "14px", height: "14px", flexShrink: 0,
        borderRadius: "3px",
        border: `2px solid ${selected ? "var(--color-accent)" : "var(--color-border)"}`,
        background: selected ? "var(--color-accent)" : "transparent",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {selected && <div style={{ width: "6px", height: "6px", background: "#0a0a0a", borderRadius: "1px" }} />}
      </div>
      <span style={{ fontSize: "0.825rem", color: selected ? "var(--color-accent)" : "var(--color-text-muted)" }}>
        {label}
      </span>
    </button>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div style={{ background: "#0a0a0a", minHeight: "100vh" }} />}>
      <ExploreContent />
    </Suspense>
  );
}

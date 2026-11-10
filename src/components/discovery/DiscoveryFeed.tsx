"use client";

import React, { useState, useMemo } from "react";
import { Search, Plus, AlertCircle } from "lucide-react";
import type { DiscoveryItem, DiscoveryPlatform } from "@/lib/discovery/types";
import DiscoveryCard from "./DiscoveryCard";
import TutorialModal from "./TutorialModal";
import CreatorSubmissionModal from "./CreatorSubmissionModal";

interface DiscoveryFeedProps {
  initialItems: DiscoveryItem[];
}

const CATEGORIES = [
  { id: "all", label: "All Poses" },
  { id: "standing", label: "Standing" },
  { id: "sitting", label: "Sitting" },
  { id: "walking", label: "Walking" },
  { id: "leaning", label: "Leaning" },
  { id: "fashion", label: "Fashion & Editorial" },
  { id: "couple", label: "Couples" },
  { id: "cultural", label: "Cultural & Festive" },
];

const PLATFORMS: { id: DiscoveryPlatform | "all"; label: string }[] = [
  { id: "all", label: "All Sources" },
  { id: "youtube", label: "YouTube Tutorials" },
  { id: "instagram", label: "Instagram Showcases" },
  { id: "pinterest", label: "Pinterest Moodboards" },
  { id: "community", label: "Creator Submissions" },
];

export default function DiscoveryFeed({ initialItems }: DiscoveryFeedProps) {
  const [items, setItems] = useState<DiscoveryItem[]>(initialItems);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPlatform, setSelectedPlatform] = useState<DiscoveryPlatform | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<DiscoveryItem | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Platform filter
      if (selectedPlatform !== "all" && item.platform !== selectedPlatform) {
        return false;
      }

      // Category filter
      if (selectedCategory !== "all") {
        const cat = selectedCategory.toLowerCase();
        const matchesCat =
          item.poseCategory?.toLowerCase() === cat ||
          item.tags.some((t) => t.toLowerCase().includes(cat));
        if (!matchesCat) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.creator.name.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      return true;
    });
  }, [items, selectedPlatform, selectedCategory, searchQuery]);

  return (
    <div>
      {/* Search and Action Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        {/* Search Input */}
        <div
          style={{
            position: "relative",
            flex: "1 1 300px",
            maxWidth: "480px",
          }}
        >
          <Search
            size={16}
            style={{
              position: "absolute",
              left: "0.85rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-muted)",
            }}
          />
          <input
            type="text"
            placeholder="Search tutorials, creators, angles, poses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.6rem 1rem 0.6rem 2.4rem",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              color: "var(--color-text)",
              fontSize: "0.875rem",
              outline: "none",
            }}
          />
        </div>

        {/* Submit Creator Content CTA */}
        <button
          onClick={() => setIsSubmitModalOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            background: "var(--color-accent)",
            color: "var(--color-bg)",
            border: "none",
            padding: "0.6rem 1.15rem",
            borderRadius: "var(--radius-md)",
            fontWeight: 600,
            fontSize: "0.85rem",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(201, 169, 110, 0.25)",
            transition: "all 0.15s ease",
          }}
        >
          <Plus size={16} />
          <span>Submit Your Pose</span>
        </button>
      </div>

      {/* Platform Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          overflowX: "auto",
          paddingBottom: "0.75rem",
          marginBottom: "1rem",
          scrollbarWidth: "none",
        }}
      >
        {PLATFORMS.map((p) => {
          const isActive = selectedPlatform === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPlatform(p.id)}
              style={{
                padding: "0.45rem 0.9rem",
                borderRadius: "var(--radius-full)",
                fontSize: "0.8rem",
                fontWeight: isActive ? 600 : 450,
                border: "1px solid",
                borderColor: isActive ? "var(--color-accent)" : "var(--color-border)",
                background: isActive ? "var(--color-accent-glow)" : "var(--color-surface)",
                color: isActive ? "var(--color-accent)" : "var(--color-text-muted)",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Category Filter Chips */}
      <div
        style={{
          display: "flex",
          gap: "0.4rem",
          overflowX: "auto",
          paddingBottom: "1.25rem",
          marginBottom: "1.5rem",
          borderBottom: "1px solid var(--color-border)",
          scrollbarWidth: "none",
        }}
      >
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              style={{
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                fontSize: "0.78rem",
                fontWeight: isActive ? 600 : 450,
                border: "none",
                background: isActive ? "var(--color-surface-2)" : "transparent",
                color: isActive ? "var(--color-cream)" : "var(--color-text-subtle)",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Results Count Banner */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
        <span style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
          Showing <strong>{filteredItems.length}</strong> verified inspirations
        </span>
        {(searchQuery || selectedCategory !== "all" || selectedPlatform !== "all") && (
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setSelectedPlatform("all");
            }}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--color-accent)",
              fontSize: "0.78rem",
              cursor: "pointer",
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Cards Grid */}
      {filteredItems.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "4rem 1.5rem",
            background: "var(--color-surface)",
            borderRadius: "var(--radius-lg)",
            border: "1px dashed var(--color-border)",
          }}
        >
          <AlertCircle size={36} color="var(--color-text-muted)" style={{ margin: "0 auto 1rem" }} />
          <h3 style={{ fontSize: "1.1rem", color: "var(--color-text)", marginBottom: "0.5rem" }}>
            No matching pose inspirations found
          </h3>
          <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", maxWidth: "400px", margin: "0 auto 1.5rem" }}>
            Try adjusting your search terms, changing platform filters, or submitting the first community pose for this category!
          </p>
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            style={{
              background: "var(--color-accent)",
              color: "var(--color-bg)",
              border: "none",
              padding: "0.55rem 1.25rem",
              borderRadius: "var(--radius-md)",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Submit a Pose
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
            gap: "1.5rem",
          }}
        >
          {filteredItems.map((item) => (
            <DiscoveryCard key={item.id} item={item} onClick={(item) => setSelectedItem(item)} />
          ))}
        </div>
      )}

      {/* Modals */}
      <TutorialModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      <CreatorSubmissionModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSubmitted={() => {
          // Refresh list with new items from store
          setItems([...initialItems]);
        }}
      />
    </div>
  );
}

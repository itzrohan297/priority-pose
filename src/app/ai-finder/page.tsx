"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Search, Send, X, Loader2, Info } from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import PoseCard from "@/components/poses/PoseCard";
import type { Pose } from "@/types";

const examplePrompts = [
  "Aesthetic poses in a black oversized T-shirt for Instagram",
  "Professional LinkedIn poses for men wearing a formal shirt",
  "Female travel poses at a beach in a flowy dress",
  "Sitting poses for college students in a hoodie",
  "Fashion editorial poses for a blazer and trousers",
  "Couple poses during golden hour sunset",
  "Street style poses for men in joggers and sneakers",
  "Traditional ethnic poses in a kurta for a festival",
];

interface SearchResult {
  poses: Pose[];
  reasoning: string;
  aiAvailable: boolean;
  fallback?: boolean;
  festivalSuggestion?: { slug: string; name: string } | null;
}

export default function AIFinderPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");

  const handleSearch = async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    setResults(null);

    try {
      const response = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userQuery: q, limit: 8 }),
      });

      if (!response.ok) throw new Error("Failed to get recommendations");
      const data: SearchResult = await response.json();
      setResults(data);
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ padding: "4rem 1.5rem 2rem", textAlign: "center", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ maxWidth: "720px", margin: "0 auto" }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: "0.5rem",
              background: "rgba(201,169,110,0.1)", border: "1px solid rgba(201,169,110,0.25)",
              padding: "0.35rem 0.875rem", borderRadius: "9999px",
              marginBottom: "1.5rem",
            }}>
              <Sparkles size={13} style={{ color: "var(--color-accent)" }} />
              <span style={{ fontSize: "0.78rem", color: "var(--color-accent)", fontWeight: 500, letterSpacing: "0.04em" }}>
                Powered by Gemini AI
              </span>
            </div>
            <h1 style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 700, color: "var(--color-text)",
              marginBottom: "1rem",
            }}>
              AI Pose Finder
            </h1>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)", lineHeight: 1.7, marginBottom: "2rem" }}>
              Describe your outfit, occasion, and style in natural language. Our AI will find the perfect poses for you.
            </p>

            {/* Search Input */}
            <div style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "16px",
              padding: "1rem 1.25rem",
              marginBottom: "1rem",
            }}>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe what you're looking for... e.g. 'Give me aesthetic Instagram poses for a girl in white jeans and a cropped blazer at a café'"
                rows={3}
                style={{
                  width: "100%", background: "transparent", border: "none", outline: "none",
                  fontSize: "0.95rem", color: "var(--color-text)", lineHeight: 1.6,
                  fontFamily: "var(--font-inter), sans-serif", resize: "none",
                }}
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.75rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>
                  Press Enter or click Search
                </span>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {query && (
                    <button
                      onClick={() => { setQuery(""); setResults(null); }}
                      style={{ width: "36px", height: "36px", background: "none", border: "1px solid var(--color-border)", borderRadius: "8px", cursor: "pointer", color: "var(--color-text-muted)", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <X size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => handleSearch()}
                    disabled={loading || !query.trim()}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.5rem",
                      padding: "0.5rem 1.25rem",
                      background: loading || !query.trim() ? "var(--color-surface-2)" : "var(--color-accent)",
                      color: loading || !query.trim() ? "var(--color-text-subtle)" : "#0a0a0a",
                      border: "none", borderRadius: "8px", cursor: loading || !query.trim() ? "not-allowed" : "pointer",
                      fontSize: "0.875rem", fontWeight: 600,
                    }}
                  >
                    {loading ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={15} />}
                    {loading ? "Searching..." : "Search"}
                  </button>
                </div>
              </div>
            </div>

            {/* Example Prompts */}
            {!results && !loading && (
              <div>
                <p style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)", marginBottom: "0.75rem" }}>
                  Try these examples:
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
                  {examplePrompts.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => { setQuery(prompt); handleSearch(prompt); }}
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--color-text-muted)",
                        background: "var(--color-surface-2)",
                        border: "1px solid var(--color-border)",
                        padding: "0.35rem 0.75rem",
                        borderRadius: "9999px",
                        cursor: "pointer",
                        transition: "all 0.15s",
                        textAlign: "left",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-accent)";
                        (e.currentTarget as HTMLButtonElement).style.color = "var(--color-accent)";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)";
                        (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
          {/* Loading */}
          {loading && (
            <div style={{ textAlign: "center", padding: "4rem" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                <div style={{
                  width: "56px", height: "56px",
                  background: "rgba(201,169,110,0.1)",
                  borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Sparkles size={24} style={{ color: "var(--color-accent)" }} />
                </div>
                <p style={{ fontSize: "1rem", color: "var(--color-text-muted)" }}>
                  Finding the best poses for you...
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div style={{
              padding: "1.25rem",
              background: "rgba(224,82,82,0.1)",
              border: "1px solid rgba(224,82,82,0.25)",
              borderRadius: "10px",
              color: "var(--color-red)",
              fontSize: "0.875rem",
              marginBottom: "1.5rem",
            }}>
              {error}
            </div>
          )}

          {/* Results */}
          <AnimatePresence>
            {results && !loading && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                {/* AI Status */}
                {results.fallback && (
                  <div style={{
                    display: "flex", alignItems: "flex-start", gap: "0.75rem",
                    padding: "0.875rem 1rem",
                    background: "rgba(201,169,110,0.08)",
                    border: "1px solid rgba(201,169,110,0.2)",
                    borderRadius: "10px",
                    marginBottom: "1.5rem",
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}>
                    <Info size={15} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "1px" }} />
                    <span>
                      <strong style={{ color: "var(--color-accent)" }}>Local recommendations</strong> — AI API key not configured. Results are based on local search and keyword matching.
                      {" "}Add <code style={{ background: "var(--color-surface-2)", padding: "0.1rem 0.3rem", borderRadius: "3px" }}>GEMINI_API_KEY</code> to your .env.local for AI-powered results.
                    </span>
                  </div>
                )}

                {/* Festival Studio suggestion */}
                {results.festivalSuggestion && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: "0.75rem",
                    padding: "0.875rem 1rem",
                    background: "rgba(201,169,110,0.08)",
                    border: "1px solid rgba(201,169,110,0.2)",
                    borderRadius: "10px",
                    marginBottom: "1rem",
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}>
                    <span style={{ fontSize: "1.2rem" }}>🎉</span>
                    <span style={{ flex: 1 }}>
                      Looking for <strong style={{ color: "var(--color-accent)" }}>{results.festivalSuggestion.name}</strong> poses? Visit the{" "}
                      <a href={`/festivals/${results.festivalSuggestion.slug}`} style={{ color: "var(--color-accent)", textDecoration: "underline" }}>
                        Festival Pose Studio
                      </a>{" "}
                      for outfit guides, traditional poses and photography tips.
                    </span>
                  </div>
                )}

                {/* Reasoning */}
                <div style={{
                  padding: "1rem 1.25rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "10px",
                  marginBottom: "2rem",
                  fontSize: "0.875rem",
                  color: "var(--color-text-muted)",
                  lineHeight: 1.6,
                  display: "flex", alignItems: "flex-start", gap: "0.75rem",
                }}>
                  <Sparkles size={15} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "2px" }} />
                  <span>{results.reasoning}</span>
                </div>

                {/* Pose Count */}
                <div style={{ marginBottom: "1.5rem" }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-text)" }}>
                    {results.poses.length} poses found
                  </h2>
                </div>

                {/* Pose Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.25rem" }}>
                  {results.poses.map((pose, i) => (
                    <PoseCard key={pose.id} pose={pose} index={i} />
                  ))}
                </div>

                {results.poses.length === 0 && (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <p style={{ color: "var(--color-text-muted)", fontSize: "1rem" }}>
                      No exact matches found. Try different keywords or{" "}
                      <button
                        onClick={() => { setQuery(""); setResults(null); }}
                        style={{ color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer", fontSize: "1rem" }}
                      >
                        browse all poses
                      </button>.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Footer />
      </main>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}

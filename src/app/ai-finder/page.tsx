"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Send, X, Loader2, Info, Camera,
  CheckCircle2, ArrowRight, RefreshCw, SlidersHorizontal
} from "lucide-react";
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
  provider?: string;
  fallback?: boolean;
  festivalSuggestion?: { slug: string; name: string } | null;
  durationMs?: number;
  modelId?: string;
}

function formatProviderLabel(provider?: string): string {
  switch (provider) {
    case "gemini": return "Google Gemini AI";
    case "groq": return "Groq LPU Inference";
    case "openrouter": return "OpenRouter Multi-Model";
    case "cerebras": return "Cerebras Ultra-Fast AI";
    case "together": return "Together AI";
    case "local": return "Local Deterministic Engine";
    default: return "Multi-Provider AI Intelligence";
  }
}

export default function AIFinderPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");

  // Optional quick structured filters
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("");
  const [selectedGroup, setSelectedGroup] = useState<string>("");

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
        body: JSON.stringify({
          userQuery: q,
          limit: 8,
          difficulty: selectedDifficulty || undefined,
          groupSize: selectedGroup || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server returned ${response.status}`);
      }

      const data: SearchResult = await response.json();
      setResults(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not connect to the server. Please try again.";
      setError(msg);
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
                {results ? formatProviderLabel(results.provider) : "Production Multi-Provider AI Architecture"}
              </span>
            </div>
            <h1 style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 700, color: "var(--color-text)",
              marginBottom: "1rem",
            }}>
              AI Pose Recommender
            </h1>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)", lineHeight: 1.7, marginBottom: "2rem" }}>
              Describe your attire, occasion, setting, and desired mood in natural language.
              Our multi-provider AI finds and styles matching professional poses.
            </p>

            {/* Search Input Box */}
            <div style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "16px",
              padding: "1rem 1.25rem",
              marginBottom: "1rem",
              boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
            }}>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your photoshoot... e.g. 'Give me confident business headshot poses for men in a dark suit with window light'"
                rows={3}
                style={{
                  width: "100%", background: "transparent", border: "none", outline: "none",
                  fontSize: "0.95rem", color: "var(--color-text)", lineHeight: 1.6,
                  fontFamily: "var(--font-inter), sans-serif", resize: "none",
                }}
              />

              {/* Optional Quick Filters */}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid rgba(255,255,255,0.06)", marginBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <SlidersHorizontal size={11} /> Filters:
                </span>
                {["beginner", "intermediate", "advanced"].map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setSelectedDifficulty(selectedDifficulty === diff ? "" : diff)}
                    style={{
                      fontSize: "0.68rem",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "6px",
                      cursor: "pointer",
                      border: `1px solid ${selectedDifficulty === diff ? "var(--color-accent)" : "var(--color-border)"}`,
                      background: selectedDifficulty === diff ? "rgba(201,169,110,0.15)" : "transparent",
                      color: selectedDifficulty === diff ? "var(--color-accent)" : "var(--color-text-subtle)",
                      textTransform: "capitalize",
                    }}
                  >
                    {diff}
                  </button>
                ))}
                {["solo", "couple", "group"].map((grp) => (
                  <button
                    key={grp}
                    onClick={() => setSelectedGroup(selectedGroup === grp ? "" : grp)}
                    style={{
                      fontSize: "0.68rem",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "6px",
                      cursor: "pointer",
                      border: `1px solid ${selectedGroup === grp ? "var(--color-accent)" : "var(--color-border)"}`,
                      background: selectedGroup === grp ? "rgba(201,169,110,0.15)" : "transparent",
                      color: selectedGroup === grp ? "var(--color-accent)" : "var(--color-text-subtle)",
                      textTransform: "capitalize",
                    }}
                  >
                    {grp}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>
                  Press Enter to search · Gemini / Groq / OpenRouter / Cerebras / Together
                </span>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {query && (
                    <button
                      onClick={() => { setQuery(""); setResults(null); }}
                      style={{ width: "36px", height: "36px", background: "none", border: "1px solid var(--color-border)", borderRadius: "8px", cursor: "pointer", color: "var(--color-text-muted)", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => handleSearch()}
                    disabled={loading || !query.trim()}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.5rem",
                      padding: "0.55rem 1.4rem",
                      background: loading || !query.trim() ? "var(--color-surface-2)" : "var(--color-accent)",
                      color: loading || !query.trim() ? "var(--color-text-subtle)" : "#0a0a0a",
                      border: "none", borderRadius: "8px", cursor: loading || !query.trim() ? "not-allowed" : "pointer",
                      fontSize: "0.875rem", fontWeight: 700,
                    }}
                  >
                    {loading ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={15} />}
                    {loading ? "Recommending..." : "Search Poses"}
                  </button>
                </div>
              </div>
            </div>

            {/* Example Prompts */}
            {!results && !loading && (
              <div>
                <p style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)", marginBottom: "0.75rem" }}>
                  Try these real-world editorial prompts:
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

        {/* Results View */}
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
                  Analyzing catalogue and matching photographic poses…
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div style={{
              padding: "1.25rem 1.5rem",
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: "12px",
              color: "#ff8080",
              fontSize: "0.88rem",
              marginBottom: "1.5rem",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <span>{error}</span>
              <button
                onClick={() => handleSearch()}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "0.3rem",
                  padding: "0.35rem 0.75rem", background: "rgba(239,68,68,0.2)",
                  border: "none", borderRadius: "6px", color: "#fff", cursor: "pointer", fontSize: "0.78rem"
                }}
              >
                <RefreshCw size={12} /> Retry
              </button>
            </div>
          )}

          {/* Results Display */}
          <AnimatePresence>
            {results && !loading && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                {/* Provider Diagnostic / Fallback Banner */}
                {results.fallback ? (
                  <div style={{
                    display: "flex", alignItems: "flex-start", gap: "0.75rem",
                    padding: "0.875rem 1.25rem",
                    background: "rgba(201,169,110,0.08)",
                    border: "1px solid rgba(201,169,110,0.25)",
                    borderRadius: "12px",
                    marginBottom: "1.5rem",
                    fontSize: "0.82rem",
                    color: "var(--color-text-muted)",
                  }}>
                    <Info size={16} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "2px" }} />
                    <span style={{ lineHeight: 1.5 }}>
                      <strong style={{ color: "var(--color-accent)" }}>Deterministic Local Engine</strong> — AI cloud providers are offline or unconfigured. Recommending from the 30-pose catalogue using deterministic keyword & aesthetic scoring.
                    </span>
                  </div>
                ) : (
                  <div style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "0.6rem 1rem",
                    background: "rgba(16,185,129,0.08)",
                    border: "1px solid rgba(16,185,129,0.25)",
                    borderRadius: "10px",
                    marginBottom: "1.5rem",
                    fontSize: "0.78rem",
                    color: "var(--color-green, #10b981)",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <CheckCircle2 size={14} />
                      <span>Powered by <strong>{formatProviderLabel(results.provider)}</strong> {results.modelId ? `(${results.modelId})` : ""}</span>
                    </div>
                    {results.durationMs && (
                      <span style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.72rem" }}>
                        Inference: {results.durationMs}ms
                      </span>
                    )}
                  </div>
                )}

                {/* Festival Suggestion */}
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
                      <Link href={`/festivals/${results.festivalSuggestion.slug}`} style={{ color: "var(--color-accent)", textDecoration: "underline", fontWeight: 600 }}>
                        Festival Pose Studio
                      </Link>{" "}
                      for traditional poses, outfit guides, and photography tips.
                    </span>
                  </div>
                )}

                {/* AI Reasoning */}
                <div style={{
                  padding: "1rem 1.25rem",
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "12px",
                  marginBottom: "2rem",
                  fontSize: "0.875rem",
                  color: "var(--color-text)",
                  lineHeight: 1.6,
                  display: "flex", alignItems: "flex-start", gap: "0.75rem",
                }}>
                  <Sparkles size={16} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong style={{ color: "var(--color-accent)", display: "block", marginBottom: "0.2rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                      Photographer Stylist Assessment
                    </strong>
                    <span>{results.reasoning}</span>
                  </div>
                </div>

                {/* Pose Header & Counter */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-text)" }}>
                    {results.poses.length} Recommended Poses
                  </h2>
                  <Link
                    href="/explore"
                    style={{ fontSize: "0.82rem", color: "var(--color-accent)", display: "flex", alignItems: "center", gap: "0.3rem" }}
                  >
                    View All 30 Catalogue Poses <ArrowRight size={13} />
                  </Link>
                </div>

                {/* Pose Grid with Direct Camera Studio Launch Actions */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.5rem" }}>
                  {results.poses.map((pose, i) => (
                    <div key={pose.id} style={{ display: "flex", flexDirection: "column" }}>
                      <PoseCard pose={pose} index={i} />
                      <div style={{ marginTop: "0.5rem" }}>
                        <Link
                          href={`/camera?pose=${pose.slug}`}
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem",
                            width: "100%", padding: "0.55rem",
                            background: "rgba(201,169,110,0.12)",
                            border: "1px solid rgba(201,169,110,0.3)",
                            borderRadius: "8px",
                            color: "var(--color-accent)",
                            fontSize: "0.78rem", fontWeight: 600,
                            textDecoration: "none",
                            transition: "background 0.15s ease",
                          }}
                        >
                          <Camera size={14} /> Practice in Camera Studio
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                {results.poses.length === 0 && (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <p style={{ color: "var(--color-text-muted)", fontSize: "1rem" }}>
                      No exact matches found. Try modifying your keywords or{" "}
                      <Link href="/explore" style={{ color: "var(--color-accent)", textDecoration: "underline" }}>
                        browse all poses
                      </Link>.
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

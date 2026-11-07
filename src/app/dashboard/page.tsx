"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  User, Bookmark, Clock, Search, Settings, Heart,
  Camera, LogOut, Star, Shield, Eye, Sparkles
} from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import PoseCard from "@/components/poses/PoseCard";
import { getFeaturedPoses } from "@/data/poses";

const savedPoses = getFeaturedPoses().slice(0, 4);
const recentPoses = getFeaturedPoses().slice(2, 5);

const tabs = [
  { id: "overview", label: "Overview", icon: User },
  { id: "saved", label: "Saved Poses", icon: Bookmark },
  { id: "history", label: "History", icon: Clock },
  { id: "preferences", label: "Preferences", icon: Settings },
  { id: "privacy", label: "Privacy", icon: Shield },
];

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [genderPref, setGenderPref] = useState("unisex");
  const [outfitPrefs, setOutfitPrefs] = useState<string[]>(["jeans", "oversized-t-shirt"]);

  const isSupabaseConfigured = !!(
    typeof window !== "undefined"
      ? true // check env vars client-side
      : process.env.NEXT_PUBLIC_SUPABASE_URL
  );

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        {/* Not authenticated notice */}
        {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <div style={{
            background: "rgba(201,169,110,0.08)",
            borderBottom: "1px solid rgba(201,169,110,0.2)",
            padding: "0.75rem 1.5rem",
            textAlign: "center",
            fontSize: "0.82rem",
            color: "var(--color-text-muted)",
          }}>
            <Sparkles size={13} style={{ color: "var(--color-accent)", display: "inline", marginRight: "0.375rem", verticalAlign: "middle" }} />
            Dashboard preview mode — Supabase not configured. Data shown is sample data.
            {" "}<Link href="/auth/login" style={{ color: "var(--color-accent)" }}>Sign in</Link> when Supabase is connected.
          </div>
        )}

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: "2.5rem" }} className="dashboard-grid">
            {/* Sidebar */}
            <div>
              {/* Profile Card */}
              <div style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "14px",
                padding: "1.5rem",
                marginBottom: "1.25rem",
                textAlign: "center",
              }}>
                <div style={{
                  width: "72px", height: "72px",
                  background: "rgba(201,169,110,0.15)",
                  border: "2px solid rgba(201,169,110,0.3)",
                  borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 0.875rem",
                }}>
                  <User size={32} style={{ color: "var(--color-accent)" }} />
                </div>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.25rem" }}>
                  Sample User
                </h2>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: "0.75rem" }}>user@example.com</p>
                <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem", fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                  <span><strong style={{ color: "var(--color-text)" }}>{savedPoses.length}</strong> saved</span>
                  <span><strong style={{ color: "var(--color-text)" }}>12</strong> sessions</span>
                </div>
              </div>

              {/* Nav */}
              <nav style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.625rem",
                      padding: "0.625rem 0.875rem",
                      borderRadius: "8px",
                      background: activeTab === id ? "rgba(201,169,110,0.1)" : "transparent",
                      border: activeTab === id ? "1px solid rgba(201,169,110,0.2)" : "1px solid transparent",
                      color: activeTab === id ? "var(--color-accent)" : "var(--color-text-muted)",
                      cursor: "pointer",
                      fontSize: "0.875rem", fontWeight: activeTab === id ? 600 : 400,
                      textAlign: "left",
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
                <button
                  style={{
                    display: "flex", alignItems: "center", gap: "0.625rem",
                    padding: "0.625rem 0.875rem",
                    borderRadius: "8px", background: "transparent", border: "1px solid transparent",
                    color: "var(--color-red)", cursor: "pointer", fontSize: "0.875rem", textAlign: "left",
                    marginTop: "0.5rem",
                  }}
                >
                  <LogOut size={16} /> Sign Out
                </button>
              </nav>
            </div>

            {/* Main Content */}
            <div>
              {activeTab === "overview" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                    Welcome back
                  </h1>

                  {/* Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "2.5rem" }} className="stats-grid">
                    {[
                      { icon: Bookmark, label: "Saved Poses", value: savedPoses.length.toString(), color: "var(--color-accent)" },
                      { icon: Camera, label: "Camera Sessions", value: "12", color: "#4a9eff" },
                      { icon: Search, label: "AI Searches", value: "34", color: "#52c47a" },
                      { icon: Heart, label: "Favorites", value: "8", color: "var(--color-red)" },
                    ].map(({ icon: Icon, label, value, color }) => (
                      <div key={label} style={{
                        padding: "1.25rem",
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "12px",
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.875rem" }}>
                          <Icon size={16} style={{ color }} />
                          <span style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
                        </div>
                        <div style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)" }}>{value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Quick actions */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "2.5rem" }} className="actions-grid">
                    {[
                      { href: "/explore", icon: Search, label: "Explore Poses", desc: "Browse 30+ poses" },
                      { href: "/ai-finder", icon: Sparkles, label: "AI Finder", desc: "Natural language search" },
                      { href: "/camera", icon: Camera, label: "Camera Studio", desc: "Real-time guidance" },
                    ].map(({ href, icon: Icon, label, desc }) => (
                      <Link
                        key={href} href={href}
                        style={{
                          display: "flex", flexDirection: "column", gap: "0.5rem",
                          padding: "1.25rem",
                          background: "var(--color-surface)",
                          border: "1px solid var(--color-border)",
                          borderRadius: "12px", transition: "border-color 0.15s",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-accent)"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-border)"; }}
                      >
                        <Icon size={20} style={{ color: "var(--color-accent)" }} />
                        <div>
                          <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--color-text)" }}>{label}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>{desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Recently viewed */}
                  <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.25rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem" }}>
                    Recently Viewed
                  </h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
                    {recentPoses.map((pose, i) => <PoseCard key={pose.id} pose={pose} index={i} compact />)}
                  </div>
                </motion.div>
              )}

              {activeTab === "saved" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                    Saved Poses
                  </h2>
                  {savedPoses.length > 0 ? (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1.25rem" }}>
                      {savedPoses.map((pose, i) => <PoseCard key={pose.id} pose={pose} index={i} />)}
                    </div>
                  ) : (
                    <div style={{ textAlign: "center", padding: "4rem" }}>
                      <Bookmark size={36} style={{ color: "var(--color-text-subtle)", margin: "0 auto 1rem" }} />
                      <p style={{ color: "var(--color-text-muted)" }}>No saved poses yet</p>
                      <Link href="/explore" style={{ color: "var(--color-accent)", fontSize: "0.875rem", marginTop: "0.5rem", display: "block" }}>
                        Explore poses →
                      </Link>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === "history" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                    Activity History
                  </h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {["Searched: aesthetic poses hoodie", "Viewed: Confident Standing Hands in Pockets", "Camera session: Over-the-Shoulder Glance", "Saved: Couple Forehead Touch", "Searched: beach travel poses"].map((item, i) => (
                      <div key={i} style={{
                        display: "flex", alignItems: "center", gap: "0.875rem",
                        padding: "0.875rem 1rem",
                        background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "10px",
                      }}>
                        <Clock size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                        <span style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>{item}</span>
                        <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: "var(--color-text-subtle)" }}>{i + 1}d ago</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === "preferences" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                    Preferences
                  </h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                    <div style={{ padding: "1.5rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "12px" }}>
                      <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Gender Preference</h3>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        {["male", "female", "unisex"].map((g) => (
                          <button
                            key={g} onClick={() => setGenderPref(g)}
                            style={{
                              padding: "0.5rem 1rem",
                              border: `1px solid ${genderPref === g ? "var(--color-accent)" : "var(--color-border)"}`,
                              background: genderPref === g ? "rgba(201,169,110,0.12)" : "transparent",
                              color: genderPref === g ? "var(--color-accent)" : "var(--color-text-muted)",
                              borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem",
                              textTransform: "capitalize",
                            }}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ padding: "1.5rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "12px" }}>
                      <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Outfit Preferences</h3>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                        {["jeans", "oversized-t-shirt", "blazer", "hoodie", "dress", "suit", "kurta", "joggers"].map((outfit) => (
                          <button
                            key={outfit}
                            onClick={() => setOutfitPrefs((prev) => prev.includes(outfit) ? prev.filter((o) => o !== outfit) : [...prev, outfit])}
                            style={{
                              padding: "0.35rem 0.875rem",
                              border: `1px solid ${outfitPrefs.includes(outfit) ? "var(--color-accent)" : "var(--color-border)"}`,
                              background: outfitPrefs.includes(outfit) ? "rgba(201,169,110,0.12)" : "transparent",
                              color: outfitPrefs.includes(outfit) ? "var(--color-accent)" : "var(--color-text-muted)",
                              borderRadius: "9999px", cursor: "pointer", fontSize: "0.8rem",
                              textTransform: "capitalize",
                            }}
                          >
                            {outfit.replace("-", " ")}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === "privacy" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.5rem" }}>
                    Privacy Settings
                  </h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {[
                      { label: "Camera Access", desc: "Control camera permissions for the studio", enabled: true },
                      { label: "Save Camera Sessions", desc: "Automatically save captured photos to your gallery", enabled: false },
                      { label: "Face Preview Storage", desc: "Store face preview composites locally for reuse", enabled: false },
                      { label: "Search History", desc: "Save your AI search queries for better recommendations", enabled: true },
                      { label: "Analytics", desc: "Help improve the app with anonymous usage data", enabled: false },
                    ].map(({ label, desc, enabled }) => (
                      <PrivacyToggle key={label} label={label} desc={desc} defaultEnabled={enabled} />
                    ))}
                  </div>
                  <div style={{
                    marginTop: "1.5rem",
                    padding: "1.25rem",
                    background: "rgba(201,169,110,0.08)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: "10px",
                    fontSize: "0.8rem", color: "var(--color-text-muted)", lineHeight: 1.6,
                  }}>
                    <Shield size={14} style={{ color: "var(--color-accent)", display: "inline", marginRight: "0.375rem", verticalAlign: "middle" }} />
                    <strong style={{ color: "var(--color-accent)" }}>Privacy First:</strong> Your camera and face data are processed locally on your device and never uploaded without explicit consent.
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
        <Footer />
      </main>

      <style>{`
        @media (max-width: 900px) {
          .dashboard-grid { grid-template-columns: 1fr !important; }
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .actions-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}

function PrivacyToggle({ label, desc, defaultEnabled }: { label: string; desc: string; defaultEnabled: boolean }) {
  const [enabled, setEnabled] = useState(defaultEnabled);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "1rem 1.25rem", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "10px" }}>
      <div>
        <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "var(--color-text)", marginBottom: "0.2rem" }}>{label}</div>
        <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>{desc}</div>
      </div>
      <div
        onClick={() => setEnabled(!enabled)}
        style={{
          width: "44px", height: "24px", flexShrink: 0,
          background: enabled ? "var(--color-accent)" : "var(--color-surface-3)",
          borderRadius: "12px", position: "relative", cursor: "pointer", transition: "background 0.2s",
        }}
      >
        <div style={{
          position: "absolute", top: "4px",
          left: enabled ? "22px" : "4px",
          width: "16px", height: "16px",
          background: "#fff", borderRadius: "50%",
          transition: "left 0.2s",
        }} />
      </div>
    </div>
  );
}

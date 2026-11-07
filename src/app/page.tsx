"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import {
  Search, Camera, Sparkles, ArrowRight, ChevronRight,
  TrendingUp, Star, Users, Zap, Shield, Eye,
  Instagram, Layout, Briefcase, MapPin, Heart, Clock
} from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import PoseCard from "@/components/poses/PoseCard";
import { getFeaturedPoses, getTrendingPoses, POSE_CATEGORIES } from "@/data/poses";

const featuredPoses = getFeaturedPoses().slice(0, 6);
const trendingPoses = getTrendingPoses().slice(0, 4);

const occasions = [
  { icon: Briefcase, label: "Professional", color: "#4a9eff", query: "professional" },
  { icon: Instagram, label: "Instagram", color: "#c9a96e", query: "instagram" },
  { icon: MapPin, label: "Travel", color: "#52c47a", query: "travel" },
  { icon: Heart, label: "Couples", color: "#e05252", query: "couple" },
  { icon: Users, label: "Groups", color: "#9b59b6", query: "group" },
  { icon: Layout, label: "Fashion", color: "#e8c97c", query: "fashion" },
];

const genderOptions = [
  { id: "male", label: "For Men", description: "Standing, street, professional & more", icon: "♂" },
  { id: "female", label: "For Women", description: "Fashion, editorial, aesthetic & more", icon: "♀" },
  { id: "unisex", label: "Unisex", description: "Couple, travel, group & more", icon: "⚥" },
];

const outfitTags = [
  "Oversized T-shirt", "Blazer", "Hoodie", "Kurta", "Suit",
  "Dress", "Jeans", "Joggers", "Formal shirt", "Crop top",
];

const features = [
  {
    icon: Sparkles,
    title: "AI Pose Recommendations",
    description: "Describe your outfit, occasion, and style in plain language. Our AI finds the perfect poses for you.",
  },
  {
    icon: Camera,
    title: "Live Camera Guidance",
    description: "Open your camera and follow the real-time skeletal overlay to perfectly match any reference pose.",
  },
  {
    icon: Eye,
    title: "Face Preview",
    description: "See how you would look in any pose before the shoot. Privacy-first, client-side processing.",
  },
  {
    icon: Zap,
    title: "Instant Instructions",
    description: "Step-by-step body positioning guidance, photographer tips, and common mistakes for every pose.",
  },
  {
    icon: Shield,
    title: "Privacy First",
    description: "Your camera and face data never leave your device unless you explicitly choose to save.",
  },
  {
    icon: TrendingUp,
    title: "Trending Collections",
    description: "Discover what's trending on Instagram, editorial fashion, and photography communities.",
  },
];

const howItWorks = [
  { step: "01", title: "Search or Ask AI", desc: "Type your outfit and occasion, or use natural language like 'casual beach poses in a white dress'." },
  { step: "02", title: "Browse & Select", desc: "Explore curated results with detailed instructions, outfit guides, and camera angle tips." },
  { step: "03", title: "Open Camera Studio", desc: "Launch the live camera with your target pose's skeleton overlay displayed in real-time." },
  { step: "04", title: "Match & Capture", desc: "Follow the alignment guide, get instant feedback, and capture the perfect shot." },
];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/explore?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>

        {/* ═══════════════════════════════
            HERO SECTION
        ═══════════════════════════════ */}
        <section
          style={{
            minHeight: "calc(100vh - 64px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "4rem 1.5rem",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Background grid */}
          <div style={{
            position: "absolute", inset: 0, opacity: 0.03,
            backgroundImage: "linear-gradient(var(--color-accent) 1px, transparent 1px), linear-gradient(90deg, var(--color-accent) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
            pointerEvents: "none",
          }} />

          {/* Accent glow */}
          <div style={{
            position: "absolute", top: "30%", left: "50%", transform: "translate(-50%, -50%)",
            width: "600px", height: "300px",
            background: "radial-gradient(ellipse, rgba(201,169,110,0.06) 0%, transparent 70%)",
            pointerEvents: "none",
          }} />

          <div style={{ maxWidth: "900px", width: "100%", textAlign: "center", position: "relative" }}>
            {/* Pre-headline */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.5rem",
                background: "rgba(201,169,110,0.1)", border: "1px solid rgba(201,169,110,0.25)",
                padding: "0.35rem 0.875rem", borderRadius: "9999px",
                marginBottom: "2rem",
              }}
            >
              <Sparkles size={13} style={{ color: "var(--color-accent)" }} />
              <span style={{ fontSize: "0.78rem", color: "var(--color-accent)", fontWeight: 500, letterSpacing: "0.04em" }}>
                AI-Powered Photography Guidance
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              style={{
                fontFamily: "var(--font-playfair), serif",
                fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
                fontWeight: 700,
                color: "var(--color-text)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                marginBottom: "1.5rem",
              }}
            >
              Every Shot,
              <br />
              <span style={{
                background: "linear-gradient(135deg, #c9a96e 0%, #e8c97c 50%, #c9a96e 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>
                Perfectly Posed
              </span>
            </motion.h1>

            {/* Sub-headline */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              style={{
                fontSize: "clamp(1rem, 2.5vw, 1.2rem)",
                color: "var(--color-text-muted)",
                lineHeight: 1.7,
                maxWidth: "600px",
                margin: "0 auto 2.5rem",
              }}
            >
              Discover the perfect pose for any outfit, occasion, or style. Get AI recommendations, real-time camera guidance, and step-by-step instructions.
            </motion.p>

            {/* Search Bar */}
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              onSubmit={handleSearch}
              style={{
                display: "flex",
                alignItems: "center",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "16px",
                padding: "0.5rem 0.5rem 0.5rem 1.25rem",
                gap: "0.75rem",
                maxWidth: "680px",
                margin: "0 auto 2rem",
                boxShadow: "0 4px 32px rgba(0,0,0,0.3)",
              }}
            >
              <Search size={18} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Try: aesthetic poses in oversized hoodie for Instagram..."
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  fontSize: "0.9rem",
                  color: "var(--color-text)",
                  fontFamily: "var(--font-inter), sans-serif",
                  minWidth: 0,
                }}
              />
              <Link
                href="/ai-finder"
                style={{
                  display: "flex", alignItems: "center", gap: "0.375rem",
                  padding: "0.6rem 0.875rem",
                  background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                  borderRadius: "10px", fontSize: "0.78rem", color: "var(--color-accent)",
                  fontWeight: 500, flexShrink: 0, whiteSpace: "nowrap",
                }}
              >
                <Sparkles size={13} />
                <span className="hide-xs">AI Finder</span>
              </Link>
              <button
                type="submit"
                style={{
                  display: "flex", alignItems: "center", gap: "0.375rem",
                  padding: "0.6rem 1.25rem",
                  background: "var(--color-accent)", color: "#0a0a0a",
                  borderRadius: "10px", border: "none", cursor: "pointer",
                  fontSize: "0.85rem", fontWeight: 600, flexShrink: 0, whiteSpace: "nowrap",
                }}
              >
                <Search size={15} />
                <span className="hide-xs">Search</span>
              </button>
            </motion.form>

            {/* Outfit Quick Tags */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.5rem" }}
            >
              <span style={{ fontSize: "0.78rem", color: "var(--color-text-subtle)", marginRight: "0.25rem", alignSelf: "center" }}>
                Try:
              </span>
              {outfitTags.slice(0, 6).map((tag) => (
                <Link
                  key={tag}
                  href={`/explore?q=${encodeURIComponent(tag)}`}
                  style={{
                    fontSize: "0.78rem",
                    color: "var(--color-text-muted)",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    padding: "0.25rem 0.625rem",
                    borderRadius: "6px",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-accent)";
                    (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-accent)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-border)";
                    (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-muted)";
                  }}
                >
                  {tag}
                </Link>
              ))}
            </motion.div>
          </div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 0.5 }}
            style={{
              position: "absolute", bottom: "2rem", left: "50%", transform: "translateX(-50%)",
              display: "flex", flexDirection: "column", alignItems: "center", gap: "0.375rem",
            }}
          >
            <span style={{ fontSize: "0.7rem", color: "var(--color-text-subtle)", letterSpacing: "0.1em", textTransform: "uppercase" }}>Explore</span>
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              style={{ width: "1px", height: "24px", background: "linear-gradient(to bottom, var(--color-accent), transparent)" }}
            />
          </motion.div>
        </section>

        {/* ═══════════════════════════════
            TRENDING POSES
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem", borderTop: "1px solid var(--color-border)" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "2.5rem", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <TrendingUp size={16} style={{ color: "var(--color-accent)" }} />
                  <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    What&apos;s Trending
                  </span>
                </div>
                <h2 style={{
                  fontFamily: "var(--font-playfair), serif",
                  fontSize: "clamp(1.75rem, 3vw, 2.25rem)",
                  fontWeight: 700, color: "var(--color-text)",
                }}>
                  Trending Poses This Week
                </h2>
              </div>
              <Link
                href="/explore?sort=trending"
                style={{
                  display: "flex", alignItems: "center", gap: "0.375rem",
                  fontSize: "0.875rem", color: "var(--color-accent)", fontWeight: 500,
                }}
              >
                View All <ArrowRight size={15} />
              </Link>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: "1.25rem",
            }}>
              {trendingPoses.map((pose, i) => (
                <PoseCard key={pose.id} pose={pose} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            BROWSE BY GENDER
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem", background: "var(--color-surface)" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "3rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.75rem" }}>
                Browse By
              </span>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.25rem)", fontWeight: 700, color: "var(--color-text)" }}>
                Poses for Everyone
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }} className="gender-grid">
              {genderOptions.map((option) => (
                <motion.div
                  key={option.id}
                  whileHover={{ y: -4 }}
                  style={{
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "16px",
                    padding: "2rem",
                    cursor: "pointer",
                    transition: "border-color 0.2s",
                  }}
                  onHoverStart={(e) => {
                    (e.target as HTMLElement).parentElement?.style?.setProperty?.("border-color", "var(--color-accent)");
                  }}
                >
                  <Link href={`/explore?gender=${option.id}`}>
                    <div style={{
                      fontSize: "2.5rem", marginBottom: "1rem",
                      width: "60px", height: "60px",
                      background: "var(--color-surface-3)",
                      borderRadius: "12px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {option.icon}
                    </div>
                    <h3 style={{
                      fontFamily: "var(--font-playfair), serif",
                      fontSize: "1.3rem", fontWeight: 700,
                      color: "var(--color-text)", marginBottom: "0.5rem",
                    }}>
                      {option.label}
                    </h3>
                    <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", marginBottom: "1.25rem" }}>
                      {option.description}
                    </p>
                    <span style={{
                      display: "flex", alignItems: "center", gap: "0.375rem",
                      fontSize: "0.85rem", color: "var(--color-accent)", fontWeight: 500,
                    }}>
                      Browse Poses <ChevronRight size={14} />
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            OCCASIONS / CATEGORIES
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "3rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.75rem" }}>
                By Occasion
              </span>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.25rem)", fontWeight: 700, color: "var(--color-text)" }}>
                Every Occasion, Covered
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }} className="occasions-grid">
              {occasions.map((occ) => {
                const Icon = occ.icon;
                return (
                  <Link
                    key={occ.label}
                    href={`/explore?occasion=${occ.query}`}
                    style={{
                      display: "flex", alignItems: "center", gap: "1rem",
                      padding: "1.25rem", borderRadius: "12px",
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLAnchorElement).style.borderColor = occ.color;
                      (e.currentTarget as HTMLAnchorElement).style.background = "var(--color-surface-2)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--color-border)";
                      (e.currentTarget as HTMLAnchorElement).style.background = "var(--color-surface)";
                    }}
                  >
                    <div style={{
                      width: "44px", height: "44px", flexShrink: 0,
                      background: `${occ.color}18`,
                      borderRadius: "10px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <Icon size={20} style={{ color: occ.color }} />
                    </div>
                    <div>
                      <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.1rem" }}>
                        {occ.label}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                        Explore poses →
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            FEATURED POSES GRID
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem", background: "var(--color-surface)", borderTop: "1px solid var(--color-border)" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "2.5rem", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <Star size={16} style={{ color: "var(--color-accent)" }} />
                  <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Curated Selection
                  </span>
                </div>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.25rem)", fontWeight: 700, color: "var(--color-text)" }}>
                  Featured Pose Collection
                </h2>
              </div>
              <Link href="/explore?featured=true" style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontSize: "0.875rem", color: "var(--color-accent)", fontWeight: 500 }}>
                View All <ArrowRight size={15} />
              </Link>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.25rem" }}>
              {featuredPoses.map((pose, i) => (
                <PoseCard key={pose.id} pose={pose} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            HOW IT WORKS
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.75rem" }}>
                How It Works
              </span>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.5rem)", fontWeight: 700, color: "var(--color-text)" }}>
                From Search to Perfect Shot
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "2rem" }} className="steps-grid">
              {howItWorks.map((step, i) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  style={{ textAlign: "center" }}
                >
                  <div style={{
                    fontFamily: "var(--font-playfair), serif",
                    fontSize: "3rem", fontWeight: 700,
                    color: "rgba(201,169,110,0.2)",
                    lineHeight: 1,
                    marginBottom: "1rem",
                    letterSpacing: "-0.02em",
                  }}>
                    {step.step}
                  </div>
                  <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.75rem" }}>
                    {step.title}
                  </h3>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                    {step.desc}
                  </p>
                  {i < howItWorks.length - 1 && (
                    <div style={{
                      display: "none",
                      position: "absolute", top: "1.5rem", right: "-1rem",
                      width: "2rem", height: "2px",
                      background: "linear-gradient(to right, var(--color-accent), transparent)",
                    }} />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            CAMERA STUDIO PREVIEW
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem", background: "var(--color-surface)", borderTop: "1px solid var(--color-border)" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5rem", alignItems: "center" }} className="camera-preview-grid">
              {/* Left: Content */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                  <Camera size={16} style={{ color: "var(--color-accent)" }} />
                  <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Camera Studio
                  </span>
                </div>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.5rem)", fontWeight: 700, color: "var(--color-text)", marginBottom: "1.25rem" }}>
                  Real-Time Pose Matching
                </h2>
                <p style={{ fontSize: "0.95rem", color: "var(--color-text-muted)", lineHeight: 1.75, marginBottom: "2rem" }}>
                  Open your camera and see the target pose&apos;s skeleton overlay on your screen in real-time. Our AI compares your pose to the reference and gives instant feedback: &quot;Move your left shoulder slightly down,&quot; &quot;Turn your face 15 degrees right.&quot;
                </p>
                <ul style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
                  {["Front & rear camera support", "Real-time skeletal overlay", "Instant alignment feedback", "Countdown timer & capture"].map((item) => (
                    <li key={item} style={{ display: "flex", alignItems: "center", gap: "0.625rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                      <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--color-accent)", flexShrink: 0 }} />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/camera"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: "0.5rem",
                    padding: "0.75rem 1.5rem",
                    background: "var(--color-accent)", color: "#0a0a0a",
                    borderRadius: "10px", fontWeight: 600, fontSize: "0.875rem",
                  }}
                >
                  <Camera size={16} />
                  Open Camera Studio
                </Link>
              </motion.div>

              {/* Right: Camera Preview UI */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <div style={{
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "20px",
                  overflow: "hidden",
                  aspectRatio: "9/16",
                  maxHeight: "480px",
                  position: "relative",
                }}>
                  {/* Camera UI mockup */}
                  <div style={{
                    position: "absolute", inset: 0,
                    backgroundImage: "linear-gradient(rgba(201, 169, 110, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201, 169, 110, 0.05) 1px, transparent 1px)",
                    backgroundSize: "33.33% 33.33%",
                  }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ textAlign: "center" }}>
                      {/* Pose skeleton SVG */}
                      <svg viewBox="0 0 200 350" width="140" height="220" fill="none" stroke="rgba(201,169,110,0.8)" strokeWidth="2.5" strokeLinecap="round">
                        <circle cx="100" cy="45" r="18" strokeDasharray="4 2" />
                        <line x1="100" y1="63" x2="100" y2="150" />
                        <line x1="100" y1="95" x2="55" y2="135" strokeDasharray="4 2" />
                        <line x1="100" y1="95" x2="145" y2="125" />
                        <line x1="55" y1="135" x2="45" y2="168" strokeDasharray="4 2" />
                        <line x1="145" y1="125" x2="150" y2="160" />
                        <line x1="100" y1="150" x2="80" y2="240" />
                        <line x1="100" y1="150" x2="120" y2="245" strokeDasharray="4 2" />
                        <line x1="80" y1="240" x2="75" y2="310" />
                        <line x1="120" y1="245" x2="128" y2="315" strokeDasharray="4 2" />
                        {/* Dots at joints */}
                        {[[100,45],[100,95],[55,135],[145,125],[45,168],[150,160],[100,150],[80,240],[120,245],[75,310],[128,315]].map(([x,y], i) => (
                          <circle key={i} cx={x} cy={y} r="4" fill="rgba(201,169,110,0.9)" stroke="none" />
                        ))}
                      </svg>
                    </div>
                  </div>
                  {/* Feedback overlay */}
                  <div style={{ position: "absolute", bottom: "1rem", left: "1rem", right: "1rem" }}>
                    <div style={{
                      background: "rgba(10,10,10,0.85)", backdropFilter: "blur(10px)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "10px", padding: "0.75rem",
                      fontSize: "0.78rem", color: "var(--color-text)",
                      display: "flex", alignItems: "center", gap: "0.5rem",
                    }}>
                      <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--color-green)", flexShrink: 0 }} />
                      Move your left shoulder slightly down
                    </div>
                  </div>
                  {/* Score */}
                  <div style={{ position: "absolute", top: "1rem", right: "1rem" }}>
                    <div style={{
                      background: "rgba(10,10,10,0.85)", backdropFilter: "blur(10px)",
                      border: "1px solid var(--color-accent)",
                      borderRadius: "8px", padding: "0.4rem 0.75rem",
                      fontSize: "0.85rem", color: "var(--color-accent)", fontWeight: 700,
                    }}>
                      78% ↑
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            FEATURES
        ═══════════════════════════════ */}
        <section style={{ padding: "5rem 1.5rem" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "4rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.75rem" }}>
                Platform Features
              </span>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.5rem)", fontWeight: 700, color: "var(--color-text)" }}>
                Everything You Need for the Perfect Shot
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }} className="features-grid">
              {features.map((feature, i) => {
                const Icon = feature.icon;
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.08 }}
                    style={{
                      padding: "1.75rem",
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "14px",
                    }}
                  >
                    <div style={{
                      width: "44px", height: "44px", marginBottom: "1rem",
                      background: "rgba(201,169,110,0.12)",
                      borderRadius: "10px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <Icon size={20} style={{ color: "var(--color-accent)" }} />
                    </div>
                    <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.05rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.625rem" }}>
                      {feature.title}
                    </h3>
                    <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                      {feature.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════
            CTA
        ═══════════════════════════════ */}
        <section style={{
          padding: "5rem 1.5rem",
          background: "var(--color-surface)",
          borderTop: "1px solid var(--color-border)",
          borderBottom: "1px solid var(--color-border)",
        }}>
          <div style={{ maxWidth: "680px", margin: "0 auto", textAlign: "center" }}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 style={{
                fontFamily: "var(--font-playfair), serif",
                fontSize: "clamp(2rem, 4vw, 3rem)",
                fontWeight: 700, color: "var(--color-text)",
                marginBottom: "1.25rem",
                lineHeight: 1.15,
              }}>
                Start Creating Your Best Photographs
              </h2>
              <p style={{ fontSize: "1rem", color: "var(--color-text-muted)", lineHeight: 1.7, marginBottom: "2.5rem" }}>
                Join thousands of photographers, influencers, models, and everyday people who use Priority Pose to consistently capture stunning shots.
              </p>
              <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
                <Link
                  href="/explore"
                  style={{
                    padding: "0.875rem 2rem",
                    background: "var(--color-accent)", color: "#0a0a0a",
                    borderRadius: "10px", fontWeight: 600, fontSize: "0.95rem",
                    display: "inline-flex", alignItems: "center", gap: "0.5rem",
                  }}
                >
                  Explore Poses <ArrowRight size={16} />
                </Link>
                <Link
                  href="/ai-finder"
                  style={{
                    padding: "0.875rem 2rem",
                    background: "transparent",
                    border: "1px solid var(--color-border)",
                    color: "var(--color-text)", borderRadius: "10px",
                    fontWeight: 500, fontSize: "0.95rem",
                    display: "inline-flex", alignItems: "center", gap: "0.5rem",
                  }}
                >
                  <Sparkles size={16} style={{ color: "var(--color-accent)" }} />
                  Try AI Finder
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

      </main>
      <Footer />

      <style>{`
        @media (max-width: 900px) {
          .gender-grid { grid-template-columns: 1fr !important; }
          .occasions-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .steps-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .camera-preview-grid { grid-template-columns: 1fr !important; }
          .features-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 600px) {
          .occasions-grid { grid-template-columns: 1fr !important; }
          .steps-grid { grid-template-columns: 1fr !important; }
          .features-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 480px) {
          .hide-xs { display: none !important; }
        }
      `}</style>
    </>
  );
}

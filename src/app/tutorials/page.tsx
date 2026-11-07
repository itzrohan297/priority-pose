import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import { Play, Clock, BookOpen, Camera, Layers, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Photography Tutorials",
  description: "Learn photography techniques, pose recreations, camera angles, and shooting tips with our tutorial library.",
};

const tutorialCategories = [
  {
    id: "beginner",
    title: "Beginner Photography",
    description: "Master the fundamentals of photography posing",
    icon: BookOpen,
    color: "#52c47a",
    tutorials: [
      { title: "Understanding Camera Angles for Portraits", duration: "8 min", type: "Guide" },
      { title: "How to Stand Confidently in Photos", duration: "6 min", type: "Guide" },
      { title: "Basic Body Positioning for Beginners", duration: "10 min", type: "Guide" },
      { title: "How to Look Natural in Photos", duration: "7 min", type: "Guide" },
    ],
  },
  {
    id: "camera",
    title: "Camera Techniques",
    description: "Technical camera skills for better photography",
    icon: Camera,
    color: "#4a9eff",
    tutorials: [
      { title: "Camera Distance Guide: Close-up to Full Body", duration: "9 min", type: "Guide" },
      { title: "Lighting Setup for Portrait Photography", duration: "12 min", type: "Guide" },
      { title: "Golden Hour Photography Tips", duration: "8 min", type: "Guide" },
      { title: "Indoor vs. Outdoor Photography Differences", duration: "7 min", type: "Guide" },
    ],
  },
  {
    id: "hands-legs",
    title: "Hand & Leg Placement",
    description: "The most common challenge in photography",
    icon: Layers,
    color: "#c9a96e",
    tutorials: [
      { title: "What to Do with Your Hands", duration: "8 min", type: "Guide" },
      { title: "Natural Hand Positions for Every Pose", duration: "6 min", type: "Guide" },
      { title: "Leg Placement for Full-Body Photos", duration: "7 min", type: "Guide" },
      { title: "Standing vs. Sitting Hand Guide", duration: "5 min", type: "Guide" },
    ],
  },
  {
    id: "poses",
    title: "Specific Pose Guides",
    description: "Step-by-step recreation of popular poses",
    icon: Play,
    color: "#9b59b6",
    tutorials: [
      { title: "Over-the-Shoulder Glance: Step by Step", duration: "5 min", type: "Tutorial" },
      { title: "Power Stance: The Arms-Crossed Pose", duration: "4 min", type: "Tutorial" },
      { title: "Walking Fashion Poses for the Camera", duration: "8 min", type: "Tutorial" },
      { title: "Couple Poses: Making It Look Natural", duration: "10 min", type: "Tutorial" },
    ],
  },
];

const stepByStepGuides = [
  {
    title: "The Definitive Guide to Instagram Poses",
    steps: 12,
    readTime: "15 min read",
    category: "Instagram",
  },
  {
    title: "LinkedIn Headshot: Complete Preparation Guide",
    steps: 8,
    readTime: "10 min read",
    category: "Professional",
  },
  {
    title: "Travel Photography: Posing in Any Location",
    steps: 10,
    readTime: "12 min read",
    category: "Travel",
  },
  {
    title: "Fashion Photography Poses: Beginner to Advanced",
    steps: 15,
    readTime: "18 min read",
    category: "Fashion",
  },
];

export default function TutorialsPage() {
  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ padding: "4rem 1.5rem 3rem", borderBottom: "1px solid var(--color-border)" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.75rem" }}>
              Learn & Improve
            </span>
            <h1 style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 700, color: "var(--color-text)",
              marginBottom: "1rem",
            }}>
              Photography Tutorials
            </h1>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)", lineHeight: 1.6, maxWidth: "600px" }}>
              Learn pose techniques, camera guidance, hand and leg placement, and photography fundamentals with our curated tutorial library.
            </p>
          </div>
        </div>

        {/* Tutorial Categories */}
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "3rem 1.5rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
            {tutorialCategories.map((category) => {
              const Icon = category.icon;
              return (
                <div key={category.id}>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.375rem" }}>
                        <Icon size={16} style={{ color: category.color }} />
                        <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-text)" }}>
                          {category.title}
                        </h2>
                      </div>
                      <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>{category.description}</p>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
                    {category.tutorials.map((tutorial, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex", flexDirection: "column", gap: "0.75rem",
                          padding: "1.25rem",
                          background: "var(--color-surface)",
                          border: "1px solid var(--color-border)",
                          borderRadius: "12px",
                          cursor: "pointer",
                          transition: "border-color 0.15s",
                        }}
                      >
                        {/* Thumbnail placeholder */}
                        <div style={{
                          height: "120px",
                          background: "var(--color-surface-2)",
                          borderRadius: "8px",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          position: "relative",
                        }}>
                          <div style={{
                            width: "44px", height: "44px",
                            background: `${category.color}22`,
                            borderRadius: "50%",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            border: `1px solid ${category.color}44`,
                          }}>
                            <Play size={18} style={{ color: category.color, marginLeft: "2px" }} />
                          </div>
                          <span style={{
                            position: "absolute", bottom: "0.5rem", right: "0.5rem",
                            fontSize: "0.7rem", color: "rgba(255,255,255,0.6)",
                            background: "rgba(0,0,0,0.6)",
                            padding: "0.15rem 0.4rem", borderRadius: "4px",
                          }}>
                            {tutorial.type}
                          </span>
                        </div>

                        <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "0.95rem", fontWeight: 700, color: "var(--color-text)", lineHeight: 1.3 }}>
                          {tutorial.title}
                        </h3>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                            <Clock size={12} /> {tutorial.duration}
                          </span>
                          <span style={{ fontSize: "0.72rem", color: category.color, background: `${category.color}18`, padding: "0.1rem 0.4rem", borderRadius: "4px" }}>
                            {tutorial.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Written Guides */}
        <div style={{ background: "var(--color-surface)", borderTop: "1px solid var(--color-border)", padding: "4rem 1.5rem" }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
            <div style={{ marginBottom: "2rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--color-accent)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "0.5rem" }}>
                Written Guides
              </span>
              <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)" }}>
                Comprehensive Step-by-Step Guides
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
              {stepByStepGuides.map((guide) => (
                <div
                  key={guide.title}
                  style={{
                    display: "flex", flexDirection: "column", gap: "0.875rem",
                    padding: "1.5rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "14px",
                    cursor: "pointer",
                    transition: "border-color 0.15s",
                  }}
                >
                  <span style={{ fontSize: "0.72rem", color: "var(--color-accent)", background: "rgba(201,169,110,0.12)", padding: "0.2rem 0.5rem", borderRadius: "4px", width: "fit-content" }}>
                    {guide.category}
                  </span>
                  <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.05rem", fontWeight: 700, color: "var(--color-text)", lineHeight: 1.3 }}>
                    {guide.title}
                  </h3>
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", fontSize: "0.78rem", color: "var(--color-text-muted)", marginTop: "auto" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}><Layers size={12} /> {guide.steps} steps</span>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}><Clock size={12} /> {guide.readTime}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontSize: "0.8rem", color: "var(--color-accent)", fontWeight: 500 }}>
                    Read Guide <ArrowRight size={13} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <div style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
          <div style={{ maxWidth: "560px", margin: "0 auto" }}>
            <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "2rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "1rem" }}>
              Ready to Put It Into Practice?
            </h2>
            <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
              Apply what you&apos;ve learned with our live Camera Studio.
            </p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/camera" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", background: "var(--color-accent)", color: "#0a0a0a", borderRadius: "10px", fontWeight: 600, fontSize: "0.9rem" }}>
                <Camera size={16} /> Open Camera Studio
              </Link>
              <Link href="/explore" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid var(--color-border)", color: "var(--color-text)", borderRadius: "10px", fontSize: "0.9rem" }}>
                Browse Poses <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    </>
  );
}

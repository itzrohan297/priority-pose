"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { Camera, Menu, X, Search, Sparkles, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/ai-finder", label: "AI Finder", badge: "AI" },
  { href: "/festivals", label: "Festivals", badge: "NEW" },
  { href: "/tutorials", label: "Tutorials" },
];

export default function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        borderBottom: "1px solid var(--color-border)",
        backgroundColor: "rgba(10, 10, 10, 0.92)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
    >
      <nav
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          padding: "0 1.5rem",
          height: "64px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "2rem",
        }}
      >
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              background: "var(--color-accent)",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Camera size={18} color="#0a0a0a" strokeWidth={2.5} />
          </div>
          <span
            style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "1.1rem",
              fontWeight: 700,
              color: "var(--color-text)",
              letterSpacing: "-0.01em",
            }}
          >
            Priority<span style={{ color: "var(--color-accent)" }}>Pose</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", flex: 1, justifyContent: "center" }} className="hidden-mobile">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                padding: "0.4rem 0.875rem",
                fontSize: "0.875rem",
                color: "var(--color-text-muted)",
                borderRadius: "6px",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                gap: "0.375rem",
                fontWeight: 450,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text)";
                (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "var(--color-surface-2)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-muted)";
                (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
              }}
            >
              {link.label}
              {link.badge && (
                <span
                  style={{
                    fontSize: "0.65rem",
                    background: "var(--color-accent)",
                    color: "var(--color-bg)",
                    padding: "0.1rem 0.35rem",
                    borderRadius: "4px",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                  }}
                >
                  {link.badge}
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            style={{
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "8px",
              background: "transparent",
              border: "1px solid var(--color-border)",
              color: "var(--color-text-muted)",
              cursor: "pointer",
              transition: "all 0.15s",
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
            <Search size={16} />
          </button>

          <Link
            href="/camera"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.375rem",
              padding: "0.5rem 1rem",
              background: "var(--color-accent)",
              color: "var(--color-bg)",
              borderRadius: "8px",
              fontSize: "0.8rem",
              fontWeight: 600,
              letterSpacing: "0.02em",
              transition: "all 0.15s",
              border: "none",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "0.85";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "1";
            }}
          >
            <Camera size={14} />
            <span className="hidden-mobile">Camera Studio</span>
          </Link>

          <Link
            href="/auth/login"
            style={{
              padding: "0.5rem 0.875rem",
              fontSize: "0.8rem",
              color: "var(--color-text-muted)",
              fontWeight: 500,
              transition: "color 0.15s",
            }}
            className="hidden-mobile"
          >
            Sign in
          </Link>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              width: "36px",
              height: "36px",
              display: "none",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "8px",
              background: "transparent",
              border: "1px solid var(--color-border)",
              color: "var(--color-text)",
              cursor: "pointer",
            }}
            className="show-mobile"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            borderTop: "1px solid var(--color-border)",
            padding: "1rem 1.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.25rem",
          }}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              style={{
                padding: "0.75rem 0.875rem",
                fontSize: "0.9rem",
                color: "var(--color-text-muted)",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              {link.label}
              {link.badge && (
                <span style={{ fontSize: "0.65rem", background: "var(--color-accent)", color: "#000", padding: "0.1rem 0.35rem", borderRadius: "4px", fontWeight: 700 }}>
                  {link.badge}
                </span>
              )}
            </Link>
          ))}
          <Link
            href="/auth/login"
            onClick={() => setMenuOpen(false)}
            style={{ padding: "0.75rem 0.875rem", fontSize: "0.9rem", color: "var(--color-text-muted)", borderRadius: "8px" }}
          >
            Sign in
          </Link>
          <Link
            href="/auth/register"
            onClick={() => setMenuOpen(false)}
            style={{ padding: "0.75rem 0.875rem", fontSize: "0.9rem", color: "var(--color-text-muted)", borderRadius: "8px" }}
          >
            Create account
          </Link>
        </motion.div>
      )}

      {/* Search Bar Overlay */}
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            borderTop: "1px solid var(--color-border)",
            padding: "1rem 1.5rem",
          }}
        >
          <form
            action="/explore"
            style={{ display: "flex", alignItems: "center", gap: "0.75rem", maxWidth: "600px", margin: "0 auto" }}
          >
            <Search size={16} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
            <input
              name="q"
              type="text"
              autoFocus
              placeholder="Search poses — e.g. casual street poses for men in hoodie..."
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: "0.9rem",
                color: "var(--color-text)",
                fontFamily: "var(--font-inter), sans-serif",
              }}
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              style={{ color: "var(--color-text-muted)", background: "none", border: "none", cursor: "pointer" }}
            >
              <X size={16} />
            </button>
          </form>
        </motion.div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
        }
        @media (min-width: 769px) {
          .show-mobile { display: none !important; }
        }
      `}</style>
    </header>
  );
}

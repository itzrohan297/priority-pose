"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Camera, Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";
import Navigation from "@/components/layout/Navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      // Supabase auth integration
      const { createBrowserClient } = await import("@supabase/ssr");
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        setError("Authentication is not configured. Please add Supabase credentials to .env.local");
        setLoading(false);
        return;
      }

      const supabase = createBrowserClient(supabaseUrl, supabaseKey);
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setError(authError.message);
      } else {
        window.location.href = "/dashboard";
      }
    } catch {
      setError("Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navigation />
      <main style={{
        paddingTop: "64px",
        background: "var(--color-bg)",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
      }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            width: "100%",
            maxWidth: "420px",
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "20px",
            padding: "2.5rem",
          }}
        >
          {/* Logo */}
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", justifyContent: "center", marginBottom: "1.5rem" }}>
              <div style={{ width: "36px", height: "36px", background: "var(--color-accent)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Camera size={20} color="#0a0a0a" strokeWidth={2.5} />
              </div>
              <span style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.2rem", fontWeight: 700, color: "var(--color-text)" }}>
                Priority<span style={{ color: "var(--color-accent)" }}>Pose</span>
              </span>
            </Link>
            <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>
              Welcome back
            </h1>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              Sign in to your account
            </p>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: "0.875rem 1rem",
              background: "rgba(224,82,82,0.1)", border: "1px solid rgba(224,82,82,0.25)",
              borderRadius: "8px", color: "var(--color-red)", fontSize: "0.85rem",
              marginBottom: "1.25rem",
            }}>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Email */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text-muted)", marginBottom: "0.4rem" }}>
                Email address
              </label>
              <div style={{
                display: "flex", alignItems: "center", gap: "0.75rem",
                background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                borderRadius: "10px", padding: "0 1rem", height: "46px",
              }}>
                <Mail size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    fontSize: "0.875rem", color: "var(--color-text)",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text-muted)", marginBottom: "0.4rem" }}>
                Password
              </label>
              <div style={{
                display: "flex", alignItems: "center", gap: "0.75rem",
                background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                borderRadius: "10px", padding: "0 1rem", height: "46px",
              }}>
                <Lock size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    fontSize: "0.875rem", color: "var(--color-text)",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)", padding: 0 }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Link href="/auth/forgot-password" style={{ fontSize: "0.8rem", color: "var(--color-accent)" }}>
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "0.875rem",
                background: loading ? "var(--color-surface-3)" : "var(--color-accent)",
                color: loading ? "var(--color-text-muted)" : "#0a0a0a",
                border: "none", borderRadius: "10px", cursor: loading ? "not-allowed" : "pointer",
                fontSize: "0.95rem", fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
              }}
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Don&apos;t have an account?{" "}
            <Link href="/auth/register" style={{ color: "var(--color-accent)", fontWeight: 500 }}>
              Create account
            </Link>
          </p>

          {/* Supabase not configured notice */}
          {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
            <div style={{
              marginTop: "1.5rem",
              padding: "0.875rem",
              background: "rgba(201,169,110,0.08)",
              border: "1px solid rgba(201,169,110,0.2)",
              borderRadius: "8px",
              fontSize: "0.75rem", color: "var(--color-text-muted)", lineHeight: 1.5,
              display: "flex", gap: "0.5rem", alignItems: "flex-start",
            }}>
              <Sparkles size={13} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "1px" }} />
              Authentication requires Supabase. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.
            </div>
          )}
        </motion.div>
      </main>
    </>
  );
}

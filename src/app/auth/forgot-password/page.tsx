"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Camera, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import Navigation from "@/components/layout/Navigation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { createBrowserClient } = await import("@supabase/ssr");
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseKey) {
        setError("Authentication is not configured.");
        return;
      }
      const supabase = createBrowserClient(supabaseUrl, supabaseKey);
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });
      if (authError) setError(authError.message);
      else setSent(true);
    } catch {
      setError("Failed to send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ width: "100%", maxWidth: "420px", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "20px", padding: "2.5rem" }}
        >
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", justifyContent: "center", marginBottom: "1.5rem" }}>
              <div style={{ width: "36px", height: "36px", background: "var(--color-accent)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Camera size={20} color="#0a0a0a" />
              </div>
              <span style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.2rem", fontWeight: 700, color: "var(--color-text)" }}>
                Priority<span style={{ color: "var(--color-accent)" }}>Pose</span>
              </span>
            </Link>
            {!sent ? (
              <>
                <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>Reset Password</h1>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>Enter your email to receive a reset link.</p>
              </>
            ) : (
              <>
                <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>Email Sent</h1>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                  Check <strong>{email}</strong> for your password reset link.
                </p>
              </>
            )}
          </div>

          {!sent ? (
            <>
              {error && (
                <div style={{ padding: "0.875rem 1rem", background: "rgba(224,82,82,0.1)", border: "1px solid rgba(224,82,82,0.25)", borderRadius: "8px", color: "var(--color-red)", fontSize: "0.85rem", marginBottom: "1.25rem" }}>
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text-muted)", marginBottom: "0.4rem" }}>Email address</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "10px", padding: "0 1rem", height: "46px" }}>
                    <Mail size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                    <input
                      type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      required placeholder="your@email.com"
                      style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: "0.875rem", color: "var(--color-text)", fontFamily: "var(--font-inter), sans-serif" }}
                    />
                  </div>
                </div>
                <button
                  type="submit" disabled={loading}
                  style={{ padding: "0.875rem", background: loading ? "var(--color-surface-3)" : "var(--color-accent)", color: loading ? "var(--color-text-muted)" : "#0a0a0a", border: "none", borderRadius: "10px", cursor: loading ? "not-allowed" : "pointer", fontSize: "0.95rem", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                  {!loading && <ArrowRight size={16} />}
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/auth/login"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "0.875rem", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "10px", color: "var(--color-text)", fontSize: "0.875rem", fontWeight: 500 }}
            >
              <ArrowLeft size={15} /> Back to Sign In
            </Link>
          )}

          <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Remember your password?{" "}
            <Link href="/auth/login" style={{ color: "var(--color-accent)", fontWeight: 500 }}>Sign in</Link>
          </p>
        </motion.div>
      </main>
    </>
  );
}

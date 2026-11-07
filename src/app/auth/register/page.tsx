"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Camera, Mail, Lock, Eye, EyeOff, User, ArrowRight, Sparkles } from "lucide-react";
import Navigation from "@/components/layout/Navigation";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { createBrowserClient } = await import("@supabase/ssr");
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        setError("Authentication is not configured. Please add Supabase credentials to .env.local");
        setLoading(false);
        return;
      }

      const supabase = createBrowserClient(supabaseUrl, supabaseKey);
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });

      if (authError) {
        setError(authError.message);
      } else {
        setSuccess(true);
      }
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <Navigation />
        <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: "center", maxWidth: "400px" }}
          >
            <div style={{ width: "64px", height: "64px", background: "rgba(82,196,122,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
              <Sparkles size={28} style={{ color: "var(--color-green)" }} />
            </div>
            <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.75rem" }}>
              Check Your Email
            </h2>
            <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", lineHeight: 1.6, marginBottom: "1.5rem" }}>
              We sent a confirmation link to <strong style={{ color: "var(--color-text)" }}>{email}</strong>. Click the link to activate your account.
            </p>
            <Link href="/auth/login" style={{ color: "var(--color-accent)", fontSize: "0.875rem", fontWeight: 500 }}>
              Back to Sign In
            </Link>
          </motion.div>
        </main>
      </>
    );
  }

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
                <Camera size={20} color="#0a0a0a" strokeWidth={2.5} />
              </div>
              <span style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.2rem", fontWeight: 700, color: "var(--color-text)" }}>
                Priority<span style={{ color: "var(--color-accent)" }}>Pose</span>
              </span>
            </Link>
            <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>Create your account</h1>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>Start discovering perfect poses today</p>
          </div>

          {error && (
            <div style={{ padding: "0.875rem 1rem", background: "rgba(224,82,82,0.1)", border: "1px solid rgba(224,82,82,0.25)", borderRadius: "8px", color: "var(--color-red)", fontSize: "0.85rem", marginBottom: "1.25rem" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <InputField icon={User} label="Full Name" type="text" value={fullName} onChange={setFullName} placeholder="Your name" required />
            <InputField icon={Mail} label="Email address" type="email" value={email} onChange={setEmail} placeholder="your@email.com" required />

            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text-muted)", marginBottom: "0.4rem" }}>Password</label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "10px", padding: "0 1rem", height: "46px" }}>
                <Lock size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required minLength={8} placeholder="Min. 8 characters"
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: "0.875rem", color: "var(--color-text)", fontFamily: "var(--font-inter), sans-serif" }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)", padding: 0 }}>
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              style={{
                padding: "0.875rem", background: loading ? "var(--color-surface-3)" : "var(--color-accent)",
                color: loading ? "var(--color-text-muted)" : "#0a0a0a",
                border: "none", borderRadius: "10px", cursor: loading ? "not-allowed" : "pointer",
                fontSize: "0.95rem", fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
              }}
            >
              {loading ? "Creating account..." : "Create Account"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Already have an account?{" "}
            <Link href="/auth/login" style={{ color: "var(--color-accent)", fontWeight: 500 }}>Sign in</Link>
          </p>

          <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.72rem", color: "var(--color-text-subtle)", lineHeight: 1.5 }}>
            By creating an account you agree to our{" "}
            <a href="#" style={{ color: "var(--color-text-muted)" }}>Terms of Service</a> and{" "}
            <a href="#" style={{ color: "var(--color-text-muted)" }}>Privacy Policy</a>.
          </p>
        </motion.div>
      </main>
    </>
  );
}

function InputField({ icon: Icon, label, type, value, onChange, placeholder, required }: {
  icon: React.ElementType; label: string; type: string; value: string;
  onChange: (v: string) => void; placeholder: string; required?: boolean;
}) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text-muted)", marginBottom: "0.4rem" }}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "10px", padding: "0 1rem", height: "46px" }}>
        <Icon size={15} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
        <input
          type={type} value={value} onChange={(e) => onChange(e.target.value)}
          required={required} placeholder={placeholder}
          style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: "0.875rem", color: "var(--color-text)", fontFamily: "var(--font-inter), sans-serif" }}
        />
      </div>
    </div>
  );
}

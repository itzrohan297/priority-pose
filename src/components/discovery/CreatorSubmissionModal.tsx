"use client";

import React, { useState, useEffect } from "react";
import { X, Upload, CheckCircle2, AlertCircle, ShieldAlert } from "lucide-react";
import { POSE_CATEGORIES } from "@/data/poses";

interface CreatorSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

export default function CreatorSubmissionModal({
  isOpen,
  onClose,
  onSubmitted,
}: CreatorSubmissionModalProps) {
  const [formData, setFormData] = useState({
    creatorName: "",
    creatorHandle: "",
    creatorEmail: "",
    title: "",
    description: "",
    contentUrl: "",
    mediaUrl: "",
    poseCategory: "standing",
    suggestedPoseSlug: "",
    consentConfirmed: false,
    modelReleaseConfirmed: false,
    license: "cc-by" as "cc0" | "cc-by" | "consented-user" | "commercial-rights-granted",
    attributionRequirements: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    submissionId: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.consentConfirmed) {
      setError("You must confirm copyright ownership or authorization.");
      return;
    }

    if (!formData.modelReleaseConfirmed) {
      setError("You must confirm that recognizable models have granted consent.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/discovery/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit content.");
      }

      setSuccessResult({
        submissionId: data.submissionId,
        message: data.message,
      });

      if (onSubmitted) onSubmitted();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSuccessResult(null);
    setError(null);
    setFormData({
      creatorName: "",
      creatorHandle: "",
      creatorEmail: "",
      title: "",
      description: "",
      contentUrl: "",
      mediaUrl: "",
      poseCategory: "standing",
      suggestedPoseSlug: "",
      consentConfirmed: false,
      modelReleaseConfirmed: false,
      license: "cc-by",
      attributionRequirements: "",
    });
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 210,
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-xl)",
          maxWidth: "680px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
          boxShadow: "0 20px 50px rgba(0,0,0,0.8)",
          padding: "2rem",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute",
            top: "1.25rem",
            right: "1.25rem",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid var(--color-border)",
            borderRadius: "50%",
            width: "32px",
            height: "32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--color-text)",
            cursor: "pointer",
          }}
        >
          <X size={16} />
        </button>

        {successResult ? (
          <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(82, 196, 122, 0.15)",
                color: "var(--color-green)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 1.25rem",
              }}
            >
              <CheckCircle2 size={32} />
            </div>
            <h3
              style={{
                fontFamily: "var(--font-serif), serif",
                fontSize: "1.5rem",
                color: "var(--color-text)",
                marginBottom: "0.5rem",
              }}
            >
              Submission Received!
            </h3>
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem", maxWidth: "480px", margin: "0 auto 1.5rem", lineHeight: 1.6 }}>
              {successResult.message} Your submission ID is{" "}
              <code style={{ background: "var(--color-surface-2)", padding: "0.1rem 0.35rem", borderRadius: "4px", color: "var(--color-accent)" }}>
                {successResult.submissionId}
              </code>
              . It will appear publicly as soon as our moderation team verifies consent and attribution.
            </p>
            <button
              onClick={handleReset}
              style={{
                background: "var(--color-accent)",
                color: "var(--color-bg)",
                border: "none",
                padding: "0.6rem 1.5rem",
                borderRadius: "var(--radius-md)",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                <Upload size={20} color="var(--color-accent)" />
                <h2
                  style={{
                    fontFamily: "var(--font-serif), serif",
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    color: "var(--color-text)",
                  }}
                >
                  Submit Pose Inspiration
                </h2>
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                Share your original photography or pose guides with the Priority Pose creator community.
              </p>
            </div>

            {error && (
              <div
                style={{
                  background: "rgba(224, 82, 82, 0.12)",
                  border: "1px solid var(--color-red)",
                  borderRadius: "var(--radius-md)",
                  padding: "0.75rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  color: "#ff7b7b",
                  fontSize: "0.85rem",
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Creator Info */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  Creator Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.creatorName}
                  onChange={(e) => setFormData({ ...formData, creatorName: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  Handle / Social Handle
                </label>
                <input
                  type="text"
                  placeholder="@yourhandle"
                  value={formData.creatorHandle}
                  onChange={(e) => setFormData({ ...formData, creatorHandle: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                />
              </div>
            </div>

            {/* Contact Email */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                Contact Email (Private, for verification)
              </label>
              <input
                type="email"
                placeholder="you@domain.com"
                value={formData.creatorEmail}
                onChange={(e) => setFormData({ ...formData, creatorEmail: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.55rem 0.75rem",
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-text)",
                  fontSize: "0.85rem",
                }}
              />
            </div>

            {/* Title & Description */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Modern Contrapposto Studio Portrait"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.55rem 0.75rem",
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-text)",
                  fontSize: "0.85rem",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                Posing Tips & Description *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Describe the posture, shoulder angle, foot positioning, or lighting advice..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.55rem 0.75rem",
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-text)",
                  fontSize: "0.85rem",
                  resize: "vertical",
                }}
              />
            </div>

            {/* URLs */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  Original Content URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://yourportfolio.com/post"
                  value={formData.contentUrl}
                  onChange={(e) => setFormData({ ...formData, contentUrl: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  Media Image URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/photo-..."
                  value={formData.mediaUrl}
                  onChange={(e) => setFormData({ ...formData, mediaUrl: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                />
              </div>
            </div>

            {/* Category & License */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  Pose Category *
                </label>
                <select
                  value={formData.poseCategory}
                  onChange={(e) => setFormData({ ...formData, poseCategory: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                >
                  {POSE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                  License *
                </label>
                <select
                  value={formData.license}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      license: e.target.value as "cc0" | "cc-by" | "consented-user" | "commercial-rights-granted",
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    background: "var(--color-surface-2)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--color-text)",
                    fontSize: "0.85rem",
                  }}
                >
                  <option value="cc-by">CC BY 4.0 (Attribution Required)</option>
                  <option value="cc0">CC0 (Public Domain)</option>
                  <option value="consented-user">Consented Creator Display</option>
                  <option value="commercial-rights-granted">Commercial Rights Granted</option>
                </select>
              </div>
            </div>

            {/* Attribution Requirements */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.35rem" }}>
                Custom Attribution Notice (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Photo by John Doe / Instagram: @johndoe"
                value={formData.attributionRequirements}
                onChange={(e) => setFormData({ ...formData, attributionRequirements: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.55rem 0.75rem",
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-text)",
                  fontSize: "0.85rem",
                }}
              />
            </div>

            {/* Legal Declarations & Consent */}
            <div
              style={{
                background: "var(--color-surface-2)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-md)",
                padding: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <ShieldAlert size={16} color="var(--color-accent)" />
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--color-text)" }}>
                  Mandatory Creator Consent & Model Release
                </span>
              </div>

              <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.8rem", color: "var(--color-text-muted)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  required
                  checked={formData.consentConfirmed}
                  onChange={(e) => setFormData({ ...formData, consentConfirmed: e.target.checked })}
                  style={{ marginTop: "3px" }}
                />
                <span>
                  <strong>I declare that I am the sole author/copyright holder</strong> of this image or have verified written authorization to submit and license it.
                </span>
              </label>

              <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.8rem", color: "var(--color-text-muted)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  required
                  checked={formData.modelReleaseConfirmed}
                  onChange={(e) => setFormData({ ...formData, modelReleaseConfirmed: e.target.checked })}
                  style={{ marginTop: "3px" }}
                />
                <span>
                  <strong>I confirm that any recognizable individuals</strong> in this image have granted express model consent for public presentation.
                </span>
              </label>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                style={{
                  background: "transparent",
                  border: "1px solid var(--color-border)",
                  color: "var(--color-text-muted)",
                  padding: "0.6rem 1.25rem",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.85rem",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: "var(--color-accent)",
                  color: "var(--color-bg)",
                  border: "none",
                  padding: "0.6rem 1.5rem",
                  borderRadius: "var(--radius-md)",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.7 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                {loading ? "Submitting..." : "Submit for Moderation"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

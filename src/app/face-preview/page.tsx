"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Upload, X, RefreshCw, ZoomIn, ZoomOut, Move, Shield, Info, Eye } from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import { POSES } from "@/data/poses";
import type { Pose } from "@/types";
import Link from "next/link";

export default function FacePreviewPage() {
  const [consentGiven, setConsentGiven] = useState(false);
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [selectedPose, setSelectedPose] = useState<Pose | null>(null);
  const [scale, setScale] = useState(1);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(20);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [compositeUrl, setCompositeUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) { alert("Image too large. Max 5MB."); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFaceImage(ev.target?.result as string);
      setCompositeUrl(null);
    };
    reader.readAsDataURL(file);
  };

  const clearFace = () => {
    setFaceImage(null);
    setCompositeUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    // Clear from memory
    URL.revokeObjectURL(faceImage || "");
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX - posX, y: e.clientY - posY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setPosX(e.clientX - dragStart.x);
    setPosY(e.clientY - dragStart.y);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setFaceImage(null);
      setCompositeUrl(null);
    };
  }, []);

  if (!consentGiven) {
    return (
      <>
        <Navigation />
        <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ maxWidth: "500px", width: "100%", background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "20px", padding: "2.5rem" }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "60px", height: "60px", background: "rgba(201,169,110,0.12)", borderRadius: "14px", margin: "0 auto 1.5rem" }}>
              <Shield size={28} style={{ color: "var(--color-accent)" }} />
            </div>
            <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--color-text)", textAlign: "center", marginBottom: "1rem" }}>
              Face Preview Studio
            </h1>
            <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", lineHeight: 1.7, marginBottom: "1.5rem", textAlign: "center" }}>
              See an approximate preview of how you might look in a pose. Your face photo is processed entirely on your device and never uploaded.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
              {[
                "Your photo is processed locally on your device",
                "No face images are uploaded to our servers",
                "This is an approximate visual mockup, not a photorealistic face swap",
                "No facial identity recognition is performed",
                "Temporary data is cleared when you leave this page",
              ].map((point) => (
                <div key={point} style={{ display: "flex", gap: "0.625rem", alignItems: "flex-start", fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                  <div style={{ width: "6px", height: "6px", flexShrink: 0, marginTop: "5px", borderRadius: "50%", background: "var(--color-accent)" }} />
                  {point}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                onClick={() => setConsentGiven(true)}
                style={{
                  flex: 1, padding: "0.875rem",
                  background: "var(--color-accent)", color: "#0a0a0a",
                  border: "none", borderRadius: "10px", cursor: "pointer",
                  fontSize: "0.9rem", fontWeight: 600,
                }}
              >
                I Understand — Continue
              </button>
              <Link
                href="/explore"
                style={{
                  flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
                  padding: "0.875rem",
                  background: "transparent", border: "1px solid var(--color-border)",
                  borderRadius: "10px", color: "var(--color-text-muted)",
                  fontSize: "0.9rem",
                }}
              >
                Cancel
              </Link>
            </div>
          </motion.div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "clamp(1.75rem, 3vw, 2.25rem)", fontWeight: 700, color: "var(--color-text)", marginBottom: "0.5rem" }}>
              Face Preview Studio
            </h1>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              Upload your photo and select a reference pose for an approximate visual preview.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "2rem" }} className="face-preview-grid">
            {/* Main canvas area */}
            <div>
              <div
                ref={containerRef}
                onMouseMove={handleMouseMove}
                onMouseUp={() => setDragging(false)}
                onMouseLeave={() => setDragging(false)}
                style={{
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "16px",
                  minHeight: "480px",
                  position: "relative",
                  overflow: "hidden",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  userSelect: "none",
                }}
              >
                {/* Pose reference SVG */}
                {selectedPose?.svgIllustration ? (
                  <div
                    style={{ width: "45%", height: "85%", opacity: 0.8 }}
                    dangerouslySetInnerHTML={{ __html: selectedPose.svgIllustration }}
                  />
                ) : (
                  <div style={{ textAlign: "center", color: "var(--color-text-subtle)" }}>
                    <Eye size={48} style={{ margin: "0 auto 1rem", opacity: 0.4 }} />
                    <p style={{ fontSize: "0.9rem" }}>Select a pose from the panel</p>
                  </div>
                )}

                {/* Face overlay */}
                {faceImage && (
                  <div
                    onMouseDown={handleMouseDown}
                    style={{
                      position: "absolute",
                      left: `${posX}px`,
                      top: `${posY}px`,
                      width: `${80 * scale}px`,
                      height: `${80 * scale}px`,
                      borderRadius: "50%",
                      overflow: "hidden",
                      cursor: dragging ? "grabbing" : "grab",
                      border: "2px dashed rgba(201,169,110,0.6)",
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <img
                      src={faceImage}
                      alt="Face preview"
                      style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
                    />
                  </div>
                )}

                {/* Preview label */}
                <div style={{
                  position: "absolute", bottom: "1rem", left: "50%", transform: "translateX(-50%)",
                  background: "rgba(10,10,10,0.8)", borderRadius: "6px", padding: "0.35rem 0.75rem",
                  fontSize: "0.7rem", color: "rgba(255,255,255,0.5)", whiteSpace: "nowrap",
                }}>
                  Approximate preview — not a photorealistic composite
                </div>
              </div>
              <canvas ref={canvasRef} style={{ display: "none" }} />
            </div>

            {/* Right Panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {/* Upload face */}
              <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Upload Your Photo</h3>
                {!faceImage ? (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      width: "100%", padding: "2rem 1rem",
                      background: "var(--color-surface-2)",
                      border: "2px dashed var(--color-border)",
                      borderRadius: "10px", cursor: "pointer",
                      display: "flex", flexDirection: "column",
                      alignItems: "center", gap: "0.75rem",
                    }}
                  >
                    <Upload size={24} style={{ color: "var(--color-accent)" }} />
                    <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>Click to upload photo</span>
                    <span style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)" }}>PNG, JPG up to 5MB</span>
                  </button>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <img src={faceImage} alt="" style={{ width: "56px", height: "56px", borderRadius: "50%", objectFit: "cover" }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: "0.85rem", color: "var(--color-text)", marginBottom: "0.2rem" }}>Photo loaded</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>Drag to reposition on canvas</p>
                    </div>
                    <button onClick={clearFace} style={{ width: "32px", height: "32px", background: "none", border: "1px solid var(--color-border)", borderRadius: "50%", cursor: "pointer", color: "var(--color-text-muted)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <X size={14} />
                    </button>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: "none" }} />
              </div>

              {/* Scale controls */}
              {faceImage && (
                <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Adjust Size</h3>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <button onClick={() => setScale(Math.max(0.5, scale - 0.1))} style={{ width: "32px", height: "32px", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "6px", cursor: "pointer", color: "var(--color-text)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <ZoomOut size={14} />
                    </button>
                    <input
                      type="range" min="0.5" max="3" step="0.1" value={scale}
                      onChange={(e) => setScale(parseFloat(e.target.value))}
                      style={{ flex: 1, accentColor: "var(--color-accent)" }}
                    />
                    <button onClick={() => setScale(Math.min(3, scale + 0.1))} style={{ width: "32px", height: "32px", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "6px", cursor: "pointer", color: "var(--color-text)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <ZoomIn size={14} />
                    </button>
                  </div>
                  <p style={{ fontSize: "0.72rem", color: "var(--color-text-subtle)", marginTop: "0.5rem", textAlign: "center" }}>
                    Drag the face circle on the canvas to reposition
                  </p>
                </div>
              )}

              {/* Pose selector */}
              <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "14px", padding: "1.25rem", flex: 1 }}>
                <h3 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "1rem" }}>Select Pose</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "240px", overflowY: "auto" }}>
                  {POSES.slice(0, 12).map((pose) => (
                    <button
                      key={pose.id}
                      onClick={() => setSelectedPose(pose)}
                      style={{
                        display: "flex", alignItems: "center", gap: "0.75rem",
                        padding: "0.625rem",
                        background: selectedPose?.id === pose.id ? "rgba(201,169,110,0.1)" : "transparent",
                        border: `1px solid ${selectedPose?.id === pose.id ? "var(--color-accent)" : "var(--color-border)"}`,
                        borderRadius: "8px", cursor: "pointer", textAlign: "left",
                      }}
                    >
                      <div style={{ width: "36px", height: "46px", flexShrink: 0, background: "var(--color-surface-2)", borderRadius: "4px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {pose.svgIllustration && <div style={{ width: "100%", height: "100%", padding: "2px" }} dangerouslySetInnerHTML={{ __html: pose.svgIllustration }} />}
                      </div>
                      <div>
                        <div style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--color-text)", lineHeight: 1.3 }}>{pose.name}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", textTransform: "capitalize" }}>{pose.gender}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset */}
              <button
                onClick={() => { clearFace(); setSelectedPose(null); setScale(1); setPosX(50); setPosY(20); }}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                  padding: "0.75rem", background: "transparent", border: "1px solid var(--color-border)",
                  borderRadius: "10px", cursor: "pointer", color: "var(--color-text-muted)", fontSize: "0.875rem",
                }}
              >
                <RefreshCw size={14} /> Reset Preview
              </button>

              {/* Privacy reminder */}
              <div style={{ padding: "0.875rem", background: "rgba(201,169,110,0.06)", border: "1px solid rgba(201,169,110,0.15)", borderRadius: "8px", fontSize: "0.72rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                <Info size={12} style={{ color: "var(--color-accent)", display: "inline", marginRight: "0.3rem", verticalAlign: "middle" }} />
                Photo processed locally. Not uploaded. Session data cleared on page exit.
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </main>

      <style>{`
        @media (max-width: 900px) {
          .face-preview-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}

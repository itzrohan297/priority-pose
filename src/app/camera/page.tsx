"use client";

import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, CameraOff, RotateCcw, Download, Timer, Info, Loader2
} from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import { getPoseBySlug, POSES } from "@/data/poses";
import type { Pose } from "@/types";
import Link from "next/link";
import {
  useMediaPipe,
  drawSkeleton,
  drawReferenceGhost,
  computePoseScore,
  getReferenceLandmarksForPose,
  type PoseResult,
  type DetectorStatus,
} from "@/hooks/useMediaPipe";

function CameraStudioContent() {
  const searchParams = useSearchParams();
  const poseSlug = searchParams.get("pose");

  const [selectedPose, setSelectedPose] = useState<Pose | null>(
    poseSlug ? (getPoseBySlug(poseSlug) || null) : null
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [permission, setPermission] = useState<"granted" | "denied" | "prompt" | "unknown">("unknown");
  const [cameraError, setCameraError] = useState("");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string[]>([]);
  const [showOverlay, setShowOverlay] = useState(true);
  const [showGuideLines, setShowGuideLines] = useState(true);
  const [posePickerOpen, setPosePickerOpen] = useState(!selectedPose);
  const [landmarksVisible, setLandmarksVisible] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);         // hidden — for capture
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);  // visible — for skeleton
  const streamRef = useRef<MediaStream | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Pose detection result handler ──────────────────────────────────────────
  const handlePoseResult = useCallback((result: PoseResult) => {
    const overlayCanvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!overlayCanvas || !video) return;

    const ctx = overlayCanvas.getContext("2d");
    if (!ctx) return;

    // Keep canvas sized to video
    if (overlayCanvas.width !== video.videoWidth || overlayCanvas.height !== video.videoHeight) {
      overlayCanvas.width = video.videoWidth || 640;
      overlayCanvas.height = video.videoHeight || 480;
    }

    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    if (!showOverlay) return;

    // Retrieve reference landmarks if a pose is selected
    const refLms = selectedPose ? getReferenceLandmarksForPose(selectedPose.slug) : undefined;

    // Draw ghost reference silhouette overlay if available
    if (refLms) {
      drawReferenceGhost(ctx, refLms, facing === "user", overlayCanvas.width, overlayCanvas.height);
    }

    const lms = result.landmarks?.[0];
    if (!lms || lms.length === 0) {
      setLandmarksVisible(false);
      return;
    }

    setLandmarksVisible(true);

    // Draw real detected user skeleton
    drawSkeleton(ctx, lms, facing === "user", overlayCanvas.width, overlayCanvas.height);

    // Compute real pose score against target reference pose
    if (cameraActive) {
      const { score: s, feedback: fb } = computePoseScore(lms, refLms);
      setScore(s);
      setFeedback(fb);
    }
  }, [showOverlay, facing, selectedPose, cameraActive]);

  // ── MediaPipe hook ─────────────────────────────────────────────────────────
  const { status: detectorStatus, error: detectorError } = useMediaPipe({
    enabled: cameraActive,
    videoRef,
    onResult: handlePoseResult,
  });

  // Show clear detector status
  const detectorReady = detectorStatus === "ready" || detectorStatus === "detecting";

  // ── Camera controls ────────────────────────────────────────────────────────
  const startCamera = async () => {
    setCameraError("");
    setCapturedImage(null);

    // Clear previous stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setPermission("granted");
    } catch (err) {
      const error = err as Error;
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        setPermission("denied");
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (error.name === "NotFoundError") {
        setCameraError("No camera found on this device.");
      } else {
        setCameraError(`Could not access camera: ${error.message}`);
      }
    }
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    setCapturedImage(null);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(null);
    setScore(0);
    setFeedback([]);
    setLandmarksVisible(false);

    // Clear overlay canvas
    const oc = overlayCanvasRef.current;
    if (oc) oc.getContext("2d")?.clearRect(0, 0, oc.width, oc.height);
  }, []);

  const flipCamera = async () => {
    const newFacing = facing === "user" ? "environment" : "user";
    stopCamera();
    setFacing(newFacing);
    // Delay so state updates settle before startCamera reads facing
    setTimeout(() => {
      setFacing(newFacing);
    }, 50);
  };

  // Re-start when facing changes (after flip)
  const facingRef = useRef(facing);
  useEffect(() => {
    if (facingRef.current !== facing && !capturedImage) {
      facingRef.current = facing;
      startCamera();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  // ── Countdown & capture ────────────────────────────────────────────────────
  const startCountdown = (seconds = 3) => {
    if (!cameraActive || !videoRef.current) return;
    setCountdown(seconds);
    let remaining = seconds;
    countdownRef.current = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        clearInterval(countdownRef.current!);
        setCountdown(null);
        capturePhoto();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    setCapturedImage(canvas.toDataURL("image/jpeg", 0.92));
  };

  const savePhoto = () => {
    if (!capturedImage) return;
    const a = document.createElement("a");
    a.href = capturedImage;
    a.download = `priority-pose-${selectedPose?.slug || "capture"}-${Date.now()}.jpg`;
    a.click();
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    if (!cameraActive) startCamera();
  };

  // Cleanup on unmount
  useEffect(() => { return stopCamera; }, [stopCamera]);

  // ── Overlay canvas sizing on resize ───────────────────────────────────────
  useEffect(() => {
    const resizeOverlay = () => {
      const oc = overlayCanvasRef.current;
      const vid = videoRef.current;
      if (oc && vid && vid.videoWidth) {
        oc.width = vid.videoWidth;
        oc.height = vid.videoHeight;
      }
    };
    window.addEventListener("resize", resizeOverlay);
    return () => window.removeEventListener("resize", resizeOverlay);
  }, []);

  // ── Status label for UI ───────────────────────────────────────────────────
  function detectorLabel(s: DetectorStatus): string {
    switch (s) {
      case "loading": return "Loading AI model…";
      case "ready": return "AI model ready";
      case "detecting": return landmarksVisible ? "Body detected ✓" : "No body detected — step back";
      case "error": return "AI unavailable";
      default: return "";
    }
  }

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "#000", minHeight: "100vh" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", height: "calc(100vh - 64px)" }} className="camera-layout">

          {/* ─── Main camera area ──────────────────────────────────────────── */}
          <div ref={containerRef} style={{ position: "relative", background: "#000", overflow: "hidden" }}>

            {/* Pre-launch state */}
            {!cameraActive && !capturedImage && (
              <div style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                gap: "1.5rem", padding: "2rem",
              }}>
                {permission === "denied" ? (
                  <>
                    <div style={{ width: "64px", height: "64px", background: "rgba(224,82,82,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <CameraOff size={28} style={{ color: "var(--color-red)" }} />
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.3rem", color: "#fff", marginBottom: "0.5rem" }}>Camera Access Denied</h3>
                      <p style={{ fontSize: "0.875rem", color: "rgba(255,255,255,0.5)", maxWidth: "300px", lineHeight: 1.6 }}>{cameraError}</p>
                      <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.35)", maxWidth: "280px", marginTop: "0.5rem" }}>
                        To fix: open browser Settings → Site Settings → Camera → Allow for this site.
                      </p>
                    </div>
                    <Link href="/tutorials" style={{ padding: "0.75rem 1.5rem", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "10px", color: "#fff", fontSize: "0.875rem" }}>
                      Watch Tutorial Instead
                    </Link>
                  </>
                ) : (
                  <>
                    <div style={{ width: "80px", height: "80px", background: "rgba(201,169,110,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Camera size={36} style={{ color: "var(--color-accent)" }} />
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.5rem", color: "#fff", marginBottom: "0.5rem" }}>Camera Studio</h3>
                      <p style={{ fontSize: "0.875rem", color: "rgba(255,255,255,0.5)", maxWidth: "300px", lineHeight: 1.6 }}>
                        {selectedPose
                          ? `Ready to guide you through: "${selectedPose.name}"`
                          : "Select a pose from the panel, then start your camera."}
                      </p>
                      <p style={{ fontSize: "0.75rem", color: "rgba(201,169,110,0.6)", marginTop: "0.5rem" }}>
                        Real-time AI pose detection powered by MediaPipe
                      </p>
                    </div>
                    {cameraError && (
                      <div style={{ padding: "0.75rem 1rem", background: "rgba(224,82,82,0.15)", border: "1px solid rgba(224,82,82,0.3)", borderRadius: "8px", fontSize: "0.8rem", color: "#ff8080", textAlign: "center", maxWidth: "300px" }}>
                        {cameraError}
                      </div>
                    )}
                    <button
                      onClick={startCamera}
                      style={{
                        display: "flex", alignItems: "center", gap: "0.5rem",
                        padding: "0.875rem 2rem",
                        background: "var(--color-accent)", color: "#0a0a0a",
                        borderRadius: "12px", border: "none", cursor: "pointer",
                        fontSize: "0.95rem", fontWeight: 600,
                      }}
                    >
                      <Camera size={18} />
                      Start Camera
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Live video */}
            <video
              ref={videoRef}
              style={{
                width: "100%", height: "100%",
                objectFit: "cover",
                transform: facing === "user" ? "scaleX(-1)" : "none",
                display: cameraActive && !capturedImage ? "block" : "none",
              }}
              playsInline
              muted
            />

            {/* Real-time skeleton overlay canvas */}
            <canvas
              ref={overlayCanvasRef}
              style={{
                position: "absolute", inset: 0,
                width: "100%", height: "100%",
                objectFit: "cover",
                transform: "none",  // coords already mirrored in drawSkeleton
                display: cameraActive && !capturedImage ? "block" : "none",
                pointerEvents: "none",
              }}
            />

            {/* Captured photo */}
            {capturedImage && (
              <img
                src={capturedImage}
                alt="Captured pose"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            )}

            {/* Hidden canvas for photo capture */}
            <canvas ref={canvasRef} style={{ display: "none" }} />

            {/* Grid overlay */}
            {cameraActive && !capturedImage && showGuideLines && (
              <div style={{
                position: "absolute", inset: 0, pointerEvents: "none",
                backgroundImage: "linear-gradient(rgba(201, 169, 110, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(201, 169, 110, 0.12) 1px, transparent 1px)",
                backgroundSize: "33.33% 33.33%",
              }} />
            )}

            {/* AI model status badge */}
            {cameraActive && !capturedImage && (
              <div style={{ position: "absolute", top: "1rem", right: "1rem" }}>
                <div style={{
                  background: "rgba(10,10,10,0.85)", backdropFilter: "blur(12px)",
                  border: `1px solid ${detectorStatus === "detecting" ? "rgba(82,196,122,0.4)" : detectorStatus === "loading" ? "rgba(201,169,110,0.4)" : "rgba(255,255,255,0.15)"}`,
                  borderRadius: "8px", padding: "0.375rem 0.75rem",
                  fontSize: "0.72rem",
                  color: detectorStatus === "detecting" ? "var(--color-green)" : detectorStatus === "loading" ? "var(--color-accent)" : "rgba(255,255,255,0.5)",
                  display: "flex", alignItems: "center", gap: "0.375rem",
                }}>
                  {detectorStatus === "loading" && <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />}
                  {detectorLabel(detectorStatus)}
                </div>
              </div>
            )}

            {/* Pose score */}
            {cameraActive && !capturedImage && selectedPose && landmarksVisible && (
              <div style={{ position: "absolute", top: "1rem", left: "1rem" }}>
                <div style={{
                  background: "rgba(10,10,10,0.85)", backdropFilter: "blur(12px)",
                  border: `1px solid ${score >= 80 ? "var(--color-green)" : score >= 60 ? "var(--color-accent)" : "var(--color-red)"}`,
                  borderRadius: "10px", padding: "0.5rem 0.875rem",
                  fontSize: "1rem", fontWeight: 700,
                  color: score >= 80 ? "var(--color-green)" : score >= 60 ? "var(--color-accent)" : "var(--color-red)",
                }}>
                  {score}%
                </div>
              </div>
            )}

            {/* Guidance feedback */}
            {cameraActive && !capturedImage && selectedPose && feedback.length > 0 && detectorReady && (
              <div style={{ position: "absolute", bottom: "5.5rem", left: "1rem", right: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <AnimatePresence mode="popLayout">
                  {feedback.map((fb, i) => (
                    <motion.div
                      key={fb}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      style={{
                        background: "rgba(10,10,10,0.88)", backdropFilter: "blur(12px)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "10px", padding: "0.75rem 1rem",
                        fontSize: "0.82rem", color: "#fff",
                        display: "flex", alignItems: "center", gap: "0.625rem",
                      }}
                    >
                      <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: i === 0 ? "var(--color-green)" : "var(--color-accent)", flexShrink: 0 }} />
                      {fb}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* No body detected hint */}
            {cameraActive && !capturedImage && selectedPose && detectorStatus === "detecting" && !landmarksVisible && (
              <div style={{ position: "absolute", bottom: "5.5rem", left: "1rem", right: "1rem" }}>
                <div style={{ background: "rgba(10,10,10,0.88)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.82rem", color: "rgba(255,255,255,0.6)", display: "flex", alignItems: "center", gap: "0.625rem" }}>
                  <Info size={14} style={{ color: "var(--color-accent)", flexShrink: 0 }} />
                  Step back until your full body is visible in frame
                </div>
              </div>
            )}

            {/* MediaPipe load error */}
            {cameraActive && !capturedImage && detectorError && (
              <div style={{ position: "absolute", bottom: "5.5rem", left: "1rem", right: "1rem" }}>
                <div style={{ background: "rgba(10,10,10,0.9)", border: "1px solid rgba(224,82,82,0.3)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.78rem", color: "rgba(255,100,100,0.8)", display: "flex", gap: "0.5rem" }}>
                  <Info size={13} style={{ flexShrink: 0, marginTop: "1px" }} />
                  <span>{detectorError} — Camera still works; pose feedback requires internet access for the AI model.</span>
                </div>
              </div>
            )}

            {/* Countdown */}
            <AnimatePresence>
              {countdown !== null && (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.5, opacity: 0 }}
                  style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.3)" }}
                >
                  <div style={{ fontSize: "8rem", fontWeight: 900, color: "rgba(201,169,110,0.95)", fontFamily: "var(--font-playfair), serif", textShadow: "0 0 40px rgba(201,169,110,0.5)" }}>
                    {countdown}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Camera controls bar */}
            {(cameraActive || capturedImage) && (
              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0,
                display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem",
                padding: "1rem",
                background: "linear-gradient(transparent, rgba(0,0,0,0.8))",
              }}>
                {!capturedImage ? (
                  <>
                    <button
                      onClick={flipCamera}
                      style={{ width: "44px", height: "44px", background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "50%", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Flip camera"
                    >
                      <RotateCcw size={18} />
                    </button>
                    <button
                      onClick={() => startCountdown(3)}
                      disabled={countdown !== null}
                      style={{ width: "64px", height: "64px", background: countdown !== null ? "rgba(255,255,255,0.3)" : "var(--color-accent)", border: "3px solid rgba(255,255,255,0.3)", borderRadius: "50%", cursor: countdown !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="3-second timer"
                    >
                      <Timer size={22} color={countdown !== null ? "#888" : "#0a0a0a"} />
                    </button>
                    <button
                      onClick={capturePhoto}
                      style={{ width: "44px", height: "44px", background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "50%", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Capture now"
                    >
                      <Camera size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={retakePhoto} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.25)", borderRadius: "10px", cursor: "pointer", color: "#fff", fontSize: "0.875rem", fontWeight: 500 }}>
                      <RotateCcw size={15} /> Retake
                    </button>
                    <button onClick={savePhoto} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", background: "var(--color-accent)", color: "#0a0a0a", border: "none", borderRadius: "10px", cursor: "pointer", fontSize: "0.875rem", fontWeight: 600 }}>
                      <Download size={15} /> Save Photo
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ─── Right panel ───────────────────────────────────────────────── */}
          <div style={{ background: "var(--color-surface)", borderLeft: "1px solid var(--color-border)", display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {/* Header */}
            <div style={{ padding: "1rem", borderBottom: "1px solid var(--color-border)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1rem", fontWeight: 700, color: "var(--color-text)" }}>
                  Camera Studio
                </h2>
                <Link href="/explore" style={{ fontSize: "0.75rem", color: "var(--color-accent)" }}>Browse Poses</Link>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                {!cameraActive ? (
                  <button onClick={startCamera} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", padding: "0.6rem", background: "var(--color-accent)", color: "#0a0a0a", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
                    <Camera size={14} /> Start Camera
                  </button>
                ) : (
                  <button onClick={stopCamera} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", padding: "0.6rem", background: "rgba(224,82,82,0.15)", color: "var(--color-red)", border: "1px solid rgba(224,82,82,0.3)", borderRadius: "8px", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
                    <CameraOff size={14} /> Stop Camera
                  </button>
                )}
              </div>
            </div>

            {/* Selected pose */}
            <div style={{ padding: "1rem", borderBottom: "1px solid var(--color-border)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Target Pose</span>
                <button onClick={() => setPosePickerOpen(!posePickerOpen)} style={{ fontSize: "0.75rem", color: "var(--color-accent)", background: "none", border: "none", cursor: "pointer" }}>
                  {posePickerOpen ? "Close" : "Change"}
                </button>
              </div>

              {selectedPose ? (
                <div style={{ display: "flex", gap: "0.875rem", alignItems: "flex-start", padding: "0.875rem", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", borderRadius: "10px" }}>
                  <div style={{ width: "60px", height: "80px", flexShrink: 0, background: "var(--color-surface-3)", borderRadius: "6px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {selectedPose.svgIllustration && (
                      <div style={{ width: "100%", height: "100%", padding: "4px" }} dangerouslySetInnerHTML={{ __html: selectedPose.svgIllustration }} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--color-text)", marginBottom: "0.25rem" }}>{selectedPose.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", textTransform: "capitalize" }}>
                      {selectedPose.difficulty} · {selectedPose.cameraAngle?.replace("-", " ")}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "1.25rem", textAlign: "center", background: "var(--color-surface-2)", border: "1px dashed var(--color-border)", borderRadius: "10px" }}>
                  <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>No pose selected. Pick one below.</p>
                </div>
              )}
            </div>

            {/* Pose picker */}
            {posePickerOpen && (
              <div style={{ flex: 1, overflowY: "auto", padding: "0.75rem" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {POSES.slice(0, 15).map((pose) => (
                    <button
                      key={pose.id}
                      onClick={() => { setSelectedPose(pose); setPosePickerOpen(false); }}
                      style={{
                        display: "flex", gap: "0.75rem", alignItems: "center",
                        padding: "0.75rem",
                        background: selectedPose?.id === pose.id ? "rgba(201,169,110,0.1)" : "var(--color-surface-2)",
                        border: `1px solid ${selectedPose?.id === pose.id ? "var(--color-accent)" : "var(--color-border)"}`,
                        borderRadius: "8px", cursor: "pointer", textAlign: "left",
                      }}
                    >
                      <div style={{ width: "40px", height: "50px", flexShrink: 0, background: "var(--color-surface-3)", borderRadius: "4px", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {pose.svgIllustration && (
                          <div style={{ width: "100%", height: "100%", padding: "2px" }} dangerouslySetInnerHTML={{ __html: pose.svgIllustration }} />
                        )}
                      </div>
                      <div>
                        <div style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--color-text)", lineHeight: 1.3, marginBottom: "0.15rem" }}>{pose.name}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", textTransform: "capitalize" }}>{pose.difficulty} · {pose.gender}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Instructions */}
            {!posePickerOpen && selectedPose && (
              <div style={{ flex: 1, overflowY: "auto", padding: "1rem" }}>
                <h4 style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--color-text-subtle)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.875rem" }}>
                  Quick Instructions
                </h4>
                <ol style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {selectedPose.stepByStep.slice(0, 5).map((step, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.625rem", alignItems: "flex-start" }}>
                      <span style={{ flexShrink: 0, width: "20px", height: "20px", background: "rgba(201,169,110,0.12)", border: "1px solid rgba(201,169,110,0.25)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-accent)" }}>
                        {i + 1}
                      </span>
                      <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>{step}</p>
                    </li>
                  ))}
                </ol>

                {/* Toggle controls */}
                <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {[
                    { label: "Skeleton Overlay", value: showOverlay, set: setShowOverlay },
                    { label: "Guide Lines", value: showGuideLines, set: setShowGuideLines },
                  ].map(({ label, value, set }) => (
                    <label key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                      <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>{label}</span>
                      <div onClick={() => set(!value)} style={{ width: "40px", height: "22px", background: value ? "var(--color-accent)" : "var(--color-surface-3)", borderRadius: "11px", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
                        <div style={{ position: "absolute", top: "3px", left: value ? "21px" : "3px", width: "16px", height: "16px", background: "#fff", borderRadius: "50%", transition: "left 0.2s" }} />
                      </div>
                    </label>
                  ))}
                </div>

                {/* AI status note */}
                <div style={{ marginTop: "1.25rem", padding: "0.875rem", background: "rgba(201,169,110,0.08)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: "8px", fontSize: "0.72rem", color: "var(--color-text-muted)", lineHeight: 1.5, display: "flex", gap: "0.5rem" }}>
                  <Info size={12} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    {detectorStatus === "loading" && "Loading MediaPipe AI model — requires internet connection…"}
                    {detectorStatus === "ready" && "MediaPipe loaded. Start camera to begin detection."}
                    {detectorStatus === "detecting" && (landmarksVisible ? "Real-time body detection active. Score and feedback update as you move." : "Waiting for body landmarks — step back so your full body is visible.")}
                    {detectorStatus === "error" && `AI model unavailable. ${detectorError || ""}`}
                    {detectorStatus === "idle" && "MediaPipe Pose Landmarker — real-time AI body detection."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .camera-layout { grid-template-columns: 1fr !important; grid-template-rows: 60vh auto; height: auto !important; }
        }
      `}</style>
    </>
  );
}

export default function CameraStudioPage() {
  return (
    <Suspense fallback={<div style={{ background: "#000", minHeight: "100vh" }} />}>
      <CameraStudioContent />
    </Suspense>
  );
}

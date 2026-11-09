"use client";

import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, CameraOff, RotateCcw, Download, Timer, Info, Loader2,
  AlertTriangle, Sparkles, CheckCircle2,
  ChevronRight, Volume2, VolumeX, User
} from "lucide-react";
import Navigation from "@/components/layout/Navigation";
import { getPoseBySlug, POSES } from "@/data/poses";
import type { Pose } from "@/types";
import {
  useMediaPipe,
  drawSkeleton,
  drawDottedTargetSkeleton,
  computePoseScore,
  checkFrameLuminance,
  getReferenceLandmarksForPose,
  getReferenceRecordForPose,
  type PoseResult,
  type FramingGuidance,
  type PoseClassification,
} from "@/hooks/useMediaPipe";

// Synthesize camera shutter click using Web Audio API (Zero external assets)
function playShutterSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // AudioContext not allowed or unsupported
  }
}

// Chime when pose hits >85% alignment
function playAlignmentChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore
  }
}

function CameraStudioContent() {
  const searchParams = useSearchParams();
  const poseSlug = searchParams.get("pose");

  const [selectedPose, setSelectedPose] = useState<Pose | null>(
    poseSlug ? (getPoseBySlug(poseSlug) || POSES[0]) : POSES[0]
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [isMirrored, setIsMirrored] = useState(true);
  const [permission, setPermission] = useState<"granted" | "denied" | "prompt" | "unknown">("unknown");
  const [cameraError, setCameraError] = useState("");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [selectedTimer, setSelectedTimer] = useState<3 | 5 | 10>(3);
  const [score, setScore] = useState(0);
  const [scoreConfidence, setScoreConfidence] = useState(0);
  const [isScoreAvailable, setIsScoreAvailable] = useState(false);
  const [feedback, setFeedback] = useState<string[]>([]);
  const [framingInfo, setFramingInfo] = useState<FramingGuidance | null>(null);
  const [classification, setClassification] = useState<PoseClassification | null>(null);
  const [occludedLimbs, setOccludedLimbs] = useState<string[]>([]);
  const [isLowLight, setIsLowLight] = useState(false);

  // Overlay visual modes
  const [showTargetSkeleton, setShowTargetSkeleton] = useState(true);
  const [showUserSkeleton, setShowUserSkeleton] = useState(true);
  const [showGuideLines, setShowGuideLines] = useState(true);
  const [showModelPip, setShowModelPip] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [posePickerOpen, setPosePickerOpen] = useState(false);
  const [landmarksVisible, setLandmarksVisible] = useState(false);
  const [flashActive, setFlashActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);         // hidden — for photo capture
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);  // visible — for skeleton & HUD
  const streamRef = useRef<MediaStream | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastChimeTimeRef = useRef<number>(0);
  const lumaCheckCounterRef = useRef<number>(0);
  const lastUiUpdateRef = useRef<number>(0);
  const latestScoreRef = useRef<number>(0);

  // ── Pose detection result handler ──────────────────────────────────────────
  const handlePoseResult = useCallback((result: PoseResult) => {
    const overlayCanvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!overlayCanvas || !video) return;

    const ctx = overlayCanvas.getContext("2d");
    if (!ctx) return;

    // Synchronize canvas size to video aspect
    if (overlayCanvas.width !== video.videoWidth || overlayCanvas.height !== video.videoHeight) {
      overlayCanvas.width = video.videoWidth || 640;
      overlayCanvas.height = video.videoHeight || 480;
    }

    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Periodically check ambient lighting (every 30 frames)
    lumaCheckCounterRef.current++;
    if (lumaCheckCounterRef.current % 30 === 0) {
      const luma = checkFrameLuminance(video);
      setIsLowLight(luma.isLowLight);
    }

    // Retrieve reference record and landmarks for the selected pose
    const refRecord = selectedPose ? getReferenceRecordForPose(selectedPose.slug) : undefined;
    const refLms = refRecord?.landmarks || (selectedPose ? getReferenceLandmarksForPose(selectedPose.slug) : undefined);
    const mirrored = facing === "user" && isMirrored;

    const lms = result.landmarks?.[0];
    if (!lms || lms.length === 0) {
      latestScoreRef.current = 0;
      setLandmarksVisible(false);
      setScore(0);
      setScoreConfidence(0);
      setIsScoreAvailable(false);
      setFeedback(["Step back into frame so your body is visible"]);
      setFramingInfo(null);
      setOccludedLimbs([]);
      return;
    }

    setLandmarksVisible(true);

    // Compute real pose score against target reference pose with required landmarks and mirroring
    let currentScore = 0;
    if (cameraActive) {
      const {
        score: s,
        scoreConfidence: sConf,
        isScoreAvailable: sAvail,
        feedback: fb,
        framing,
        classification: cls,
        occludedLimbs: occ
      } = computePoseScore(lms, refLms, {
        isMirrored: mirrored,
        requiredLandmarks: refRecord?.requiredLandmarks,
        requiredJoints: refRecord?.requiredJoints,
        poseName: selectedPose?.name,
      });
      currentScore = s;
      latestScoreRef.current = s;

      const now = Date.now();
      // Throttle React state updates to ~180ms or upon abrupt tracking drop to prevent render churn
      if (now - lastUiUpdateRef.current >= 180 || (s === 0 && latestScoreRef.current !== 0)) {
        lastUiUpdateRef.current = now;
        setScore(s);
        setScoreConfidence(sConf);
        setIsScoreAvailable(sAvail);
        setFeedback(fb);
        if (framing) setFramingInfo(framing);
        if (cls) setClassification(cls);
        if (occ) setOccludedLimbs(occ);
      }

      // Play chime if user enters high-alignment zone
      if (s >= 85 && soundEnabled && now - lastChimeTimeRef.current > 4000) {
        playAlignmentChime();
        lastChimeTimeRef.current = now;
      }
    }

    // Draw Dotted Target Skeleton overlay
    if (showTargetSkeleton && refLms) {
      drawDottedTargetSkeleton(ctx, refLms, mirrored, overlayCanvas.width, overlayCanvas.height, currentScore >= 80);
    }

    // Draw real detected user skeleton
    if (showUserSkeleton) {
      const userColor = currentScore >= 80 ? "rgba(16, 185, 129, 0.9)" : "rgba(201, 169, 110, 0.85)";
      const userDotColor = currentScore >= 80 ? "rgba(16, 185, 129, 1.0)" : "rgba(201, 169, 110, 1.0)";
      drawSkeleton(ctx, lms, mirrored, overlayCanvas.width, overlayCanvas.height, userColor, userDotColor);
    }
  }, [showTargetSkeleton, showUserSkeleton, facing, isMirrored, selectedPose, cameraActive, soundEnabled]);

  // ── MediaPipe hook ─────────────────────────────────────────────────────────
  const { status: detectorStatus, error: detectorError } = useMediaPipe({
    enabled: cameraActive,
    videoRef,
    onResult: handlePoseResult,
  });

  // ── Camera controls ────────────────────────────────────────────────────────
  const startCamera = async () => {
    setCameraError("");
    setCapturedImage(null);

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
        setCameraError("Camera access denied. Please enable camera access in your browser site permissions to use Camera Studio.");
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        setCameraError("No camera device was detected on your system.");
      } else {
        setCameraError(`Camera connection error: ${error.message}`);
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
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    if (flipTimeoutRef.current) {
      clearTimeout(flipTimeoutRef.current);
      flipTimeoutRef.current = null;
    }
    setCountdown(null);
    setScore(0);
    setScoreConfidence(0);
    setIsScoreAvailable(false);
    setFeedback([]);
    setLandmarksVisible(false);
    setFramingInfo(null);
    latestScoreRef.current = 0;

    const oc = overlayCanvasRef.current;
    if (oc) oc.getContext("2d")?.clearRect(0, 0, oc.width, oc.height);
  }, []);

  const flipCamera = async () => {
    const newFacing = facing === "user" ? "environment" : "user";
    stopCamera();
    setFacing(newFacing);
    setIsMirrored(newFacing === "user");
    if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current);
    flipTimeoutRef.current = setTimeout(() => {
      startCamera();
    }, 100);
  };

  // ── Countdown & capture ────────────────────────────────────────────────────
  const startCountdown = (seconds = selectedTimer) => {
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
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (soundEnabled) playShutterSound();
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 200);

    const mirrored = facing === "user" && isMirrored;
    if (mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    setCapturedImage(canvas.toDataURL("image/jpeg", 0.94));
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
  useEffect(() => {
    return () => {
      if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
      stopCamera();
    };
  }, [stopCamera]);

  // Window resize handler for overlay canvas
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

  function getScoreColor(val: number): string {
    if (val >= 80) return "var(--color-green, #10b981)";
    if (val >= 60) return "var(--color-accent, #c9a96e)";
    return "var(--color-red, #ef4444)";
  }

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "#060608", minHeight: "100vh", color: "#f3f3f3" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", height: "calc(100vh - 64px)" }} className="camera-layout">

          {/* ─── Main Viewfinder Area ─────────────────────────────────────────── */}
          <div style={{ position: "relative", background: "#050507", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>

            {/* Flash Effect */}
            {flashActive && (
              <div style={{ position: "absolute", inset: 0, background: "#fff", zIndex: 60, opacity: 0.9, pointerEvents: "none" }} />
            )}

            {/* Pre-launch / Inactive State */}
            {!cameraActive && !capturedImage && (
              <div style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                gap: "1.5rem", padding: "2rem",
                background: "radial-gradient(circle at center, rgba(20,20,24,0.8) 0%, rgba(5,5,7,0.98) 100%)",
              }}>
                {permission === "denied" ? (
                  <div style={{ textAlign: "center", maxWidth: "380px" }}>
                    <div style={{ width: "68px", height: "68px", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
                      <CameraOff size={30} style={{ color: "#ef4444" }} />
                    </div>
                    <h3 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.4rem", color: "#fff", marginBottom: "0.5rem" }}>Camera Access Denied</h3>
                    <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.6, marginBottom: "1rem" }}>{cameraError}</p>
                    <div style={{ padding: "0.85rem", background: "rgba(255,255,255,0.04)", borderRadius: "10px", fontSize: "0.78rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.5, textAlign: "left", marginBottom: "1.25rem" }}>
                      <strong>To unlock:</strong> Click the camera icon 🔒 in your browser URL address bar, toggle Camera permissions to &quot;Allow&quot;, and refresh this page.
                    </div>
                    <button
                      onClick={startCamera}
                      style={{ padding: "0.75rem 1.75rem", background: "var(--color-accent, #c9a96e)", color: "#000", fontWeight: 600, borderRadius: "10px", border: "none", cursor: "pointer", fontSize: "0.875rem" }}
                    >
                      Try Connecting Again
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", maxWidth: "420px" }}>
                    <div style={{ width: "80px", height: "80px", background: "rgba(201,169,110,0.12)", border: "1px solid rgba(201,169,110,0.3)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
                      <Camera size={38} style={{ color: "var(--color-accent, #c9a96e)" }} />
                    </div>
                    <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.8rem", color: "#fff", marginBottom: "0.5rem" }}>
                      Priority Pose Studio
                    </h2>
                    <p style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.6, marginBottom: "0.5rem" }}>
                      {selectedPose ? `Target Pose: "${selectedPose.name}"` : "Select a pose to begin your guided photoshoot"}
                    </p>
                    <p style={{ fontSize: "0.78rem", color: "rgba(201,169,110,0.8)", marginBottom: "1.75rem" }}>
                      Real-time client-side MediaPipe landmark intelligence · Zero video upload
                    </p>
                    {cameraError && (
                      <div style={{ padding: "0.75rem 1rem", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", fontSize: "0.8rem", color: "#ff8080", textAlign: "center", marginBottom: "1rem" }}>
                        {cameraError}
                      </div>
                    )}
                    <button
                      onClick={startCamera}
                      style={{
                        display: "inline-flex", alignItems: "center", gap: "0.6rem",
                        padding: "0.95rem 2.25rem",
                        background: "var(--color-accent, #c9a96e)", color: "#0a0a0a",
                        borderRadius: "14px", border: "none", cursor: "pointer",
                        fontSize: "0.98rem", fontWeight: 700, letterSpacing: "0.02em",
                        boxShadow: "0 10px 25px rgba(201,169,110,0.25)",
                        transition: "transform 0.15s ease",
                      }}
                    >
                      <Camera size={20} />
                      Start Camera Studio
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Live Video Viewfinder */}
            <video
              ref={videoRef}
              style={{
                width: "100%", height: "100%",
                objectFit: "cover",
                transform: facing === "user" && isMirrored ? "scaleX(-1)" : "none",
                display: cameraActive && !capturedImage ? "block" : "none",
              }}
              playsInline
              muted
            />

            {/* Real-time Skeleton & HUD Canvas */}
            <canvas
              ref={overlayCanvasRef}
              style={{
                position: "absolute", inset: 0,
                width: "100%", height: "100%",
                objectFit: "cover",
                display: cameraActive && !capturedImage ? "block" : "none",
                pointerEvents: "none",
              }}
            />

            {/* Captured Photo View */}
            {capturedImage && (
              <Image
                unoptimized
                src={capturedImage}
                alt="Captured photography pose"
                width={1280}
                height={720}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            )}

            <canvas ref={canvasRef} style={{ display: "none" }} />

            {/* Rule-of-Thirds Photographic Grid */}
            {cameraActive && !capturedImage && showGuideLines && (
              <div style={{
                position: "absolute", inset: 0, pointerEvents: "none",
                backgroundImage: "linear-gradient(rgba(201, 169, 110, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(201, 169, 110, 0.14) 1px, transparent 1px)",
                backgroundSize: "33.33% 33.33%",
              }} />
            )}

            {/* Framing Box Safe Area Indicator */}
            {cameraActive && !capturedImage && framingInfo && (
              <div style={{
                position: "absolute",
                top: "1.25rem", left: "50%", transform: "translateX(-50%)",
                display: "flex", alignItems: "center", gap: "0.5rem",
                padding: "0.45rem 0.95rem",
                background: framingInfo.isOptimal ? "rgba(16,185,129,0.85)" : "rgba(20,20,24,0.88)",
                border: `1px solid ${framingInfo.isOptimal ? "rgba(16,185,129,0.4)" : "rgba(201,169,110,0.3)"}`,
                backdropFilter: "blur(12px)",
                borderRadius: "30px",
                fontSize: "0.76rem", fontWeight: 600,
                color: framingInfo.isOptimal ? "#fff" : "rgba(255,255,255,0.9)",
                zIndex: 30,
              }}>
                {framingInfo.isOptimal ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} style={{ color: "var(--color-accent, #c9a96e)" }} />}
                <span>{framingInfo.message}</span>
              </div>
            )}

            {/* Top-Right Status Diagnostics (Orientation & Lighting & Model) */}
            {cameraActive && !capturedImage && (
              <div style={{ position: "absolute", top: "1.25rem", right: "1.25rem", display: "flex", flexDirection: "column", gap: "0.4rem", alignItems: "flex-end", zIndex: 30 }}>
                {/* MediaPipe Engine Status */}
                <div style={{
                  background: "rgba(10,10,12,0.85)", backdropFilter: "blur(12px)",
                  border: `1px solid ${detectorStatus === "detecting" ? "rgba(16,185,129,0.4)" : detectorStatus === "loading" ? "rgba(201,169,110,0.4)" : "rgba(255,255,255,0.15)"}`,
                  borderRadius: "8px", padding: "0.35rem 0.75rem",
                  fontSize: "0.72rem", fontWeight: 500,
                  color: detectorStatus === "detecting" ? "var(--color-green, #10b981)" : detectorStatus === "loading" ? "var(--color-accent, #c9a96e)" : "rgba(255,255,255,0.5)",
                  display: "flex", alignItems: "center", gap: "0.4rem",
                }}>
                  {detectorStatus === "loading" && <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />}
                  {detectorStatus === "detecting" ? (landmarksVisible ? "Body Tracked (33 pts)" : "Searching for Body…") : detectorStatus === "loading" ? "Loading AI…" : detectorStatus === "error" ? (detectorError ? `AI Error: ${detectorError.slice(0, 24)}…` : "AI Unavailable") : "AI Standby"}
                </div>

                {/* Body Orientation */}
                {classification && landmarksVisible && (
                  <div style={{
                    background: "rgba(10,10,12,0.85)", backdropFilter: "blur(12px)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "8px", padding: "0.32rem 0.65rem",
                    fontSize: "0.68rem", color: "rgba(255,255,255,0.75)",
                    textTransform: "capitalize",
                  }}>
                    Orientation: <strong style={{ color: "var(--color-accent, #c9a96e)" }}>{classification.orientation.replace("_", " ")}</strong>
                  </div>
                )}

                {/* Ambient Lighting Indicator */}
                {isLowLight && (
                  <div style={{
                    background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.35)",
                    borderRadius: "8px", padding: "0.32rem 0.65rem",
                    fontSize: "0.68rem", color: "#ff8080",
                    display: "flex", alignItems: "center", gap: "0.3rem",
                  }}>
                    <AlertTriangle size={11} /> Low Light
                  </div>
                )}
              </div>
            )}

            {/* Top-Left Live Pose Score Ring */}
            {cameraActive && !capturedImage && landmarksVisible && selectedPose && (
              <div style={{ position: "absolute", top: "1.25rem", left: "1.25rem", zIndex: 30 }}>
                <div style={{
                  background: "rgba(10,10,12,0.88)", backdropFilter: "blur(14px)",
                  border: `1.5px solid ${isScoreAvailable ? getScoreColor(score) : "rgba(255,255,255,0.2)"}`,
                  borderRadius: "14px", padding: "0.65rem 1rem",
                  display: "flex", alignItems: "center", gap: "0.75rem",
                  boxShadow: `0 4px 20px ${isScoreAvailable && score >= 80 ? "rgba(16,185,129,0.25)" : "rgba(0,0,0,0.5)"}`,
                }}>
                  <div style={{ position: "relative", width: "42px", height: "42px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none" stroke={isScoreAvailable ? getScoreColor(score) : "rgba(255,255,255,0.3)"} strokeWidth="3"
                        strokeDasharray={`${isScoreAvailable ? score : 0}, 100`}
                      />
                    </svg>
                    <span style={{ position: "absolute", fontSize: "0.78rem", fontWeight: 800, color: isScoreAvailable ? getScoreColor(score) : "rgba(255,255,255,0.6)" }}>
                      {isScoreAvailable ? `${score}%` : "—"}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {isScoreAvailable ? "Pose Match" : "Positioning"}
                    </div>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: isScoreAvailable ? getScoreColor(score) : "rgba(255,255,255,0.7)" }}>
                      {!isScoreAvailable ? "Aligning Pose…" : score >= 85 ? "Perfect Alignment" : score >= 70 ? "Good Match" : score >= 50 ? "Adjusting Pose" : "Step Into Silhouette"}
                    </div>
                    {isScoreAvailable && scoreConfidence > 0 && (
                      <div style={{ fontSize: "0.62rem", color: "rgba(201,169,110,0.8)", marginTop: "2px" }}>
                        Confidence: {Math.round(scoreConfidence * 100)}%
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Occlusion Warning Toast */}
            {cameraActive && !capturedImage && occludedLimbs.length > 0 && landmarksVisible && (
              <div style={{ position: "absolute", top: "5.5rem", left: "1.25rem", zIndex: 30 }}>
                <div style={{ background: "rgba(20,20,24,0.85)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", padding: "0.4rem 0.75rem", fontSize: "0.7rem", color: "rgba(255,255,255,0.7)" }}>
                  Notice: {occludedLimbs.join(" · ")}
                </div>
              </div>
            )}

            {/* Floating Picture-In-Picture (PIP) Reference Model Photography */}
            {cameraActive && !capturedImage && selectedPose?.imageUrl && showModelPip && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  position: "absolute",
                  bottom: "5.8rem", right: "1.25rem",
                  width: "125px", height: "185px",
                  borderRadius: "12px",
                  overflow: "hidden",
                  border: "2px solid rgba(201,169,110,0.6)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.7)",
                  zIndex: 35,
                  background: "#000",
                }}
              >
                <Image
                  src={selectedPose.imageUrl}
                  alt={selectedPose.name}
                  fill
                  sizes="125px"
                  style={{ objectFit: "cover" }}
                />
                <div style={{
                  position: "absolute", bottom: 0, insetInline: 0,
                  padding: "0.3rem 0.4rem",
                  background: "linear-gradient(transparent, rgba(0,0,0,0.85))",
                  fontSize: "0.62rem", color: "var(--color-accent, #c9a96e)",
                  fontWeight: 600, textAlign: "center",
                }}>
                  Target Model Photo
                </div>
              </motion.div>
            )}

            {/* Real-Time Actionable Correction Chips */}
            {cameraActive && !capturedImage && selectedPose && feedback.length > 0 && (
              <div style={{ position: "absolute", bottom: "5.8rem", left: "1.25rem", right: showModelPip ? "150px" : "1.25rem", display: "flex", flexDirection: "column", gap: "0.45rem", zIndex: 30 }}>
                <AnimatePresence mode="popLayout">
                  {feedback.slice(0, 2).map((fb) => (
                    <motion.div
                      key={fb}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      style={{
                        background: "rgba(10,10,14,0.88)", backdropFilter: "blur(14px)",
                        border: "1px solid rgba(201,169,110,0.25)",
                        borderRadius: "10px", padding: "0.6rem 0.9rem",
                        fontSize: "0.82rem", color: "#fff",
                        display: "flex", alignItems: "center", gap: "0.6rem",
                        boxShadow: "0 4px 15px rgba(0,0,0,0.4)",
                      }}
                    >
                      <Sparkles size={14} style={{ color: "var(--color-accent, #c9a96e)", flexShrink: 0 }} />
                      <span style={{ fontWeight: 500 }}>{fb}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Large Countdown Overlay */}
            <AnimatePresence>
              {countdown !== null && (
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.6, opacity: 0 }}
                  style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)", zIndex: 50 }}
                >
                  <div style={{ fontSize: "9rem", fontWeight: 900, color: "var(--color-accent, #c9a96e)", fontFamily: "var(--font-playfair), serif", textShadow: "0 0 50px rgba(201,169,110,0.6)" }}>
                    {countdown}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Viewfinder Glass Toolbar */}
            {(cameraActive || capturedImage) && (
              <div style={{
                position: "absolute", bottom: "1rem", left: "50%", transform: "translateX(-50%)",
                display: "flex", alignItems: "center", gap: "0.85rem",
                padding: "0.6rem 1.25rem",
                background: "rgba(15,15,18,0.85)", backdropFilter: "blur(18px)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "50px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
                zIndex: 40,
              }}>
                {!capturedImage ? (
                  <>
                    {/* Camera Flip */}
                    <button
                      onClick={flipCamera}
                      style={{ width: "42px", height: "42px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Flip front/back camera"
                    >
                      <RotateCcw size={17} />
                    </button>

                    {/* Timer Selector */}
                    <button
                      onClick={() => setSelectedTimer(selectedTimer === 3 ? 5 : selectedTimer === 5 ? 10 : 3)}
                      style={{ height: "42px", paddingInline: "0.85rem", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "21px", cursor: "pointer", color: "var(--color-accent, #c9a96e)", fontSize: "0.78rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.3rem" }}
                      title="Switch timer"
                    >
                      <Timer size={14} /> {selectedTimer}s
                    </button>

                    {/* Main Shutter Button */}
                    <button
                      onClick={() => startCountdown(selectedTimer)}
                      disabled={countdown !== null}
                      style={{
                        width: "62px", height: "62px",
                        background: countdown !== null ? "rgba(255,255,255,0.3)" : "radial-gradient(circle, #dfc085 0%, #c9a96e 100%)",
                        border: "3px solid rgba(255,255,255,0.4)",
                        borderRadius: "50%", cursor: countdown !== null ? "not-allowed" : "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 0 20px rgba(201,169,110,0.4)",
                      }}
                      title="Capture with countdown"
                    >
                      <div style={{ width: "22px", height: "22px", background: "#000", borderRadius: "50%" }} />
                    </button>

                    {/* Instant Snap */}
                    <button
                      onClick={capturePhoto}
                      style={{ width: "42px", height: "42px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Instant shutter capture"
                    >
                      <Camera size={17} />
                    </button>

                    {/* Audio Sound Toggle */}
                    <button
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      style={{ width: "42px", height: "42px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", cursor: "pointer", color: soundEnabled ? "var(--color-accent, #c9a96e)" : "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Toggle sound effects"
                    >
                      {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={retakePhoto} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.7rem 1.4rem", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "25px", cursor: "pointer", color: "#fff", fontSize: "0.85rem", fontWeight: 600 }}>
                      <RotateCcw size={15} /> Retake
                    </button>
                    <button onClick={savePhoto} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.7rem 1.5rem", background: "var(--color-accent, #c9a96e)", color: "#000", border: "none", borderRadius: "25px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 700 }}>
                      <Download size={15} /> Save Photo
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ─── Right Side Studio Panel (Real Human Photography & Guide) ───────── */}
          <div style={{ background: "var(--color-surface, #121216)", borderLeft: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {/* Top Header */}
            <div style={{ padding: "1.1rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <h2 style={{ fontFamily: "var(--font-playfair), serif", fontSize: "1.1rem", fontWeight: 700, color: "#fff" }}>
                  Studio Director
                </h2>
                <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)" }}>
                  Photography Pose Guidance
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {!cameraActive ? (
                  <button onClick={startCamera} style={{ display: "flex", alignItems: "center", gap: "0.35rem", padding: "0.5rem 0.85rem", background: "var(--color-accent, #c9a96e)", color: "#000", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "0.76rem", fontWeight: 700 }}>
                    <Camera size={13} /> Open
                  </button>
                ) : (
                  <button onClick={stopCamera} style={{ display: "flex", alignItems: "center", gap: "0.35rem", padding: "0.5rem 0.85rem", background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", cursor: "pointer", fontSize: "0.76rem", fontWeight: 600 }}>
                    <CameraOff size={13} /> Close
                  </button>
                )}
              </div>
            </div>

            {/* Selected Human Pose Photography Card */}
            <div style={{ padding: "1rem", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.6rem" }}>
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--color-accent, #c9a96e)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Target Reference</span>
                <button
                  onClick={() => setPosePickerOpen(!posePickerOpen)}
                  style={{ fontSize: "0.74rem", color: "var(--color-accent, #c9a96e)", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
                >
                  {posePickerOpen ? "Close Drawer" : "Browse Poses"}
                </button>
              </div>

              {selectedPose && (
                <div style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: "0.85rem", padding: "0.75rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px" }}>
                  <div style={{ height: "110px", borderRadius: "8px", overflow: "hidden", background: "#000", position: "relative" }}>
                    {selectedPose.imageUrl ? (
                      <Image
                        src={selectedPose.imageUrl}
                        alt={selectedPose.name}
                        fill
                        sizes="80px"
                        style={{ objectFit: "cover" }}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-accent, #c9a96e)" }}>
                        <User size={24} />
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#fff", lineHeight: 1.3, marginBottom: "0.3rem" }}>
                      {selectedPose.name}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.6)", marginBottom: "0.4rem", textTransform: "capitalize" }}>
                      {selectedPose.difficulty} · {selectedPose.cameraAngle?.replace("-", " ")} angle
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                      {selectedPose.categories.slice(0, 2).map((c) => (
                        <span key={c} style={{ fontSize: "0.65rem", padding: "0.15rem 0.45rem", background: "rgba(201,169,110,0.12)", color: "var(--color-accent, #c9a96e)", borderRadius: "4px" }}>
                          #{c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pose Picker Carousel / Drawer */}
            {posePickerOpen && (
              <div style={{ flex: 1, overflowY: "auto", padding: "0.75rem" }}>
                <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", marginBottom: "0.6rem" }}>
                  Select from 30 Professional Reference Poses:
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {POSES.map((pose) => (
                    <button
                      key={pose.id}
                      onClick={() => { setSelectedPose(pose); setPosePickerOpen(false); }}
                      style={{
                        display: "flex", gap: "0.75rem", alignItems: "center",
                        padding: "0.6rem",
                        background: selectedPose?.id === pose.id ? "rgba(201,169,110,0.12)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${selectedPose?.id === pose.id ? "var(--color-accent, #c9a96e)" : "rgba(255,255,255,0.06)"}`,
                        borderRadius: "8px", cursor: "pointer", textAlign: "left",
                      }}
                    >
                      <div style={{ width: "42px", height: "54px", flexShrink: 0, borderRadius: "6px", overflow: "hidden", background: "#000", position: "relative" }}>
                        {pose.imageUrl ? (
                          <Image src={pose.imageUrl} alt={pose.name} fill sizes="42px" style={{ objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-accent, #c9a96e)" }}>
                            <User size={16} />
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {pose.name}
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.5)", textTransform: "capitalize" }}>
                          {pose.difficulty} · {pose.gender} · {pose.cameraAngle?.replace("-", " ")}
                        </div>
                      </div>
                      <ChevronRight size={14} style={{ color: "rgba(255,255,255,0.3)" }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Instruction & Photography Director Panel */}
            {!posePickerOpen && selectedPose && (
              <div style={{ flex: 1, overflowY: "auto", padding: "1rem" }}>
                {/* Reference Provenance & Dataset Badge */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
                  <span style={{ fontSize: "0.65rem", padding: "0.2rem 0.5rem", background: "rgba(201,169,110,0.12)", border: "1px solid rgba(201,169,110,0.25)", borderRadius: "4px", color: "var(--color-accent, #c9a96e)", fontWeight: 600 }}>
                    Reference Dataset v1.0.0
                  </span>
                  <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.45)", textTransform: "capitalize" }}>
                    {getReferenceRecordForPose(selectedPose.slug)?.provenance.replace("-", " ") ?? "synthetic canonical"}
                  </span>
                </div>

                {/* Step-by-Step Directions */}
                <h4 style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--color-accent, #c9a96e)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
                  Director Alignment Steps
                </h4>
                <ol style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.55rem", padding: 0, margin: "0 0 1.25rem" }}>
                  {selectedPose.stepByStep.slice(0, 4).map((step, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                      <span style={{ flexShrink: 0, width: "18px", height: "18px", background: "rgba(201,169,110,0.15)", border: "1px solid rgba(201,169,110,0.3)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.62rem", fontWeight: 800, color: "var(--color-accent, #c9a96e)" }}>
                        {i + 1}
                      </span>
                      <p style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.75)", lineHeight: 1.5, margin: 0 }}>{step}</p>
                    </li>
                  ))}
                </ol>

                {/* Photographer Tips */}
                {selectedPose.photographerInstructions && (
                  <div style={{ marginBottom: "1.25rem", padding: "0.75rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px" }}>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "rgba(255,255,255,0.9)", marginBottom: "0.25rem" }}>
                      📸 Framing & Angle Tip:
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>
                      {selectedPose.photographerInstructions}
                    </div>
                  </div>
                )}

                {/* Studio View Controls */}
                <h4 style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--color-accent, #c9a96e)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
                  Studio Overlays
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {[
                    { label: "Dotted Target Skeleton", value: showTargetSkeleton, set: setShowTargetSkeleton },
                    { label: "Live User Skeleton", value: showUserSkeleton, set: setShowUserSkeleton },
                    { label: "Model Photo PIP", value: showModelPip, set: setShowModelPip },
                    { label: "Photographic Guide Grid", value: showGuideLines, set: setShowGuideLines },
                    { label: "Mirror Viewfinder", value: isMirrored, set: setIsMirrored },
                  ].map(({ label, value, set }) => (
                    <label key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", padding: "0.3rem 0" }}>
                      <span style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.8)" }}>{label}</span>
                      <div onClick={() => set(!value)} style={{ width: "36px", height: "20px", background: value ? "var(--color-accent, #c9a96e)" : "rgba(255,255,255,0.15)", borderRadius: "10px", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
                        <div style={{ position: "absolute", top: "2px", left: value ? "18px" : "2px", width: "16px", height: "16px", background: "#fff", borderRadius: "50%", transition: "left 0.2s" }} />
                      </div>
                    </label>
                  ))}
                </div>

                {/* Privacy & Safety Guarantee */}
                <div style={{ marginTop: "1.25rem", padding: "0.75rem", background: "rgba(201,169,110,0.06)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: "8px", fontSize: "0.7rem", color: "rgba(255,255,255,0.55)", lineHeight: 1.5, display: "flex", gap: "0.5rem" }}>
                  <Info size={13} style={{ color: "var(--color-accent, #c9a96e)", flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    Privacy First: Landmark calculations and scoring occur 100% locally on your device browser. Camera footage is never recorded or streamed to remote servers.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 900px) {
          .camera-layout { grid-template-columns: 1fr !important; grid-template-rows: 62vh auto !important; height: auto !important; }
        }
      `}</style>
    </>
  );
}

export default function CameraStudioPage() {
  return (
    <Suspense fallback={<div style={{ background: "#060608", minHeight: "100vh" }} />}>
      <CameraStudioContent />
    </Suspense>
  );
}

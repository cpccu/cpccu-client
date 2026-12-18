"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import gsap from "gsap";
import { ArrowRight, ImagePlus, RefreshCw, ShieldCheck, X } from "lucide-react";

const CLOUD_W = 170;
const CLOUD_H = 112;
const CLOUD_PATH =
  "M42 110 A30 30 0 0 1 43.39 50.03 A42 42 0 0 1 124.28 42 A34 34 0 0 1 124 110 Z";
const CLOUD_RIM =
  "M12 80 A30 30 0 0 1 43.39 50.03 A42 42 0 0 1 124.28 42 A34 34 0 0 1 158 76";
const ARROW_SHAFT = "M85 85 L85 50";
const ARROW_HEAD = "M71.5 63 L85 49.5 L98.5 63";

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function GlossyCloud({ active }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (s) => `${uid}-${s}`;
  const url = (s) => `url(#${id(s)})`;

  return (
    <svg
      width={CLOUD_W}
      height={CLOUD_H}
      viewBox={`0 0 ${CLOUD_W} ${CLOUD_H}`}
      overflow="visible"
      aria-hidden="true"
      className="block select-none"
    >
      <defs>
        <clipPath id={id("clip")}>
          <path d={CLOUD_PATH} />
        </clipPath>
        <linearGradient id={id("body")} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f3f7ff" />
          <stop offset="1" stopColor="#d8e5ff" />
        </linearGradient>
        <linearGradient
          id={id("liquid")}
          x1="0"
          y1="8"
          x2="0"
          y2={CLOUD_H}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="0.5" stopColor="#0B63F6" />
          <stop offset="1" stopColor="#0948b8" />
        </linearGradient>
        <radialGradient id={id("shade")} cx="0.36" cy="0.18" r="1.02">
          <stop offset="0.42" stopColor="#0a1446" stopOpacity="0" />
          <stop offset="1" stopColor="#0a1446" stopOpacity="0.26" />
        </radialGradient>
        <linearGradient id={id("sheen")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.82" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("spec")}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.75" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={id("soft")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>

      <g clipPath={url("clip")}>
        <rect
          x={-6}
          y={-6}
          width={CLOUD_W + 12}
          height={CLOUD_H + 12}
          fill={url("body")}
        />
        {/* Rising royal-blue liquid level inside the pearl cloud on drag-over */}
        <motion.path
          animate={{
            d: active
              ? "M-6 58 Q 42 52 85 58 T 176 58 L176 130 L-6 130 Z"
              : "M-6 92 Q 42 89 85 92 T 176 92 L176 130 L-6 130 Z",
          }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          fill={url("liquid")}
        />
        <motion.path
          animate={{
            d: active
              ? "M-6 58 Q 42 52 85 58 T 176 58"
              : "M-6 92 Q 42 89 85 92 T 176 92",
          }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.75}
          strokeWidth={1.6}
        />
        <rect
          x={-6}
          y={-6}
          width={CLOUD_W + 12}
          height={CLOUD_H + 12}
          fill={url("shade")}
        />
        <path
          d={CLOUD_PATH}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.55}
          strokeWidth={7}
          filter={url("soft")}
        />
        <ellipse
          cx={86}
          cy={114}
          rx={64}
          ry={12}
          fill="#ffffff"
          opacity={0.45}
          filter={url("soft")}
        />
        <ellipse
          cx={82}
          cy={26}
          rx={60}
          ry={23}
          fill={url("sheen")}
          opacity={0.85}
        />
        <ellipse
          cx={60}
          cy={33}
          rx={30}
          ry={12}
          fill={url("spec")}
          opacity={0.9}
          filter={url("soft")}
          transform="rotate(-16 60 33)"
        />
        <ellipse
          cx={51}
          cy={32}
          rx={10.5}
          ry={4.6}
          fill="#ffffff"
          opacity={0.95}
          transform="rotate(-26 51 32)"
        />
        <ellipse
          cx={129}
          cy={57}
          rx={9}
          ry={3.8}
          fill="#ffffff"
          opacity={0.6}
          transform="rotate(30 129 57)"
        />
      </g>

      <path
        d={CLOUD_PATH}
        fill="none"
        stroke="#0B63F6"
        strokeOpacity={0.14}
        strokeWidth={1}
      />
      <path
        d={CLOUD_RIM}
        fill="none"
        stroke={url("rim")}
        strokeWidth={2.2}
        strokeLinecap="round"
        transform="translate(0 1)"
      />

      <motion.g
        fill="none"
        stroke={active ? "#ffffff" : "#0B63F6"}
        strokeWidth={7.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ y: active ? -3 : 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 20 }}
      >
        <path d={ARROW_SHAFT} />
        <path d={ARROW_HEAD} />
      </motion.g>
    </svg>
  );
}

export default function ImageUploadModal({
  isOpen,
  onClose,
  onFileSelect,
  isUploading,
}) {
  const [mounted, setMounted] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [hoverWell, setHoverWell] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const wellRef = useRef(null);
  const cloudRef = useRef(null);
  const leanRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setDragActive(false);
      setHoverWell(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(null);
      leanRef.current = null;
      return;
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape" && !isUploading) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isUploading, onClose]);

  const leanTo = (clientX) => {
    const well = wellRef.current;
    const cloud = cloudRef.current;
    if (!well || !cloud) return;
    if (!leanRef.current) {
      leanRef.current = {
        rot: gsap.quickTo(cloud, "rotation", { duration: 0.5, ease: "power3.out" }),
        x: gsap.quickTo(cloud, "x", { duration: 0.5, ease: "power3.out" }),
      };
    }
    let d = 0;
    if (clientX !== null) {
      const r = well.getBoundingClientRect();
      d = Math.max(
        -1,
        Math.min(1, (clientX - (r.left + r.width / 2)) / (r.width / 2)),
      );
    }
    leanRef.current.rot(d * 6);
    leanRef.current.x(d * 10);
  };

  const handleFile = (file) => {
    setError(null);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        "File size too large. Profile picture must be less than 5MB.",
      );
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
      leanTo(e.clientX);
    } else if (e.type === "dragleave") {
      setDragActive(false);
      leanTo(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    leanTo(null);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleNext = () => {
    if (selectedFile && onFileSelect) {
      onFileSelect(selectedFile);
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    onClose?.();
  };

  if (!mounted) return null;

  const isCloudActive = dragActive || hoverWell;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="avatar-upload-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-upload-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleClose();
            }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md"
            style={{
              fontFamily:
                'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="relative w-full max-w-[430px] overflow-hidden rounded-[30px] border border-slate-200/80 bg-gradient-to-b from-white to-[#f7f9fe] p-6 shadow-2xl shadow-blue-950/20 sm:p-7"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    id="avatar-upload-title"
                    className="text-xl font-bold tracking-tight text-[#0F172A]"
                  >
                    Update Profile Photo
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[#64748B]">
                    Drop an image or browse to crop your avatar
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-xs sm:inline-flex">
                    <ShieldCheck
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-[#0B63F6]"
                    />
                    Max 5 MB
                  </span>
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isUploading}
                    aria-label="Close photo upload"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] disabled:opacity-50"
                  >
                    <X aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Drop Well / Preview Stage */}
              <div className="mt-5">
                <AnimatePresence mode="wait" initial={false}>
                  {!previewUrl ? (
                    <motion.div
                      key="drop-well"
                      ref={wellRef}
                      role="button"
                      tabIndex={0}
                      aria-label="Drop profile image here or click to browse"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.2 }}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      onPointerEnter={() => setHoverWell(true)}
                      onPointerMove={(e) => leanTo(e.clientX)}
                      onPointerLeave={() => {
                        setHoverWell(false);
                        leanTo(null);
                      }}
                      onClick={() => inputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          inputRef.current?.click();
                        }
                      }}
                      className={`group relative flex h-[252px] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[24px] border-2 border-dashed transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/20 ${
                        dragActive
                          ? "border-[#0B63F6] bg-gradient-to-b from-blue-50/90 to-blue-100/70 shadow-inner"
                          : "border-slate-300/80 bg-gradient-to-b from-[#fbfcff] to-[#eef3fd] hover:border-[#0B63F6]/60"
                      }`}
                    >
                      <input
                        ref={inputRef}
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleChange}
                      />

                      {/* Glossy Pearl Cloud */}
                      <motion.div
                        ref={cloudRef}
                        animate={{
                          y: isCloudActive ? -6 : 0,
                          scale: isCloudActive ? 1.04 : 1,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 280,
                          damping: 20,
                        }}
                        className="relative flex flex-col items-center"
                      >
                        <GlossyCloud active={isCloudActive} />
                        <div
                          aria-hidden="true"
                          className="mt-1 h-3 w-28 rounded-full bg-blue-900/15 blur-sm"
                        />
                      </motion.div>

                      <p className="mt-3 text-[15px] font-semibold text-[#0F172A]">
                        {dragActive
                          ? "Release to select photo"
                          : "Drag & drop your photo here"}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        or{" "}
                        <span className="font-semibold text-[#0B63F6] underline-offset-2 group-hover:underline">
                          browse
                        </span>{" "}
                        · PNG, JPG, WEBP
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="preview-stage"
                      initial={{ opacity: 0, scale: 0.96, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 8 }}
                      transition={{
                        type: "spring",
                        stiffness: 340,
                        damping: 26,
                      }}
                      className="flex flex-col items-center rounded-[24px] border border-slate-200/80 bg-gradient-to-b from-[#fbfcff] to-[#eef3fd] px-6 py-7"
                    >
                      <motion.div
                        initial={{ scale: 0.85, rotate: -3 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 22,
                        }}
                        className="relative h-40 w-40 overflow-hidden rounded-full border-4 border-white shadow-xl shadow-blue-950/15 ring-2 ring-[#0B63F6]/20"
                      >
                        <img
                          src={previewUrl}
                          alt="Selected profile preview"
                          className="h-full w-full object-cover"
                        />
                      </motion.div>

                      <div className="mt-4 flex max-w-full items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 shadow-xs">
                        <ImagePlus
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[#0B63F6]"
                        />
                        <span className="max-w-[180px] truncate">
                          {selectedFile?.name}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="shrink-0 tabular-nums text-slate-500">
                          {formatFileSize(selectedFile?.size)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl(null);
                          setError(null);
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#0B63F6] transition hover:bg-blue-50"
                      >
                        <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                        Choose a different photo
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer Actions */}
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isUploading}
                  className="h-11 flex-1 rounded-full border border-[#E2E8F0] bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] disabled:opacity-50"
                >
                  Cancel
                </button>
                <motion.button
                  type="button"
                  onClick={handleNext}
                  disabled={!selectedFile || isUploading}
                  whileTap={{ scale: 0.985 }}
                  className="group relative inline-flex h-11 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  <span className="relative">Continue to Crop</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}

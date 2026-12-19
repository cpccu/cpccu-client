"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Cropper from "react-easy-crop";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Check, Loader2, X, ZoomIn } from "lucide-react";
import { getCroppedImg } from "@/lib/cropImage";

export default function ProfileImageCropModal({
  isOpen,
  imageSrc,
  onCropComplete,
  onCancel,
  isUploading,
  uploadProgress = 0,
}) {
  const [mounted, setMounted] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState(null);

  const previewUrlRef = useRef("");
  const rafIdRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setPreviewUrl("");
    setError(null);
  }, [isOpen, imageSrc]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !isUploading) onCancel?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isUploading, onCancel]);

  const updatePreview = useCallback(async () => {
    if (!croppedAreaPixels || !imageSrc) return;
    try {
      const image = new window.Image();
      image.src = imageSrc;
      await new Promise((resolve) => {
        image.onload = resolve;
      });

      const size = 96;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        size,
        size,
      );

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85),
      );
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewUrl(url);
    } catch {
      // preview update failed silently
    }
  }, [croppedAreaPixels, imageSrc]);

  useEffect(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      updatePreview();
    });
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [updatePreview]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const onCropCompleteHandler = (_, croppedArea) => {
    setCroppedAreaPixels(croppedArea);
  };

  const handleSave = async () => {
    try {
      setError(null);
      if (!croppedAreaPixels) {
        setError(
          "Unable to process the selected image. Please choose another image.",
        );
        return;
      }
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const croppedFile = new File([croppedBlob], "cropped-avatar.jpg", {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      onCropComplete(croppedFile);
    } catch (err) {
      console.error("Crop failed:", err);
      setError(
        "Unable to process the selected image. Please choose another image.",
      );
    }
  };

  if (!mounted || !isOpen || !imageSrc) return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        <motion.div
          key="avatar-crop-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-crop-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-md"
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
            className="w-full max-w-lg overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-2xl shadow-blue-950/20"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h3
                  id="avatar-crop-title"
                  className="text-xl font-bold tracking-tight text-[#0F172A]"
                >
                  Crop Profile Photo
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#64748B]">
                  Adjust position and zoom for a 1:1 avatar
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={isUploading}
                aria-label="Close crop dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] disabled:opacity-50"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-slate-100 sm:h-64 md:h-72">
                <Cropper
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropComplete={onCropCompleteHandler}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  minZoom={0.5}
                  maxZoom={3}
                  style={{
                    containerStyle: {
                      width: "100%",
                      height: "100%",
                      backgroundColor: "#f1f5f9",
                    },
                  }}
                />
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="flex-1">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="avatar-zoom-range"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      <ZoomIn aria-hidden="true" className="h-3.5 w-3.5 text-[#0B63F6]" />
                      Zoom
                    </label>
                    <span className="text-xs font-semibold tabular-nums text-slate-500">
                      {zoom.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    id="avatar-zoom-range"
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.01}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#0B63F6]"
                  />
                </div>

                <div className="flex shrink-0 flex-col items-center">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Preview
                  </span>
                  <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-md ring-2 ring-[#0B63F6]/20">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Cropped avatar preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                        ...
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {isUploading && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-4"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>
                        {uploadProgress < 100
                          ? "Uploading photo..."
                          : "Finalizing..."}
                      </span>
                      <span className="tabular-nums text-[#0B63F6]">
                        {uploadProgress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        className="h-full rounded-full bg-[#0B63F6]"
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadProgress}%` }}
                        transition={{ ease: "easeOut", duration: 0.25 }}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600"
                >
                  {error}
                </div>
              )}
            </div>

            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
              <button
                type="button"
                onClick={onCancel}
                disabled={isUploading}
                className="h-11 flex-1 rounded-full border border-[#E2E8F0] bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] disabled:opacity-50"
              >
                Cancel
              </button>
              <motion.button
                type="button"
                onClick={handleSave}
                disabled={isUploading}
                whileTap={{ scale: 0.985 }}
                className="group relative inline-flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />
                {isUploading ? (
                  <span className="relative inline-flex items-center gap-2">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Saving...
                  </span>
                ) : (
                  <span className="relative inline-flex items-center gap-1.5">
                    <Check aria-hidden="true" className="h-4 w-4" />
                    Save Photo
                  </span>
                )}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { optimizeImageUrl } from "@/lib/image-url";

export default function GalleryCard({ Data, eventTitle }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [loadedMap, setLoadedMap] = useState({});
  const touchStartX = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const items = Array.isArray(Data) ? Data : [];
  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const currentItem = isOpen ? items[activeIndex] : null;

  const markLoaded = useCallback((key) => {
    setLoadedMap((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  const openAt = useCallback((idx) => {
    setActiveIndex(idx);
  }, []);

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || items.length <= 1) return prev;
      return (prev + 1) % items.length;
    });
  }, [items.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || items.length <= 1) return prev;
      return (prev - 1 + items.length) % items.length;
    });
  }, [items.length]);

  // Safe scroll lock that always restores original body overflow on close/unmount
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeLightbox, goNext, goPrev]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || items.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== "number") return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 48) goPrev();
    else if (delta < -48) goNext();
  };

  if (!items.length) return null;

  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {items.map((item, index) => {
          const itemKey = item?.id || `${item?.img}-${index}`;
          const isLoaded = Boolean(loadedMap[itemKey]);
          const thumbSrc =
            item?.thumbImg || optimizeImageUrl(item?.img, { width: 700 });
          const title = item?.header || "Event photo";

          return (
            <motion.button
              type="button"
              key={itemKey}
              onClick={() => openAt(index)}
              aria-label={`View ${title}${item?.date ? ` (${item.date})` : ""}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: 0.35,
                delay: Math.min(index * 0.04, 0.24),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-sm hover:shadow-xl hover:border-header/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-header focus-visible:ring-offset-2 transition-all duration-300 cursor-pointer"
            >
              {!isLoaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-slate-200/80 animate-pulse"
                />
              )}

              <img
                src={thumbSrc}
                alt={title}
                loading="lazy"
                decoding="async"
                ref={(el) => {
                  if (el?.complete && !isLoaded) markLoaded(itemKey);
                }}
                onLoad={() => markLoaded(itemKey)}
                onError={() => markLoaded(itemKey)}
                className={`h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.04] ${
                  isLoaded ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Subtle bottom gradient keeps title legible on mobile & desktop */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/20 to-transparent opacity-80 sm:opacity-70 group-hover:opacity-95 transition-opacity duration-300"
              />

              {/* Top-right expand cue */}
              <span className="absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-navy shadow-md opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-200">
                <ZoomIn className="size-4" aria-hidden="true" />
              </span>

              {/* Clean bottom caption overlay */}
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 text-white">
                <h3 className="font-semibold text-sm sm:text-base leading-snug line-clamp-1">
                  {title}
                </h3>
                {item?.date ? (
                  <p className="mt-0.5 text-xs text-blue-100/90 flex items-center gap-1.5">
                    <Calendar className="size-3 shrink-0" aria-hidden="true" />
                    <span>{item.date}</span>
                  </p>
                ) : null}
              </div>
            </motion.button>
          );
        })}
      </section>

      {/* Interactive Lightbox (No download button) */}
      <AnimatePresence>
        {isOpen && currentItem ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={currentItem?.header || "Event photo preview"}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6"
          >
            {/* Top bar */}
            <div
              className="flex items-center justify-between gap-4 max-w-6xl w-full mx-auto text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-header/90 px-3 py-1 text-xs font-semibold tracking-wide text-white shrink-0">
                  {activeIndex + 1} / {items.length}
                </span>
                {(currentItem?.eventTitle || eventTitle) ? (
                  <span className="truncate text-xs sm:text-sm text-slate-300 font-medium">
                    {currentItem?.eventTitle || eventTitle}
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close photo preview"
                className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer shrink-0"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            {/* Center stage with Prev / Image / Next */}
            <div
              className="relative flex-1 flex items-center justify-center max-w-6xl w-full mx-auto my-2 min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="hidden sm:inline-flex absolute left-1 md:left-3 z-20 size-11 items-center justify-center rounded-full bg-slate-900/75 hover:bg-header text-white border border-white/15 shadow-lg transition-colors cursor-pointer"
                >
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentItem?.id || activeIndex}
                  initial={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }
                  }
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex flex-col items-center justify-center max-h-full max-w-full px-1 sm:px-14"
                >
                  <img
                    src={
                      currentItem?.fullImg ||
                      optimizeImageUrl(currentItem?.img, { width: 1800 })
                    }
                    alt={currentItem?.header || "Event photo"}
                    decoding="async"
                    className="w-full max-h-[58svh] sm:w-auto sm:h-[66svh] max-w-full rounded-xl object-contain shadow-2xl"
                  />

                  <div className="mt-3 text-center max-w-2xl px-2">
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {currentItem?.header}
                    </h3>
                    {currentItem?.description ? (
                      <p className="mt-1 text-xs sm:text-sm text-slate-300 line-clamp-2">
                        {currentItem.description}
                      </p>
                    ) : null}
                    {currentItem?.date ? (
                      <p className="mt-1 text-xs text-blue-300 font-medium">
                        {currentItem.date}
                      </p>
                    ) : null}
                  </div>
                </motion.div>
              </AnimatePresence>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="hidden sm:inline-flex absolute right-1 md:right-3 z-20 size-11 items-center justify-center rounded-full bg-slate-900/75 hover:bg-header text-white border border-white/15 shadow-lg transition-colors cursor-pointer"
                >
                  <ChevronRight className="size-6" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Mobile Prev/Next + Thumbnail Strip */}
            <div
              className="max-w-4xl w-full mx-auto flex flex-col items-center gap-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              {items.length > 1 && (
                <div className="flex sm:hidden items-center gap-3">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photo"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 text-xs font-semibold border border-white/15"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photo"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 text-xs font-semibold border border-white/15"
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {items.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 px-2">
                  {items.map((thumb, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        type="button"
                        key={thumb?.id || idx}
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`View photo ${idx + 1}`}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                          isCurrent
                            ? "border-primary scale-105 opacity-100"
                            : "border-white/15 opacity-55 hover:opacity-90"
                        }`}
                      >
                        <img
                          src={
                            thumb?.thumbImg ||
                            optimizeImageUrl(thumb?.img, { width: 200 })
                          }
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

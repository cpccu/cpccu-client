"use client";

import { useContext } from "react";
import { Link as ScrollGallery } from "react-scroll";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, CalendarDays, Camera, Sparkles } from "lucide-react";
import GalleryScroll from "@/Context/GalleryScroll/GalleryScroll";
import Data from "@/data/gallery/gallery.json";
import { optimizeImageUrl } from "@/lib/image-url";
import { useGetPublicContentQuery } from "@/features/content/contentApi";

export default function GalleryHeader() {
  const { scrollTarget } = useContext(GalleryScroll);
  const shouldReduceMotion = useReducedMotion();

  // Deduplicated via RTK Query cache shared with GalleryMain
  const { data: galleryResponse } = useGetPublicContentQuery("gallery");
  const { data: eventsResponse } = useGetPublicContentQuery("gallery-events");

  const photoCount = Array.isArray(galleryResponse?.data)
    ? galleryResponse.data.length
    : null;
  const eventCount = Array.isArray(eventsResponse?.data)
    ? eventsResponse.data.length
    : null;

  const enterProps = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <header className="relative overflow-hidden bg-count text-white">
      {Data?.bgURL ? (
        <img
          src={optimizeImageUrl(Data.bgURL, { width: 1600 })}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center pointer-events-none select-none opacity-45"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0f2557]/92 via-[#161f37]/86 to-[#3b60c9]/78 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary/25 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-header-hover/20 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 padding py-16 md:py-20 lg:py-24 max-w-7xl mx-auto flex flex-col items-center text-center gap-5">
        <motion.div
          {...enterProps(0)}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wide text-blue-100"
        >
          <Sparkles className="size-3.5 text-blue-300" aria-hidden="true" />
          <span>CPCCU Event Archive</span>
        </motion.div>

        <motion.h1
          {...enterProps(0.06)}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-3xl leading-tight"
        >
          {Data?.header || "Event Gallery"}
        </motion.h1>

        <motion.p
          {...enterProps(0.12)}
          className="text-sm sm:text-base md:text-lg text-slate-200 max-w-2xl leading-relaxed"
        >
          {Data?.conText}
        </motion.p>

        <motion.div
          {...enterProps(0.18)}
          className="flex flex-wrap items-center justify-center gap-3 pt-1"
        >
          {eventCount !== null && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm px-4 py-2 text-xs sm:text-sm font-semibold text-white">
              <CalendarDays className="size-4 text-blue-300" aria-hidden="true" />
              <span>
                {eventCount} {eventCount === 1 ? "Club Event" : "Club Events"}
              </span>
            </div>
          )}
          {photoCount !== null && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm px-4 py-2 text-xs sm:text-sm font-semibold text-white">
              <Camera className="size-4 text-blue-300" aria-hidden="true" />
              <span>
                {photoCount} {photoCount === 1 ? "Captured Moment" : "Captured Moments"}
              </span>
            </div>
          )}
        </motion.div>

        <motion.div {...enterProps(0.24)} className="pt-2">
          <ScrollGallery
            to={scrollTarget || "gallery"}
            spy={true}
            smooth={true}
            offset={-24}
            duration={750}
          >
            <button
              type="button"
              className="group inline-flex items-center gap-2.5 rounded-full bg-header hover:bg-header-hover text-white px-7 py-3 text-sm sm:text-base font-semibold shadow-lg shadow-blue-950/30 transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <span>{Data?.btnText || "Browse Events"}</span>
              <ArrowDown
                className="size-4 transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </ScrollGallery>
        </motion.div>
      </div>
    </header>
  );
}

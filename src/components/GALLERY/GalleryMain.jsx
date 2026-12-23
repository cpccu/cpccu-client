"use client";

import { useContext, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, FolderOpen, Images, RotateCcw, Search, Sparkles, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import GalleryCard from "@/components/Global/GalleryCard";
import GalleryScroll from "@/Context/GalleryScroll/GalleryScroll";
import Data from "@/data/GalleryBodyCard.json";
import Pagination from "@/components/Global/Pagination";
import { useGetPublicContentQuery } from "@/features/content/contentApi";
import { toPublicGalleryItem, groupGalleryItemsByEvent } from "@/lib/public-content";
import { optimizeImageUrl } from "@/lib/image-url";

const CATEGORY_LABELS = {
  all: "All Photos",
  events: "Events",
  picnic: "Picnic",
  workshop: "Workshop",
  recent: "Recent",
  old: "Throwback",
  other: "Other",
};

function formatEventDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeStaticSections(sections) {
  const merged = new Map();
  (sections || []).forEach((section, idx) => {
    const title = (section?.header || "Club Highlights").trim();
    const key = title.toLowerCase();
    if (!merged.has(key)) {
      merged.set(key, {
        ...section,
        header: title,
        eventId: section.eventId || `static-${idx}`,
        featured: Boolean(section.featured),
        eventDate: section.eventDate || null,
        seenImgs: new Set(),
        element: [],
      });
    }
    const target = merged.get(key);
    (section.element || []).forEach((el, elIdx) => {
      const optimized = optimizeImageUrl(el.img, { width: 1200 });
      if (!optimized || target.seenImgs.has(optimized)) return;
      target.seenImgs.add(optimized);
      const rawCat = (el.tag || "events").split(" ").pop() || "events";
      target.element.push({
        ...el,
        id: el.id || `static-${idx}-${elIdx}`,
        img: optimized,
        thumbImg: optimizeImageUrl(el.img, { width: 700 }),
        fullImg: optimizeImageUrl(el.img, { width: 1800 }),
        category: rawCat === "event" ? "events" : rawCat,
        eventTitle: title,
      });
    });
  });

  return Array.from(merged.values()).map(({ seenImgs, ...rest }) => rest);
}

export default function GalleryMain() {
  const { setScrollTarget } = useContext(GalleryScroll);
  const shouldReduceMotion = useReducedMotion();

  const [currentPage, setCurrentPage] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: galleryResponse,
    isLoading: galleryLoading,
    isError: galleryError,
  } = useGetPublicContentQuery("gallery");
  const {
    data: eventsResponse,
    isLoading: eventsLoading,
  } = useGetPublicContentQuery("gallery-events");

  const liveGalleryItems = useMemo(() => {
    if (galleryLoading || !galleryResponse?.data) return [];
    const items = galleryResponse.data;
    return Array.isArray(items) && items.length ? items.map(toPublicGalleryItem) : [];
  }, [galleryResponse, galleryLoading]);

  const liveEvents = useMemo(() => {
    if (eventsLoading || !eventsResponse?.data) return [];
    const items = eventsResponse.data;
    return Array.isArray(items) && items.length
      ? items.map((event) => ({
          id: event._id || event.id,
          title: event.title,
          description: event.description,
          eventDate: event.eventDate,
          featured: Boolean(event.featured),
          order: event.order ?? 0,
        }))
      : [];
  }, [eventsResponse, eventsLoading]);

  const eventMap = useMemo(() => {
    const map = {};
    liveEvents.forEach((event) => {
      map[event.id] = event;
    });
    return map;
  }, [liveEvents]);

  const gallerySections = useMemo(() => {
    if (!galleryError && liveGalleryItems.length > 0) {
      return groupGalleryItemsByEvent(liveGalleryItems, eventMap);
    }
    return normalizeStaticSections(Data);
  }, [liveGalleryItems, eventMap, galleryError]);

  const availableCategories = useMemo(() => {
    const found = new Set(["all"]);
    gallerySections.forEach((sec) => {
      sec.element?.forEach((item) => {
        if (item.category) found.add(item.category);
      });
    });
    return Array.from(found);
  }, [gallerySections]);

  const eventOptions = useMemo(
    () =>
      gallerySections.map((sec, idx) => ({
        key: sec.eventId || `group-${idx}`,
        title: sec.header,
        count: sec.element?.length || 0,
      })),
    [gallerySections]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return gallerySections
      .map((sec, idx) => {
        const secKey = sec.eventId || `group-${idx}`;
        if (selectedEventId !== "all" && secKey !== selectedEventId) {
          return null;
        }

        const secMatchesQuery =
          !q ||
          (sec.header || "").toLowerCase().includes(q) ||
          (sec.conText || "").toLowerCase().includes(q);

        const matchingPhotos = (sec.element || []).filter((photo) => {
          const matchesCat =
            selectedCategory === "all" || photo.category === selectedCategory;
          if (!matchesCat) return false;
          if (!q || secMatchesQuery) return true;
          return (
            (photo.header || "").toLowerCase().includes(q) ||
            (photo.description || "").toLowerCase().includes(q)
          );
        });

        if (!matchingPhotos.length) return null;
        return { ...sec, _key: secKey, element: matchingPhotos };
      })
      .filter(Boolean);
  }, [gallerySections, selectedEventId, selectedCategory, searchQuery]);

  const totalVisiblePhotos = useMemo(
    () => filteredSections.reduce((sum, sec) => sum + (sec.element?.length || 0), 0),
    [filteredSections]
  );

  const hasActiveFilters =
    selectedEventId !== "all" ||
    selectedCategory !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setSelectedEventId("all");
    setSelectedCategory("all");
    setSearchQuery("");
    setCurrentPage(0);
  };

  useEffect(() => {
    setScrollTarget("gallery");
  }, [setScrollTarget]);

  const pageItem = 4;
  const pageCount = Math.ceil(filteredSections.length / pageItem);

  const rows = useMemo(() => {
    const startIdx = currentPage * pageItem;
    return filteredSections.slice(startIdx, startIdx + pageItem);
  }, [currentPage, filteredSections]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      const el = document.getElementById("gallery");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (galleryLoading || eventsLoading) {
    return (
      <main
        id="gallery"
        className="bg-responsibility padding py-12 md:py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto flex flex-col gap-10">
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-32 rounded-full" />
              ))}
            </div>
            <div className="flex justify-between gap-4">
              <Skeleton className="h-10 w-64 rounded-xl" />
              <Skeleton className="h-8 w-44 rounded-lg" />
            </div>
          </div>

          {Array.from({ length: 2 }).map((_, i) => (
            <section key={i} className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-8 w-72" />
                <Skeleton className="h-4 w-full max-w-2xl" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {Array.from({ length: 4 }).map((_, j) => (
                  <Skeleton key={j} className="aspect-[4/3] w-full rounded-2xl" />
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main
      id="gallery"
      className="bg-responsibility padding py-10 md:py-14 lg:py-16 min-h-[60vh]"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-10 md:gap-14">
        {/* Interactive Event & Category Filter Bar */}
        <section
          aria-label="Gallery filters"
          className="rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-sm p-4 sm:p-6 flex flex-col gap-4"
        >
          {/* Event Album Pills */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Filter by Club Event
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedEventId("all");
                  setCurrentPage(0);
                }}
                className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  selectedEventId === "all"
                    ? "text-white"
                    : "bg-slate-100 text-p-text hover:bg-blue-50 hover:text-header"
                }`}
              >
                {selectedEventId === "all" && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : "gallery-event-pill"}
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-header shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  All Events ({gallerySections.length})
                </span>
              </button>

              {eventOptions.map((ev) => {
                const isActive = selectedEventId === ev.key;
                return (
                  <button
                    type="button"
                    key={ev.key}
                    onClick={() => {
                      setSelectedEventId(ev.key);
                      setCurrentPage(0);
                    }}
                    className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer max-w-full ${
                      isActive
                        ? "text-white"
                        : "bg-slate-100 text-p-text hover:bg-blue-50 hover:text-header"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={shouldReduceMotion ? undefined : "gallery-event-pill"}
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-header shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5 truncate max-w-[240px] sm:max-w-[300px]">
                      <span className="truncate">{ev.title}</span>
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                          isActive ? "bg-white/20 text-white" : "bg-white text-slate-600"
                        }`}
                      >
                        {ev.count}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search + Category Pills Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {availableCategories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(0);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      active
                        ? "bg-navy text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                    }`}
                  >
                    {CATEGORY_LABELS[cat] || cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(0);
                  }}
                  placeholder="Search events or photos..."
                  aria-label="Search events or photos"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-header focus:bg-white focus:outline-none focus:ring-2 focus:ring-header/20 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPage(0);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                {totalVisiblePhotos} {totalVisiblePhotos === 1 ? "photo" : "photos"} in{" "}
                {filteredSections.length}{" "}
                {filteredSections.length === 1 ? "event" : "events"}
              </span>
            </div>
          </div>
        </section>

        {/* Event Album Sections or Empty State */}
        {rows.length > 0 ? (
          <div className="flex flex-col gap-12 md:gap-16">
            {rows.map((item) => (
              <GalleryBodyCard
                key={item._key}
                data={item}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-white border border-slate-200/80 p-10 sm:p-14 text-center flex flex-col items-center gap-4 shadow-sm">
            <div className="size-14 rounded-2xl bg-blue-50 text-header flex items-center justify-center">
              <FolderOpen className="size-7" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-md">
              <h2 className="text-xl font-bold text-navy">No matching event photos</h2>
              <p className="text-sm text-slate-500">
                Try switching the event filter or clearing your search query to view all club memories.
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-full bg-header hover:bg-header-hover text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Reset Filters
              </button>
            )}
          </div>
        )}

        {pageCount > 1 && (
          <Pagination
            currentPage={currentPage}
            pageCount={pageCount}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </main>
  );
}

export function GalleryBodyCard({ data, shouldReduceMotion }) {
  const formattedEventDate = formatEventDate(data?.eventDate);
  const photoCount = data?.element?.length || 0;

  return (
    <motion.section
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-6 sm:gap-8"
    >
      {/* Event Album Header */}
      <div className="flex flex-col gap-3 border-l-4 border-header pl-4 sm:pl-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {formattedEventDate && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-p-text shadow-2xs">
              <CalendarDays className="size-3.5 text-header" aria-hidden="true" />
              {formattedEventDate}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-semibold text-header">
            <Images className="size-3.5" aria-hidden="true" />
            {photoCount} {photoCount === 1 ? "Photo" : "Photos"}
          </span>
          {data?.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="size-3 text-blue-300" aria-hidden="true" />
              Featured Event
            </span>
          )}
        </div>

        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy tracking-tight leading-snug">
          {data?.header}
        </h2>

        {data?.conText && (
          <p className="text-sm sm:text-base text-p-text/85 max-w-3xl leading-relaxed">
            {data.conText}
          </p>
        )}
      </div>

      {/* Event Photos Grid + Interactive Lightbox */}
      <GalleryCard Data={data?.element} eventTitle={data?.header} />
    </motion.section>
  );
}

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Image as ImageIcon,
} from "lucide-react";

/**
 * Standard iOS-safe Swipeable Photo Gallery + Fullscreen Lightbox.
 * Matches the Accommodation View gallery experience:
 * - Native horizontal snap-scrolling directly on the page (no vertical iOS bounce)
 * - Horizontal thumbnail strip with pure scrollTo (no scrollIntoView page jumps)
 * - Tap any photo or expand icon to open fullscreen swipeable lightbox
 */
export default function PhotoGallery({
  images = [],
  altPrefix = "Photo",
  heightClass = "h-[270px] sm:h-[400px] md:h-[460px]",
  className = "",
}) {
  const galleryRef = useRef(null);
  const thumbnailsRef = useRef(null);
  const lightboxScrollRef = useRef(null);
  const touchStartPos = useRef({ x: 0, y: 0 });
  const hasSwiped = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Sync thumbnail strip horizontally without triggering vertical scroll on iOS Safari
  useEffect(() => {
    const container = thumbnailsRef.current;
    const activeThumb = container?.children?.[activeIndex];
    if (container && activeThumb) {
      const targetLeft =
        activeThumb.offsetLeft -
        container.clientWidth / 2 +
        activeThumb.clientWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  }, [activeIndex]);

  // Sync lightbox horizontal scroll when opening + lock body scroll
  useEffect(() => {
    if (!isLightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (lightboxScrollRef.current) {
      const w = lightboxScrollRef.current.clientWidth;
      if (w) {
        lightboxScrollRef.current.scrollTo({
          left: lightboxIndex * w,
          behavior: "instant",
        });
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => {
          const next = Math.min(images.length - 1, prev + 1);
          if (lightboxScrollRef.current) {
            lightboxScrollRef.current.scrollTo({
              left: next * lightboxScrollRef.current.clientWidth,
              behavior: "smooth",
            });
          }
          return next;
        });
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => {
          const next = Math.max(0, prev - 1);
          if (lightboxScrollRef.current) {
            lightboxScrollRef.current.scrollTo({
              left: next * lightboxScrollRef.current.clientWidth,
              behavior: "smooth",
            });
          }
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, images.length]);

  if (!images || images.length === 0) return null;

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el || !el.clientWidth) return;
    const newIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (newIdx >= 0 && newIdx < images.length && newIdx !== activeIndex) {
      setActiveIndex(newIdx);
    }
  };

  const scrollToImage = (index) => {
    const el = galleryRef.current;
    if (!el || !el.clientWidth) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: "smooth",
    });
    setActiveIndex(index);
  };

  const openLightboxAt = (idx) => {
    setLightboxIndex(idx);
    setIsLightboxOpen(true);
  };

  const handleLightboxScroll = (e) => {
    const el = e.currentTarget;
    if (!el || !el.clientWidth) return;
    const newIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (newIdx >= 0 && newIdx < images.length && newIdx !== lightboxIndex) {
      setLightboxIndex(newIdx);
    }
  };

  const scrollToLightboxIndex = (idx) => {
    setLightboxIndex(idx);
    if (lightboxScrollRef.current && lightboxScrollRef.current.clientWidth) {
      lightboxScrollRef.current.scrollTo({
        left: idx * lightboxScrollRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches?.[0]) {
      touchStartPos.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      hasSwiped.current = false;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches?.[0]) {
      const dx = Math.abs(e.touches[0].clientX - touchStartPos.current.x);
      const dy = Math.abs(e.touches[0].clientY - touchStartPos.current.y);
      if (dx > 8 || dy > 8) hasSwiped.current = true;
    }
  };

  return (
    <div className={`flex flex-col gap-3 w-full ${className}`}>
      {/* Inline Swipeable Horizontal Gallery */}
      <div className="relative w-full rounded-2xl overflow-hidden shadow-sm border border-cardBorder bg-slate-950">
        <div
          ref={galleryRef}
          onScroll={handleGalleryScroll}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          className={`flex overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory no-scrollbar w-full ${heightClass}`}
        >
          {images.map((src, i) => (
            <div
              key={`${src}-${i}`}
              onClick={() => {
                if (hasSwiped.current) return;
                openLightboxAt(i);
              }}
              className="w-full min-w-full shrink-0 snap-center snap-always h-full relative overflow-hidden bg-slate-950 flex items-center justify-center cursor-pointer select-none"
            >
              <img
                src={src}
                alt={`${altPrefix} ${i + 1}`}
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
                className="w-full h-full object-cover pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15 opacity-60 pointer-events-none" />

              {/* Counter Pill (Bottom Left) */}
              {images.length > 1 && (
                <div className="absolute bottom-3.5 left-3.5 bg-black/65 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-lg border border-white/15 z-10">
                  {i + 1} / {images.length}
                </div>
              )}

              {/* Fullscreen Expand Button (Bottom Right) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openLightboxAt(i);
                }}
                className="absolute bottom-3.5 right-3.5 flex items-center justify-center p-2 sm:px-3 sm:py-1.5 bg-black/70 hover:bg-black/85 backdrop-blur-md text-white rounded-xl text-xs font-bold border border-white/20 shadow-lg transition-all cursor-pointer active:scale-95 z-10"
                title="View full screen"
                aria-label="View full screen"
              >
                <Maximize2 size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* Desktop Left/Right Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollToImage(Math.max(0, activeIndex - 1));
              }}
              disabled={activeIndex === 0}
              className={`hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-all z-20 cursor-pointer border border-white/20 shadow-md ${
                activeIndex === 0
                  ? "opacity-0 pointer-events-none"
                  : "opacity-90 hover:scale-105"
              }`}
              title="Previous Photo"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollToImage(Math.min(images.length - 1, activeIndex + 1));
              }}
              disabled={activeIndex === images.length - 1}
              className={`hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-all z-20 cursor-pointer border border-white/20 shadow-md ${
                activeIndex === images.length - 1
                  ? "opacity-0 pointer-events-none"
                  : "opacity-90 hover:scale-105"
              }`}
              title="Next Photo"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* Horizontal Thumbnails Strip */}
      {images.length > 1 && (
        <div
          ref={thumbnailsRef}
          className="flex items-center gap-2 overflow-x-auto overflow-y-hidden no-scrollbar py-1"
        >
          {images.map((src, i) => (
            <button
              key={`thumb-${i}`}
              type="button"
              onClick={() => scrollToImage(i)}
              className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all shadow-sm cursor-pointer ${
                activeIndex === i
                  ? "border-[#5B4EE4] opacity-100 ring-2 ring-[#5B4EE4]/30"
                  : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <img
                src={src}
                alt={`Thumbnail ${i + 1}`}
                draggable={false}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
          <button
            type="button"
            onClick={() => openLightboxAt(activeIndex)}
            className="relative h-14 sm:h-16 px-4 bg-surface hover:bg-mainBg border border-cardBorder rounded-xl shrink-0 flex items-center gap-2 text-xs font-bold text-primaryText transition-colors shadow-sm cursor-pointer"
          >
            <ImageIcon size={15} className="text-[#5B4EE4]" />
            <span>View All ({images.length})</span>
          </button>
        </div>
      )}

      {/* Fullscreen Swipeable Lightbox */}
      {isLightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 h-[100dvh] z-[9999] bg-black/98 backdrop-blur-xl flex flex-col justify-between select-none overflow-hidden overscroll-none animate-in fade-in duration-150"
            onClick={() => setIsLightboxOpen(false)}
          >
            <div className="flex items-center justify-between p-4 sm:p-6 shrink-0 z-50 pointer-events-none w-full">
              <span className="text-white/90 font-bold text-xs bg-white/10 px-3.5 py-1.5 rounded-full border border-white/20 backdrop-blur-md pointer-events-auto">
                {lightboxIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                className="bg-white/10 border border-white/20 p-2 sm:p-2.5 rounded-full text-white hover:bg-white/20 transition-colors pointer-events-auto cursor-pointer"
                title="Close (Esc)"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 relative min-h-0 w-full h-full overflow-hidden">
              {images.length > 1 && lightboxIndex > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToLightboxIndex(lightboxIndex - 1);
                  }}
                  className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 text-white/70 hover:text-white z-50 p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all cursor-pointer"
                >
                  <ChevronLeft size={32} />
                </button>
              )}

              <div
                ref={lightboxScrollRef}
                onScroll={handleLightboxScroll}
                onClick={(e) => e.stopPropagation()}
                className="w-full h-full flex overflow-x-auto overflow-y-hidden overscroll-none touch-pan-x snap-x snap-mandatory no-scrollbar select-none"
              >
                {images.map((src, i) => (
                  <div
                    key={`lb-${i}`}
                    className="w-full min-w-full h-full shrink-0 snap-center snap-always flex items-center justify-center p-3 sm:p-12 overflow-hidden"
                  >
                    <img
                      src={src}
                      alt={`${altPrefix} full view ${i + 1}`}
                      draggable={false}
                      className="max-w-full max-h-full object-contain drop-shadow-2xl rounded-xl pointer-events-none select-none"
                    />
                  </div>
                ))}
              </div>

              {images.length > 1 && lightboxIndex < images.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToLightboxIndex(lightboxIndex + 1);
                  }}
                  className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 text-white/70 hover:text-white z-50 p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all cursor-pointer"
                >
                  <ChevronRight size={32} />
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="shrink-0 p-3 sm:p-4 z-50 flex justify-center w-full pointer-events-none">
                <div className="flex gap-2 overflow-x-auto overflow-y-hidden no-scrollbar max-w-[95vw] sm:max-w-[75vw] p-2 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 pointer-events-auto">
                  {images.map((src, i) => (
                    <button
                      key={`lb-thumb-${i}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        scrollToLightboxIndex(i);
                      }}
                      className={`w-14 h-10 sm:w-16 sm:h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        lightboxIndex === i
                          ? "border-[#5B4EE4] opacity-100 scale-105"
                          : "border-transparent opacity-50 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Thumbnail ${i + 1}`}
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}


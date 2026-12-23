import React, { useState, useEffect, useLayoutEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
} from "../../lib/scrollRestorationEngine";
import { GenericDetailViewSkeleton } from "../../components/global/Skeletons";
import {
  Loader2,
  ArrowLeft,
  Store,
  Calendar,
  Scissors,
  Phone,
  MapPin,
  ExternalLink,
  TicketPercent,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Share2,
  Heart,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

const getImageUrl = (url) =>
  url
    ? url.startsWith("/seed-media/")
      ? url
      : url.startsWith("http")
      ? url
      : `${API_BASE}${url}`
    : null;

export default function OfferDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [animatingHeart, setAnimatingHeart] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    }
  };

  // --- NATIVE SWIPE LIGHTBOX STATE ---
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchCurrentX, setTouchCurrentX] = useState(null);
  const [isSwiping, setIsSwiping] = useState(false);

  useEffect(() => {
    const fetchOffer = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user) {
          const returnUrl = window.location.pathname + window.location.search;
          sessionStorage.setItem("returnTo", returnUrl);
          navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, { replace: true });
          return;
        }
        setCurrentUserId(session.user.id);

        const { data, error } = await supabase
          .from("local_offers")
          .select("*")
          .eq("id", id)
          .single();
        if (error) throw error;
        setOffer(data);

        const { data: favData } = await supabase
          .from("saved_favorites")
          .select("id")
          .eq("user_id", session.user.id)
          .eq("offer_id", id)
          .maybeSingle();
        if (favData) setIsFav(true);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
        const currentPath = location.pathname + location.search;
        const savedY = getSavedScroll(currentPath);
        if (typeof savedY === "number" && savedY > 0) {
          restoreScrollForRoute(currentPath, savedY);
        }
      }
    };
    fetchOffer();
  }, [id, navigate, location.pathname, location.search]);

  useLayoutEffect(() => {
    const currentPath = location.pathname + location.search;
    const savedY = getSavedScroll(currentPath);
    if (typeof savedY === "number" && savedY > 0) {
      restoreScrollForRoute(currentPath, savedY);
    }
  }, [id, location.pathname, location.search]);

  const handleGoBack = () => {
    const currentPath = location.pathname + location.search;
    startRouteTransition(currentPath);

    const origin = location.state?.from;
    if (origin && typeof origin === "string" && origin !== currentPath) {
      navigate(origin, { state: { fromDetail: true } });
    } else {
      navigate("/?tab=offers", { state: { fromDetail: true } });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (isEngineBusy()) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      recordScroll(location.pathname + location.search, y);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [location.pathname, location.search]);

  const isExpired =
    offer?.valid_until && new Date(offer.valid_until) < new Date();

  // Safe array mapping with legacy fallback
  const mediaArray = Array.isArray(offer?.media_urls)
    ? offer.media_urls
    : offer?.media_url
    ? [offer.media_url]
    : [];
  const coverImage = mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;

  const handleCopyCode = () => {
    if (offer?.redemption_code && !isExpired) {
      navigator.clipboard.writeText(offer.redemption_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: offer.offer_headline,
          text: `Check out this deal from ${offer.business_name} on BachelorBase!`,
          url: window.location.href,
        });
      } else {
        navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  // --- TOUCH & MOUSE SWIPE LOGIC FOR LIGHTBOX ---
  const openLightbox = (index) => setLightboxIndex(index);
  const closeLightbox = () => {
    setLightboxIndex(null);
    setIsSwiping(false);
  };

  const handlePointerDown = (clientX) => {
    setTouchStartX(clientX);
    setTouchCurrentX(clientX);
    setIsSwiping(true);
  };
  const handlePointerMove = (clientX) => {
    if (!isSwiping) return;
    setTouchCurrentX(clientX);
  };
  const handlePointerEnd = () => {
    if (!isSwiping) return;
    if (touchStartX !== null && touchCurrentX !== null) {
      const diff = touchStartX - touchCurrentX;
      const SWIPE_THRESHOLD = 60;
      if (diff > SWIPE_THRESHOLD && lightboxIndex < mediaArray.length - 1)
        setLightboxIndex((prev) => prev + 1);
      else if (diff < -SWIPE_THRESHOLD && lightboxIndex > 0)
        setLightboxIndex((prev) => prev - 1);
    }
    setIsSwiping(false);
    setTouchStartX(null);
    setTouchCurrentX(null);
  };

  const nextImage = (e) => {
    e.stopPropagation();
    if (lightboxIndex < mediaArray.length - 1)
      setLightboxIndex((prev) => prev + 1);
  };
  const prevImage = (e) => {
    e.stopPropagation();
    if (lightboxIndex > 0) setLightboxIndex((prev) => prev - 1);
  };

  const dragOffset =
    isSwiping && touchCurrentX !== null && touchStartX !== null
      ? touchCurrentX - touchStartX
      : 0;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight" && lightboxIndex < mediaArray.length - 1)
        setLightboxIndex((prev) => prev + 1);
      if (e.key === "ArrowLeft" && lightboxIndex > 0)
        setLightboxIndex((prev) => prev - 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, mediaArray?.length]);

  if (loading) return <GenericDetailViewSkeleton />;
  if (!offer || offer.status !== "active")
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-mainBg gap-4">
        <h1 className="text-2xl font-black text-primaryText">
          Offer Unavailable
        </h1>
        <button
          onClick={handleGoBack}
          className="flex items-center gap-2 px-5 py-2.5 bg-surface border border-cardBorder rounded-full text-sm font-black text-primaryText shadow-sm hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft size={16} /> Go Back
        </button>
      </div>
    );

  return (
    <div className="w-full min-h-screen bg-mainBg font-sans pb-24 lg:pb-12 animate-in fade-in">
      {/* --- FULLSCREEN SWIPEABLE LIGHTBOX --- */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[999] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in duration-200 overflow-hidden"
          onClick={closeLightbox}
        >
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white/70 hover:text-rose-500 z-50 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-all"
          >
            <X size={28} />
          </button>

          {mediaArray.length > 1 && lightboxIndex > 0 && (
            <button
              onClick={prevImage}
              className="hidden sm:flex absolute left-6 text-white/50 hover:text-white z-50 p-3 bg-white/5 hover:bg-white/10 rounded-full backdrop-blur-sm transition-all"
            >
              <ChevronLeft size={36} />
            </button>
          )}
          {mediaArray.length > 1 && lightboxIndex < mediaArray.length - 1 && (
            <button
              onClick={nextImage}
              className="hidden sm:flex absolute right-6 text-white/50 hover:text-white z-50 p-3 bg-white/5 hover:bg-white/10 rounded-full backdrop-blur-sm transition-all"
            >
              <ChevronRightIcon size={36} />
            </button>
          )}

          {/* 1:1 Touch-Tracking Image Track */}
          <div
            className="w-full h-full flex items-center cursor-grab active:cursor-grabbing"
            style={{
              transform: `translateX(calc(-${
                lightboxIndex * 100
              }vw + ${dragOffset}px))`,
              transition: isSwiping
                ? "none"
                : "transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)",
            }}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => handlePointerDown(e.touches[0].clientX)}
            onTouchMove={(e) => handlePointerMove(e.touches[0].clientX)}
            onTouchEnd={handlePointerEnd}
            onMouseDown={(e) => handlePointerDown(e.clientX)}
            onMouseMove={(e) => handlePointerMove(e.clientX)}
            onMouseUp={handlePointerEnd}
            onMouseLeave={handlePointerEnd}
          >
            {mediaArray.map((url, i) => (
              <div
                key={i}
                className="w-[100vw] h-full flex-shrink-0 flex items-center justify-center p-2 sm:p-12 select-none"
              >
                <img
                  src={getImageUrl(url)}
                  className="max-w-full max-h-full object-contain drop-shadow-2xl rounded-xl pointer-events-none select-none"
                  alt={`Gallery ${i + 1}`}
                  draggable={false}
                />
              </div>
            ))}
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white text-sm font-bold tracking-widest bg-white/10 border border-white/20 backdrop-blur-md px-5 py-2 rounded-full z-50 pointer-events-none">
            {lightboxIndex + 1} / {mediaArray.length}
          </div>
        </div>
      )}

      {/* USER TOOLBAR */}
      <div
        style={{ top: "calc(var(--navbar-height, 64px) - 1px)" }}
        className="bg-surface/95 dark:bg-surface/95 backdrop-blur-xl border-b border-cardBorder px-4 sm:px-8 py-3 flex items-center justify-between sticky z-40 shadow-sm"
      >
        <button
          onClick={handleGoBack}
          className="flex items-center gap-1.5 px-4 py-2 bg-mainBg border border-cardBorder rounded-full text-sm font-black text-primaryText shadow-sm hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              if (!currentUserId) return;
              setAnimatingHeart(true);
              setTimeout(() => setAnimatingHeart(false), 300);
              const payload = { user_id: currentUserId, offer_id: id };
              if (isFav) {
                setIsFav(false);
                await supabase.from("saved_favorites").delete().match(payload);
                showToast("Removed from favorites", "success");
              } else {
                setIsFav(true);
                const { error } = await supabase.from("saved_favorites").insert(payload);
                if (error) {
                  setIsFav(false);
                  showToast("Could not save favorite", "error");
                  return;
                }
                showToast("Added to favorites!", "success", {
                  label: "View",
                  url: "/favorites",
                });
              }
            }}
            className="p-2.5 bg-mainBg border border-cardBorder rounded-full text-primaryText hover:text-pink-500 hover:border-pink-500/50 transition-colors shadow-sm active:scale-95 cursor-pointer"
            aria-label="Save to favorites"
            title="Save to favorites"
          >
            <Heart
              size={16}
              className={`transition-transform duration-300 ${
                animatingHeart ? "scale-[1.6]" : "scale-100"
              } ${isFav ? "text-pink-500 fill-pink-500" : ""}`}
            />
          </button>
          <button
            onClick={handleShare}
            className="p-2.5 bg-mainBg border border-cardBorder rounded-full text-primaryText hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-colors shadow-sm active:scale-95 cursor-pointer"
            aria-label="Share"
            title="Share"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      <div className="max-w-[800px] mx-auto px-4 sm:px-8 mt-6 lg:mt-10 flex flex-col gap-6">
        {/* BIG TICKET UI */}
        <div
          className={`relative bg-surface rounded-3xl overflow-hidden shadow-2xl flex flex-col border ${
            isExpired ? "border-red-500/50" : "border-rose-500/20"
          }`}
        >
          {/* Ticket Side Cutouts */}
          <div className="absolute top-[280px] -left-5 w-10 h-10 bg-mainBg rounded-full border-r border-cardBorder z-20 shadow-inner"></div>
          <div className="absolute top-[280px] -right-5 w-10 h-10 bg-mainBg rounded-full border-l border-cardBorder z-20 shadow-inner"></div>

          {/* Top Graphic */}
          <div className="w-full h-[240px] sm:h-[300px] bg-zinc-900 relative">
            {coverImage ? (
              <img
                onClick={() => openLightbox(0)}
                src={coverImage}
                alt="Offer Graphic"
                className={`w-full h-full object-cover cursor-pointer ${
                  isExpired && "grayscale opacity-60"
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-800 text-zinc-500">
                <TicketPercent size={64} />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none"></div>

            <div className="absolute top-4 left-4 flex gap-2">
              {isExpired && (
                <span className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest backdrop-blur-md shadow-lg border bg-red-600/90 text-white border-red-400 flex items-center gap-1">
                  <AlertCircle size={12} /> Expired
                </span>
              )}
            </div>

            <div className="absolute bottom-6 left-6 right-6 pointer-events-none">
              <span className="text-[10px] font-black uppercase tracking-widest text-pink-300 drop-shadow-md bg-black/40 backdrop-blur-md px-2 py-1 rounded border border-white/10 mb-2 inline-flex items-center gap-1.5">
                <Store size={12} /> {offer.business_category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight drop-shadow-xl mt-1">
                {offer.offer_headline}
              </h1>
            </div>
          </div>

          {/* Dotted Tear Line */}
          <div className="w-full border-t-[3px] border-dashed border-cardBorder relative"></div>

          {/* Bottom Info */}
          <div className="p-6 sm:p-10 flex flex-col gap-8 bg-surface">
            <div className="flex flex-col items-center text-center">
              <p className="text-sm font-bold text-secondaryText uppercase tracking-widest mb-1">
                Provided By
              </p>
              <h2 className="text-2xl font-black text-primaryText">
                {offer.business_name}
              </h2>
            </div>

            <p className="text-sm font-medium text-secondaryText text-center leading-relaxed max-w-lg mx-auto">
              {offer.offer_description}
            </p>

            {/* Redemption Code Block */}
            <div
              className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center gap-3 w-full max-w-sm mx-auto transition-transform ${
                isExpired
                  ? "bg-zinc-50 dark:bg-zinc-800/50 border-zinc-300 text-zinc-500 opacity-70"
                  : "bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40 cursor-pointer active:scale-95"
              }`}
              onClick={handleCopyCode}
            >
              <span
                className={`text-[10px] font-black uppercase tracking-widest ${
                  isExpired ? "text-zinc-500" : "text-rose-500"
                }`}
              >
                {isExpired
                  ? "Offer Expired"
                  : offer.redemption_code
                  ? "Tap to Copy Code"
                  : "No Code Required"}
              </span>
              <div
                className={`text-2xl sm:text-3xl font-mono font-black tracking-wider flex items-center gap-3 ${
                  isExpired
                    ? "text-zinc-500"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                <Scissors size={24} className="opacity-50" />
                {offer.redemption_code || "IN-STORE ONLY"}
              </div>
              {copied && (
                <span className="text-xs font-bold text-emerald-500 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded">
                  <CheckCircle2 size={12} /> Copied!
                </span>
              )}
            </div>

            {/* Timings & Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
              <div className="flex flex-col gap-1.5 p-4 bg-mainBg rounded-xl border border-cardBorder">
                <span className="text-[10px] font-black uppercase tracking-widest text-secondaryText flex items-center gap-1.5">
                  <Calendar size={12} /> Valid Until
                </span>
                <span
                  className={`text-sm font-bold ${
                    isExpired ? "text-red-500" : "text-primaryText"
                  }`}
                >
                  {offer.valid_until
                    ? new Date(offer.valid_until).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "No Expiry Date"}
                </span>
              </div>
              <div className="flex flex-col gap-1.5 p-4 bg-mainBg rounded-xl border border-cardBorder">
                <span className="text-[10px] font-black uppercase tracking-widest text-secondaryText flex items-center gap-1.5">
                  <Phone size={12} /> Contact / Store
                </span>
                {offer.contact_phone ? (
                  <a
                    href={`tel:${offer.contact_phone}`}
                    className="text-sm font-bold text-[#5B4EE4] hover:underline"
                  >
                    {offer.contact_phone}
                  </a>
                ) : (
                  <span className="text-sm font-bold text-secondaryText italic">
                    No number provided
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {offer.action_link && (
                <a
                  href={offer.action_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 font-black text-sm py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all ${
                    isExpired
                      ? "bg-zinc-300 text-zinc-500 cursor-not-allowed pointer-events-none"
                      : "bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:opacity-90 active:scale-95"
                  }`}
                >
                  Redeem Offer <ExternalLink size={16} />
                </a>
              )}
              {offer.store_location_url && (
                <a
                  href={offer.store_location_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-mainBg border border-cardBorder text-primaryText font-black text-sm py-4 rounded-xl shadow-sm flex items-center justify-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all"
                >
                  <MapPin size={16} className="text-rose-500" /> Store Map
                </a>
              )}
            </div>

            {/* Media Gallery Grid (If multiple images) */}
            {mediaArray.length > 1 && (
              <div className="mt-4 pt-6 border-t border-cardBorder">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-secondaryText mb-4 flex items-center gap-2">
                  <ImageIcon size={14} className="text-pink-500" /> Offer
                  Gallery
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {mediaArray.map((url, i) => (
                    <div
                      key={i}
                      onClick={() => openLightbox(i)}
                      className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-cardBorder cursor-pointer group shadow-sm"
                    >
                      <img
                        src={getImageUrl(url)}
                        alt={`Gallery ${i}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center backdrop-blur-[1px] opacity-0 group-hover:opacity-100">
                        <span className="text-white font-black tracking-widest uppercase text-[10px] bg-black/50 px-3 py-1.5 rounded-lg shadow-lg border border-white/20 scale-90 group-hover:scale-100 transition-transform">
                          View
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* T&C */}
            {offer.terms_conditions && (
              <div className="mt-2 pt-6 border-t border-cardBorder">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-secondaryText mb-2">
                  Terms & Conditions
                </h3>
                <p className="text-xs text-tertiaryText leading-relaxed whitespace-pre-wrap">
                  {offer.terms_conditions}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

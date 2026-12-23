import React, { useState, useEffect, useLayoutEffect, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
} from "../../lib/scrollRestorationEngine";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { GenericDetailViewSkeleton } from "../../components/global/Skeletons";
import {
  Loader2,
  ArrowLeft,
  MapPin,
  Phone,
  MessageCircle,
  ExternalLink,
  BadgeCheck,
  BookOpen,
  GraduationCap,
  Globe,
  ImageOff,
  CheckCircle2,
  Share2,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Star,
  MessageSquare,
  Edit3,
  User,
  Sparkles,
  Tag,
  Ticket,
  Calendar,
  Copy,
  Check,
  Trash2,
  Heart,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const MAP_LIBRARIES = ["places"];

const getImageUrl = (url) =>
  url
    ? url.startsWith("/seed-media/")
      ? url
      : url.startsWith("http")
      ? url
      : `${API_BASE}${url}`
    : null;

const tagColors = [
  "bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-500/10 dark:text-pink-400 dark:border-pink-500/30",
  "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/30",
  "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/30",
  "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30",
  "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
];

export default function InstituteView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- NATIVE SWIPE LIGHTBOX STATE ---
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchCurrentX, setTouchCurrentX] = useState(null);
  const [isSwiping, setIsSwiping] = useState(false);

  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: MAP_LIBRARIES,
  });

  const [reviews, setReviews] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [animatingHeart, setAnimatingHeart] = useState(false);

  const handleToggleFavorite = async () => {
    if (!currentUser?.id) return;
    setAnimatingHeart(true);
    setTimeout(() => setAnimatingHeart(false), 300);
    const payload = { user_id: currentUser.id, institute_id: id };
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
  };

  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type });
      setTimeout(() => setToast(null), 3500);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: institute?.name || "BachelorBase Institute",
      text: `Check out ${institute?.name || "this institute"} on BachelorBase!`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== "AbortError") {
          navigator.clipboard.writeText(window.location.href);
          showToast("Link copied to clipboard!");
        }
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard!");
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchReviews = async () => {
    try {
      const { data, error } = await supabase
        .from("institute_reviews")
        .select("*, users:user_id(full_name, avatar_url)")
        .eq("institute_id", id)
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (!error && data) {
        setReviews(data);
      }
    } catch (e) {
      console.error("Error fetching institute reviews:", e);
    }
  };

  useEffect(() => {
    const fetchInstitute = async () => {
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

        const { data, error } = await supabase
          .from("institutes_directory")
          .select("*")
          .eq("id", id)
          .single();
        if (error) throw error;
        setInstitute(data);

        const { data: favData } = await supabase
          .from("saved_favorites")
          .select("id")
          .eq("user_id", session.user.id)
          .eq("institute_id", id)
          .maybeSingle();
        if (favData) setIsFav(true);
      } catch (error) {
        console.error("Error fetching institute details:", error);
      } finally {
        setLoading(false);
        const currentPath = location.pathname + location.search;
        const savedY = getSavedScroll(currentPath);
        if (typeof savedY === "number" && savedY > 0) {
          restoreScrollForRoute(currentPath, savedY);
        }
      }
    };
    fetchInstitute();
    fetchReviews();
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
      navigate("/?tab=institutes", { state: { fromDetail: true } });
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

  const existingUserReview = useMemo(() => {
    if (!currentUser || reviews.length === 0) return null;
    return reviews.find((r) => r.user_id === currentUser.id) || null;
  }, [currentUser, reviews]);

  const avgScore = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce(
      (acc, r) => acc + (Number(r.rating_overall) || 0),
      0
    );
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleOpenReviewModal = () => {
    if (!currentUser) {
      navigate(`/login?redirect=/institutes/view/${id}`);
      return;
    }
    if (existingUserReview) {
      setReviewRating(Number(existingUserReview.rating_overall) || 5);
      setReviewText(existingUserReview.review_text || "");
    } else {
      setReviewRating(5);
      setReviewText("");
    }
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmittingReview(true);

    try {
      const payload = {
        institute_id: id,
        user_id: currentUser.id,
        rating_overall: Number(reviewRating) || 5,
        review_text: (reviewText || "").trim(),
        status: "published",
      };

      if (existingUserReview) {
        const { data, error } = await supabase
          .from("institute_reviews")
          .update(payload)
          .eq("id", existingUserReview.id)
          .select("*, users:user_id(full_name, avatar_url)")
          .single();
        if (error) throw error;
        setReviews((prev) => prev.map((r) => (r.id === data.id ? data : r)));
        try {
          let sessionId = sessionStorage.getItem("bb_session_id");
          if (!sessionId) {
            sessionId = `anon_${Math.random().toString(36).substr(2, 9)}`;
            sessionStorage.setItem("bb_session_id", sessionId);
          }
          await supabase.from("user_activity_logs").insert({
            user_id: currentUser.id,
            session_id: sessionId,
            activity_type: "review_modified",
            target_entity: "institutes_directory",
            target_entity_id: id,
            metadata: { overall: payload.rating_overall, review_id: data?.id || existingUserReview.id },
          });
        } catch (logErr) {
          console.warn("Failed to log institute review modification:", logErr);
        }
        showToast("Review updated successfully!");
      } else {
        const { data, error } = await supabase
          .from("institute_reviews")
          .insert(payload)
          .select("*, users:user_id(full_name, avatar_url)")
          .single();
        if (error) throw error;
        setReviews((prev) => [data, ...prev]);
        try {
          let sessionId = sessionStorage.getItem("bb_session_id");
          if (!sessionId) {
            sessionId = `anon_${Math.random().toString(36).substr(2, 9)}`;
            sessionStorage.setItem("bb_session_id", sessionId);
          }
          await supabase.from("user_activity_logs").insert({
            user_id: currentUser.id,
            session_id: sessionId,
            activity_type: "review_submitted",
            target_entity: "institutes_directory",
            target_entity_id: id,
            metadata: { overall: payload.rating_overall, review_id: data?.id },
          });
        } catch (logErr) {
          console.warn("Failed to log institute review submission:", logErr);
        }
        showToast("Thank you! Your review has been published.");
      }

      // Try updating cached rating on institutes_directory if column exists
      try {
        const nextReviews = existingUserReview
          ? reviews.map((r) =>
              r.id === existingUserReview.id
                ? { ...r, rating_overall: Number(reviewRating) }
                : r
            )
          : [...reviews, { rating_overall: Number(reviewRating) }];
        const newAvg = (
          nextReviews.reduce(
            (sum, r) => sum + (Number(r.rating_overall) || 0),
            0
          ) / nextReviews.length
        ).toFixed(1);

        await supabase
          .from("institutes_directory")
          .update({
            rating_overall: parseFloat(newAvg),
            total_reviews: nextReviews.length,
          })
          .eq("id", id);
      } catch (cacheErr) {}

      setIsReviewModalOpen(false);
    } catch (err) {
      console.error("Failed to submit review:", err);
      showToast(err.message || "Failed to submit review", "error");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to remove your review?")) return;
    try {
      const { error } = await supabase
        .from("institute_reviews")
        .delete()
        .eq("id", reviewId);
      if (error) throw error;
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast("Review removed.");
    } catch (err) {
      console.error("Delete review error:", err);
      showToast("Failed to delete review", "error");
    }
  };

  const mediaArray = Array.isArray(institute?.media_urls)
    ? institute.media_urls
    : [];
  const coverImage = mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
  const courses = Array.isArray(institute?.courses_offered)
    ? institute.courses_offered
    : [];
  const mapCenter =
    institute?.latitude && institute?.longitude
      ? {
          lat: parseFloat(institute.latitude),
          lng: parseFloat(institute.longitude),
        }
      : null;

  // --- TOUCH & MOUSE SWIPE LOGIC ---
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

      if (diff > SWIPE_THRESHOLD && lightboxIndex < mediaArray.length - 1) {
        setLightboxIndex((prev) => prev + 1);
      } else if (diff < -SWIPE_THRESHOLD && lightboxIndex > 0) {
        setLightboxIndex((prev) => prev - 1);
      }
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
  }, [lightboxIndex, mediaArray.length]);

  if (loading) return <GenericDetailViewSkeleton />;
  if (!institute)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-mainBg gap-4">
        <h1 className="text-2xl font-black text-primaryText">
          Institute Not Found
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
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white/70 hover:text-indigo-500 z-50 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-all"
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
                  alt={`Gallery image ${i + 1}`}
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

      {/* TOP NAV (Mobile) */}
      <div className="lg:hidden sticky top-0 z-40 bg-surface/95 backdrop-blur-xl border-b border-cardBorder px-4 py-3 flex items-center justify-between shadow-sm">
        <button
          onClick={handleGoBack}
          className="flex items-center gap-1.5 px-4 py-2 bg-mainBg border border-cardBorder rounded-full text-sm font-black text-primaryText shadow-sm hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleFavorite}
            className="p-2.5 bg-mainBg border border-cardBorder rounded-full text-primaryText hover:text-pink-500 hover:border-pink-500/50 transition-colors shadow-sm active:scale-95 cursor-pointer"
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
            title="Share"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* IMMERSIVE HERO */}
      <div className="relative w-full h-[35vh] sm:h-[45vh] bg-zinc-900 overflow-hidden border-b border-cardBorder">
        {coverImage ? (
          <img
            src={coverImage}
            alt="Cover"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-800">
            <GraduationCap size={64} className="text-zinc-600" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-mainBg via-mainBg/60 to-transparent"></div>

        {/* DESKTOP HERO NAV */}
        <div className="hidden lg:flex absolute top-0 left-0 w-full p-6 justify-between items-center z-20 max-w-[1200px] left-1/2 -translate-x-1/2">
          <button
            onClick={handleGoBack}
            className="flex items-center gap-2 px-5 py-2.5 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/20 rounded-2xl text-white font-black text-sm transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={18} /> Back to Institutes
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleFavorite}
              className="flex items-center gap-2 px-4 py-2.5 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/20 rounded-2xl text-white font-bold text-sm transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
              title="Save to favorites"
            >
              <Heart
                size={18}
                className={`transition-transform duration-300 ${
                  animatingHeart ? "scale-[1.6]" : "scale-100"
                } ${isFav ? "text-pink-500 fill-pink-500" : "text-white"}`}
              />
              <span>{isFav ? "Saved" : "Save"}</span>
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-5 py-2.5 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/20 rounded-2xl text-white font-bold text-sm transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Share2 size={18} /> Share
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-4 sm:p-8 max-w-[1200px] mx-auto z-20 translate-y-2">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="bg-indigo-600/90 backdrop-blur-md border border-indigo-400 px-2.5 py-1 rounded text-[10px] font-black uppercase text-white shadow-sm flex items-center gap-1.5">
              <BookOpen size={12} /> {institute.category}
            </span>
            <span className="bg-white/20 backdrop-blur-md border border-white/30 px-2.5 py-1 rounded text-[10px] font-black uppercase text-white shadow-sm flex items-center gap-1.5">
              <MapPin size={12} /> {institute.city || "Location TBD"}
            </span>
            {institute.is_verified && (
              <span className="bg-blue-600/90 backdrop-blur-md border border-blue-400 px-2.5 py-1 rounded text-[10px] font-black uppercase text-white shadow-sm flex items-center gap-1">
                <BadgeCheck size={12} /> Verified
              </span>
            )}
            {institute.has_offer && (
              <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-white backdrop-blur-md border border-amber-300 px-2.5 py-1 rounded text-[10px] font-black uppercase shadow-sm flex items-center gap-1.5 animate-pulse">
                <Sparkles size={12} /> {institute.offer_discount || "Special Offer"}
              </span>
            )}
            <span className="bg-amber-500/90 backdrop-blur-md border border-amber-400 px-2.5 py-1 rounded text-[10px] font-black uppercase text-white shadow-sm flex items-center gap-1.5">
              <Star size={12} className="fill-white text-white" />{" "}
              {Number(avgScore) > 0
                ? `${avgScore} (${reviews.length} ${
                    reviews.length === 1 ? "Review" : "Reviews"
                  })`
                : "New Listing"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-primaryText leading-tight drop-shadow-md mb-2 flex items-center gap-3">
            {institute.institute_name}
            {institute.is_verified && (
              <BadgeCheck
                className="text-blue-500 fill-white shrink-0 mt-1"
                size={32}
              />
            )}
          </h1>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 mt-6 flex flex-col lg:grid lg:grid-cols-12 gap-8 relative z-30">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 flex flex-col gap-6 sm:gap-8">
          {/* SPECIAL ACTIVE OFFER BANNER */}
          {institute.has_offer && (
            <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-orange-500/10 border-2 border-amber-500/40 p-5 sm:p-6 rounded-3xl shadow-lg relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-500 text-white shadow-md flex items-center gap-1.5">
                    <Sparkles size={13} /> {institute.offer_discount || "SPECIAL OFFER"}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    Active Promotion
                  </span>
                </div>
                {institute.offer_valid_until && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-secondaryText bg-surface/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-cardBorder">
                    <Calendar size={13} className="text-amber-500" />
                    <span>Valid until {new Date(institute.offer_valid_until).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-black text-primaryText leading-snug">
                {institute.offer_title || "Special Promotional Offer Available"}
              </h2>

              {institute.offer_description && (
                <p className="text-xs sm:text-sm font-medium text-secondaryText mt-2 leading-relaxed whitespace-pre-wrap">
                  {institute.offer_description}
                </p>
              )}

              {institute.offer_coupon_code && (
                <div className="mt-4 pt-3 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-secondaryText">Coupon / Promo Code:</span>
                    <div className="flex items-center gap-2 bg-surface border border-dashed border-amber-500 px-3.5 py-1.5 rounded-xl font-mono text-xs font-black text-amber-600 dark:text-amber-400 shadow-xs">
                      <span>{institute.offer_coupon_code}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(institute.offer_coupon_code);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 2000);
                        }}
                        className="text-secondaryText hover:text-amber-500 transition-colors p-1"
                        title="Copy coupon code"
                      >
                        {copiedCode ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                  {copiedCode && (
                    <span className="text-xs font-bold text-emerald-500 animate-in fade-in">
                      ✓ Promo code copied!
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* --- TOP HIGHLIGHTED GALLERY --- */}
          {mediaArray.length > 0 && (
            <div className="bg-surface border border-cardBorder p-5 sm:p-6 rounded-3xl shadow-sm">
              <h2 className="text-lg font-black text-primaryText mb-4 flex items-center gap-2">
                <ImageIcon size={20} className="text-indigo-500" /> Facility
                Gallery
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {mediaArray.map((url, i) => (
                  <div
                    key={i}
                    onClick={() => openLightbox(i)}
                    className={`relative w-full rounded-2xl overflow-hidden border border-cardBorder cursor-pointer group shadow-sm ${
                      i === 0 && mediaArray.length % 2 !== 0
                        ? "col-span-2 sm:col-span-3 aspect-video"
                        : "aspect-[4/3]"
                    }`}
                  >
                    <img
                      src={getImageUrl(url)}
                      alt={`Gallery ${i}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center backdrop-blur-[1px] opacity-0 group-hover:opacity-100">
                      <span className="text-white font-black tracking-widest uppercase text-[10px] bg-black/50 px-4 py-2 rounded-xl shadow-lg border border-white/20 scale-90 group-hover:scale-100 transition-transform">
                        View Full
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-surface border border-cardBorder p-5 sm:p-6 rounded-3xl shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-indigo-500 mb-4 flex items-center gap-2">
              <BookOpen size={18} /> Programs & Courses Offered
            </h2>
            {courses.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {courses.map((course, i) => (
                  <span
                    key={i}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider shadow-sm border ${
                      tagColors[i % tagColors.length]
                    }`}
                  >
                    {course}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-sm text-secondaryText italic">
                No courses listed for this institute.
              </span>
            )}
          </div>

          {institute.description && (
            <div className="bg-surface border border-cardBorder p-5 sm:p-6 rounded-3xl shadow-sm">
              <h2 className="text-sm font-black uppercase tracking-widest text-primaryText mb-3 flex items-center gap-2">
                <GraduationCap size={18} className="text-indigo-500" /> About
                Institute
              </h2>
              <p className="text-sm font-medium text-secondaryText leading-relaxed whitespace-pre-wrap">
                {institute.description}
              </p>
            </div>
          )}

          <div className="bg-surface border border-cardBorder p-5 sm:p-6 rounded-3xl shadow-sm flex flex-col gap-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-rose-500 flex items-center gap-2">
              <MapPin size={18} /> Facility Location
            </h2>
            <div className="flex flex-col gap-3">
              <div className="p-4 bg-mainBg border border-cardBorder rounded-xl flex flex-col gap-1">
                <span className="text-sm font-bold text-secondaryText">
                  {institute.address || "Address not provided"}
                </span>
                <span className="text-xs font-black text-indigo-500 mt-1 uppercase tracking-widest">
                  {institute.city}
                </span>
              </div>
            </div>
            {mapCenter && (
              <div className="w-full h-[300px] rounded-xl overflow-hidden border border-cardBorder shadow-inner pointer-events-none mt-2">
                {isLoaded ? (
                  <GoogleMap
                    mapContainerStyle={{ width: "100%", height: "100%" }}
                    center={mapCenter}
                    zoom={15}
                    options={{
                      streetViewControl: false,
                      mapTypeControl: false,
                    }}
                  >
                    <Marker position={mapCenter} />
                  </GoogleMap>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-mainBg text-secondaryText text-sm">
                    Loading Map...
                  </div>
                )}
              </div>
            )}
            {institute.google_maps_url && (
              <a
                href={institute.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 text-xs font-black text-white bg-rose-500 hover:bg-rose-600 transition-colors py-3 rounded-xl w-full shadow-sm mt-2"
              >
                <Globe size={16} /> Open in Google Maps
              </a>
            )}
          </div>

          {/* =========================================================
              STUDENT & VISITOR REVIEWS SECTION (SIMPLE SINGLE-RATING)
             ========================================================= */}
          <div className="bg-surface border border-cardBorder p-5 sm:p-7 rounded-3xl shadow-sm flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-cardBorder">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-primaryText flex items-center gap-2">
                  <Star className="text-amber-500 fill-amber-500" size={22} />
                  Reviews & Ratings
                </h2>
                <p className="text-xs text-secondaryText mt-0.5">
                  Verified student and visitor feedback for {institute.institute_name}
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenReviewModal}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                {existingUserReview ? (
                  <>
                    <Edit3 size={15} /> Edit Your Review
                  </>
                ) : (
                  <>
                    <Star size={15} className="fill-white" /> Write a Review
                  </>
                )}
              </button>
            </div>

            {/* Score Summary Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-mainBg/60 border border-cardBorder">
              <div className="flex flex-col items-center justify-center text-center p-3 border-b sm:border-b-0 sm:border-r border-cardBorder">
                <span className="text-3xl sm:text-4xl font-black text-primaryText leading-none">
                  {Number(avgScore) > 0 ? avgScore : "—"}
                </span>
                <div className="flex items-center gap-1 my-1.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={16}
                      className={
                        star <= Math.round(Number(avgScore))
                          ? "fill-amber-500 text-amber-500"
                          : "text-zinc-300 dark:text-zinc-600"
                      }
                    />
                  ))}
                </div>
                <span className="text-[11px] font-bold text-secondaryText uppercase tracking-wider">
                  {reviews.length} {reviews.length === 1 ? "Review" : "Total Reviews"}
                </span>
              </div>

              <div className="sm:col-span-2 flex flex-col justify-center gap-1.5 px-2">
                {[5, 4, 3, 2, 1].map((score) => {
                  const count = reviews.filter(
                    (r) => Math.round(Number(r.rating_overall)) === score
                  ).length;
                  const pct =
                    reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                  return (
                    <div key={score} className="flex items-center gap-2 text-xs">
                      <span className="w-12 text-[10px] font-black text-secondaryText flex items-center gap-0.5">
                        {score}{" "}
                        <Star
                          size={10}
                          className="fill-amber-500 text-amber-500"
                        />
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-[10px] font-bold text-tertiaryText text-right">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reviews List */}
            {reviews.length === 0 ? (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center text-secondaryText bg-mainBg/30 rounded-2xl border border-dashed border-cardBorder">
                <MessageSquare
                  size={36}
                  className="text-tertiaryText mb-2.5 opacity-60"
                />
                <h4 className="text-sm font-black text-primaryText mb-1">
                  No Reviews Yet
                </h4>
                <p className="text-xs text-secondaryText max-w-sm mb-4">
                  Have you studied or visited {institute.institute_name}? Share
                  your thoughts to help fellow students!
                </p>
                <button
                  type="button"
                  onClick={handleOpenReviewModal}
                  className="px-4 py-2 bg-surface hover:bg-mainBg border border-cardBorder text-indigo-600 dark:text-indigo-400 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Be the first to review
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {reviews.map((rev) => {
                  const isOwner = currentUser?.id === rev.user_id;
                  return (
                    <div
                      key={rev.id}
                      className="p-4 sm:p-5 rounded-2xl bg-mainBg border border-cardBorder flex flex-col gap-2.5 transition-all hover:border-indigo-500/30"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-surface border border-cardBorder flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                            {rev.users?.avatar_url ? (
                              <img
                                src={rev.users.avatar_url}
                                alt={rev.users.full_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User size={16} className="text-secondaryText" />
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-primaryText flex items-center gap-1.5">
                              {rev.users?.full_name || "Anonymous Student"}
                              {isOwner && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-tertiaryText font-semibold">
                              {new Date(rev.created_at).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1 bg-surface border border-cardBorder px-2 py-1 rounded-lg shrink-0">
                          <Star
                            size={12}
                            className="fill-amber-500 text-amber-500"
                          />
                          <span className="text-xs font-black text-primaryText">
                            {Number(rev.rating_overall).toFixed(1)}
                          </span>
                        </div>
                      </div>

                      {rev.review_text && (
                        <p className="text-xs sm:text-sm text-secondaryText leading-relaxed whitespace-pre-wrap">
                          "{rev.review_text}"
                        </p>
                      )}

                      {isOwner && (
                        <div className="flex items-center gap-3 pt-2 border-t border-cardBorder/60 self-end">
                          <button
                            type="button"
                            onClick={handleOpenReviewModal}
                            className="text-[11px] font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 size={11} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="text-[11px] font-bold text-red-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={11} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-4 relative">
          <div className="sticky top-20 flex flex-col gap-4 sm:gap-6">
            <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-xl">
              <h3 className="text-sm font-black uppercase tracking-widest text-primaryText mb-4">
                Contact Details
              </h3>
              <div className="flex flex-col gap-2.5 mb-6">
                {institute.contact_phone && (
                  <a
                    href={`tel:${institute.contact_phone}`}
                    className="flex items-center gap-3 p-3.5 bg-mainBg border border-cardBorder rounded-xl text-sm font-bold text-primaryText hover:border-indigo-500 hover:shadow-sm transition-all group"
                  >
                    <div className="bg-indigo-100 dark:bg-indigo-500/20 p-2 rounded-lg group-hover:bg-indigo-500 transition-colors">
                      <Phone
                        size={16}
                        className="text-indigo-600 dark:text-indigo-400 group-hover:text-white"
                      />
                    </div>
                    {institute.contact_phone}
                  </a>
                )}
                {institute.contact_whatsapp && (
                  <a
                    href={`https://wa.me/91${institute.contact_whatsapp.replace(
                      /\D/g,
                      ""
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3.5 bg-mainBg border border-cardBorder rounded-xl text-sm font-bold text-primaryText hover:border-[#25D366] hover:shadow-sm transition-all group"
                  >
                    <div className="bg-green-100 dark:bg-green-500/20 p-2 rounded-lg group-hover:bg-[#25D366] transition-colors">
                      <MessageCircle
                        size={16}
                        className="text-green-600 dark:text-green-400 group-hover:text-white"
                      />
                    </div>
                    {institute.contact_whatsapp}
                  </a>
                )}
              </div>

              {institute.action_link ? (
                <div className="pt-5 border-t border-cardBorder">
                  <span className="text-[10px] font-black uppercase tracking-widest text-secondaryText mb-3 block">
                    Primary Action
                  </span>
                  <a
                    href={institute.action_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white py-4 rounded-xl font-black text-sm transition-all shadow-[0_8px_20px_rgba(99,102,241,0.3)] flex items-center justify-center gap-2 active:scale-95"
                  >
                    Visit Website <ExternalLink size={16} />
                  </a>
                </div>
              ) : (
                <div className="pt-5 border-t border-cardBorder text-center">
                  <span className="text-xs text-tertiaryText italic">
                    No Website Link Provided
                  </span>
                </div>
              )}
            </div>

            <div className="bg-surface border border-cardBorder rounded-3xl p-5 shadow-sm">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-secondaryText mb-3 flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-500" />{" "}
                Verification Status
              </h3>
              <p className="text-xs font-medium text-secondaryText leading-relaxed">
                {institute.is_verified
                  ? "This institute's details and contact information have been verified by our team."
                  : "This listing was submitted but has not yet been verified."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[300] px-5 py-3 rounded-2xl shadow-2xl text-xs font-black flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === "error"
              ? "bg-red-500 text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          <CheckCircle2 size={16} /> {toast.msg}
        </div>
      )}

      {/* REVIEW SUBMISSION MODAL */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface border border-cardBorder rounded-3xl p-6 sm:p-7 shadow-2xl w-full max-w-md animate-in zoom-in-95 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-cardBorder">
              <div>
                <h3 className="text-base sm:text-lg font-black text-primaryText flex items-center gap-2">
                  <Star className="text-amber-500 fill-amber-500" size={18} />
                  {existingUserReview ? "Edit Your Review" : "Write a Review"}
                </h3>
                <p className="text-xs text-secondaryText truncate max-w-[260px]">
                  {institute.institute_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="text-tertiaryText hover:text-primaryText p-1.5 rounded-xl hover:bg-mainBg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="flex flex-col gap-4">
              {/* Star Rating Picker */}
              <div className="flex flex-col items-center justify-center gap-2 py-2">
                <span className="text-xs font-bold text-secondaryText uppercase tracking-wider">
                  Your Overall Rating
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (reviewHoverRating || reviewRating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        onMouseEnter={() => setReviewHoverRating(star)}
                        onMouseLeave={() => setReviewHoverRating(0)}
                        className="p-1 transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                      >
                        <Star
                          size={32}
                          className={
                            active
                              ? "fill-amber-500 text-amber-500 drop-shadow-sm"
                              : "text-zinc-300 dark:text-zinc-700"
                          }
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-black text-indigo-500">
                  {reviewRating === 5
                    ? "⭐⭐⭐⭐⭐ Exceptional"
                    : reviewRating === 4
                    ? "⭐⭐⭐⭐ Very Good"
                    : reviewRating === 3
                    ? "⭐⭐⭐ Average"
                    : reviewRating === 2
                    ? "⭐⭐ Below Average"
                    : "⭐ Poor"}
                </span>
              </div>

              {/* Review Text */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-primaryText flex items-center justify-between">
                  <span>Review Comments</span>
                  <span className="text-[10px] text-tertiaryText font-normal">
                    Optional
                  </span>
                </label>
                <textarea
                  rows={4}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share details about teaching quality, faculty, batch size, study atmosphere, or overall experience..."
                  className="w-full p-3.5 rounded-xl bg-mainBg border border-cardBorder text-xs text-primaryText placeholder:text-tertiaryText focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/70 resize-none transition-all shadow-inner"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-2 border-t border-cardBorder">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  disabled={isSubmittingReview}
                  className="flex-1 py-3 rounded-xl bg-mainBg border border-cardBorder text-xs font-bold text-secondaryText hover:text-primaryText hover:bg-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
                >
                  {isSubmittingReview ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>
                      {existingUserReview ? "Update Review" : "Publish Review"}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

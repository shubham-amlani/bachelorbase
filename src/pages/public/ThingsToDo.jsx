import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
  isPageReload,
  lockScrollForPath,
} from "../../lib/scrollRestorationEngine";
import { PropertyCardSkeleton } from "../../components/global/Skeletons";
import {
  Compass,
  MapPin,
  Star,
  ExternalLink,
  Search,
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  Send,
  Trash2,
  Share2,
  Check,
  Info,
  Loader2,
  Sparkles,
  ArrowLeft,
  ImageOff,
  Coffee,
  UtensilsCrossed,
  Flame,
  Landmark,
  Trees,
  PartyPopper,
  ShoppingBag,
  Heart,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

const CATEGORY_ITEMS = [
  { id: "All", label: "All Spots", icon: Sparkles },
  { id: "Hangout & Chill", label: "Hangout & Chill", icon: Coffee },
  { id: "Cafes & Dining", label: "Cafes & Dining", icon: UtensilsCrossed },
  { id: "Adventure & Sports", label: "Adventure & Sports", icon: Flame },
  { id: "Sightseeing & Heritage", label: "Sightseeing & Heritage", icon: Landmark },
  { id: "Parks & Nature", label: "Parks & Nature", icon: Trees },
  { id: "Nightlife & Entertainment", label: "Nightlife", icon: PartyPopper },
  { id: "Shopping & Street Food", label: "Street Food & Shopping", icon: ShoppingBag },
];

const CATEGORIES = CATEGORY_ITEMS.map((c) => c.id);

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("/seed-media/")) return url;
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
};

const EXPLORE_CONTEXT_KEY = "bb_explore_browse_context";
const EXPLORE_CONTEXT_EXPIRY_MS = 2 * 60 * 60 * 1000; // 2 hours

const getSavedExploreContext = () => {
  try {
    if (isPageReload()) {
      sessionStorage.removeItem(EXPLORE_CONTEXT_KEY);
      return null;
    }
    const raw = sessionStorage.getItem(EXPLORE_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed) return null;
    if (parsed.timestamp && Date.now() - parsed.timestamp > EXPLORE_CONTEXT_EXPIRY_MS) {
      sessionStorage.removeItem(EXPLORE_CONTEXT_KEY);
      return null;
    }
    return parsed;
  } catch (e) {
    return null;
  }
};

export default function ThingsToDo() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const savedContextRef = useRef(null);
  if (savedContextRef.current === null) {
    savedContextRef.current = getSavedExploreContext();
  }
  const savedContext = savedContextRef.current;

  const [items, setItems] = useState(() => savedContext?.items || []);
  const [loading, setLoading] = useState(() => (savedContext?.items?.length ? false : true));
  const [selectedCategory, setSelectedCategory] = useState(() => savedContext?.selectedCategory || "All");
  const [searchQuery, setSearchQuery] = useState(() => savedContext?.searchQuery || "");

  // Platform Settings (for admin uploaded creative video)
  const [platformSettings, setPlatformSettings] = useState(null);
  const heroVideoRef = useRef(null);

  // Current logged in user
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [savedFavorites, setSavedFavorites] = useState(new Set());
  const [animatingHeart, setAnimatingHeart] = useState(null);

  // Selected Detail Modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // Reviews for Selected Item
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type });
      setTimeout(() => setToast(null), 3500);
    }
  };

  const latestStateRef = useRef({});
  const scrollYRef = useRef(savedContext?.scrollY || 0);

  useEffect(() => {
    latestStateRef.current = {
      items,
      selectedCategory,
      searchQuery,
      scrollY: scrollYRef.current,
      timestamp: Date.now(),
    };
  });

  useEffect(() => {
    const handleScrollPos = () => {
      if (isEngineBusy()) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      scrollYRef.current = y;
      setShowScrollTop(y > 400);
      recordScroll(location.pathname + location.search, y);
    };
    window.addEventListener("scroll", handleScrollPos, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollPos);
  }, [location.pathname, location.search]);

  const saveExploreContext = useCallback((overrideY = null) => {
    try {
      const s = latestStateRef.current;
      if (!s) return;
      const currentScrollY =
        typeof overrideY === "number" && overrideY > 0
          ? overrideY
          : (scrollYRef.current > 0
              ? scrollYRef.current
              : (getSavedScroll(location.pathname + location.search) || 0));
      sessionStorage.setItem(
        EXPLORE_CONTEXT_KEY,
        JSON.stringify({ ...s, scrollY: currentScrollY, timestamp: Date.now() })
      );
      if (currentScrollY > 0) {
        recordScroll(location.pathname + location.search, currentScrollY);
      }
    } catch (e) {}
  }, [location.pathname, location.search]);

  useEffect(() => {
    return () => {
      const finalY = scrollYRef.current || getSavedScroll(location.pathname + location.search) || 0;
      if (finalY > 0) {
        saveExploreContext(finalY);
      }
    };
  }, [saveExploreContext, location.pathname, location.search]);

  // Millimeter-accurate scroll restoration when returning to Explore
  useLayoutEffect(() => {
    const targetY = savedContext?.scrollY ?? getSavedScroll(location.pathname + location.search);
    if (typeof targetY === "number" && targetY > 0) {
      restoreScrollForRoute(location.pathname + location.search, targetY);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    fetchSettings();
    if (!savedContext?.items?.length) {
      fetchItems();
    }
    checkAuthUser();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await supabase
        .from("platform_settings")
        .select("*")
        .limit(1)
        .single();
      if (data) setPlatformSettings(data);
    } catch (err) {
      console.warn("Could not fetch platform settings:", err);
    }
  };

  // Lock background body scroll and listen for Escape key when modal is open
  useEffect(() => {
    if (!selectedItem) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeDetail();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedItem]);

  const checkAuthUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user || null;
    setCurrentUser(user);

    if (user) {
      const { data: profile } = await supabase
        .from("users")
        .select("id, full_name, avatar_url")
        .eq("id", user.id)
        .single();
      setUserProfile(profile);

      const { data: favs } = await supabase
        .from("saved_favorites")
        .select("thing_id")
        .eq("user_id", user.id)
        .not("thing_id", "is", null);
      if (favs) {
        setSavedFavorites(new Set(favs.map((f) => f.thing_id).filter(Boolean)));
      }
    }
  };

  const handleFavoriteClick = async (e, itemId) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!currentUser) {
      navigate(`/login?redirect=/things-to-do`);
      return;
    }
    const isFav = savedFavorites.has(itemId);
    setAnimatingHeart(itemId);
    setTimeout(() => setAnimatingHeart(null), 300);
    const payload = { user_id: currentUser.id, thing_id: itemId };

    if (isFav) {
      setSavedFavorites((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
      await supabase.from("saved_favorites").delete().match(payload);
      showToast("Removed from favorites", "success");
    } else {
      setSavedFavorites((prev) => {
        const next = new Set(prev);
        next.add(itemId);
        return next;
      });
      const { error } = await supabase.from("saved_favorites").insert(payload);
      if (error) {
        setSavedFavorites((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
        showToast("Could not save favorite", "error");
        return;
      }
      showToast("Added to favorites!", "success", {
        label: "View",
        url: "/favorites",
      });
    }
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("things_to_do")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setItems(data || []);

      // If id is in URL query params, auto-open that item
      const queryId = searchParams.get("id");
      if (queryId && data) {
        const found = data.find((i) => i.id === queryId);
        if (found) {
          openDetail(found);
        }
      }
    } catch (err) {
      console.error("Error fetching Things To Do:", err);
    } finally {
      setLoading(false);
    }
  };

  // Open Details Modal and fetch reviews
  const openDetail = async (item) => {
    setSelectedItem(item);
    setActivePhotoIndex(0);
    setIsReviewFormOpen(false);
    setReviewText("");
    setReviewRating(5);
    setLoadingReviews(true);

    // Sync URL with spot id without full reload
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("id", item.id);
      return next;
    }, { replace: true });

    try {
      const { data, error } = await supabase
        .from("things_to_do_reviews")
        .select("*")
        .eq("thing_id", item.id)
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (err) {
      console.error("Error loading reviews:", err);
      setReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  const closeDetail = () => {
    setSelectedItem(null);
    setReviews([]);
    setIsReviewFormOpen(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("id");
      return next;
    }, { replace: true });
  };

  // Check if current user already left a review on this item
  const existingUserReview = useMemo(() => {
    if (!currentUser) return null;
    return reviews.find((r) => r.user_id === currentUser.id);
  }, [currentUser, reviews]);

  const handleOpenReviewForm = () => {
    if (!currentUser) {
      navigate(`/login?redirect=/things-to-do${selectedItem ? `?id=${selectedItem.id}` : ""}`);
      return;
    }
    if (existingUserReview) {
      setReviewRating(existingUserReview.rating);
      setReviewText(existingUserReview.review_text || "");
    } else {
      setReviewRating(5);
      setReviewText("");
    }
    setIsReviewFormOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedItem) return;

    setSubmittingReview(true);
    try {
      const authorName =
        userProfile?.full_name ||
        currentUser.user_metadata?.full_name ||
        currentUser.email?.split("@")[0] ||
        "BachelorBase User";

      const payload = {
        thing_id: selectedItem.id,
        user_id: currentUser.id,
        user_name: authorName,
        user_avatar: userProfile?.avatar_url || null,
        rating: Number(reviewRating),
        review_text: (reviewText || "").trim(),
        status: "published",
      };

      if (existingUserReview) {
        const { data, error } = await supabase
          .from("things_to_do_reviews")
          .update(payload)
          .eq("id", existingUserReview.id)
          .select()
          .single();
        if (error) throw error;

        setReviews((prev) =>
          prev.map((r) => (r.id === existingUserReview.id ? data : r))
        );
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
            target_entity: "things_to_do",
            target_entity_id: selectedItem.id,
            metadata: { overall: payload.rating, review_id: data?.id || existingUserReview.id },
          });
        } catch (logErr) {
          console.warn("Failed to log things to do review modification:", logErr);
        }
        showToast("Your review has been updated!");
      } else {
        const { data, error } = await supabase
          .from("things_to_do_reviews")
          .insert([payload])
          .select()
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
            target_entity: "things_to_do",
            target_entity_id: selectedItem.id,
            metadata: { overall: payload.rating, review_id: data?.id },
          });
        } catch (logErr) {
          console.warn("Failed to log things to do review submission:", logErr);
        }
        showToast("Thank you! Your review is now live.");
      }

      // Re-calculate average rating and update things_to_do item
      const nextReviews = existingUserReview
        ? reviews.map((r) =>
            r.id === existingUserReview.id ? { ...r, rating: Number(reviewRating) } : r
          )
        : [...reviews, { rating: Number(reviewRating) }];

      const newTotal = nextReviews.length;
      const newAvg = (
        nextReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / newTotal
      ).toFixed(1);

      try {
        await supabase
          .from("things_to_do")
          .update({
            rating_overall: parseFloat(newAvg),
            total_reviews: newTotal,
          })
          .eq("id", selectedItem.id);
      } catch (ratingErr) {
        console.warn("Skipping cached rating update:", ratingErr);
      }

      setSelectedItem((prev) =>
        prev
          ? {
              ...prev,
              rating_overall: parseFloat(newAvg),
              total_reviews: newTotal,
            }
          : prev
      );

      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? { ...i, rating_overall: parseFloat(newAvg), total_reviews: newTotal }
            : i
        )
      );

      setIsReviewFormOpen(false);
    } catch (err) {
      console.error("Failed to submit review:", err);
      showToast(err.message || "Failed to submit review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete your review?")) return;
    try {
      const { error } = await supabase
        .from("things_to_do_reviews")
        .delete()
        .eq("id", reviewId);
      if (error) throw error;

      const remaining = reviews.filter((r) => r.id !== reviewId);
      setReviews(remaining);

      const newTotal = remaining.length;
      const newAvg =
        newTotal > 0
          ? (
              remaining.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              newTotal
            ).toFixed(1)
          : 0;

      await supabase
        .from("things_to_do")
        .update({
          rating_overall: parseFloat(newAvg),
          total_reviews: newTotal,
        })
        .eq("id", selectedItem.id);

      setSelectedItem((prev) =>
        prev
          ? {
              ...prev,
              rating_overall: parseFloat(newAvg),
              total_reviews: newTotal,
            }
          : prev
      );

      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? { ...i, rating_overall: parseFloat(newAvg), total_reviews: newTotal }
            : i
        )
      );

      showToast("Review deleted.");
    } catch (err) {
      showToast(err.message || "Failed to delete review", "error");
    }
  };

  const handleShare = async (item) => {
    const shareUrl = `${window.location.origin}/things-to-do?id=${item.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: `Check out ${item.title} on BachelorBase!`,
          url: shareUrl,
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          navigator.clipboard.writeText(shareUrl);
          showToast("Link copied to clipboard!");
        }
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      showToast("Link copied to clipboard!");
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (item.title || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.location_name || "").toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col font-sans pb-16">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[300] border shadow-2xl px-6 py-3.5 rounded-full flex items-center gap-2.5 max-w-[90vw] animate-in slide-in-from-bottom-8 ${
            toast.type === "error"
              ? "bg-red-50 text-red-600 border-red-200"
              : "bg-emerald-50 text-emerald-600 border-emerald-200"
          }`}
        >
          <Info size={18} className="shrink-0" />
          <span className="text-sm font-black tracking-wide">{toast.msg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. CINEMATIC VIDEO HERO BANNER (100% UNOBSTRUCTED VIDEO CANVAS) */}
      {/* ========================================================================= */}
      <section className="relative w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        {/* Cinematic Video Container - Open, Wide, No Blocking Cards */}
        <div className="relative w-full h-[260px] sm:h-[340px] md:h-[420px] rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-zinc-950 isolate flex flex-col justify-between p-4 sm:p-7">
          
          {/* Looping Graphic Background Video - 100% Vibrant, Fully Visible Across Entire Screen */}
          <video
            ref={heroVideoRef}
            autoPlay
            loop
            muted
            defaultMuted
            playsInline
            preload="metadata"
            poster="https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1600&q=80"
            onPlay={(e) => {
              e.currentTarget.muted = true;
              e.currentTarget.volume = 0;
            }}
            onLoadedMetadata={(e) => {
              e.currentTarget.muted = true;
              e.currentTarget.volume = 0;
            }}
            className="absolute inset-0 w-full h-full object-cover scale-100 opacity-100 pointer-events-none"
            src={
              platformSettings?.things_to_do_video_url ||
              "https://vjs.zencdn.net/v/oceans.mp4"
            }
          />

          {/* Minimal Bottom Fade (only at bottom 25%) so text is crisp while 75% of video is 100% raw & clear */}
          <div className="absolute inset-x-0 bottom-0 h-32 sm:h-36 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

          {/* Top Bar: Minimalist Back Button */}
          <div className="relative z-10 flex items-center justify-between">
            <button
              onClick={() => {
                startRouteTransition(location.pathname + location.search);
                if (window.history.state && window.history.state.idx > 0) {
                  navigate(-1);
                } else {
                  navigate("/");
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-all cursor-pointer shadow-md active:scale-95"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          </div>

          {/* Bottom Typography: Bold & Clean Directly on Video with Zero Middle Box */}
          <div className="relative z-10 max-w-xl pb-2 sm:pb-3">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              Things to Do
            </h1>
            <p className="text-xs sm:text-sm text-zinc-100 font-medium mt-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Top cafes, hangout spots, and weekend plans across Ahmedabad.
            </p>
          </div>
        </div>

        {/* Floating Discovery Search Dock - Seamlessly bridges the video hero & spot feed */}
        <div className="relative -mt-6 sm:-mt-7 z-20 px-2 sm:px-6 max-w-3xl mx-auto w-full">
          <div className="bg-surface/95 backdrop-blur-xl border border-cardBorder shadow-xl shadow-black/10 rounded-2xl sm:rounded-full p-1.5 sm:p-2 flex items-center gap-2">
            <div className="flex-1 flex items-center gap-3 px-3.5 sm:px-4 py-2 bg-mainBg rounded-xl sm:rounded-full border border-cardBorder/70 focus-within:border-[#5B4EE4] focus-within:ring-2 focus-within:ring-[#5B4EE4]/20 transition-all">
              <Search size={18} className="text-[#5B4EE4] shrink-0" />
              <input
                type="text"
                placeholder="Search cafes, sunset points, sports, areas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm font-semibold text-primaryText placeholder:text-secondaryText outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-secondaryText hover:text-primaryText p-0.5 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Quick Count Badge */}
            <div className="hidden sm:flex items-center px-4 py-1 text-xs font-bold text-secondaryText shrink-0 border-l border-cardBorder">
              <span>{filteredItems.length} spots</span>
            </div>
          </div>
        </div>

        {/* CATEGORY PILLS WITH VIBRANT ICONS */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-5 pb-2">
          {CATEGORY_ITEMS.map((cat) => {
            const IconComp = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer active:scale-95 ${
                  isSelected
                    ? "bg-[#5B4EE4] text-white shadow-md shadow-indigo-500/25 scale-[1.02]"
                    : "bg-surface border border-cardBorder text-secondaryText hover:text-primaryText hover:border-[#5B4EE4]/40 hover:bg-mainBg"
                }`}
              >
                <IconComp size={13} className={isSelected ? "text-white" : "text-[#5B4EE4]"} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Results Subheader */}
        <div className="flex items-center justify-between px-1 pt-2 pb-1 text-xs font-bold text-secondaryText">
          <span>
            {selectedCategory === "All" ? "All Places" : selectedCategory} ({filteredItems.length})
          </span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-[#5B4EE4] hover:underline cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. ITEMS FEED / COMPACT CARDS GRID (Sized like Offers & Institutes) */}
      {/* ========================================================================= */}
      <section className="w-full max-w-[1440px] mx-auto px-4 lg:px-8 pt-2">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <PropertyCardSkeleton key={i} viewType="grid" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-surface rounded-2xl border border-cardBorder p-12 text-center flex flex-col items-center justify-center my-6">
            <div className="p-4 rounded-full bg-indigo-500/10 text-[#5B4EE4] mb-3">
              <Compass size={36} />
            </div>
            <h3 className="text-lg font-black text-primaryText">No spots found</h3>
            <p className="text-xs text-secondaryText mt-1 max-w-md">
              {searchQuery
                ? `No spots match "${searchQuery}". Try selecting another category or clear your search.`
                : "No spots are currently published in this category. Check back soon!"}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-4 px-4 py-2 bg-mainBg border border-cardBorder rounded-xl text-xs font-bold text-primaryText hover:border-[#5B4EE4] cursor-pointer"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
            {filteredItems.map((item) => {
              const mediaList = Array.isArray(item.media_urls)
                ? item.media_urls
                : item.image_url
                ? [item.image_url]
                : [];
              const coverImg =
                mediaList.length > 0 ? getImageUrl(mediaList[0]) : null;

              return (
                <div
                  key={item.id}
                  onClick={() => openDetail(item)}
                  className="bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-[#5B4EE4]/50 hover:-translate-y-1 transition-all duration-300 cursor-pointer relative"
                >
                  {/* Photo Container */}
                  <div className="relative w-full h-36 sm:h-40 bg-zinc-900 overflow-hidden shrink-0">
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                        <ImageOff size={22} />
                        <span className="text-[9px] font-bold mt-1">No Image</span>
                      </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none"></div>

                    {/* Category Tag - Top Left */}
                    <div className="absolute top-2.5 left-2.5 bg-[#5B4EE4]/90 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-black uppercase text-white shadow-sm border border-white/20 max-w-[calc(100%-48px)] truncate z-10">
                      {item.category || "Spot"}
                    </div>

                    {/* Favorite Button - Top Right */}
                    <button
                      onClick={(e) => handleFavoriteClick(e, item.id)}
                      className="absolute top-2.5 right-2.5 bg-black/50 backdrop-blur-md hover:bg-black/75 p-1.5 rounded-full transition-all border border-white/30 shadow-md group/btn hover:scale-110 active:scale-95 cursor-pointer z-10"
                      title="Save to favorites"
                    >
                      <Heart
                        size={13}
                        className={`transition-transform duration-300 ease-out ${
                          animatingHeart === item.id ? "scale-[1.7]" : "scale-100"
                        } ${
                          savedFavorites.has(item.id)
                            ? "text-pink-500 fill-pink-500"
                            : "text-white"
                        }`}
                      />
                    </button>

                    {/* Multi-photo indicator if any */}
                    {mediaList.length > 1 && (
                      <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[8px] font-bold text-white flex items-center gap-0.5 z-10">
                        <Camera size={9} /> {mediaList.length}
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-3 sm:p-3.5 flex flex-col flex-grow">
                    <div className="flex justify-between items-start gap-1.5 mb-1">
                      <h3 className="text-xs sm:text-sm font-black text-primaryText line-clamp-1 group-hover:text-[#5B4EE4] transition-colors leading-tight flex-1">
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded text-[10px] font-black shrink-0">
                        <Star size={9} className="fill-amber-500 text-amber-500" />
                        <span>
                          {Number(item.rating_overall) > 0
                            ? Number(item.rating_overall).toFixed(1)
                            : "New"}
                        </span>
                      </div>
                    </div>

                    <p className="text-[10px] sm:text-[11px] font-bold text-secondaryText flex items-center gap-1 truncate mb-1.5">
                      <MapPin size={11} className="text-rose-500 shrink-0" />
                      <span className="truncate">{item.location_name || "Ahmedabad"}</span>
                    </p>

                    <p className="text-[10px] text-tertiaryText line-clamp-2 leading-relaxed mb-3">
                      {item.description || "Click to see spot details and reviews."}
                    </p>

                    {/* Bottom Row */}
                    <div className="mt-auto pt-2 border-t border-cardBorder flex items-center justify-between gap-1">
                      {item.google_maps_url ? (
                        <a
                          href={item.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline truncate"
                        >
                          <MapPin size={10} className="shrink-0" />
                          <span className="truncate">Google Maps</span>
                          <ExternalLink size={8} className="shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[10px] text-tertiaryText font-bold truncate">
                          Ahmedabad
                        </span>
                      )}

                      <span className="text-[10px] sm:text-[11px] font-black text-[#5B4EE4] flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                        Explore →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* DETAIL MODAL / DRAWER */}
      {/* ========================================================================= */}
      {selectedItem && (
        <div
          id="things-to-do-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDetail();
          }}
          className="fixed inset-0 z-[999] overflow-y-auto overscroll-contain bg-black/85 backdrop-blur-md p-3 sm:p-6 py-6 sm:py-10 flex justify-center items-start animate-in fade-in duration-200"
        >
          {/* Global Floating Close Button (always accessible at viewport top-right) */}
          <button
            onClick={closeDetail}
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[1000] w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center backdrop-blur-md transition-all shadow-2xl hover:scale-105 active:scale-95 cursor-pointer border border-white/20"
            title="Close modal (Esc)"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>

          {/* Modal Content Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-surface border border-cardBorder rounded-3xl shadow-2xl my-auto overflow-hidden animate-in zoom-in-95 duration-200"
          >
            {/* In-Card Close Button */}
            <button
              onClick={closeDetail}
              className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-md cursor-pointer border border-white/20 hover:scale-105 active:scale-95"
              title="Close"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            {/* Photos Carousel */}
            {(() => {
              const mediaList = Array.isArray(selectedItem.media_urls)
                ? selectedItem.media_urls
                : selectedItem.image_url
                ? [selectedItem.image_url]
                : [];
              const currentPhoto =
                mediaList.length > 0
                  ? getImageUrl(mediaList[activePhotoIndex] || mediaList[0])
                  : null;

              return (
                <div className="relative w-full h-64 sm:h-80 md:h-96 bg-zinc-950 overflow-hidden">
                  {currentPhoto ? (
                    <img
                      src={currentPhoto}
                      alt={selectedItem.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                      <ImageOff size={36} />
                      <span className="text-xs font-bold mt-2">No photo available</span>
                    </div>
                  )}

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none"></div>

                  {/* Carousel Left / Right Buttons */}
                  {mediaList.length > 1 && (
                    <>
                      <button
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === 0 ? mediaList.length - 1 : prev - 1
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-all"
                      >
                        <ChevronLeft size={22} />
                      </button>
                      <button
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === mediaList.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-all"
                      >
                        <ChevronRight size={22} />
                      </button>

                      {/* Photo indicator bullets */}
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-md">
                        {mediaList.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActivePhotoIndex(idx)}
                            className={`w-2 h-2 rounded-full transition-all ${
                              activePhotoIndex === idx
                                ? "bg-white w-5"
                                : "bg-white/50 hover:bg-white/80"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Category Badge on Modal Top Left */}
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black uppercase text-white border border-white/20">
                    {selectedItem.category || "Spot"}
                  </div>
                </div>
              );
            })()}

            {/* Modal Body */}
            <div className="p-5 sm:p-7 flex flex-col gap-6">
              {/* Title & Actions Row */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-primaryText leading-tight">
                    {selectedItem.title}
                  </h2>
                  {selectedItem.location_name && (
                    <p className="text-xs sm:text-sm font-bold text-secondaryText mt-1 flex items-center gap-1.5">
                      <MapPin size={15} className="text-rose-500 shrink-0" />
                      <span>{selectedItem.location_name}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start shrink-0">
                  <button
                    onClick={(e) => handleFavoriteClick(e, selectedItem.id)}
                    className="p-2.5 rounded-xl border border-cardBorder text-secondaryText hover:text-pink-500 hover:bg-mainBg transition-colors cursor-pointer"
                    title="Save spot to favorites"
                  >
                    <Heart
                      size={16}
                      className={`transition-transform duration-300 ${
                        animatingHeart === selectedItem.id ? "scale-[1.6]" : "scale-100"
                      } ${
                        savedFavorites.has(selectedItem.id)
                          ? "text-pink-500 fill-pink-500"
                          : ""
                      }`}
                    />
                  </button>

                  <button
                    onClick={() => handleShare(selectedItem)}
                    className="p-2.5 rounded-xl border border-cardBorder text-secondaryText hover:text-primaryText hover:bg-mainBg transition-colors"
                    title="Share spot"
                  >
                    <Share2 size={16} />
                  </button>

                  {/* Overall Rating Display */}
                  <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-xl text-amber-600 dark:text-amber-400 font-black text-sm">
                    <Star size={16} className="fill-amber-500 text-amber-500" />
                    <span>
                      {Number(selectedItem.rating_overall) > 0
                        ? Number(selectedItem.rating_overall).toFixed(1)
                        : "New"}
                    </span>
                    <span className="text-xs text-secondaryText font-medium">
                      ({selectedItem.total_reviews || reviews.length})
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="bg-mainBg p-4 sm:p-5 rounded-2xl border border-cardBorder">
                <h4 className="text-xs font-black uppercase tracking-wider text-secondaryText mb-2">
                  About This Spot
                </h4>
                <p className="text-sm text-primaryText leading-relaxed whitespace-pre-line">
                  {selectedItem.description || "No description provided."}
                </p>
              </div>

              {/* Google Maps Location Button */}
              {selectedItem.google_maps_url && (
                <a
                  href={selectedItem.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20 active:scale-98 transition-all"
                >
                  <MapPin size={18} />
                  <span>Navigate with Google Maps</span>
                  <ExternalLink size={15} />
                </a>
              )}

              {/* REVIEWS SECTION */}
              <div className="border-t border-cardBorder pt-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-primaryText flex items-center gap-2">
                      Reviews & Ratings
                      <span className="text-xs font-bold text-secondaryText">
                        ({reviews.length})
                      </span>
                    </h3>
                    <p className="text-xs text-secondaryText">
                      Honest feedback from students and bachelors who visited.
                    </p>
                  </div>

                  <button
                    onClick={handleOpenReviewForm}
                    className="px-4 py-2 bg-[#5B4EE4] hover:bg-[#4b40ce] text-white rounded-xl text-xs font-black shadow-md shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    {existingUserReview ? "Edit Your Review" : "Write a Review"}
                  </button>
                </div>

                {/* Inline Review Form */}
                {isReviewFormOpen && (
                  <form
                    onSubmit={handleSubmitReview}
                    className="bg-mainBg p-4 sm:p-5 rounded-2xl border border-indigo-500/30 shadow-sm flex flex-col gap-3 animate-in fade-in"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-primaryText uppercase tracking-wider">
                        {existingUserReview ? "Update Review" : "Your Rating"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsReviewFormOpen(false)}
                        className="text-tertiaryText hover:text-primaryText"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Star Rating Picker */}
                    <div className="flex items-center gap-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setReviewHoverRating(star)}
                          onMouseLeave={() => setReviewHoverRating(0)}
                          onClick={() => setReviewRating(star)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            size={24}
                            className={
                              (reviewHoverRating || reviewRating) >= star
                                ? "fill-amber-500 text-amber-500"
                                : "text-zinc-300 dark:text-zinc-700"
                            }
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-2">
                        {reviewRating} out of 5 stars
                      </span>
                    </div>

                    <textarea
                      rows={3}
                      required
                      placeholder="Share your experience (vibe, crowd, best timings, bachelor friendly?)..."
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-surface border border-cardBorder rounded-xl text-sm font-medium text-primaryText outline-none focus:border-[#5B4EE4] resize-none"
                    />

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsReviewFormOpen(false)}
                        className="px-3.5 py-1.5 text-xs font-bold text-secondaryText hover:text-primaryText"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-5 py-2 bg-[#5B4EE4] text-white rounded-xl text-xs font-black shadow-md disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-all"
                      >
                        {submittingReview ? (
                          <>
                            <Loader2 size={13} className="animate-spin" /> Submitting...
                          </>
                        ) : (
                          <>
                            <Send size={13} /> {existingUserReview ? "Update Review" : "Post Review"}
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {/* Reviews List */}
                {loadingReviews ? (
                  <div className="py-8 flex justify-center">
                    <Loader2 className="animate-spin text-[#5B4EE4]" size={24} />
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-8 bg-mainBg/50 rounded-2xl border border-dashed border-cardBorder p-4">
                    <Star size={24} className="mx-auto text-amber-500/50 mb-1" />
                    <p className="text-xs font-bold text-secondaryText">
                      No reviews yet. Be the first bachelor to review this spot!
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {reviews.map((rev) => {
                      const isOwnReview = currentUser && rev.user_id === currentUser.id;

                      return (
                        <div
                          key={rev.id}
                          className="bg-mainBg p-4 rounded-2xl border border-cardBorder flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#5B4EE4] to-indigo-500 text-white font-black text-xs flex items-center justify-center uppercase shrink-0">
                                {rev.user_name?.charAt(0) || "U"}
                              </div>
                              <div>
                                <span className="text-xs font-black text-primaryText block leading-tight">
                                  {rev.user_name}
                                </span>
                                <span className="text-[10px] text-tertiaryText">
                                  {new Date(rev.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center text-amber-500">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    size={12}
                                    className={
                                      i < rev.rating
                                        ? "fill-amber-500 text-amber-500"
                                        : "text-zinc-300 dark:text-zinc-700"
                                    }
                                  />
                                ))}
                              </div>

                              {isOwnReview && (
                                <button
                                  onClick={() => handleDeleteReview(rev.id)}
                                  className="text-tertiaryText hover:text-red-500 p-1"
                                  title="Delete your review"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-primaryText font-medium leading-relaxed pl-10">
                            {rev.review_text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

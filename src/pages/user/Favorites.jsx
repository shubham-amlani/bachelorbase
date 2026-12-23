import React, { useState, useEffect, useLayoutEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
  lockScrollForPath,
} from "../../lib/scrollRestorationEngine";
import { PropertyCardSkeleton } from "../../components/global/Skeletons";
import {
  Heart,
  MapPin,
  Star,
  Building2,
  Utensils,
  ShieldCheck,
  Info,
  ArrowLeft,
  Search,
  Home,
  Users,
  Ticket,
  Store,
  Scissors,
  BookOpen,
  GraduationCap,
  Map as MapIcon,
  Calendar,
  Compass,
  Sparkles,
  Tag,
  ImageOff,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// --- UI HELPERS ---
const formatCurrency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val);

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("/seed-media/")) return url;
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
};

const formatDate = (dateString) => {
  if (!dateString) return "Dates TBD";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
};

const renderGender = (pref) => {
  if (pref === "male_only")
    return (
      <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide">
        Boys
      </span>
    );
  if (pref === "female_only")
    return (
      <span className="bg-pink-50 text-pink-600 border border-pink-200 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide">
        Girls
      </span>
    );
  return (
    <span className="bg-purple-50 text-purple-600 border border-purple-200 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide">
      Unisex
    </span>
  );
};

const renderOccupant = (type) => {
  if (type === "students") return "Students";
  if (type === "working_professionals") return "Professionals";
  return "Students • Professionals";
};

const renderSchemaBadge = (badge) => {
  if (badge === "black")
    return (
      <div className="absolute top-2 right-2 bg-black/90 backdrop-blur-md text-white border border-white/20 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest shadow-md flex items-center gap-1">
        <Star size={10} className="text-yellow-500 fill-yellow-500" /> Premium
      </div>
    );
  if (badge === "green")
    return (
      <div className="absolute top-2 right-2 bg-emerald-500/90 backdrop-blur-md text-white border border-white/20 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest shadow-md flex items-center gap-1">
        <MapPin size={10} /> Prime Loc
      </div>
    );
  if (badge === "blue")
    return (
      <div className="absolute top-2 right-2 bg-blue-500/90 backdrop-blur-md text-white border border-white/20 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest shadow-md flex items-center gap-1">
        <ShieldCheck size={10} /> Value Pick
      </div>
    );
  return null;
};

export default function Favorites() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState({
    accommodations: [],
    tiffins: [],
    fun: [],
    offers: [],
    institutes: [],
    things: [],
  });

  // Tabs: 'pg', 'flats', 'tiffins', 'fun', 'offers', 'institutes', 'things'
  const [activeTab, setActiveTab] = useState("pg");

  const [toast, setToast] = useState(null);
  const [animatingId, setAnimatingId] = useState(null);

  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type, action });
      setTimeout(() => setToast(null), action ? 5000 : 3000);
    }
  };

  useEffect(() => {
    const currentPath = location.pathname + location.search;
    const savedY = getSavedScroll(currentPath);
    if (typeof savedY === "number" && savedY > 0) {
      restoreScrollForRoute(currentPath, savedY);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    fetchFavorites();
  }, [location.pathname, location.search]);

  useLayoutEffect(() => {
    const currentPath = location.pathname + location.search;
    const savedY = getSavedScroll(currentPath);
    if (typeof savedY === "number" && savedY > 0) {
      restoreScrollForRoute(currentPath, savedY);
    }
  }, [location.pathname, location.search]);

  const handleGoBack = () => {
    startRouteTransition(location.pathname + location.search);
    navigate(-1);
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

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        sessionStorage.setItem("returnTo", "/favorites");
        navigate("/login", { replace: true });
        return;
      }

      let data = null;
      const { data: fullData, error: fullError } = await supabase
        .from("saved_favorites")
        .select(
          `
          id,
          listing_id,
          tiffin_id,
          event_trip_id,
          institute_id,
          offer_id,
          thing_id,
          pg_flat_listings (*, listing_media (url, is_primary)),
          tiffin_services (*, tiffin_media (url, is_primary)),
          events_and_trips (*),
          institutes_directory (*, institute_reviews (rating_overall, status)),
          local_offers (*),
          things_to_do (*)
        `
        )
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (!fullError) {
        data = fullData;
      } else {
        // Fallback if new columns haven't been migrated yet
        const { data: legacyData, error: legacyError } = await supabase
          .from("saved_favorites")
          .select(
            `
            id,
            listing_id,
            tiffin_id,
            pg_flat_listings (*, listing_media (url, is_primary)),
            tiffin_services (*, tiffin_media (url, is_primary))
          `
          )
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (legacyError) throw legacyError;
        data = legacyData;
      }

      const acc = [];
      const tif = [];
      const funList = [];
      const offerList = [];
      const instList = [];
      const thingsList = [];

      (data || []).forEach((fav) => {
        if (fav.pg_flat_listings) {
          acc.push({ favId: fav.id, ...fav.pg_flat_listings });
        } else if (fav.tiffin_services) {
          tif.push({ favId: fav.id, ...fav.tiffin_services });
        } else if (fav.events_and_trips) {
          funList.push({ favId: fav.id, ...fav.events_and_trips });
        } else if (fav.local_offers) {
          offerList.push({ favId: fav.id, ...fav.local_offers });
        } else if (fav.institutes_directory) {
          instList.push({ favId: fav.id, ...fav.institutes_directory });
        } else if (fav.things_to_do) {
          thingsList.push({ favId: fav.id, ...fav.things_to_do });
        }
      });

      setFavorites({
        accommodations: acc,
        tiffins: tif,
        fun: funList,
        offers: offerList,
        institutes: instList,
        things: thingsList,
      });

      // Auto-switch to a populated tab if the default one is empty
      const hasPg = acc.some((a) => a.listing_type === "pg");
      const hasFlats = acc.some((a) =>
        ["flat", "flatmate_spot"].includes(a.listing_type)
      );
      if (!hasPg) {
        if (hasFlats) setActiveTab("flats");
        else if (tif.length > 0) setActiveTab("tiffins");
        else if (funList.length > 0) setActiveTab("fun");
        else if (offerList.length > 0) setActiveTab("offers");
        else if (instList.length > 0) setActiveTab("institutes");
        else if (thingsList.length > 0) setActiveTab("things");
      }
    } catch (error) {
      console.error("Error fetching favorites:", error);
      showToast("Failed to load favorites.", "error");
    } finally {
      setLoading(false);
      const currentPath = location.pathname + location.search;
      const savedY = getSavedScroll(currentPath);
      if (typeof savedY === "number" && savedY > 0) {
        restoreScrollForRoute(currentPath, savedY);
      }
    }
  };

  const handleRemoveFavorite = async (e, item, category) => {
    e.preventDefault();
    e.stopPropagation();

    const favId = item.favId;

    // Trigger animation
    setAnimatingId(favId);

    // Optimistic UI Update
    setTimeout(() => {
      setFavorites((prev) => ({
        ...prev,
        [category]: prev[category].filter((i) => i.favId !== favId),
      }));
      setAnimatingId(null);
    }, 300);

    const { error } = await supabase
      .from("saved_favorites")
      .delete()
      .eq("id", favId);
    if (error) {
      showToast("Failed to remove favorite.", "error");
      fetchFavorites(); // Revert on failure
    } else {
      showToast("Removed from favorites.", "success", {
        label: "Undo",
        onClick: async () => {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          let payload = { user_id: session.user.id, listing_id: item.id };
          if (category === "tiffins") {
            payload = { user_id: session.user.id, tiffin_id: item.id };
          } else if (category === "fun") {
            payload = { user_id: session.user.id, event_trip_id: item.id };
          } else if (category === "offers") {
            payload = { user_id: session.user.id, offer_id: item.id };
          } else if (category === "institutes") {
            payload = { user_id: session.user.id, institute_id: item.id };
          } else if (category === "things") {
            payload = { user_id: session.user.id, thing_id: item.id };
          }

          const { data: newFav, error: insertError } = await supabase
            .from("saved_favorites")
            .insert(payload)
            .select()
            .single();

          if (!insertError && newFav) {
            const restoredItem = { ...item, favId: newFav.id };
            setFavorites((prev) => ({
              ...prev,
              [category]: [restoredItem, ...prev[category]],
            }));
            showToast("Favorite restored!", "success");
            setToast(null);
          } else {
            showToast("Failed to restore.", "error");
          }
        },
      });
    }
  };

  const renderCard = (item, category) => {
    const isRemoving = animatingId === item.favId;

    // 1. OFFERS CARD
    if (category === "offers") {
      const isExpired =
        item.valid_until && new Date(item.valid_until) < new Date();
      const mediaArray = Array.isArray(item.media_urls)
        ? item.media_urls
        : item.media_url
          ? [item.media_url]
          : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const linkUrl = `/offers/view/${item.id}`;

      return (
        <div
          key={item.favId}
          className={`bg-surface rounded-2xl overflow-hidden shadow-sm flex flex-col group relative border border-cardBorder hover:border-rose-500/50 hover:shadow-lg transition-all duration-300 ${
            isRemoving ? "scale-90 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <Link
            to={linkUrl}
            state={{ from: location.pathname + location.search }}
            onClick={() => {
              const currentPath = location.pathname + location.search;
              lockScrollForPath(currentPath);
              startRouteTransition(currentPath);
            }}
            className="w-full h-36 bg-mainBg relative overflow-hidden block shrink-0"
          >
            {coverImage ? (
              <img
                src={coverImage}
                alt={item.offer_headline}
                className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${
                  isExpired ? "grayscale opacity-60" : ""
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText bg-zinc-100 dark:bg-zinc-800">
                <Ticket size={28} className="opacity-50" />
              </div>
            )}
            <div className="absolute top-2.5 right-2.5 z-20">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest backdrop-blur-md shadow-sm border bg-pink-500/90 text-white border-pink-400 flex items-center gap-1">
                <Ticket size={10} /> Offer
              </span>
            </div>
            <button
              onClick={(e) => handleRemoveFavorite(e, item, "offers")}
              className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-black/80 backdrop-blur-md hover:bg-white dark:hover:bg-black p-2 rounded-full transition-all border border-white/30 dark:border-white/20 shadow-md z-20 group/btn active:scale-95 cursor-pointer"
              title="Remove from favorites"
            >
              <Heart
                size={16}
                className="text-pink-500 fill-pink-500 group-hover/btn:scale-110 transition-transform"
              />
            </button>
          </Link>
          <div className="w-full border-t-[2px] border-dashed border-cardBorder relative"></div>
          <div className="p-3.5 flex flex-col flex-grow bg-surface relative z-10">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">
              <Store size={11} /> {item.business_category || "Deal"}
            </div>
            <h3 className="text-sm font-black text-primaryText line-clamp-2 leading-tight group-hover:text-rose-500 transition-colors mb-1">
              {item.offer_headline}
            </h3>
            <p className="text-[11px] font-semibold text-secondaryText line-clamp-1 mb-2">
              {item.business_name}
            </p>
            <div className="mt-auto pt-2.5 border-t border-cardBorder flex items-center justify-between">
              {item.redemption_code ? (
                <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 font-mono text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1">
                  <Scissors size={10} /> {item.redemption_code}
                </div>
              ) : (
                <span className="text-[10px] text-tertiaryText uppercase font-bold">
                  In-Store Deal
                </span>
              )}
              <Link
                to={linkUrl}
                className="bg-surface border border-cardBorder hover:border-rose-500 hover:text-rose-500 text-primaryText font-bold px-3 py-1 rounded-lg transition-colors text-[11px] shadow-xs"
              >
                View Deal
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // 2. INSTITUTES CARD
    if (category === "institutes") {
      const mediaArray = Array.isArray(item.media_urls) ? item.media_urls : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const linkUrl = `/institutes/view/${item.id}`;
      const publishedReviews = (item.institute_reviews || []).filter(
        (r) => r.status === "published" || !r.status
      );
      const avgRating =
        Number(item.rating_overall) > 0
          ? Number(item.rating_overall).toFixed(1)
          : publishedReviews.length > 0
          ? (
              publishedReviews.reduce(
                (sum, r) => sum + Number(r.rating_overall || 0),
                0
              ) / publishedReviews.length
            ).toFixed(1)
          : null;
      const isOfferActive =
        item.has_offer &&
        (!item.offer_valid_until ||
          new Date(item.offer_valid_until) >= new Date());

      return (
        <div
          key={item.favId}
          className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-lg hover:border-indigo-500/50 transition-all duration-300 ${
            isRemoving ? "scale-90 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <Link
            to={linkUrl}
            state={{ from: location.pathname + location.search }}
            onClick={() => {
              const currentPath = location.pathname + location.search;
              lockScrollForPath(currentPath);
              startRouteTransition(currentPath);
            }}
            className="w-full h-36 bg-mainBg relative border-b border-cardBorder overflow-hidden block shrink-0 p-1.5"
          >
            {coverImage ? (
              <img
                src={coverImage}
                alt={item.institute_name}
                className="w-full h-full rounded-xl object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full rounded-xl flex flex-col items-center justify-center text-tertiaryText bg-zinc-100 dark:bg-zinc-800">
                <GraduationCap size={28} className="opacity-50" />
              </div>
            )}
            <div className="absolute bottom-3 left-3 bg-indigo-600/90 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-black uppercase text-white shadow-sm flex items-center gap-1 z-20">
              <BookOpen size={10} className="text-white" /> {item.category}
            </div>
            {isOfferActive && (
              <div className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-md flex items-center gap-1 z-20">
                <Sparkles size={10} /> {item.offer_discount || "Special Offer"}
              </div>
            )}
            <button
              onClick={(e) => handleRemoveFavorite(e, item, "institutes")}
              className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-black/80 backdrop-blur-md hover:bg-white dark:hover:bg-black p-2 rounded-full transition-all border border-white/30 dark:border-white/20 shadow-md z-20 group/btn active:scale-95 cursor-pointer"
              title="Remove from favorites"
            >
              <Heart
                size={16}
                className="text-pink-500 fill-pink-500 group-hover/btn:scale-110 transition-transform"
              />
            </button>
          </Link>
          <div className="p-3.5 flex flex-col flex-grow gap-2">
            <div className="flex justify-between items-start gap-2">
              <h3 className="text-sm font-black text-primaryText line-clamp-2 group-hover:text-indigo-500 transition-colors leading-tight flex-1">
                {item.institute_name}
              </h3>
              <div className="flex items-center gap-1 bg-amber-50 border border-amber-100 dark:bg-amber-500/10 dark:border-amber-500/20 px-1.5 py-0.5 rounded text-[9px] text-amber-600 dark:text-amber-400 font-black shrink-0 shadow-xs">
                <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
                {avgRating ? avgRating : "New"}
              </div>
            </div>
            {isOfferActive && (
              <div className="flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md truncate">
                <Tag size={10} className="shrink-0" />
                <span className="truncate">
                  {item.offer_title || item.offer_discount}
                </span>
              </div>
            )}
            <div className="mt-auto pt-2.5 border-t border-cardBorder flex items-center justify-between">
              <span className="text-[11px] font-bold text-secondaryText flex items-center gap-1 truncate">
                <MapPin size={12} className="text-rose-500 shrink-0" />{" "}
                {item.city || "Ahmedabad"}
              </span>
              <Link
                to={linkUrl}
                className="bg-surface border border-cardBorder hover:border-indigo-500 hover:text-indigo-500 text-primaryText font-bold px-3 py-1 rounded-lg transition-colors text-[11px] shadow-xs"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // 3. FUN (EVENTS & TRIPS) CARD
    if (category === "fun") {
      const isTrip = item.listing_class === "trip";
      const mediaArray = Array.isArray(item.media_urls) ? item.media_urls : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const linkUrl = `/events/view/${item.id}`;

      return (
        <div
          key={item.favId}
          className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-lg hover:border-[#5B4EE4]/50 transition-all duration-300 ${
            isRemoving ? "scale-90 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <Link
            to={linkUrl}
            state={{ from: location.pathname + location.search }}
            onClick={() => {
              const currentPath = location.pathname + location.search;
              lockScrollForPath(currentPath);
              startRouteTransition(currentPath);
            }}
            className="w-full h-36 bg-mainBg relative border-b border-cardBorder overflow-hidden block shrink-0"
          >
            {coverImage ? (
              <img
                src={coverImage}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText">
                <ImageOff size={28} opacity={0.5} />
              </div>
            )}
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-black uppercase text-white shadow-sm border border-white/20 flex items-center gap-1 z-20">
              {isTrip ? (
                <MapIcon size={10} className="text-white" />
              ) : (
                <Ticket size={10} className="text-white" />
              )}{" "}
              {item.category}
            </div>
            <button
              onClick={(e) => handleRemoveFavorite(e, item, "fun")}
              className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-black/80 backdrop-blur-md hover:bg-white dark:hover:bg-black p-2 rounded-full transition-all border border-white/30 dark:border-white/20 shadow-md z-20 group/btn active:scale-95 cursor-pointer"
              title="Remove from favorites"
            >
              <Heart
                size={16}
                className="text-pink-500 fill-pink-500 group-hover/btn:scale-110 transition-transform"
              />
            </button>
          </Link>
          <div className="p-3.5 flex flex-col flex-grow gap-2">
            <h3 className="text-sm font-black text-primaryText line-clamp-2 group-hover:text-[#5B4EE4] transition-colors leading-tight">
              {item.title}
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-secondaryText">
              <span className="flex items-center gap-1 truncate">
                <Calendar size={12} className="text-sky-500 shrink-0" />{" "}
                {formatDate(item.start_date || item.event_date)}
              </span>
              {item.location_city && (
                <span className="flex items-center gap-1 truncate">
                  • <MapPin size={11} className="text-rose-500 shrink-0" />{" "}
                  {item.location_city}
                </span>
              )}
            </div>
            <div className="mt-auto pt-2.5 border-t border-cardBorder flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-tertiaryText uppercase tracking-widest">
                  {isTrip ? "Per Person" : "Tickets"}
                </span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                  {item.price_min > 0 ? formatCurrency(item.price_min) : "Free"}
                </span>
              </div>
              <Link
                to={linkUrl}
                className="bg-surface border border-cardBorder hover:border-[#5B4EE4] hover:text-[#5B4EE4] text-primaryText font-bold px-3 py-1.5 rounded-lg transition-colors text-[11px] shadow-xs"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // 4. THINGS TO DO CARD
    if (category === "things") {
      const mediaList = Array.isArray(item.media_urls)
        ? item.media_urls
        : item.image_url
          ? [item.image_url]
          : [];
      const coverImg = mediaList.length > 0 ? getImageUrl(mediaList[0]) : null;
      const linkUrl = `/things-to-do?id=${item.id}`;

      return (
        <div
          key={item.favId}
          className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-lg hover:border-[#5B4EE4]/50 transition-all duration-300 ${
            isRemoving ? "scale-90 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <Link
            to={linkUrl}
            className="w-full h-36 bg-zinc-900 relative overflow-hidden block shrink-0"
          >
            {coverImg ? (
              <img
                src={coverImg}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                <ImageOff size={24} />
              </div>
            )}
            <div className="absolute bottom-2 left-2 bg-[#5B4EE4]/90 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-black uppercase text-white shadow-sm border border-white/20">
              {item.category || "Spot"}
            </div>
            <button
              onClick={(e) => handleRemoveFavorite(e, item, "things")}
              className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-black/80 backdrop-blur-md hover:bg-white dark:hover:bg-black p-2 rounded-full transition-all border border-white/30 dark:border-white/20 shadow-md z-20 group/btn active:scale-95 cursor-pointer"
              title="Remove from favorites"
            >
              <Heart
                size={16}
                className="text-pink-500 fill-pink-500 group-hover/btn:scale-110 transition-transform"
              />
            </button>
          </Link>
          <div className="p-3.5 flex flex-col flex-grow gap-2">
            <div className="flex justify-between items-start gap-2">
              <h3 className="text-sm font-black text-primaryText line-clamp-1 group-hover:text-[#5B4EE4] transition-colors">
                {item.title}
              </h3>
              <div className="flex items-center gap-1 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded text-[9px] text-amber-600 font-black shrink-0">
                <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
                {Number(item.rating_overall) > 0
                  ? Number(item.rating_overall).toFixed(1)
                  : "New"}
              </div>
            </div>
            {item.location_name && (
              <p className="text-[11px] font-medium text-secondaryText flex items-center gap-1 truncate">
                <MapPin size={11} className="text-rose-500 shrink-0" />{" "}
                {item.location_name}
              </p>
            )}
            <div className="mt-auto pt-2.5 border-t border-cardBorder flex items-center justify-end">
              <Link
                to={linkUrl}
                className="bg-surface border border-cardBorder hover:border-[#5B4EE4] hover:text-[#5B4EE4] text-primaryText font-bold px-3 py-1 rounded-lg transition-colors text-[11px] shadow-xs"
              >
                Explore Spot
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // 5. DEFAULT: ACCOMMODATION (PG / FLAT) OR TIFFIN
    const isTiffin = category === "tiffins";
    const media = isTiffin ? item.tiffin_media : item.listing_media;
    const primaryMedia = media?.find((m) => m.is_primary) || media?.[0];
    const coverImg = primaryMedia?.url
      ? primaryMedia.url.startsWith("/seed-media/")
        ? primaryMedia.url
        : primaryMedia.url.startsWith("http")
        ? primaryMedia.url
        : `${API_BASE}${primaryMedia.url}`
      : "/seed-media/pgs/pg1.webp";

    const title = isTiffin ? item.provider_name : item.title;
    const linkUrl = isTiffin
      ? `/tiffins/view/${item.id}`
      : `/accommodations/view/${item.id}`;

    return (
      <div
        key={item.favId}
        className={`bg-surface rounded-xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-lg transition-all duration-300 ${
          isRemoving ? "scale-90 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <Link
          to={linkUrl}
          state={{ from: location.pathname + location.search }}
          onClick={() => {
            const currentPath = location.pathname + location.search;
            lockScrollForPath(currentPath);
            startRouteTransition(currentPath);
          }}
          className="relative h-40 w-full bg-mainBg overflow-hidden block"
        >
          <img
            src={coverImg}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

          {item.badge && renderSchemaBadge(item.badge)}

          {/* Remove Button */}
          <button
            onClick={(e) => handleRemoveFavorite(e, item, category)}
            className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-black/80 backdrop-blur-md hover:bg-white dark:hover:bg-black p-2.5 rounded-full transition-all border border-white/30 dark:border-white/20 shadow-md z-20 group/btn active:scale-95 cursor-pointer"
            title="Remove from favorites"
          >
            <Heart
              size={18}
              className="text-pink-500 fill-pink-500 group-hover/btn:scale-110 transition-transform"
            />
          </button>
        </Link>

        <div className="p-3.5 flex flex-col flex-grow gap-2.5">
          <div className="flex justify-between items-start gap-2">
            <h3 className="font-black text-sm text-primaryText leading-tight line-clamp-1">
              {title}
            </h3>
            <div className="flex items-center gap-1 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded text-[9px] text-amber-600 font-black shrink-0 shadow-sm">
              <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
              {Number(item.rating_overall) > 0 ? item.rating_overall : "New"}
            </div>
          </div>

          <p className="text-[11px] font-medium text-secondaryText flex items-center gap-1.5">
            <MapPin size={11} className="shrink-0 text-tertiaryText" />{" "}
            {item.locality}, {item.city}
          </p>

          {!isTiffin && (
            <div className="flex flex-col gap-1.5 mt-1">
              <div className="flex items-center gap-2">
                {renderGender(item.gender_preference)}
                <span className="bg-mainBg border border-cardBorder text-tertiaryText px-2 py-0.5 rounded text-[10px] font-bold tracking-wide">
                  {renderOccupant(item.occupant_type)}
                </span>
              </div>

              {/* FLATMATE OCCUPANT INDICATOR */}
              {item.listing_type === "flatmate_spot" && (
                <div className="flex items-center gap-1 bg-sky-50 text-sky-600 border border-sky-100 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider w-fit">
                  <Users size={10} /> {item.current_occupants_count} Living Here
                </div>
              )}
            </div>
          )}

          {isTiffin && (
            <div className="flex flex-col gap-1.5 mt-1">
              <div className="flex flex-wrap gap-1.5">
                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-bold capitalize">
                  {(item.food_type || "pure_veg").replace(/_/g, " ")}
                </span>
                {item.jain_available && (
                  <span className="bg-mainBg border border-cardBorder text-tertiaryText px-2 py-0.5 rounded text-[10px] font-bold">
                    Jain Available
                  </span>
                )}
              </div>
              {Array.isArray(item.detailed_meal_plans) &&
                item.detailed_meal_plans.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {item.detailed_meal_plans.slice(0, 2).map((p, pIdx) => (
                      <span
                        key={p.id || pIdx}
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#5B4EE4]/5 text-[#5B4EE4] border border-[#5B4EE4]/20"
                      >
                        {p.plan_name || p.meal_type}
                        {p.price_per_meal
                          ? ` · ₹${p.price_per_meal}`
                          : p.price_monthly
                            ? ` · ₹${p.price_monthly}/m`
                            : ""}
                      </span>
                    ))}
                  </div>
                )}
            </div>
          )}

          <div className="mt-auto pt-3 border-t border-cardBorder flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-tertiaryText uppercase tracking-widest">
                Starts From
              </span>
              <div className="text-sm font-black text-primaryText leading-none mt-0.5">
                {formatCurrency(
                  isTiffin ? item.price_per_meal_min : item.price_monthly_min
                )}
                <span className="text-[9px] font-bold text-secondaryText ml-0.5">
                  /{isTiffin ? "meal" : "mo"}
                </span>
              </div>
            </div>
            <Link
              to={linkUrl}
              className="bg-surface border border-cardBorder hover:border-[#5B4EE4] hover:text-[#5B4EE4] text-primaryText font-bold px-3 py-1.5 rounded-lg transition-colors text-[11px] shadow-sm"
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    );
  };

  // Derived filtered items based on the active tab
  const activeItems =
    activeTab === "tiffins"
      ? favorites.tiffins
      : activeTab === "fun"
      ? favorites.fun
      : activeTab === "offers"
      ? favorites.offers
      : activeTab === "institutes"
      ? favorites.institutes
      : activeTab === "things"
      ? favorites.things
      : activeTab === "pg"
      ? favorites.accommodations.filter((a) => a.listing_type === "pg")
      : favorites.accommodations.filter((a) =>
          ["flat", "flatmate_spot"].includes(a.listing_type)
        );

  const countPg = favorites.accommodations.filter(
    (a) => a.listing_type === "pg"
  ).length;
  const countFlats = favorites.accommodations.filter((a) =>
    ["flat", "flatmate_spot"].includes(a.listing_type)
  ).length;
  const countTiffins = favorites.tiffins.length;
  const countFun = favorites.fun.length;
  const countOffers = favorites.offers.length;
  const countInstitutes = favorites.institutes.length;
  const countThings = favorites.things.length;

  const getCategoryKeyForTab = (tab) => {
    if (tab === "tiffins") return "tiffins";
    if (tab === "fun") return "fun";
    if (tab === "offers") return "offers";
    if (tab === "institutes") return "institutes";
    if (tab === "things") return "things";
    return "accommodations";
  };

  const getEmptyMeta = (tab) => {
    switch (tab) {
      case "pg":
        return { label: "PGs", url: "/?tab=pg", cta: "Explore PGs" };
      case "flats":
        return {
          label: "Flats or Flatmates",
          url: "/?tab=flat",
          cta: "Explore Flats",
        };
      case "tiffins":
        return {
          label: "Tiffin services",
          url: "/?tab=tiffin",
          cta: "Explore Tiffins",
        };
      case "fun":
        return {
          label: "Events or Trips",
          url: "/?tab=fun",
          cta: "Explore Fun & Trips",
        };
      case "offers":
        return {
          label: "Local Offers",
          url: "/?tab=offers",
          cta: "Explore Offers",
        };
      case "institutes":
        return {
          label: "Institutes",
          url: "/?tab=institutes",
          cta: "Explore Institutes",
        };
      case "things":
        return {
          label: "Things to Do spots",
          url: "/things-to-do",
          cta: "Explore Things to Do",
        };
      default:
        return { label: "items", url: "/", cta: "Explore Directory" };
    }
  };

  const emptyMeta = getEmptyMeta(activeTab);

  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col font-sans animate-in fade-in duration-300 pb-20">
      {/* Toast Notification with Undo Action */}
      {toast && (
        <div
          className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[500] border shadow-2xl px-6 py-3.5 rounded-full flex items-center gap-2.5 max-w-[90vw] whitespace-nowrap overflow-hidden animate-in slide-in-from-bottom-8 zoom-in-95 duration-300 ease-out ${
            toast.type === "error"
              ? "bg-red-50 text-red-600 border-red-200"
              : "bg-emerald-50 border-emerald-200 text-emerald-600"
          }`}
        >
          <Info size={18} className="shrink-0" />
          <span className="text-sm font-black tracking-wide truncate">
            {toast.msg}
          </span>
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              className="ml-2 px-3 py-1 bg-white/20 rounded-md border border-emerald-500/20 text-xs font-black shrink-0 hover:bg-white/40 transition-colors cursor-pointer"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}

      {/* Header Section */}
      <div className="bg-surface border-b border-cardBorder sticky top-0 z-30 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#5B4EE4]/5 rounded-full blur-3xl pointer-events-none transform translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500/5 rounded-full blur-3xl pointer-events-none transform -translate-x-1/2 translate-y-1/2"></div>

        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-5 sm:py-6 relative z-10">
          <div className="flex items-center gap-4 mb-5">
            <button
              onClick={handleGoBack}
              className="flex items-center gap-1.5 px-4 py-2 bg-mainBg border border-cardBorder rounded-full text-sm font-black text-primaryText shadow-sm hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-primaryText tracking-tight flex items-center gap-2">
                <Heart className="text-pink-500 fill-pink-500" size={24} /> My
                Favorites
              </h1>
              <p className="text-[11px] sm:text-xs text-secondaryText font-medium mt-1">
                Shortlisted properties, tiffins, events, offers, and institutes saved to your account.
              </p>
            </div>
          </div>

          {/* All-Modules Tab Navigation */}
          <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar pt-2 px-1">
            {[
              {
                id: "pg",
                icon: <Building2 size={15} />,
                label: "PGs",
                count: countPg,
              },
              {
                id: "flats",
                icon: <Home size={15} />,
                label: "Flats & Flatmates",
                count: countFlats,
              },
              {
                id: "tiffins",
                icon: <Utensils size={15} />,
                label: "Tiffins",
                count: countTiffins,
              },
              {
                id: "fun",
                icon: <Compass size={15} />,
                label: "Fun & Trips",
                count: countFun,
              },
              {
                id: "offers",
                icon: <Ticket size={15} />,
                label: "Offers",
                count: countOffers,
              },
              {
                id: "institutes",
                icon: <GraduationCap size={15} />,
                label: "Institutes",
                count: countInstitutes,
              },
              ...(countThings > 0
                ? [
                    {
                      id: "things",
                      icon: <Sparkles size={15} />,
                      label: "Things to Do",
                      count: countThings,
                    },
                  ]
                : []),
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 px-2 text-xs sm:text-sm font-black uppercase tracking-widest transition-colors relative whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                  activeTab === tab.id
                    ? "text-primaryText"
                    : "text-secondaryText hover:text-primaryText"
                }`}
              >
                {tab.icon} {tab.label}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black transition-colors ${
                    activeTab === tab.id
                      ? "bg-[#5B4EE4] text-white shadow-sm"
                      : "bg-mainBg border border-cardBorder text-tertiaryText"
                  }`}
                >
                  {tab.count}
                </span>
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#5B4EE4] rounded-t-full shadow-[0_0_8px_rgba(91,78,228,0.5)]" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8 w-full flex-grow flex flex-col">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <PropertyCardSkeleton key={i} viewType="grid" />
            ))}
          </div>
        ) : activeItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-grow py-16 text-center animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-surface border border-cardBorder rounded-full flex items-center justify-center mb-5 shadow-sm">
              <Heart size={36} className="text-tertiaryText opacity-50" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-primaryText mb-2">
              No favorites here
            </h2>
            <p className="text-sm font-medium text-secondaryText max-w-xs mb-8 leading-relaxed">
              You haven't saved any {emptyMeta.label}. Browse the directory and
              tap the heart icon to save them here.
            </p>
            <Link
              to={emptyMeta.url}
              className="bg-[#5B4EE4] hover:bg-[#4b40ce] text-white px-6 py-3 rounded-xl font-black transition-all shadow-md hover:shadow-lg flex items-center gap-2 text-sm"
            >
              <Search size={16} /> {emptyMeta.cta}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
            {activeItems.map((item) =>
              renderCard(item, getCategoryKeyForTab(activeTab))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

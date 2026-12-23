import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  useSearchParams,
  useNavigate,
  Link,
  useLocation,
} from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  GoogleMap,
  useJsApiLoader,
  OverlayView,
  Circle,
  Marker,
} from "@react-google-maps/api";
import {
  MapPin,
  Star,
  Building2,
  Users,
  Home as HomeIcon,
  Search,
  Lock,
  ShieldCheck,
  Loader2,
  Crosshair,
  SlidersHorizontal,
  X,
  ChevronDown,
  BadgeCheck,
  Heart,
  Info,
  Truck,
  Leaf,
  Navigation,
  AlertCircle,
  Utensils,
} from "lucide-react";
import PhoneVerificationModal from "../../components/auth/PhoneVerificationModal";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const MAP_LIBRARIES = ["places"];

// --- HAVERSINE DISTANCE CALCULATOR ---
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// --- GORGEOUS HELPERS ---
const formatCurrency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val);

const getImageUrl = (url) =>
  url ? (url.startsWith("http") ? url : `${API_BASE}${url}`) : null;

// Vibrant Gender Badges
const renderGender = (pref) => {
  if (pref === "male_only")
    return (
      <span className="bg-blue-500/10 text-blue-600 border border-blue-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
        Boys Only
      </span>
    );
  if (pref === "female_only")
    return (
      <span className="bg-pink-500/10 text-pink-600 border border-pink-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
        Girls Only
      </span>
    );
  return (
    <span className="bg-purple-500/10 text-purple-600 border border-purple-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
      Unisex
    </span>
  );
};

// Vibrant Occupant Badges
const renderOccupant = (type) => {
  if (type === "students")
    return (
      <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
        Students
      </span>
    );
  if (type === "working_professionals")
    return (
      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
        Professionals
      </span>
    );
  return (
    <span className="bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
      Students & Pros
    </span>
  );
};

// Vertical Schema Badges from Home
const renderVerticalBadges = (badges) => {
  if (!badges || !Array.isArray(badges) || badges.length === 0) return null;
  return (
    <div className="absolute bottom-3 right-3 bg-white/20 dark:bg-black/40 backdrop-blur-md border border-white/40 dark:border-white/10 p-1 rounded-full flex flex-col gap-1.5 z-20 shadow-xl">
      {badges.includes("black") && (
        <div
          className="w-7 h-7 bg-black/90 rounded-full flex items-center justify-center shadow-md"
          title="Premium Property"
        >
          <Star size={14} className="text-yellow-500 fill-yellow-500" />
        </div>
      )}
      {badges.includes("green") && (
        <div
          className="w-7 h-7 bg-emerald-500/95 rounded-full flex items-center justify-center shadow-md"
          title="Prime Location"
        >
          <MapPin size={14} className="text-white" />
        </div>
      )}
      {badges.includes("blue") && (
        <div
          className="w-7 h-7 bg-blue-500/95 rounded-full flex items-center justify-center shadow-md"
          title="Value Pick"
        >
          <ShieldCheck size={14} className="text-white" />
        </div>
      )}
    </div>
  );
};

// Vibrant Tiffin Badges
const renderDietBadge = (dietType) => {
  if (dietType === "pure_veg")
    return (
      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Pure
        Veg
      </span>
    );
  if (dietType === "veg_nonveg_both")
    return (
      <span className="bg-red-500/10 text-red-600 border border-red-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Veg &
        Non-Veg
      </span>
    );
  return null;
};

const renderDeliveryBadge = (available, charges) => {
  if (!available)
    return (
      <span className="bg-zinc-500/10 text-zinc-600 border border-zinc-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
        Pickup Only
      </span>
    );
  if (charges === 0)
    return (
      <span className="bg-sky-500/10 text-sky-600 border border-sky-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-sm">
        <Truck size={10} /> Free Delivery
      </span>
    );
  return (
    <span className="bg-orange-500/10 text-orange-600 border border-orange-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-sm">
      <Truck size={10} /> Delivery Available
    </span>
  );
};

// --- APP TABS CONFIGURATION (RESTRICTED FOR MAP PAGE) ---
const APP_TABS = [
  { id: "pg", icon: <Building2 size={16} />, label: "PGs", color: "blue" },
  {
    id: "flat",
    icon: <HomeIcon size={16} />,
    label: "Flats & Rooms",
    color: "emerald",
  },
  {
    id: "tiffin",
    icon: <Utensils size={16} />,
    label: "Tiffins",
    color: "orange",
  },
];

export default function LocationSearch() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const targetLat = searchParams.get("lat");
  const targetLng = searchParams.get("lng");
  const searchQuery = searchParams.get("q") || "";
  const source = searchParams.get("source");

  const [user, setUser] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);

  const [savedFavorites, setSavedFavorites] = useState(new Set());
  const [animatingHeart, setAnimatingHeart] = useState(null);
  const [toast, setToast] = useState(null);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const [inputValue, setInputValue] = useState(searchQuery || "");
  const [suggestions, setSuggestions] = useState([]);
  const [isLocating, setIsLocating] = useState(false);
  const searchContainerRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [activeTab, setActiveTab] = useState("pg");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    radiusKm: 3,
    maxRent: "",
    minRating: 0,
    gender: "all",
    foodIncluded: "all",
    bhk: "all",
    furnishing: "all",
    diet: "all",
    jainRequired: false,
    delivery: "all",
    flatState: "all", // "all", "empty", "shared"
  });

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: MAP_LIBRARIES,
    version: "weekly",
  });

  const mapCenter = {
    lat: parseFloat(targetLat) || 23.0225,
    lng: parseFloat(targetLng) || 72.5714,
  };

  const showToast = (msg, type = "success", action = null) => {
    setToast({ msg, type, action });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    checkAuthAndFetch();
    fetchUserFavorites();
  }, [targetLat, targetLng, activeTab, filters]);

  const fetchUserFavorites = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;
    const { data } = await supabase
      .from("saved_favorites")
      .select("listing_id, tiffin_id")
      .eq("user_id", session.user.id);
    if (data)
      setSavedFavorites(
        new Set(data.map((item) => item.listing_id || item.tiffin_id))
      );
  };

  const requireVerifiedPhone = async (actionCallback) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      sessionStorage.setItem("returnTo", location.pathname + location.search);
      showToast("Please login to save favorites", "error");
      setTimeout(() => navigate("/login"), 1500);
      return;
    }
    const { data: profile } = await supabase
      .from("users")
      .select("is_phone_verified")
      .eq("id", session.user.id)
      .single();
    if (!profile?.is_phone_verified && !session.user.phone) {
      setPendingAction(() => actionCallback);
      setIsPhoneModalOpen(true);
      return;
    }
    actionCallback(session.user.id);
  };

  const handleFavoriteClick = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    requireVerifiedPhone(async (userId) => {
      const isFav = savedFavorites.has(id);
      setAnimatingHeart(id);
      setTimeout(() => setAnimatingHeart(null), 300);

      let payloadMatch = {};
      if (activeTab === "tiffin")
        payloadMatch = { user_id: userId, tiffin_id: id };
      else payloadMatch = { user_id: userId, listing_id: id };

      if (isFav) {
        setSavedFavorites((prev) => {
          const n = new Set(prev);
          n.delete(id);
          return n;
        });
        await supabase.from("saved_favorites").delete().match(payloadMatch);
        showToast("Removed from favorites", "success");
      } else {
        setSavedFavorites((prev) => {
          const n = new Set(prev);
          n.add(id);
          return n;
        });
        await supabase.from("saved_favorites").insert(payloadMatch);
        showToast("Added to favorites!", "success", {
          label: "View",
          url: "/favorites",
        });
      }
    });
  };

  const checkAuthAndFetch = async () => {
    if (!targetLat || !targetLng) return;
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    setUser(session?.user || null);

    try {
      let query;
      if (activeTab === "tiffin") {
        query = supabase
          .from("tiffin_services")
          .select("*, tiffin_media(url, is_primary)")
          .eq("status", "active");
        if (filters.maxRent)
          query = query.lte("price_monthly_min", filters.maxRent);
        if (filters.minRating > 0)
          query = query.gte("rating_overall", filters.minRating);
        if (filters.diet !== "all") query = query.eq("food_type", filters.diet);
        if (filters.jainRequired) query = query.eq("jain_available", true);
        if (filters.delivery === "free")
          query = query
            .eq("delivery_available", true)
            .eq("delivery_charges", 0);
        if (filters.delivery === "available")
          query = query.eq("delivery_available", true);
        if (filters.delivery === "pickup")
          query = query.eq("delivery_available", false);
      } else {
        query = supabase
          .from("pg_flat_listings")
          .select(
            "*, listing_media(url, is_primary), listing_amenities(food_included)"
          )
          .eq("status", "active");

        if (activeTab === "flat") {
          if (filters.flatState === "empty")
            query = query.eq("listing_type", "flat");
          else if (filters.flatState === "shared")
            query = query.eq("listing_type", "flatmate_spot");
          else query = query.in("listing_type", ["flat", "flatmate_spot"]);
        } else {
          query = query.eq("listing_type", "pg");
        }

        if (filters.maxRent)
          query = query.lte("price_monthly_min", filters.maxRent);
        if (filters.minRating > 0)
          query = query.gte("rating_overall", filters.minRating);
        if (filters.gender !== "all")
          query = query.eq("gender_preference", filters.gender);
        if (activeTab === "flat") {
          if (filters.bhk !== "all") query = query.eq("bhk_type", filters.bhk);
          if (filters.furnishing !== "all")
            query = query.eq("furnishing_status", filters.furnishing);
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      let processedData = data || [];

      // Filter out PG food inclusions in JS
      if (activeTab === "pg" && filters.foodIncluded !== "all") {
        processedData = processedData.filter((item) => {
          const am = Array.isArray(item.listing_amenities)
            ? item.listing_amenities[0]
            : item.listing_amenities;
          const isIncluded = am?.food_included === true;
          return filters.foodIncluded === "true" ? isIncluded : !isIncluded;
        });
      }

      // Calculate highly-accurate Haversine Distances in JS for ALL fetched listings
      const mapped = processedData
        .map((item) => {
          const dist = calculateDistance(
            parseFloat(targetLat),
            parseFloat(targetLng),
            parseFloat(item.latitude),
            parseFloat(item.longitude)
          );
          return { ...item, dist_meters: dist };
        })
        .sort((a, b) => a.dist_meters - b.dist_meters);

      setListings(mapped);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({
      radiusKm: 3,
      maxRent: "",
      minRating: 0,
      gender: "all",
      foodIncluded: "all",
      bhk: "all",
      furnishing: "all",
      diet: "all",
      jainRequired: false,
      delivery: "all",
      flatState: "all",
    });
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputValue(val);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (!val) {
      setSuggestions([]);
      return;
    }
    typingTimeoutRef.current = setTimeout(async () => {
      if (window.google?.maps?.places?.AutocompleteSuggestion) {
        try {
          const res =
            await window.google.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions(
              { input: val, includedRegionCodes: ["in"] }
            );
          if (res?.suggestions) setSuggestions(res.suggestions);
          else setSuggestions([]);
        } catch (error) {}
      }
    }, 300);
  };

  const handleSelect = async (suggestion) => {
    const txt = suggestion.placePrediction.text.text;
    setInputValue(txt);
    setSuggestions([]);
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({ fields: ["location"] });
      navigate(
        `/location-search?lat=${place.location.lat()}&lng=${place.location.lng()}&q=${encodeURIComponent(
          txt
        )}&source=search`
      );
    } catch (error) {}
  };

  const handleSearchSubmit = () => {
    if (inputValue.trim() !== "")
      navigate(`/location-search?q=${encodeURIComponent(inputValue)}`);
  };

  const handleUseCurrentLocation = () => {
    if ("geolocation" in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setIsLocating(false);
          setInputValue("");
          navigate(
            `/location-search?lat=${position.coords.latitude}&lng=${position.coords.longitude}&source=gps`
          );
        },
        () => {
          setIsLocating(false);
          alert("Please allow location access to use this feature.");
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } else alert("Geolocation is not supported.");
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      )
        setSuggestions([]);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isFilterOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFilterOpen]);

  const renderPanelText = () => {
    if (!targetLat || !targetLng) {
      return (
        <div className="flex flex-col gap-2 w-full">
          <h1 className="text-lg md:text-xl font-black text-primaryText leading-snug">
            Please <span className="text-[#5B4EE4]">search a location</span>
          </h1>
          <p className="text-xs font-bold text-secondaryText leading-relaxed">
            Or allow current location access to explore verified properties
            nearby.
          </p>
        </div>
      );
    }
    if (source === "gps") {
      return (
        <div className="flex flex-col gap-1 w-full">
          <h1 className="text-lg md:text-xl font-black text-primaryText leading-snug">
            Showing <span className="text-[#5B4EE4]">{listings.length}</span>{" "}
            results
          </h1>
          <p className="text-xs font-bold text-secondaryText uppercase tracking-widest mt-1">
            Near your current location
          </p>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-1.5 w-full">
        <h1 className="text-lg md:text-xl font-black text-primaryText leading-snug">
          Showing <span className="text-[#5B4EE4]">{listings.length}</span>{" "}
          results
        </h1>
        <p className="text-xs font-bold text-secondaryText leading-relaxed break-words pr-2">
          Near "{searchQuery}"
        </p>
      </div>
    );
  };

  // --- RENDERING GROUPS BASED ON RADIUS ---
  const radiusMeters = filters.radiusKm * 1000;
  const inRadius = listings.filter((l) => l.dist_meters <= radiusMeters);
  const outOfRadius = listings.filter((l) => l.dist_meters > radiusMeters);

  const renderGridSection = (items, emptyMsg = false) => {
    if (items.length === 0 && !emptyMsg) return null;
    if (items.length === 0 && emptyMsg) {
      return (
        <div className="bg-surface border border-cardBorder rounded-2xl py-12 flex flex-col items-center text-center shadow-sm">
          <Star size={32} className="text-tertiaryText mb-2 opacity-50" />
          <span className="text-sm font-bold text-secondaryText">
            No properties found inside this radius.
          </span>
        </div>
      );
    }
    return (
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full ${
          !user ? "opacity-40 grayscale-[30%] pointer-events-none" : ""
        }`}
      >
        {items.map((item) => {
          const isTiffin = activeTab === "tiffin";
          const primaryMedia = isTiffin
            ? item.tiffin_media?.find((m) => m.is_primary) ||
              item.tiffin_media?.[0]
            : item.listing_media?.find((m) => m.is_primary) ||
              item.listing_media?.[0];
          const coverImg = primaryMedia
            ? getImageUrl(primaryMedia.url)
            : "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80";
          const title = isTiffin ? item.provider_name : item.title;
          const linkUrl = isTiffin
            ? `/tiffins/view/${item.id}`
            : `/accommodations/view/${item.id}`;
          const isFav = savedFavorites.has(item.id);
          const isAnimating = animatingHeart === item.id;
          const distKm = (item.dist_meters / 1000).toFixed(1);

          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => (user ? navigate(linkUrl) : null)}
              className="bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:-translate-y-1 hover:border-[#5B4EE4]/50 transition-all duration-300 cursor-pointer relative"
            >
              <div className="relative h-48 w-full bg-mainBg overflow-hidden shrink-0">
                <img
                  src={coverImg}
                  alt="Cover"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30 opacity-80 group-hover:opacity-100 transition-opacity"></div>
                {!isTiffin &&
                  item.badges?.length > 0 &&
                  renderVerticalBadges(item.badges)}

                {/* --- PROMINENT DISTANCE TAG --- */}
                <div className="absolute top-3 left-3 bg-white/95 text-indigo-600 backdrop-blur-md border border-white/50 px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5 z-20">
                  <Navigation size={12} className="text-indigo-500" /> {distKm}{" "}
                  km away
                </div>

                <button
                  onClick={(e) => handleFavoriteClick(e, item.id)}
                  className="absolute top-3 right-3 bg-black/40 backdrop-blur-md hover:bg-black/60 p-2 rounded-full transition-colors border border-white/20 shadow-sm z-20 group/btn"
                >
                  <Heart
                    size={16}
                    className={`transition-transform duration-300 ease-out ${
                      isAnimating ? "scale-[1.7]" : "scale-100"
                    } ${
                      isFav
                        ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                        : "text-white"
                    }`}
                  />
                </button>
              </div>
              <div className="p-4 flex flex-col flex-grow gap-2.5 z-10 bg-surface">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-black text-base text-primaryText leading-tight line-clamp-1">
                    {title}
                  </h3>
                  <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-[10px] text-amber-600 font-black shrink-0 shadow-sm">
                    <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
                    {Number(item.rating_overall) > 0
                      ? item.rating_overall
                      : "New"}
                  </div>
                </div>
                <p className="text-[11px] font-bold text-secondaryText flex items-center gap-1.5 truncate">
                  <MapPin size={12} className="shrink-0 text-indigo-500" />{" "}
                  {item.locality}, {item.city}
                </p>
                <div className="flex flex-col gap-2 mt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isTiffin && renderGender(item.gender_preference)}
                    {activeTab === "flat" && (
                      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-sm">
                        {item.bhk_type}
                      </span>
                    )}
                    {activeTab === "pg" && renderOccupant(item.occupant_type)}
                    {isTiffin && renderDietBadge(item.food_type)}
                    {isTiffin && item.jain_available && (
                      <span className="bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase flex items-center gap-1">
                        <Leaf size={10} /> Jain
                      </span>
                    )}
                  </div>
                  {activeTab === "flat" && (
                    <>
                      {item.listing_type === "flatmate_spot" ||
                      (item.current_occupants_count &&
                        item.current_occupants_count > 0) ? (
                        <div className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider w-fit shadow-sm">
                          <Users size={12} className="shrink-0" />
                          <span>
                            {item.current_occupants_count || 1} Roommate Needed
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-zinc-500/10 text-zinc-600 border border-zinc-500/20 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider w-fit shadow-sm">
                          <HomeIcon size={12} className="shrink-0" />
                          <span>Empty Flat</span>
                        </div>
                      )}
                    </>
                  )}
                  {isTiffin && (
                    <div className="flex flex-wrap items-center gap-2">
                      {renderDeliveryBadge(
                        item.delivery_available,
                        item.delivery_charges
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-auto pt-3 border-t border-cardBorder flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-tertiaryText uppercase tracking-widest">
                      {isTiffin
                        ? item.price_monthly_min
                          ? "Monthly From"
                          : "Per Meal"
                        : "Monthly Rent"}
                    </span>
                    <div className="text-lg font-black text-primaryText leading-none mt-0.5">
                      {isTiffin
                        ? item.price_monthly_min
                          ? formatCurrency(item.price_monthly_min)
                          : formatCurrency(item.price_per_meal_min)
                        : formatCurrency(item.price_monthly_min)}
                      <span className="text-[10px] font-bold text-secondaryText ml-0.5">
                        /{isTiffin && !item.price_monthly_min ? "meal" : "mo"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col font-sans animate-in fade-in pb-20">
      <PhoneVerificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        onSuccess={() => {
          setIsPhoneModalOpen(false);
          if (pendingAction) pendingAction();
        }}
      />

      <button
        onClick={scrollToTop}
        className={`fixed z-[90] right-4 lg:right-8 bottom-24 lg:bottom-10 bg-[#5B4EE4] hover:bg-[#4b40ce] text-white p-3.5 rounded-full shadow-[0_8px_20px_rgba(91,78,228,0.4)] transition-all duration-300 transform ${
          showScrollTop
            ? "translate-y-0 opacity-100 scale-100"
            : "translate-y-12 opacity-0 scale-50 pointer-events-none"
        }`}
      >
        <ArrowUp size={22} strokeWidth={3} />
      </button>

      {/* 1. EMBEDDED LOCATION SEARCH BAR (z-50) */}
      <div className="bg-surface border-b border-cardBorder py-4 md:py-6 relative z-50">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row items-center bg-mainBg rounded-2xl md:rounded-full p-2 shadow-sm border border-cardBorder gap-2 md:gap-0 relative">
            <div
              className="flex-1 flex flex-col w-full relative"
              ref={searchContainerRef}
            >
              <div className="flex items-center px-4 py-2.5 w-full">
                <Search className="text-[#5B4EE4] mr-3 shrink-0" size={18} />
                <input
                  type="text"
                  placeholder={
                    isLoaded
                      ? "Search College, Landmark, or Area"
                      : "Connecting to Maps API..."
                  }
                  value={inputValue}
                  onChange={handleInputChange}
                  disabled={!isLoaded || !!loadError}
                  className="w-full bg-transparent border-none outline-none text-primaryText placeholder-tertiaryText font-semibold text-sm disabled:opacity-50"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearchSubmit();
                  }}
                />
              </div>

              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 mt-2 w-full md:w-[125%] bg-surface border border-cardBorder rounded-xl shadow-2xl overflow-hidden z-[200] flex flex-col max-h-64 overflow-y-auto">
                  {suggestions.map((suggestion) => {
                    const mainText = suggestion.placePrediction.mainText.text;
                    const secondaryText = suggestion.placePrediction
                      .secondaryText
                      ? suggestion.placePrediction.secondaryText.text
                      : "";
                    return (
                      <button
                        key={suggestion.placePrediction.placeId}
                        onClick={() => handleSelect(suggestion)}
                        className="flex items-start gap-3 w-full px-4 py-3 text-left hover:bg-mainBg transition-colors border-b border-cardBorder last:border-0 group"
                      >
                        <MapPin
                          size={16}
                          className="text-tertiaryText shrink-0 mt-0.5 group-hover:text-[#5B4EE4] transition-colors"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs md:text-sm font-bold text-primaryText leading-snug">
                            {mainText}
                          </span>
                          {secondaryText && (
                            <span className="text-[11px] text-secondaryText font-medium mt-0.5 leading-tight">
                              {secondaryText}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="w-full h-px md:w-px md:h-7 bg-cardBorder mx-1 hidden md:block"></div>
            <div className="w-full md:w-auto flex gap-2 md:contents px-1 pb-1 md:p-0">
              <button
                onClick={handleUseCurrentLocation}
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 text-primaryText font-bold text-xs px-3.5 py-3 hover:bg-surface rounded-xl md:rounded-full transition-colors border border-cardBorder md:border-transparent shrink-0"
              >
                <Crosshair
                  size={15}
                  className={`text-[#5B4EE4] ${
                    isLocating ? "animate-spin" : ""
                  }`}
                />
                <span>{isLocating ? "Locating..." : "Locate Me"}</span>
              </button>
              <button
                onClick={handleSearchSubmit}
                className="flex-1 md:flex-none bg-[#5B4EE4] text-white font-bold py-3 px-6 rounded-xl md:rounded-full shadow-md hover:bg-[#4b40ce] active:scale-95 transition-all shrink-0 text-xs md:text-sm"
              >
                Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAP & RADIUS PANEL BOX (z-40) */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 mt-4 md:mt-6 w-full relative z-40">
        <div className="bg-surface border border-cardBorder rounded-2xl md:rounded-3xl overflow-hidden shadow-sm flex flex-col md:flex-row h-auto md:h-[350px]">
          <div className="w-full md:w-[35%] lg:w-[30%] p-6 md:p-8 flex flex-col justify-center gap-4 bg-surface z-10 shadow-[4px_0_15px_rgba(0,0,0,0.03)]">
            {renderPanelText()}
            <div className="bg-mainBg border border-cardBorder p-4 rounded-2xl mt-1">
              <label className="text-xs font-bold text-secondaryText uppercase tracking-wider flex justify-between mb-3">
                Search Radius{" "}
                <span className="text-[#5B4EE4] bg-[#5B4EE4]/10 px-2 py-0.5 rounded border border-[#5B4EE4]/20 font-black">
                  {filters.radiusKm} KM
                </span>
              </label>
              <input
                type="range"
                min="1"
                max="15"
                step="1"
                value={filters.radiusKm}
                onChange={(e) =>
                  setFilters({ ...filters, radiusKm: parseInt(e.target.value) })
                }
                className="w-full accent-[#5B4EE4]"
                disabled={!targetLat}
              />
            </div>
          </div>

          <div className="w-full md:w-[65%] lg:w-[70%] h-[300px] md:h-full bg-zinc-100 relative border-t md:border-t-0 md:border-l border-cardBorder overflow-hidden">
            {isLoaded ? (
              targetLat && targetLng ? (
                <GoogleMap
                  mapContainerStyle={{ width: "100%", height: "100%" }}
                  center={mapCenter}
                  zoom={13}
                  options={{
                    disableDefaultUI: true,
                    zoomControl: true,
                    gestureHandling: "greedy",
                    mapId: "bachelorbase_public_map",
                  }}
                >
                  <Marker
                    position={mapCenter}
                    icon={{
                      path: window.google.maps.SymbolPath.CIRCLE,
                      scale: 7,
                      fillColor: "#5B4EE4",
                      fillOpacity: 1,
                      strokeColor: "#ffffff",
                      strokeWeight: 2,
                    }}
                  />
                  <Circle
                    center={mapCenter}
                    radius={filters.radiusKm * 1000}
                    options={{
                      fillColor: "#5B4EE4",
                      fillOpacity: 0.08,
                      strokeColor: "#5B4EE4",
                      strokeOpacity: 0.6,
                      strokeWeight: 2,
                    }}
                  />
                  <div className="absolute top-4 right-4 bg-surface/95 backdrop-blur-md px-3 py-2 rounded-xl shadow-[0_4px_15px_rgba(0,0,0,0.1)] border border-cardBorder flex items-center gap-2 z-[10] pointer-events-none">
                    <Crosshair size={14} className="text-[#5B4EE4]" />
                    <span className="text-xs font-black text-primaryText tracking-wide">
                      {filters.radiusKm} km Radius
                    </span>
                  </div>
                  {inRadius.map((listing) => (
                    <OverlayView
                      key={listing.id}
                      position={{
                        lat: parseFloat(listing.latitude),
                        lng: parseFloat(listing.longitude),
                      }}
                      mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                    >
                      <div
                        onClick={() =>
                          user
                            ? navigate(
                                activeTab === "tiffin"
                                  ? `/tiffins/view/${listing.id}`
                                  : `/accommodations/view/${listing.id}`
                              )
                            : null
                        }
                        onMouseEnter={() => setHoveredId(listing.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="relative cursor-pointer group flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-full"
                      >
                        <div
                          className={`px-3 py-1.5 rounded-lg text-xs font-black shadow-lg border-2 transition-all flex items-center justify-center whitespace-nowrap ${
                            hoveredId === listing.id
                              ? "bg-zinc-900 text-white border-white scale-110 z-50"
                              : "bg-[#FF2E51] text-white border-white group-hover:scale-110 z-40"
                          }`}
                        >
                          {formatCurrency(listing.price_monthly_min)}
                        </div>
                        <div
                          className={`w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent transition-all ${
                            hoveredId === listing.id
                              ? "border-t-white scale-110 z-50"
                              : "border-t-white group-hover:scale-110 z-40"
                          }`}
                        ></div>
                      </div>
                    </OverlayView>
                  ))}
                  {/* Faded markers for out-of-radius items */}
                  {outOfRadius.map((listing) => (
                    <OverlayView
                      key={listing.id}
                      position={{
                        lat: parseFloat(listing.latitude),
                        lng: parseFloat(listing.longitude),
                      }}
                      mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                    >
                      <div
                        onClick={() =>
                          user
                            ? navigate(
                                activeTab === "tiffin"
                                  ? `/tiffins/view/${listing.id}`
                                  : `/accommodations/view/${listing.id}`
                              )
                            : null
                        }
                        className="relative cursor-pointer flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-full opacity-60 grayscale hover:opacity-100 hover:grayscale-0 transition-all"
                      >
                        <div className="px-2 py-1 bg-zinc-600 text-white rounded-lg text-[10px] font-black shadow-md border-2 border-white">
                          {formatCurrency(listing.price_monthly_min)}
                        </div>
                        <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-white"></div>
                      </div>
                    </OverlayView>
                  ))}
                </GoogleMap>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-mainBg text-tertiaryText">
                  <MapIcon size={48} className="opacity-20" />
                </div>
              )
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText bg-mainBg">
                <Loader2 size={32} className="animate-spin mb-2" />
                <span className="text-sm font-bold">Loading Map...</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. TABS & COLLAPSIBLE FILTERS (Sticky z-30) */}
      {targetLat && targetLng && (
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-6 flex flex-col gap-4 w-full sticky top-[64px] lg:top-[72px] bg-mainBg/95 backdrop-blur-md z-30 py-4 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 border-b border-cardBorder pb-4 w-full">
            <div className="w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              <div className="flex gap-1.5 bg-surface p-1.5 rounded-full border border-cardBorder shadow-sm w-max mx-auto sm:mx-0">
                {APP_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setFilters(defaultFilters);
                    }}
                    className={`flex items-center justify-center gap-1.5 sm:gap-2 px-5 py-2 sm:px-6 sm:py-2.5 rounded-full text-[12px] sm:text-sm font-black transition-all whitespace-nowrap ${
                      activeTab === tab.id
                        ? "bg-[#5B4EE4] text-white shadow-md transform scale-100"
                        : "text-secondaryText hover:text-primaryText hover:bg-mainBg scale-95"
                    }`}
                  >
                    {tab.icon} {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {activeTab === "flat" && (
                <div className="flex bg-surface border border-cardBorder rounded-xl p-1 shadow-sm w-fit shrink-0">
                  <button
                    onClick={() => setFilters({ ...filters, flatState: "all" })}
                    className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${
                      filters.flatState === "all"
                        ? "bg-zinc-800 dark:bg-zinc-200 text-white dark:text-zinc-900 shadow-sm"
                        : "text-secondaryText hover:text-primaryText"
                    }`}
                  >
                    All Flats
                  </button>
                  <button
                    onClick={() =>
                      setFilters({ ...filters, flatState: "empty" })
                    }
                    className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${
                      filters.flatState === "empty"
                        ? "bg-indigo-500 text-white shadow-sm"
                        : "text-secondaryText hover:text-indigo-500"
                    }`}
                  >
                    Whole Property
                  </button>
                  <button
                    onClick={() =>
                      setFilters({ ...filters, flatState: "shared" })
                    }
                    className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${
                      filters.flatState === "shared"
                        ? "bg-pink-500 text-white shadow-sm"
                        : "text-secondaryText hover:text-pink-500"
                    }`}
                  >
                    Flatmates
                  </button>
                </div>
              )}
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 sm:px-6 sm:py-2.5 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all border shrink-0 ${
                  isFilterOpen
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-md dark:bg-white dark:text-zinc-900"
                    : "bg-surface text-primaryText border-cardBorder hover:bg-zinc-100 dark:hover:bg-zinc-800 shadow-sm"
                }`}
              >
                {isFilterOpen ? (
                  <X size={14} />
                ) : (
                  <SlidersHorizontal size={14} />
                )}
                <span className="hidden md:inline">
                  {isFilterOpen ? "Close Filters" : "Advanced Filters"}
                </span>
              </button>
            </div>
          </div>

          {/* Filter Panel */}
          {isFilterOpen && (
            <>
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] md:hidden"
                onClick={() => setIsFilterOpen(false)}
              ></div>
              <div className="fixed inset-x-0 bottom-0 z-[101] bg-surface rounded-t-3xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-full md:static md:z-auto md:bg-surface md:border md:border-cardBorder md:rounded-2xl md:p-6 md:shadow-sm md:animate-in md:slide-in-from-top-2 md:mt-2">
                <div className="flex items-center justify-between mb-5 border-b border-cardBorder pb-4">
                  <span className="text-[10px] font-black text-secondaryText uppercase tracking-widest flex items-center gap-2">
                    <SlidersHorizontal size={14} /> Refine your search results
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={clearFilters}
                      className="text-xs font-bold text-[#5B4EE4] hover:underline"
                    >
                      Reset All Filters
                    </button>
                    <button
                      onClick={() => setIsFilterOpen(false)}
                      className="md:hidden p-1.5 bg-mainBg border border-cardBorder rounded-full text-secondaryText active:scale-95 transition-transform"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="flex flex-col gap-1.5 justify-center">
                    <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider pl-1">
                      Max Rent (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 15000"
                      value={filters.maxRent}
                      onChange={(e) =>
                        setFilters({ ...filters, maxRent: e.target.value })
                      }
                      className="w-full bg-mainBg border border-cardBorder rounded-xl px-4 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all"
                    />
                  </div>
                  <div className="relative flex flex-col gap-1.5 justify-center">
                    <label className="block text-[10px] font-bold text-secondaryText uppercase tracking-widest pl-1">
                      Minimum Rating
                    </label>
                    <div className="relative w-full">
                      <select
                        value={filters.minRating}
                        onChange={(e) =>
                          setFilters({
                            ...filters,
                            minRating: Number(e.target.value),
                          })
                        }
                        className="appearance-none w-full bg-mainBg border border-cardBorder rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all cursor-pointer"
                      >
                        <option value={0}>Any Rating</option>
                        <option value={4.5}>4.5+ Stars (Excellent)</option>
                        <option value={4}>4.0+ Stars (Very Good)</option>
                        <option value={3}>3.0+ Stars (Good)</option>
                      </select>
                      <ChevronDown
                        size={16}
                        className="absolute right-4 top-[14px] text-tertiaryText pointer-events-none"
                      />
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-1.5 justify-center">
                    <label className="block text-[10px] font-bold text-secondaryText uppercase tracking-widest pl-1">
                      Gender Preference
                    </label>
                    <div className="relative w-full">
                      <select
                        value={filters.gender}
                        onChange={(e) =>
                          setFilters({ ...filters, gender: e.target.value })
                        }
                        className="appearance-none w-full bg-mainBg border border-cardBorder rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all cursor-pointer"
                      >
                        <option value="all">Any</option>
                        <option value="male_only">Boys Only</option>
                        <option value="female_only">Girls Only</option>
                        <option value="any">Unisex</option>
                      </select>
                      <ChevronDown
                        size={16}
                        className="absolute right-4 top-[14px] text-tertiaryText pointer-events-none"
                      />
                    </div>
                  </div>
                  {activeTab === "pg" && (
                    <div className="relative flex flex-col gap-1.5 justify-center">
                      <label className="block text-[10px] font-bold text-secondaryText uppercase tracking-widest pl-1">
                        Food Facility
                      </label>
                      <div className="relative w-full">
                        <select
                          value={filters.foodIncluded}
                          onChange={(e) =>
                            setFilters({
                              ...filters,
                              foodIncluded: e.target.value,
                            })
                          }
                          className="appearance-none w-full bg-mainBg border border-cardBorder rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all cursor-pointer"
                        >
                          <option value="all">Any</option>
                          <option value="true">Food Included in Rent</option>
                          <option value="false">No Food Included</option>
                        </select>
                        <ChevronDown
                          size={16}
                          className="absolute right-4 top-[14px] text-tertiaryText pointer-events-none"
                        />
                      </div>
                    </div>
                  )}
                  {activeTab === "flat" && (
                    <>
                      <div className="relative flex flex-col gap-1.5 justify-center">
                        <label className="block text-[10px] font-bold text-secondaryText uppercase tracking-widest pl-1">
                          Configuration
                        </label>
                        <div className="relative w-full">
                          <select
                            value={filters.bhk}
                            onChange={(e) =>
                              setFilters({ ...filters, bhk: e.target.value })
                            }
                            className="appearance-none w-full bg-mainBg border border-cardBorder rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all cursor-pointer"
                          >
                            <option value="all">Any Configuration</option>
                            <option value="1 RK">1 RK</option>
                            <option value="1 BHK">1 BHK</option>
                            <option value="2 BHK">2 BHK</option>
                            <option value="3 BHK">3 BHK</option>
                            <option value="4 BHK">4 BHK</option>
                          </select>
                          <ChevronDown
                            size={16}
                            className="absolute right-4 top-[14px] text-tertiaryText pointer-events-none"
                          />
                        </div>
                      </div>
                      <div className="relative flex flex-col gap-1.5 justify-center">
                        <label className="block text-[10px] font-bold text-secondaryText uppercase tracking-widest pl-1">
                          Furnishing
                        </label>
                        <div className="relative w-full">
                          <select
                            value={filters.furnishing}
                            onChange={(e) =>
                              setFilters({
                                ...filters,
                                furnishing: e.target.value,
                              })
                            }
                            className="appearance-none w-full bg-mainBg border border-cardBorder rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] shadow-sm transition-all cursor-pointer"
                          >
                            <option value="all">Any Furnishing</option>
                            <option value="fully_furnished">
                              Fully Furnished
                            </option>
                            <option value="semi_furnished">
                              Semi Furnished
                            </option>
                            <option value="unfurnished">Unfurnished</option>
                          </select>
                          <ChevronDown
                            size={16}
                            className="absolute right-4 top-[14px] text-tertiaryText pointer-events-none"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 4. MAIN INFINITE GRID SCROLL */}
      {targetLat && targetLng && (
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-4 w-full flex-grow relative z-10">
          {!user && (
            <div className="absolute inset-x-4 lg:inset-x-8 top-10 bottom-0 z-30 bg-surface/50 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-6 border border-cardBorder text-center shadow-2xl h-fit py-20">
              <Lock size={56} className="text-[#5B4EE4] mb-4 drop-shadow-md" />
              <h2 className="text-2xl sm:text-3xl font-black text-primaryText mb-3 drop-shadow-md">
                Unlock Map & Details
              </h2>
              <p className="text-sm sm:text-base text-primaryText font-bold mb-8 max-w-md drop-shadow-md">
                Join BachelorBase to instantly view contact details, real
                property images, exact pricing, and interact with the map pins
                in this area.
              </p>
              <div className="flex gap-4 w-full max-w-sm">
                <button
                  onClick={() => {
                    sessionStorage.setItem(
                      "returnTo",
                      location.pathname + location.search
                    );
                    navigate("/login");
                  }}
                  className="flex-1 bg-[#5B4EE4] text-white py-3.5 rounded-xl font-black text-sm shadow-xl hover:bg-[#4b40ce] transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate("/register")}
                  className="flex-1 bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white dark:border-zinc-700 dark:hover:bg-zinc-800 border border-cardBorder py-3.5 rounded-xl font-black text-sm shadow-lg hover:bg-mainBg transition-colors"
                >
                  Register
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col overflow-hidden w-full h-[360px] animate-pulse"
                >
                  <div className="h-48 w-full bg-black/5 dark:bg-white/5"></div>
                  <div className="p-4 sm:p-5 flex flex-col flex-grow gap-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="h-5 w-2/3 bg-black/5 dark:bg-white/5 rounded-md"></div>
                      <div className="h-5 w-10 bg-black/5 dark:bg-white/5 rounded-md"></div>
                    </div>
                    <div className="h-4 w-1/2 bg-black/5 dark:bg-white/5 rounded-md mt-1"></div>
                    <div className="flex gap-2 mt-2">
                      <div className="h-6 w-16 bg-black/5 dark:bg-white/5 rounded-md"></div>
                      <div className="h-6 w-16 bg-black/5 dark:bg-white/5 rounded-md"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : inRadius.length === 0 && outOfRadius.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 bg-surface border border-cardBorder rounded-full flex items-center justify-center mb-5 shadow-sm">
                <Search size={36} className="text-tertiaryText opacity-50" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-primaryText mb-2">
                No properties found
              </h2>
              <p className="text-sm font-medium text-secondaryText max-w-sm mb-6">
                Try modifying your filters to see more results anywhere nearby.
              </p>
              <button
                onClick={clearFilters}
                className="bg-[#5B4EE4] text-white px-8 py-3.5 rounded-xl font-black hover:bg-[#4b40ce] transition-colors shadow-md"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div
              className={`flex flex-col w-full gap-8 ${
                !user ? "opacity-40 grayscale-[30%] pointer-events-none" : ""
              }`}
            >
              {/* --- SECTION 1: IN RADIUS PROPERTIES --- */}
              {inRadius.length > 0 && renderGridSection(inRadius, false)}

              {/* --- STUNNING DIVIDER WARNING --- */}
              {outOfRadius.length > 0 && (
                <div className="relative flex items-center w-full py-8 sm:py-12 mt-4 opacity-90">
                  <div className="flex-grow border-t-2 border-dashed border-rose-500/30"></div>
                  <div className="shrink-0 mx-4 bg-gradient-to-r from-rose-500 to-pink-500 p-[1px] rounded-full shadow-lg">
                    <span className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-zinc-900 px-5 py-2.5 rounded-full uppercase tracking-widest flex items-center gap-2">
                      <AlertCircle size={16} className="text-rose-500" />{" "}
                      Outside {filters.radiusKm}km Radius
                    </span>
                  </div>
                  <div className="flex-grow border-t-2 border-dashed border-rose-500/30"></div>
                </div>
              )}

              {/* --- SECTION 2: OUT OF RADIUS (FAR AWAY) PROPERTIES --- */}
              {outOfRadius.length > 0 && renderGridSection(outOfRadius, false)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

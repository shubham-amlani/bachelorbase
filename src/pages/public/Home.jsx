import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate, useLocation, useNavigationType } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  lockScrollForPath,
  startRouteTransition,
  isPageReload,
  isEngineBusy,
  clearSavedScroll,
} from "../../lib/scrollRestorationEngine";
import { useLoadScript } from "@react-google-maps/api";
import {
  Search,
  Crosshair,
  MapPin,
  Building2,
  Users,
  Utensils,
  UtensilsCrossed,
  Home as HomeIcon,
  Heart,
  Star,
  ShieldCheck,
  BadgeCheck,
  Info,
  SlidersHorizontal,
  ChevronDown,
  X,
  Truck,
  Leaf,
  Loader2,
  ArrowUp,
  Compass,
  Ticket,
  Calendar,
  Scissors,
  Map as MapIcon,
  ImageOff,
  GraduationCap,
  BookOpen,
  Store,
  ChevronLeft,
  ChevronRight,
  Check,
  Sparkles,
  Tag,
  ArrowRight,
} from "lucide-react";
import PhoneVerificationModal from "../../components/auth/PhoneVerificationModal";
import { PropertyCardSkeleton, HomeMixedFeedSkeleton } from "../../components/global/Skeletons";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const LIMIT = 12;

// --- NATIVE SMOOTH SCROLL CAROUSEL FOR PC & MOBILE ---
const CarouselRow = ({ children }) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const cardWidth = 240;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -cardWidth : cardWidth,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="relative group/row w-full flex items-center">
      <div
        ref={scrollRef}
        className="flex overflow-x-auto gap-2.5 sm:gap-4 no-scrollbar pb-1.5 mask-edges-right px-1 items-stretch snap-x snap-mandatory w-full scroll-smooth"
      >
        {children}
      </div>

      {/* PC Left Arrow Button (Elevated z-index above badges & always visible on PC) */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          scroll("left");
        }}
        aria-label="Scroll left"
        className="hidden md:flex absolute -left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-surface/95 backdrop-blur-md border border-cardBorder text-primaryText items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.22)] hover:bg-[#5B4EE4] hover:text-white hover:border-[#5B4EE4] hover:scale-110 active:scale-95 transition-all cursor-pointer"
      >
        <ChevronLeft size={20} strokeWidth={2.5} />
      </button>

      {/* PC Right Arrow Button (Elevated z-index above badges & always visible on PC) */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          scroll("right");
        }}
        aria-label="Scroll right"
        className="hidden md:flex absolute -right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-surface/95 backdrop-blur-md border border-cardBorder text-primaryText items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.22)] hover:bg-[#5B4EE4] hover:text-white hover:border-[#5B4EE4] hover:scale-110 active:scale-95 transition-all cursor-pointer"
      >
        <ChevronRight size={20} strokeWidth={2.5} />
      </button>
    </div>
  );
};

// --- VIEW MORE CARD AT HORIZONTAL SCROLL END ---
const ViewMoreCard = ({ label, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="w-[36vw] min-w-[130px] sm:min-w-0 sm:w-[170px] md:w-[190px] shrink-0 h-full min-h-[160px] sm:min-h-[200px] rounded-2xl border-2 border-dashed border-cardBorder hover:border-[#5B4EE4] bg-surface/90 hover:bg-[#5B4EE4]/5 transition-all duration-300 flex flex-col items-center justify-center p-3 text-center cursor-pointer group snap-start select-none shadow-xs hover:shadow-md"
    >
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-[#5B4EE4] group-hover:text-white transition-all shadow-xs">
        <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
      </div>
      <span className="text-xs sm:text-sm font-black text-primaryText group-hover:text-[#5B4EE4] transition-colors line-clamp-1">
        View More
      </span>
      <span className="text-[10px] sm:text-[11px] font-bold text-secondaryText uppercase tracking-wider mt-0.5 truncate max-w-full">
        {label}
      </span>
    </div>
  );
};

// --- BOYS / GIRLS ROUNDED TOGGLE PILL ---
const GenderToggle = ({ value, onChange, className = "" }) => {
  return (
    <div
      className={`inline-flex items-center justify-center bg-mainBg border border-cardBorder rounded-full p-0.5 shadow-xs select-none h-[38px] ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange("male_only")}
        className={`flex-1 h-full px-3.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center justify-center ${value === "male_only"
          ? "bg-[#2563eb] text-white shadow-xs"
          : "text-secondaryText hover:text-primaryText"
          }`}
      >
        Boys
      </button>
      <button
        type="button"
        onClick={() => onChange("female_only")}
        className={`flex-1 h-full px-3.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center justify-center ${value === "female_only"
          ? "bg-pink-500 text-white shadow-xs"
          : "text-secondaryText hover:text-primaryText"
          }`}
      >
        Girls
      </button>
    </div>
  );
};

// --- CUSTOM STYLISH DROPDOWN (Eliminates native OS <select> popover glitches) ---
const CustomSelect = ({ value, onChange, options, icon: Icon, className = "" }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selectedOption = options.find((o) => o.value === value) || options[0];
  const isDefault = value === "all" || value === options[0]?.value || value === 75000;

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full pl-3 pr-8 py-2 rounded-xl text-xs font-bold border flex items-center justify-between gap-1.5 transition-all outline-none cursor-pointer shadow-xs select-none text-left h-[38px] ${!isDefault
          ? "bg-[#5B4EE4]/10 text-[#5B4EE4] border-[#5B4EE4] font-black"
          : "bg-mainBg text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
          }`}
      >
        <span className="truncate flex items-center gap-1.5">
          {Icon && <Icon size={13} className={!isDefault ? "text-[#5B4EE4]" : "text-tertiaryText"} />}
          <span className="truncate">{selectedOption?.label || selectedOption?.value}</span>
        </span>
        <ChevronDown
          size={14}
          className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 shrink-0 ${open ? "rotate-180 text-[#5B4EE4]" : !isDefault ? "text-[#5B4EE4]" : "text-tertiaryText"
            }`}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 min-w-full w-max max-w-[260px] z-[250] bg-surface dark:bg-[#0c1427] border border-cardBorder rounded-2xl p-1.5 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isSelected
                  ? "bg-[#5B4EE4]/15 text-[#5B4EE4]"
                  : "text-primaryText hover:bg-mainBg"
                  }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={14} className="text-[#5B4EE4] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- UNIFIED CITY & AREA SELECTOR (One option in toolbar, select city first then areas below it) ---
const CityAreaSelector = ({
  city,
  area,
  onSelectLocation,
  uniqueCities,
  filteredOperatingAreas,
  className = "",
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const isFiltered = city !== "all" || area !== "all";

  let displayText = "Locations";
  if (area !== "all") {
    displayText = city !== "all" ? `${area}, ${city}` : area;
  } else if (city !== "all") {
    displayText = city;
  }

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full pl-3 pr-8 py-2 rounded-xl text-xs font-bold border flex items-center justify-between gap-1.5 transition-all outline-none cursor-pointer shadow-xs select-none text-left h-[38px] ${isFiltered
          ? "bg-[#5B4EE4]/10 text-[#5B4EE4] border-[#5B4EE4] font-black"
          : "bg-mainBg text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
          }`}
      >
        <span className="truncate flex items-center gap-1.5">
          <MapPin size={13} className={isFiltered ? "text-[#5B4EE4]" : "text-tertiaryText"} />
          <span className="truncate">{displayText}</span>
        </span>
        <ChevronDown
          size={14}
          className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 shrink-0 ${open ? "rotate-180 text-[#5B4EE4]" : isFiltered ? "text-[#5B4EE4]" : "text-tertiaryText"
            }`}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 w-[310px] sm:w-[370px] z-[250] bg-surface dark:bg-[#0c1427] border border-cardBorder rounded-2xl p-3 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 flex flex-col gap-3 animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between pb-1.5 border-b border-cardBorder">
            <span className="text-[11px] font-black uppercase tracking-wider text-secondaryText flex items-center gap-1.5">
              <MapPin size={12} className="text-[#5B4EE4]" /> Location Filter
            </span>
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  onSelectLocation("all", "all");
                  setOpen(false);
                }}
                className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
              >
                Clear Location
              </button>
            )}
          </div>

          {/* 1. Cities (Select City First) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-secondaryText">
              Select City:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectLocation("all", "all");
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${city === "all"
                  ? "bg-[#5B4EE4] text-white shadow-xs"
                  : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                  }`}
              >
                All Cities
              </button>
              {uniqueCities.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onSelectLocation(c, "all");
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${city === c
                    ? "bg-[#5B4EE4] text-white shadow-xs"
                    : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Areas in that City (Shown Below City) */}
          <div className="flex flex-col gap-1.5 pt-1.5 border-t border-cardBorder">
            <span className="text-[10px] font-black uppercase tracking-wider text-secondaryText flex items-center justify-between">
              <span>Areas in {city === "all" ? "All Cities" : city}:</span>
              <span className="text-[10px] font-medium text-tertiaryText">
                {filteredOperatingAreas.length} areas
              </span>
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  onSelectLocation(city, "all");
                  setOpen(false);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${area === "all"
                  ? "bg-[#5B4EE4] text-white shadow-xs"
                  : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                  }`}
              >
                All Areas
              </button>
              {filteredOperatingAreas.map((a) => (
                <button
                  key={a.id || a.area_name}
                  type="button"
                  onClick={() => {
                    const targetCity = a.city || (city !== "all" ? city : "Ahmedabad");
                    onSelectLocation(targetCity, a.area_name);
                    setOpen(false);
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${area === a.area_name
                    ? "bg-[#5B4EE4] text-white shadow-xs"
                    : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                    }`}
                >
                  {a.area_name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Filter Option Configs
const foodFacilityOptions = [
  { value: "all", label: "Food Options" },
  { value: "with_food", label: "With Food (Included)" },
  { value: "food_optional", label: "Optional (Add-on)" },
  { value: "without_food", label: "Without Food" },
];

const pgBudgetOptions = [
  { value: 75000, label: "Budget" },
  { value: 5000, label: "Under ₹5,000" },
  { value: 8000, label: "Under ₹8,000" },
  { value: 10000, label: "Under ₹10,000" },
  { value: 12000, label: "Under ₹12,000" },
  { value: 15000, label: "Under ₹15,000" },
  { value: 20000, label: "Under ₹20,000" },
  { value: 30000, label: "Under ₹30,000" },
];

const flatTypeOptions = [
  { value: "all", label: "All Flats & Spots" },
  { value: "flat", label: "Whole Flat" },
  { value: "flatmate_spot", label: "Flatmate Spot" },
];

const bhkOptions = [
  { value: "all", label: "Any BHK" },
  { value: "1 RK", label: "1 RK" },
  { value: "1 BHK", label: "1 BHK" },
  { value: "2 BHK", label: "2 BHK" },
  { value: "3 BHK", label: "3 BHK" },
  { value: "4 BHK", label: "4+ BHK" },
];

const furnishingOptions = [
  { value: "all", label: "Any Furnishing" },
  { value: "fully_furnished", label: "Fully Furnished" },
  { value: "semi_furnished", label: "Semi Furnished" },
  { value: "unfurnished", label: "Unfurnished" },
];

const flatBudgetOptions = [
  { value: 75000, label: "Any Budget" },
  { value: 10000, label: "Under ₹10,000" },
  { value: 15000, label: "Under ₹15,000" },
  { value: 20000, label: "Under ₹20,000" },
  { value: 30000, label: "Under ₹30,000" },
  { value: 50000, label: "Under ₹50,000" },
];

const tiffinDietOptions = [
  { value: "all", label: "All Diets" },
  { value: "pure_veg", label: "Pure Veg Only" },
  { value: "veg_nonveg_both", label: "Veg & Non-Veg Both" },
];

const BASE_INSTITUTE_CATEGORIES = [
  "Coding Bootcamp",
  "Design & UI/UX",
  "Coaching Center",
  "Language Academy",
  "Music & Arts",
  "Fitness & Sports",
  "Business & Finance",
  "Other",
];

const DEFAULT_INSTITUTE_CATEGORY_IMG =
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=120&q=80";

const INSTITUTE_CATEGORY_IMAGES = {
  all: "/tab-icons/institutes.png",
  "coding bootcamp":
    "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=120&q=80",
  "design & ui/ux":
    "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=120&q=80",
  "coaching center":
    "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=120&q=80",
  "language academy":
    "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=120&q=80",
  "music & arts":
    "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=120&q=80",
  "fitness & sports":
    "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=120&q=80",
  "business & finance":
    "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=120&q=80",
  "other":
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=120&q=80",
  // Common future category keywords:
  upsc: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=120&q=80",
  civil: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=120&q=80",
  medical: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=120&q=80",
  neet: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=120&q=80",
  engineering: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=120&q=80",
  jee: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=120&q=80",
  law: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=120&q=80",
  dance: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=120&q=80",
  culinary: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=120&q=80",
  cook: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=120&q=80",
  marketing: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=120&q=80",
  aviation: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=120&q=80",
  pilot: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=120&q=80",
  sports: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=120&q=80",
  art: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=120&q=80",
  code: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=120&q=80",
  tech: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=120&q=80",
  finance: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=120&q=80",
};

const getInstituteCategoryImg = (catName) => {
  if (!catName || catName.toLowerCase() === "all") {
    return INSTITUTE_CATEGORY_IMAGES["all"] || DEFAULT_INSTITUTE_CATEGORY_IMG;
  }
  const lower = catName.toLowerCase().trim();
  if (INSTITUTE_CATEGORY_IMAGES[lower]) {
    return INSTITUTE_CATEGORY_IMAGES[lower];
  }
  for (const [key, url] of Object.entries(INSTITUTE_CATEGORY_IMAGES)) {
    if (key !== "all" && key !== "other" && lower.includes(key)) {
      return url;
    }
  }
  return DEFAULT_INSTITUTE_CATEGORY_IMG;
};

const BASE_OFFER_CATEGORIES = [
  "Food & Dining",
  "Fashion & Apparel",
  "Gyms & Fitness",
  "Salons & Spa",
  "Entertainment",
  "Services",
  "Other",
];

const DEFAULT_OFFER_CATEGORY_IMG =
  "https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?auto=format&fit=crop&w=120&q=80";

const OFFER_CATEGORY_IMAGES = {
  all: "/tab-icons/offers.png",
  "food & dining":
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=120&q=80",
  "fashion & apparel":
    "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=120&q=80",
  "gyms & fitness":
    "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=120&q=80",
  "salons & spa":
    "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=120&q=80",
  entertainment:
    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=120&q=80",
  services:
    "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=120&q=80",
  other:
    "https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?auto=format&fit=crop&w=120&q=80",
  cafe: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=120&q=80",
  coffee: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=120&q=80",
  food: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=120&q=80",
  pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=120&q=80",
  gym: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=120&q=80",
  fitness: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=120&q=80",
  salon: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=120&q=80",
  spa: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=120&q=80",
  fashion: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=120&q=80",
  clothing: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=120&q=80",
  laundry: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=120&q=80",
  electronics: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=120&q=80",
};

const getOfferCategoryImg = (catName) => {
  if (!catName || catName.toLowerCase() === "all") {
    return OFFER_CATEGORY_IMAGES["all"] || DEFAULT_OFFER_CATEGORY_IMG;
  }
  const lower = catName.toLowerCase().trim();
  if (OFFER_CATEGORY_IMAGES[lower]) {
    return OFFER_CATEGORY_IMAGES[lower];
  }
  for (const [key, url] of Object.entries(OFFER_CATEGORY_IMAGES)) {
    if (key !== "all" && key !== "other" && lower.includes(key)) {
      return url;
    }
  }
  return DEFAULT_OFFER_CATEGORY_IMG;
};

const BASE_TRIP_CATEGORIES = [
  "Backpacking",
  "Trekking",
  "Camping",
  "Road Trip",
  "Leisure",
  "Weekend Getaway",
  "Adventure",
  "Pilgrimage",
  "International",
  "Other",
];

const BASE_EVENT_CATEGORIES = [
  "Concert",
  "Stand-up Comedy",
  "Party",
  "Workshop",
  "Meetup",
  "Sports",
  "Networking",
  "Food Festival",
  "Other",
];

const BASE_FUN_CATEGORIES = Array.from(
  new Set([
    ...BASE_TRIP_CATEGORIES.filter((c) => c !== "Other"),
    ...BASE_EVENT_CATEGORIES.filter((c) => c !== "Other"),
    "Other",
  ])
);

const DEFAULT_FUN_CATEGORY_IMG =
  "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=120&q=80";

const FUN_CATEGORY_IMAGES = {
  all: "/tab-icons/fun.png",
  backpacking:
    "https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=120&q=80",
  trekking:
    "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=120&q=80",
  camping:
    "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=120&q=80",
  "road trip":
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=120&q=80",
  leisure:
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=120&q=80",
  "weekend getaway":
    "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=120&q=80",
  adventure:
    "https://images.unsplash.com/photo-1533692328991-08159ff19fca?auto=format&fit=crop&w=120&q=80",
  pilgrimage:
    "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=120&q=80",
  international:
    "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80",
  concert:
    "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=120&q=80",
  "stand-up comedy":
    "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=120&q=80",
  party:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=120&q=80",
  workshop:
    "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=120&q=80",
  meetup:
    "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=120&q=80",
  sports:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=120&q=80",
  networking:
    "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=120&q=80",
  "food festival":
    "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=120&q=80",
  other:
    "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=120&q=80",
  music: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=120&q=80",
  dj: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=120&q=80",
  comedy: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=120&q=80",
  trek: "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=120&q=80",
  camp: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=120&q=80",
  garba: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=120&q=80",
};

const getFunCategoryImg = (catName) => {
  if (!catName || catName.toLowerCase() === "all") {
    return FUN_CATEGORY_IMAGES["all"] || DEFAULT_FUN_CATEGORY_IMG;
  }
  const lower = catName.toLowerCase().trim();
  if (FUN_CATEGORY_IMAGES[lower]) {
    return FUN_CATEGORY_IMAGES[lower];
  }
  for (const [key, url] of Object.entries(FUN_CATEGORY_IMAGES)) {
    if (key !== "all" && key !== "other" && lower.includes(key)) {
      return url;
    }
  }
  return DEFAULT_FUN_CATEGORY_IMG;
};

const defaultFilters = {
  searchQuery: "",
  city: "all",
  area: "all",
  maxRent: 75000,
  maxTiffinPrice: 5000,
  minRating: 0,
  gender: "male_only",
  badges: [],
  showOnlyFlatmates: false,
  flatType: "all",
  foodIncluded: "all", // "all", "with_food", "without_food", "food_optional"
  foodRule: "all",
  sharing: "all",
  bhk: "all",
  furnishing: "all",
  diet: "all",
  jainRequired: false,
  delivery: "all",
  funType: "all",
  funCategory: "all",
  instituteCategory: "all",
  offerCategory: "all",
  onlyOffers: false,
};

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
  if (!dateString) return "TBD";
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const renderGender = (pref) => {
  if (pref === "male_only")
    return (
      <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase">
        Boys
      </span>
    );
  if (pref === "female_only")
    return (
      <span className="bg-pink-50 text-pink-600 border border-pink-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase">
        Girls
      </span>
    );
  return (
    <span className="bg-purple-50 text-purple-600 border border-purple-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase">
      Unisex
    </span>
  );
};

const renderOccupant = (type) => {
  if (type === "students") return "Students";
  if (type === "working_professionals") return "Professionals";
  return "Students • Professionals";
};

const renderVerticalBadges = (badges) => {
  if (!badges || !Array.isArray(badges) || badges.length === 0) return null;
  return (
    <div className="absolute bottom-3 left-3 bg-white/20 dark:bg-black/20 backdrop-blur-md border border-white/40 dark:border-white/10 p-1 rounded-full flex flex-col gap-1.5 z-20 shadow-[0_8px_16px_rgba(0,0,0,0.2)]">
      {badges.includes("black") && (
        <div
          className="w-7 h-7 bg-black/90 rounded-full flex items-center justify-center shadow-sm"
          title="Premium Property"
        >
          <Star size={14} className="text-yellow-500 fill-yellow-500" />
        </div>
      )}
      {badges.includes("green") && (
        <div
          className="w-7 h-7 bg-emerald-500/95 rounded-full flex items-center justify-center shadow-sm"
          title="Prime Location"
        >
          <MapPin size={14} className="text-white" />
        </div>
      )}
      {badges.includes("blue") && (
        <div
          className="w-7 h-7 bg-blue-500/95 rounded-full flex items-center justify-center shadow-sm"
          title="Value Pick"
        >
          <ShieldCheck size={14} className="text-white" />
        </div>
      )}
    </div>
  );
};

const renderDietBadge = (dietType) => {
  if (dietType === "pure_veg")
    return (
      <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Pure
        Veg
      </span>
    );
  if (dietType === "veg_nonveg_both")
    return (
      <span className="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Veg &
        Non-Veg
      </span>
    );
  return null;
};

const renderDeliveryBadge = (available, charges) => {
  if (!available)
    return (
      <span className="bg-zinc-100 text-zinc-600 border border-zinc-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase">
        Pickup Only
      </span>
    );
  if (charges === 0)
    return (
      <span className="bg-sky-50 text-sky-600 border border-sky-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase flex items-center gap-1">
        <Truck size={10} /> Free Delivery
      </span>
    );
  return (
    <span className="bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase flex items-center gap-1">
      <Truck size={10} /> Delivery Available
    </span>
  );
};

const applyBadgePrioritySorting = (data, selectedBadges) => {
  if (!selectedBadges || selectedBadges.length === 0) {
    return { matching: data, nonMatching: [] };
  }

  const pSel = selectedBadges.includes("black");
  const plSel = selectedBadges.includes("green");
  const vpSel = selectedBadges.includes("blue");

  const sortedData = [...data].map((item) => {
    const b = item.badges || [];
    const p = b.includes("black");
    const pl = b.includes("green");
    const vp = b.includes("blue");
    let score = 0;

    // Must have at least one of the selected badges to be a "match"
    const hasAnySelected = (pSel && p) || (plSel && pl) || (vpSel && vp);

    if (!hasAnySelected) {
      return { ...item, _matchScore: 0 };
    }

    // Assign scores based on the client's strict hierarchy. Higher is better.
    // Rule: Prime Loc is an upgrade. Premium + Value Pick conflict and dilute each other.
    if (pSel && !plSel && !vpSel) {
      if (p && pl && vp) score = 5;
      else if (p && pl && !vp) score = 4;
      else if (p && !pl && !vp) score = 3; // Just Premium
      else if (p && !pl && vp) score = 2;  // Value Pick dilutes Premium
    } else if (vpSel && !pSel && !plSel) {
      if (vp && p && pl) score = 5;
      else if (vp && pl && !p) score = 4;
      else if (vp && !p && !pl) score = 3; // Just Value Pick
      else if (vp && p && !pl) score = 2;  // Premium dilutes Value Pick
    } else if (plSel && !pSel && !vpSel) {
      if (pl && p && vp) score = 5;
      else if (pl && p && !vp) score = 4;
      else if (pl && !p && !vp) score = 3; // Just Prime Loc
      else if (pl && vp && !p) score = 2;
    } else if (pSel && plSel && !vpSel) {
      if (p && pl && vp) score = 6;
      else if (p && pl && !vp) score = 5;
      else if (p && !pl && !vp) score = 4;
      else if (p && !pl && vp) score = 3;
      else if (pl && !p && !vp) score = 2;
      else if (pl && !p && vp) score = 1;
    } else if (vpSel && plSel && !pSel) {
      if (vp && pl && p) score = 6;
      else if (vp && pl && !p) score = 5;
      else if (vp && !p && !pl) score = 4;
      else if (vp && p && !pl) score = 3;
      else if (pl && !p && !vp) score = 2;
      else if (pl && p && !vp) score = 1;
    } else if (pSel && vpSel && !plSel) {
      if (p && vp && pl) score = 6;
      else if (p && vp && !pl) score = 5;
      else if (p && pl && !vp) score = 4;
      else if (p && !pl && !vp) score = 3;
      else if (vp && pl && !p) score = 2;
      else if (vp && !p && !pl) score = 1;
    } else if (pSel && plSel && vpSel) {
      if (p && pl && vp) score = 7;
      else if (p && pl && !vp) score = 6;
      else if (p && vp && !pl) score = 5;
      else if (vp && pl && !p) score = 4;
      else if (p && !pl && !vp) score = 3;
      else if (pl && !p && !vp) score = 2;
      else if (vp && !p && !pl) score = 1;
    }

    return { ...item, _matchScore: score };
  });

  const matching = sortedData
    .filter((d) => d._matchScore > 0)
    .sort((a, b) => b._matchScore - a._matchScore);
  const nonMatching = sortedData.filter((d) => d._matchScore === 0);
  return { matching, nonMatching };
};

const APP_TABS = [
  {
    id: "pg",
    icon: <Building2 size={18} />,
    iconUrl: "/tab-icons/pg.png",
    label: "PGs",
    color: "blue",
    accentHex: "#3b82f6",
  },
  {
    id: "flat",
    icon: <HomeIcon size={18} />,
    iconUrl: "/tab-icons/flat.png",
    label: "Flats",
    color: "emerald",
    accentHex: "#10b981",
  },
  {
    id: "tiffin",
    icon: <Utensils size={18} />,
    iconUrl: "/tab-icons/tiffin.png",
    label: "Tiffins",
    color: "orange",
    accentHex: "#f97316",
  },
  {
    id: "fun",
    icon: <Compass size={18} />,
    iconUrl: "/tab-icons/fun.png",
    label: "Fun",
    color: "pink",
    accentHex: "#ec4899",
  },
  {
    id: "offers",
    icon: <BadgeCheck size={18} />,
    iconUrl: "/tab-icons/offers.png",
    label: "Offers",
    color: "violet",
    accentHex: "#8b5cf6",
  },
  {
    id: "institutes",
    icon: <GraduationCap size={18} />,
    iconUrl: "/tab-icons/institutes.png",
    label: "Institutes",
    color: "indigo",
    accentHex: "#6366f1",
  },
];

const BROWSE_CONTEXT_KEY = "bb_home_browse_context";
const BROWSE_CONTEXT_EXPIRY_MS = 2 * 60 * 60 * 1000; // 2 hours

const getSavedBrowseContext = (urlTab) => {
  try {
    if (isPageReload()) {
      sessionStorage.removeItem(BROWSE_CONTEXT_KEY);
      return null;
    }
    const raw = sessionStorage.getItem(BROWSE_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed) return null;
    if (parsed.timestamp && Date.now() - parsed.timestamp > BROWSE_CONTEXT_EXPIRY_MS) {
      sessionStorage.removeItem(BROWSE_CONTEXT_KEY);
      return null;
    }
    // If the URL has an explicit tab (e.g. ?tab=tiffin) that differs from savedTab, only reject if urlTab is specified and different
    if (urlTab && urlTab !== "mixed" && parsed.activeTab && parsed.activeTab !== urlTab) {
      return null;
    }
    return parsed;
  } catch (e) {
    console.warn("Failed to parse browse context:", e);
    return null;
  }
};

const areFiltersEqual = (a, b) => {
  if (a === b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
};

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const navType = useNavigationType();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");

  // Check if we have saved context (restored on POP / Back navigation or tab switching)
  const savedContextRef = useRef(null);
  if (savedContextRef.current === null) {
    savedContextRef.current = getSavedBrowseContext(urlTab);
  }
  const savedContext = savedContextRef.current;
  const activeTab = urlTab || savedContext?.activeTab || "mixed";

  const [libraries] = useState(["places"]);
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries,
    version: "weekly",
  });

  const [locationInput, setLocationInput] = useState(() => savedContext?.locationInput || "");
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const typingTimeoutRef = useRef(null);
  const locationSearchContainerRef = useRef(null);
  const [isLocating, setIsLocating] = useState(false);

  const [platformSettings, setPlatformSettings] = useState({
    show_fun_tab: true,
    show_offers_tab: true,
    show_institutes_tab: true,
    show_things_to_do: true,
  });

  const [banners, setBanners] = useState([]);
  const [operatingAreas, setOperatingAreas] = useState([]);
  const [dbCities, setDbCities] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const isSwipingRef = useRef(false);
  const [toast, setToast] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [savedFavorites, setSavedFavorites] = useState(new Set());
  const [animatingHeart, setAnimatingHeart] = useState(null);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const [listings, setListings] = useState(() => savedContext?.listings || []);
  const [unmatchedListings, setUnmatchedListings] = useState(() => savedContext?.unmatchedListings || []);
  const [featuredPGs, setFeaturedPGs] = useState(() => savedContext?.featuredPGs || []);
  const [mixedData, setMixedData] = useState(() => savedContext?.mixedData || {
    pgs: [],
    tiffins: [],
    fun: [],
    offers: [],
    institutes: [],
  });

  const [availableInstituteCategories, setAvailableInstituteCategories] =
    useState(BASE_INSTITUTE_CATEGORIES);
  const [availableOfferCategories, setAvailableOfferCategories] =
    useState(BASE_OFFER_CATEGORIES);
  const [availableFunCategories, setAvailableFunCategories] =
    useState(BASE_FUN_CATEGORIES);
  const [availableTripCategories, setAvailableTripCategories] =
    useState(BASE_TRIP_CATEGORIES);
  const [availableEventCategories, setAvailableEventCategories] =
    useState(BASE_EVENT_CATEGORIES);

  const [page, setPage] = useState(() => (typeof savedContext?.page === "number" ? savedContext.page : 0));
  const [loading, setLoading] = useState(() => (savedContext ? false : true));
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(() => (savedContext ? savedContext.hasMore : true));
  const [feedError, setFeedError] = useState(null);
  const observer = useRef();
  const fetchIdRef = useRef(0);
  const thingsVideoRef = useRef(null);

  // Browse state restoration refs
  const hasRestoredData = Boolean(
    savedContext &&
    ((savedContext.listings && savedContext.listings.length > 0) ||
     (savedContext.mixedData && (
       (savedContext.mixedData.pgs && savedContext.mixedData.pgs.length > 0) ||
       (savedContext.mixedData.tiffins && savedContext.mixedData.tiffins.length > 0) ||
       (savedContext.mixedData.offers && savedContext.mixedData.offers.length > 0) ||
       (savedContext.mixedData.fun && savedContext.mixedData.fun.length > 0) ||
       (savedContext.mixedData.institutes && savedContext.mixedData.institutes.length > 0)
     )))
  );
  const isFirstFilterEffectRef = useRef(true);
  const isFirstPageEffectRef = useRef(true);
  const scrollYRef = useRef(savedContext?.scrollY || 0);
  const latestStateRef = useRef({});

  // If saved context had an active tab and URL didn't have one, sync URL
  useEffect(() => {
    if (savedContext?.activeTab && savedContext.activeTab !== "mixed" && !searchParams.get("tab")) {
      setSearchParams({ tab: savedContext.activeTab }, { replace: true });
    }
  }, []);

  useEffect(() => {
    if (thingsVideoRef.current) {
      thingsVideoRef.current.muted = true;
      thingsVideoRef.current.defaultMuted = true;
      thingsVideoRef.current.volume = 0;
    }
  }, [platformSettings?.things_to_do_video_url]);

  const [filters, setFilters] = useState(() => savedContext?.filters || defaultFilters);
  const [debouncedFilters, setDebouncedFilters] = useState(() => savedContext?.debouncedFilters || savedContext?.filters || defaultFilters);
  const restoredSnapshotRef = useRef(
    hasRestoredData
      ? {
          activeTab: savedContext.activeTab || "mixed",
          debouncedFilters: savedContext.debouncedFilters || savedContext.filters || defaultFilters,
        }
      : null
  );

  const isAnyFilterActive = useMemo(() => {
    return (
      filters.city !== "all" ||
      filters.area !== "all" ||
      filters.maxRent < 75000 ||
      filters.maxTiffinPrice < 5000 ||
      filters.foodIncluded !== "all" ||
      filters.foodRule !== "all" ||
      filters.sharing !== "all" ||
      filters.bhk !== "all" ||
      filters.furnishing !== "all" ||
      filters.flatType !== "all" ||
      filters.diet !== "all" ||
      filters.jainRequired ||
      filters.delivery !== "all" ||
      filters.funType !== "all" ||
      (filters.funCategory && filters.funCategory !== "all") ||
      (filters.instituteCategory && filters.instituteCategory !== "all") ||
      (filters.offerCategory && filters.offerCategory !== "all") ||
      filters.onlyOffers ||
      filters.badges.length > 0 ||
      filters.searchQuery !== ""
    );
  }, [filters]);

  const displayedFunCategories = useMemo(() => {
    if (filters.funType === "trip") return availableTripCategories;
    if (filters.funType === "event") return availableEventCategories;
    return availableFunCategories;
  }, [
    filters.funType,
    availableTripCategories,
    availableEventCategories,
    availableFunCategories,
  ]);

  const uniqueCities = useMemo(() => {
    const set = new Set();
    dbCities.forEach((c) => {
      if (c.name) set.add(c.name);
    });
    operatingAreas.forEach((a) => {
      if (a.city) set.add(a.city);
    });
    if (set.size === 0) set.add("Ahmedabad");
    return Array.from(set).sort();
  }, [operatingAreas, dbCities]);

  const filteredOperatingAreas = useMemo(() => {
    if (filters.city === "all") return operatingAreas;
    return operatingAreas.filter(
      (a) => a.city?.toLowerCase() === filters.city?.toLowerCase()
    );
  }, [operatingAreas, filters.city]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city !== "all") count++;
    if (filters.area !== "all") count++;
    if (filters.maxRent < 75000) count++;
    if (filters.maxTiffinPrice < 5000) count++;
    if (filters.foodIncluded !== "all") count++;
    if (filters.foodRule !== "all") count++;
    if (filters.sharing !== "all") count++;
    if (filters.bhk !== "all") count++;
    if (filters.furnishing !== "all") count++;
    if (filters.flatType !== "all") count++;
    if (filters.diet !== "all") count++;
    if (filters.jainRequired) count++;
    if (filters.delivery !== "all") count++;
    if (filters.funType !== "all") count++;
    if (filters.funCategory && filters.funCategory !== "all") count++;
    if (filters.instituteCategory && filters.instituteCategory !== "all") count++;
    if (filters.offerCategory && filters.offerCategory !== "all") count++;
    if (filters.onlyOffers) count++;
    if (filters.badges.length > 0) count += filters.badges.length;
    if (filters.searchQuery.trim() !== "") count++;
    return count;
  }, [filters]);


  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type, action });
      setTimeout(() => setToast(null), 3500);
    }
  };

  useEffect(() => {
    const fetchInitData = async () => {
      const { data: bData } = await supabase
        .from("hero_banners")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      if (bData) setBanners(bData);

      const { data: aData } = await supabase
        .from("operating_areas")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      if (aData) setOperatingAreas(aData);

      const { data: cData } = await supabase
        .from("cities")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });
      if (cData) setDbCities(cData);

      const { data: sData } = await supabase
        .from("platform_settings")
        .select("*")
        .limit(1)
        .single();
      if (sData) setPlatformSettings(sData);

      const { data: instCats } = await supabase
        .from("institutes_directory")
        .select("category")
        .eq("status", "active");
      if (instCats) {
        const customCats = instCats
          .map((c) => c.category?.trim())
          .filter((c) => c && !BASE_INSTITUTE_CATEGORIES.includes(c));
        const combined = Array.from(
          new Set([...BASE_INSTITUTE_CATEGORIES, ...customCats])
        );
        setAvailableInstituteCategories(combined);
      }

      const { data: offerCats } = await supabase
        .from("local_offers")
        .select("business_category")
        .eq("status", "active");
      if (offerCats) {
        const customOfferCats = offerCats
          .map((c) => c.business_category?.trim())
          .filter((c) => c && !BASE_OFFER_CATEGORIES.includes(c));
        const combinedOffers = Array.from(
          new Set([...BASE_OFFER_CATEGORIES, ...customOfferCats])
        );
        setAvailableOfferCategories(combinedOffers);
      }

      const { data: funCats } = await supabase
        .from("events_and_trips")
        .select("category, listing_class")
        .eq("status", "active");
      if (funCats) {
        const customTripCats = funCats
          .filter((c) => c.listing_class === "trip")
          .map((c) => c.category?.trim())
          .filter((c) => c && !BASE_TRIP_CATEGORIES.includes(c));
        const customEventCats = funCats
          .filter((c) => c.listing_class === "event")
          .map((c) => c.category?.trim())
          .filter((c) => c && !BASE_EVENT_CATEGORIES.includes(c));
        const customAllFunCats = funCats
          .map((c) => c.category?.trim())
          .filter((c) => c && !BASE_FUN_CATEGORIES.includes(c));

        setAvailableTripCategories(
          Array.from(new Set([...BASE_TRIP_CATEGORIES, ...customTripCats]))
        );
        setAvailableEventCategories(
          Array.from(new Set([...BASE_EVENT_CATEGORIES, ...customEventCats]))
        );
        setAvailableFunCategories(
          Array.from(new Set([...BASE_FUN_CATEGORIES, ...customAllFunCats]))
        );
      }
    };

    const fetchUserFavorites = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data, error } = await supabase
        .from("saved_favorites")
        .select("listing_id, tiffin_id, event_trip_id, institute_id, offer_id, thing_id")
        .eq("user_id", session.user.id);
      if (!error && data) {
        setSavedFavorites(
          new Set(
            data
              .map(
                (item) =>
                  item.listing_id ||
                  item.tiffin_id ||
                  item.event_trip_id ||
                  item.institute_id ||
                  item.offer_id ||
                  item.thing_id
              )
              .filter(Boolean)
          )
        );
      } else {
        const { data: fallbackData } = await supabase
          .from("saved_favorites")
          .select("listing_id, tiffin_id")
          .eq("user_id", session.user.id);
        if (fallbackData) {
          setSavedFavorites(
            new Set(
              fallbackData
                .map((item) => item.listing_id || item.tiffin_id)
                .filter(Boolean)
            )
          );
        }
      }
    };

    fetchInitData();
    fetchUserFavorites();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(
      () =>
        setCurrentSlide((prev) => (prev === banners.length - 1 ? 0 : prev + 1)),
      5000
    );
    return () => clearInterval(timer);
  }, [banners.length]);

  // Continuously track scroll position and latest state for context saving
  useEffect(() => {
    latestStateRef.current = {
      activeTab,
      filters,
      debouncedFilters,
      locationInput,
      page,
      hasMore,
      listings,
      unmatchedListings,
      featuredPGs,
      mixedData,
      scrollY: scrollYRef.current,
    };
    saveBrowseContext();
  }, [activeTab, filters, debouncedFilters, locationInput, page, hasMore, listings, unmatchedListings, featuredPGs, mixedData]);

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

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const saveBrowseContext = useCallback((overrideY = null) => {
    try {
      const s = latestStateRef.current;
      if (!s || !s.activeTab) return;
      const currentScrollY =
        typeof overrideY === "number" && overrideY > 0
          ? overrideY
          : (scrollYRef.current > 0
              ? scrollYRef.current
              : (getSavedScroll(location.pathname + location.search) || 0));
      const stateToSave = {
        ...s,
        scrollY: currentScrollY,
        timestamp: Date.now(),
      };
      sessionStorage.setItem(BROWSE_CONTEXT_KEY, JSON.stringify(stateToSave));
      if (currentScrollY > 0) {
        recordScroll(location.pathname + location.search, currentScrollY);
      }
    } catch (e) {
      console.warn("Could not save browse context to sessionStorage:", e);
    }
  }, [location.pathname, location.search]);

  // Save context on unmount so any route transition preserves browsing snapshot
  useEffect(() => {
    return () => {
      const finalY = scrollYRef.current || getSavedScroll(location.pathname + location.search) || 0;
      if (finalY > 0) {
        saveBrowseContext(finalY);
      }
    };
  }, [saveBrowseContext, location.pathname, location.search]);

  // Height-aware millimeter-accurate scroll restoration when returning from a listing or another tab
  useLayoutEffect(() => {
    const targetY = savedContext?.scrollY ?? getSavedScroll(location.pathname + location.search);
    if (typeof targetY === "number" && targetY > 0) {
      restoreScrollForRoute(location.pathname + location.search, targetY);
    }
  }, [location.pathname, location.search, location.state]);

  // Debounced filters effect: skip initial mount if restored, and avoid redundant refetches
  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      return;
    }
    const handler = setTimeout(() => {
      setDebouncedFilters((prev) => (areFiltersEqual(prev, filters) ? prev : filters));
    }, 400);
    return () => clearTimeout(handler);
  }, [filters]);

  const requireVerifiedPhone = async (actionCallback, explicitReturnTo = null) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      const returnUrl = explicitReturnTo || (location.pathname + location.search) || "/";
      sessionStorage.setItem("returnTo", returnUrl);
      navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, {
        state: { returnTo: returnUrl },
      });
      return;
    }
    const { data: profile } = await supabase
      .from("users")
      .select("is_phone_verified")
      .eq("id", session.user.id)
      .single();

    if (!profile?.is_phone_verified && !session.user.phone) {
      setPendingAction(() => () => actionCallback(session.user.id));
      setIsPhoneModalOpen(true);
      return;
    }
    actionCallback(session.user.id);
  };

  const handleProtectedAction = (e, targetUrl) => {
    e.preventDefault();
    e.stopPropagation();
    const currentY = window.scrollY || document.documentElement.scrollTop || 0;
    scrollYRef.current = currentY;
    const currentPath = location.pathname + location.search;
    lockScrollForPath(currentPath, currentY);
    startRouteTransition(currentPath);
    saveBrowseContext(currentY);
    requireVerifiedPhone(
      () => navigate(targetUrl, { state: { from: currentPath } }),
      targetUrl
    );
  };

  const fetchFeedData = async (pageIndex, isNewSearch = false) => {
    const fetchId = ++fetchIdRef.current;

    if (isNewSearch) {
      setLoading(true);
      setFeedError(null);
      setFeaturedPGs([]);
      setUnmatchedListings([]);
    } else {
      setLoadingMore(true);
    }

    try {
      if (activeTab === "mixed") {
        if (pageIndex > 0) return;

        let pgQuery = supabase
          .from("pg_flat_listings")
          .select("*, listing_subscriptions(id, expiry_date, auto_delist_on_expiry, is_active), listing_media(url, is_primary), listing_amenities(*)")
          .eq("status", "active")
          .eq("is_featured_on_home", true);

        let tiffinQuery = supabase
          .from("tiffin_services")
          .select("*, tiffin_media(url, is_primary)")
          .eq("status", "active")
          .eq("is_featured_on_home", true);

        let funQuery = supabase
          .from("events_and_trips")
          .select("*")
          .eq("status", "active")
          .eq("is_featured_on_home", true);

        let offersQuery = supabase
          .from("local_offers")
          .select("*")
          .eq("status", "active")
          .eq("is_featured_on_home", true);

        let instQuery = supabase
          .from("institutes_directory")
          .select("*, institute_reviews(rating_overall, status)")
          .eq("status", "active")
          .eq("is_featured_on_home", true);

        // Apply city filter
        if (debouncedFilters.city && debouncedFilters.city !== "all") {
          pgQuery = pgQuery.ilike("city", `%${debouncedFilters.city}%`);
          tiffinQuery = tiffinQuery.ilike("city", `%${debouncedFilters.city}%`);
          instQuery = instQuery.ilike("city", `%${debouncedFilters.city}%`);
          funQuery = funQuery.or(`location_city.ilike.%${debouncedFilters.city}%,city.ilike.%${debouncedFilters.city}%`);
        }

        // Apply area filter
        if (debouncedFilters.area && debouncedFilters.area !== "all") {
          const areaTerm = debouncedFilters.area;
          pgQuery = pgQuery.or(`locality.ilike.%${areaTerm}%,address_line.ilike.%${areaTerm}%`);
          tiffinQuery = tiffinQuery.or(`locality.ilike.%${areaTerm}%,address.ilike.%${areaTerm}%`);
          instQuery = instQuery.or(`address.ilike.%${areaTerm}%,institute_name.ilike.%${areaTerm}%`);
        }

        // Apply search query
        if (debouncedFilters.searchQuery && debouncedFilters.searchQuery.trim()) {
          const sq = debouncedFilters.searchQuery.trim();
          pgQuery = pgQuery.or(`title.ilike.%${sq}%,locality.ilike.%${sq}%,address_line.ilike.%${sq}%`);
          tiffinQuery = tiffinQuery.or(`provider_name.ilike.%${sq}%,locality.ilike.%${sq}%`);
          funQuery = funQuery.or(`title.ilike.%${sq}%,description.ilike.%${sq}%`);
          offersQuery = offersQuery.or(`offer_headline.ilike.%${sq}%,business_name.ilike.%${sq}%`);
          instQuery = instQuery.or(`institute_name.ilike.%${sq}%,category.ilike.%${sq}%`);
        }

        const [pgData, tiffinData, funData, offersData, instData] =
          await Promise.all([
            pgQuery.order("home_display_order", { ascending: true }).limit(15),
            tiffinQuery.order("home_display_order", { ascending: true }).limit(15),
            funQuery.order("home_display_order", { ascending: true }).limit(15),
            offersQuery.order("home_display_order", { ascending: true }).limit(15),
            instQuery.order("home_display_order", { ascending: true }).limit(15),
          ]);

        if (fetchId !== fetchIdRef.current) return;

        // Diagnostic Logging for Supabase Schema Errors
        if (pgData.error) console.error("PGs Mixed Fetch Error:", pgData.error);
        if (tiffinData.error)
          console.error("Tiffins Mixed Fetch Error:", tiffinData.error);
        if (funData.error)
          console.error("Fun Mixed Fetch Error:", funData.error);
        if (offersData.error)
          console.error("Offers Mixed Fetch Error:", offersData.error);
        if (instData.error)
          console.error("Institutes Mixed Fetch Error:", instData.error);

        const todayStr = new Date().toISOString().split("T")[0];
        const isNotExpired = (item) => {
          const sub = Array.isArray(item.listing_subscriptions)
            ? item.listing_subscriptions[0]
            : item.listing_subscriptions;
          if (sub && sub.auto_delist_on_expiry && sub.expiry_date && sub.expiry_date < todayStr) {
            return false;
          }
          return true;
        };

        setMixedData({
          pgs: (pgData.data || []).filter(isNotExpired).map((i) => ({ ...i, __feedType: "pg" })),
          tiffins: (tiffinData.data || []).map((i) => ({
            ...i,
            __feedType: "tiffin",
          })),
          fun: (funData.data || []).map((i) => ({ ...i, __feedType: "fun" })),
          offers: (offersData.data || []).map((i) => ({
            ...i,
            __feedType: "offer",
          })),
          institutes: (instData.data || []).map((i) => ({
            ...i,
            __feedType: "institute",
          })),
        });

        setHasMore(false);
        setLoading(false);
        return;
      }

      let query;
      let finalData = [];
      const from = pageIndex * LIMIT;
      const to = from + LIMIT - 1;

      if (activeTab === "tiffin") {
        query = supabase
          .from("tiffin_services")
          .select("*, tiffin_media(url, is_primary)")
          .eq("status", "active");
        if (debouncedFilters.searchQuery) {
          const sq = debouncedFilters.searchQuery.trim();
          const sqNorm = sq.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (sqNorm.includes("navrang") || sqNorm.includes("navarang")) {
            query = query.or(
              `provider_name.ilike.%${sq}%,locality.ilike.%Navrangpura%,locality.ilike.%Navarangpura%,city.ilike.%${sq}%`
            );
          } else {
            query = query.or(
              `provider_name.ilike.%${sq}%,locality.ilike.%${sq}%,city.ilike.%${sq}%`
            );
          }
        }
        if (debouncedFilters.city && debouncedFilters.city !== "all")
          query = query.ilike("city", `%${debouncedFilters.city}%`);
        if (debouncedFilters.area && debouncedFilters.area !== "all") {
          const areaNorm = debouncedFilters.area.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (areaNorm.includes("navrang") || areaNorm.includes("navarang")) {
            query = query.or("locality.ilike.%Navrangpura%,locality.ilike.%Navarangpura%");
          } else if (areaNorm.includes("sghighway")) {
            query = query.or("locality.ilike.%SG Highway%,locality.ilike.%S.G. Highway%,locality.ilike.%S G Highway%,locality.ilike.%SG%");
          } else {
            query = query.ilike("locality", `%${debouncedFilters.area}%`);
          }
        }
        if (debouncedFilters.maxTiffinPrice < 5000)
          query = query.lte(
            "price_monthly_min",
            debouncedFilters.maxTiffinPrice
          );
        if (debouncedFilters.minRating > 0)
          query = query.gte("rating_overall", debouncedFilters.minRating);
        if (debouncedFilters.diet !== "all")
          query = query.eq("food_type", debouncedFilters.diet);
        if (debouncedFilters.jainRequired)
          query = query.eq("jain_available", true);
        if (debouncedFilters.delivery === "free")
          query = query
            .eq("delivery_available", true)
            .eq("delivery_charges", 0);
        if (debouncedFilters.delivery === "available")
          query = query.eq("delivery_available", true);
        if (debouncedFilters.delivery === "pickup")
          query = query.eq("delivery_available", false);

        query = query.order("created_at", { ascending: false });
        const { data, error } = await query.range(from, to);
        if (error) throw error;
        finalData = data || [];
      } else if (activeTab === "fun") {
        query = supabase
          .from("events_and_trips")
          .select("*")
          .eq("status", "active");
        if (debouncedFilters.searchQuery)
          query = query.or(
            `title.ilike.%${debouncedFilters.searchQuery}%,location_city.ilike.%${debouncedFilters.searchQuery}%,category.ilike.%${debouncedFilters.searchQuery}%`
          );
        if (debouncedFilters.city && debouncedFilters.city !== "all")
          query = query.ilike("location_city", `%${debouncedFilters.city}%`);
        if (debouncedFilters.funType !== "all")
          query = query.eq("listing_class", debouncedFilters.funType);
        if (debouncedFilters.funCategory && debouncedFilters.funCategory !== "all")
          query = query.ilike("category", debouncedFilters.funCategory);
        query = query.order("created_at", { ascending: false });
        const { data, error } = await query.range(from, to);
        if (error) throw error;
        finalData = data || [];
      } else if (activeTab === "offers") {
        query = supabase
          .from("local_offers")
          .select("*")
          .eq("status", "active");
        if (debouncedFilters.searchQuery)
          query = query.or(
            `offer_headline.ilike.%${debouncedFilters.searchQuery}%,business_name.ilike.%${debouncedFilters.searchQuery}%,business_category.ilike.%${debouncedFilters.searchQuery}%`
          );
        if (debouncedFilters.offerCategory && debouncedFilters.offerCategory !== "all")
          query = query.ilike("business_category", debouncedFilters.offerCategory);
        query = query.order("created_at", { ascending: false });
        const { data, error } = await query.range(from, to);
        if (error) throw error;
        finalData = data || [];
      } else if (activeTab === "institutes") {
        query = supabase
          .from("institutes_directory")
          .select("*, institute_reviews(rating_overall, status)")
          .eq("status", "active");
        if (debouncedFilters.searchQuery)
          query = query.or(
            `institute_name.ilike.%${debouncedFilters.searchQuery}%,category.ilike.%${debouncedFilters.searchQuery}%,city.ilike.%${debouncedFilters.searchQuery}%`
          );
        if (debouncedFilters.city && debouncedFilters.city !== "all")
          query = query.ilike("city", `%${debouncedFilters.city}%`);
        if (debouncedFilters.area && debouncedFilters.area !== "all")
          query = query.ilike("address", `%${debouncedFilters.area}%`);
        if (debouncedFilters.instituteCategory && debouncedFilters.instituteCategory !== "all")
          query = query.ilike("category", debouncedFilters.instituteCategory);
        if (debouncedFilters.onlyOffers)
          query = query.eq("has_offer", true);
        query = query.order("created_at", { ascending: false });
        const { data, error } = await query.range(from, to);
        if (error) throw error;
        finalData = data || [];
      } else {
        query = supabase
          .from("pg_flat_listings")
          .select("*, listing_subscriptions(id, expiry_date, auto_delist_on_expiry, is_active), listing_media(url, is_primary), listing_amenities(*)")
          .eq("status", "active");

        if (activeTab === "flat") {
          if (debouncedFilters.flatType === "flatmate_spot" || debouncedFilters.showOnlyFlatmates)
            query = query.eq("listing_type", "flatmate_spot");
          else if (debouncedFilters.flatType === "flat")
            query = query.eq("listing_type", "flat");
          else query = query.in("listing_type", ["flat", "flatmate_spot"]);
        } else {
          query = query.eq("listing_type", activeTab);
        }

        if (debouncedFilters.searchQuery) {
          const sq = debouncedFilters.searchQuery.trim();
          const sqNorm = sq.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (sqNorm.includes("navrang") || sqNorm.includes("navarang")) {
            query = query.or(
              `title.ilike.%${sq}%,locality.ilike.%Navrangpura%,locality.ilike.%Navarangpura%,city.ilike.%${sq}%`
            );
          } else {
            query = query.or(
              `title.ilike.%${sq}%,locality.ilike.%${sq}%,city.ilike.%${sq}%`
            );
          }
        }
        if (debouncedFilters.city && debouncedFilters.city !== "all")
          query = query.ilike("city", `%${debouncedFilters.city}%`);
        if (debouncedFilters.area && debouncedFilters.area !== "all") {
          const areaNorm = debouncedFilters.area.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (areaNorm.includes("navrang") || areaNorm.includes("navarang")) {
            query = query.or("locality.ilike.%Navrangpura%,locality.ilike.%Navarangpura%");
          } else if (areaNorm.includes("sghighway")) {
            query = query.or("locality.ilike.%SG Highway%,locality.ilike.%S.G. Highway%,locality.ilike.%S G Highway%,locality.ilike.%SG%");
          } else {
            query = query.ilike("locality", `%${debouncedFilters.area}%`);
          }
        }
        if (debouncedFilters.maxRent < 75000)
          query = query.lte("price_monthly_min", debouncedFilters.maxRent);
        if (debouncedFilters.minRating > 0)
          query = query.gte("rating_overall", debouncedFilters.minRating);

        if (debouncedFilters.gender === "male_only") {
          query = query.in("gender_preference", ["male_only", "any"]);
        } else if (debouncedFilters.gender === "female_only") {
          query = query.in("gender_preference", ["female_only", "any"]);
        }

        if (activeTab === "flat" || activeTab === "flatmate_spot") {
          if (debouncedFilters.bhk !== "all")
            query = query.eq("bhk_type", debouncedFilters.bhk);
          if (debouncedFilters.furnishing !== "all")
            query = query.eq("furnishing_status", debouncedFilters.furnishing);
        }

        if (activeTab === "pg") {
          if (debouncedFilters.foodRule && debouncedFilters.foodRule !== "all") {
            query = query.eq("food_preference_rule", debouncedFilters.foodRule);
          }
        }

        query = query
          .order("home_display_order", { ascending: true })
          .order("created_at", { ascending: false });

        const { data, error } = await query.range(from, to);
        if (error) throw error;
        const todayStr = new Date().toISOString().split("T")[0];
        finalData = (data || []).filter((item) => {
          const sub = Array.isArray(item.listing_subscriptions)
            ? item.listing_subscriptions[0]
            : item.listing_subscriptions;
          if (sub && sub.auto_delist_on_expiry && sub.expiry_date && sub.expiry_date < todayStr) {
            return false;
          }
          return true;
        });

        if (activeTab === "pg") {
          if (debouncedFilters.foodIncluded && debouncedFilters.foodIncluded !== "all") {
            finalData = finalData.filter((item) => {
              const am = Array.isArray(item.listing_amenities)
                ? item.listing_amenities[0]
                : item.listing_amenities;
              const hasFood = am?.food_included === true;
              const isOptional = item.food_optional === true;

              if (debouncedFilters.foodIncluded === "with_food") return hasFood;
              if (debouncedFilters.foodIncluded === "without_food") return !hasFood && !isOptional;
              if (debouncedFilters.foodIncluded === "food_optional") return isOptional;
              return true;
            });
          }
          if (debouncedFilters.sharing && debouncedFilters.sharing !== "all") {
            finalData = finalData.filter((item) => {
              const types = item.sharing_types || [];
              return types.includes(debouncedFilters.sharing);
            });
          }
        }
      }

      if (fetchId !== fetchIdRef.current) return;

      let processedData = finalData;
      let unmatchedData = [];
      let features = [];

      if (activeTab === "pg" || activeTab === "flat") {
        if (isNewSearch) {
          let featQuery = supabase
            .from("pg_flat_listings")
            .select(
              "*, listing_subscriptions(id, expiry_date, auto_delist_on_expiry, is_active), listing_media(url, is_primary), listing_amenities(*)"
            )
            .eq("status", "active")
            .eq("is_featured_on_home", true);

          if (activeTab === "flat") {
            featQuery = featQuery.eq("listing_type", "flat");
          } else {
            featQuery = featQuery.eq("listing_type", "hostel_pg");
          }

          if (debouncedFilters.city && debouncedFilters.city !== "all") {
            featQuery = featQuery.ilike("city", `%${debouncedFilters.city}%`);
          }

          if (debouncedFilters.area && debouncedFilters.area !== "all") {
            const areaTerm = debouncedFilters.area;
            featQuery = featQuery.or(
              `locality.ilike.%${areaTerm}%,address_line.ilike.%${areaTerm}%`
            );
          }

          featQuery = featQuery.order("home_display_order", { ascending: true });
          const { data: featData } = await featQuery;
          const todayStr = new Date().toISOString().split("T")[0];
          const isNotExpired = (item) => {
            const sub = Array.isArray(item.listing_subscriptions)
              ? item.listing_subscriptions[0]
              : item.listing_subscriptions;
            if (
              sub &&
              sub.auto_delist_on_expiry &&
              sub.expiry_date &&
              sub.expiry_date < todayStr
            ) {
              return false;
            }
            return true;
          };
          features = (featData || []).filter(isNotExpired);
          setFeaturedPGs(features);
        }
        if (activeTab === "pg" && debouncedFilters.badges.length > 0) {
          const { matching, nonMatching } = applyBadgePrioritySorting(
            processedData,
            debouncedFilters.badges
          );
          processedData = matching;
          unmatchedData = nonMatching;
        }
      }

      if (isNewSearch) {
        setListings(processedData);
        setUnmatchedListings(unmatchedData);
      } else {
        setListings((prev) => [...prev, ...processedData]);
        setUnmatchedListings((prev) => [...prev, ...unmatchedData]);
      }

      setHasMore(finalData.length === LIMIT);
    } catch (error) {
      console.error("Feed Fetch Error:", error);
      if (isNewSearch) {
        setFeedError("Unable to load listings. Please check your network connection.");
      }
    } finally {
      if (fetchId === fetchIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    if (
      restoredSnapshotRef.current &&
      restoredSnapshotRef.current.activeTab === activeTab &&
      areFiltersEqual(restoredSnapshotRef.current.debouncedFilters, debouncedFilters)
    ) {
      // Content already restored in state from browse context. Do NOT wipe listings or refetch!
      return;
    }
    restoredSnapshotRef.current = null;
    setPage(0);
    setHasMore(true);
    fetchFeedData(0, true);
  }, [activeTab, debouncedFilters]);

  useEffect(() => {
    if (isFirstPageEffectRef.current) {
      isFirstPageEffectRef.current = false;
      return;
    }
    if (page > 0) fetchFeedData(page, false);
  }, [page]);

  const lastElementRef = useCallback(
    (node) => {
      if (loading || loadingMore || activeTab === "mixed") return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) setPage((prev) => prev + 1);
      });
      if (node) observer.current.observe(node);
    },
    [loading, loadingMore, hasMore, activeTab]
  );

  const handleTabChange = (tabId) => {
    savedContextRef.current = null;
    restoredSnapshotRef.current = null;
    clearSavedScroll(location.pathname + location.search);
    try {
      sessionStorage.removeItem(BROWSE_CONTEXT_KEY);
    } catch (e) {}
    if (activeTab === tabId) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: tabId }, { replace: true });
    }
    setFilters(defaultFilters);
    setDebouncedFilters(defaultFilters);
  };

  const handleFavoriteClick = async (e, id, contextTab) => {
    e.preventDefault();
    e.stopPropagation();
    requireVerifiedPhone(async (userId) => {
      const isFav = savedFavorites.has(id);
      setAnimatingHeart(id);
      setTimeout(() => setAnimatingHeart(null), 300);

      let payloadMatch = {};
      const resolvedTab = contextTab || activeTab;

      if (resolvedTab === "tiffin")
        payloadMatch = { user_id: userId, tiffin_id: id };
      else if (resolvedTab === "fun")
        payloadMatch = { user_id: userId, event_trip_id: id };
      else if (resolvedTab === "offers" || resolvedTab === "offer")
        payloadMatch = { user_id: userId, offer_id: id };
      else if (resolvedTab === "institutes" || resolvedTab === "institute")
        payloadMatch = { user_id: userId, institute_id: id };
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
        const { error } = await supabase
          .from("saved_favorites")
          .insert(payloadMatch);
        if (error) {
          console.error("Failed to save favorite:", error);
          setSavedFavorites((prev) => {
            const n = new Set(prev);
            n.delete(id);
            return n;
          });
          showToast("Could not save favorite. Please try again.", "error");
          return;
        }
        showToast("Added to favorites!", "success", {
          label: "View",
          url: "/favorites",
        });
      }
    }, location.pathname + location.search);
  };

  const handleLocationInputChange = (e) => {
    const val = e.target.value;
    setLocationInput(val);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (!val) {
      setLocationSuggestions([]);
      return;
    }
    typingTimeoutRef.current = setTimeout(async () => {
      if (window.google?.maps?.places?.AutocompleteSuggestion) {
        try {
          const res =
            await window.google.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions(
              { input: val, includedRegionCodes: ["in"] }
            );
          if (res?.suggestions) setLocationSuggestions(res.suggestions);
          else setLocationSuggestions([]);
        } catch (err) { }
      }
    }, 300);
  };

  const handleLocationSelect = async (suggestion) => {
    const txt = suggestion.placePrediction.text?.text || "";
    const mainText = suggestion.placePrediction.mainText?.text || txt;
    setLocationInput("");
    setLocationSuggestions([]);
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({ fields: ["location", "displayName"] });
      const locationName = place.displayName || mainText || txt;
      const lat = place.location.lat();
      const lng = place.location.lng();
      navigate(
        `/location-search?lat=${lat}&lng=${lng}&q=${encodeURIComponent(
          locationName
        )}&loc=${encodeURIComponent(locationName)}&source=search`
      );
    } catch (error) {
      navigate(
        `/location-search?q=${encodeURIComponent(
          mainText || txt
        )}&loc=${encodeURIComponent(mainText || txt)}&source=search`
      );
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        locationSearchContainerRef.current &&
        !locationSearchContainerRef.current.contains(e.target)
      )
        setLocationSuggestions([]);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleUseCurrentLocation = () => {
    if ("geolocation" in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setIsLocating(false);
          navigate(
            `/location-search?lat=${position.coords.latitude}&lng=${position.coords.longitude}&q=Current%20Location&loc=Current%20Location&source=gps`
          );
        },
        () => {
          alert("Please allow location access.");
          setIsLocating(false);
        }
      );
    } else alert("Geolocation is not supported.");
  };

  const handleLocationSearchSubmit = () => {
    const val = locationInput.trim();
    if (val !== "")
      navigate(
        `/location-search?q=${encodeURIComponent(val)}&loc=${encodeURIComponent(
          val
        )}&source=search`
      );
  };



  // Unified Rendering Component for Items
  const renderCard = (item, index, listType = null) => {
    const isLastItem = index === listings.length - 1;
    const currentTab = item.__feedType || activeTab;

    if (currentTab === "offers" || currentTab === "offer") {
      const isExpired =
        item.valid_until && new Date(item.valid_until) < new Date();
      const mediaArray = Array.isArray(item.media_urls)
        ? item.media_urls
        : item.media_url
          ? [item.media_url]
          : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const isFav = savedFavorites.has(item.id);
      const isAnimating = animatingHeart === item.id;
      const cardWrapClasses =
        listType === "horizontal"
          ? "w-[42vw] min-w-[150px] sm:min-w-0 sm:w-[210px] md:w-[235px] shrink-0 h-full snap-start"
          : "w-full h-full";

      return (
        <div
          key={item.id}
          ref={isLastItem && !listType ? lastElementRef : null}
          onClick={(e) => handleProtectedAction(e, `/offers/view/${item.id}`)}
          className={`bg-surface rounded-2xl sm:rounded-3xl overflow-hidden shadow-md flex flex-col group relative border ${cardWrapClasses} ${isExpired
            ? "border-red-500/30"
            : "border-cardBorder hover:border-rose-500/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            }`}
        >
          <div className="w-full h-24 sm:h-32 bg-mainBg relative overflow-hidden shrink-0">
            {coverImage ? (
              <img
                src={coverImage}
                alt="Cover"
                className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${isExpired ? "grayscale opacity-60" : ""
                  }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText bg-zinc-100 dark:bg-zinc-800">
                <Ticket size={24} className="opacity-50" />
              </div>
            )}
            <div className="absolute top-2 left-2 flex flex-col gap-1.5 z-20">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest backdrop-blur-md shadow-sm border bg-pink-500/90 text-white border-pink-400 flex items-center gap-1">
                <Ticket size={10} /> Offer
              </span>
            </div>
            <button
              onClick={(e) => handleFavoriteClick(e, item.id, "offers")}
              className="absolute top-2 right-2 bg-black/50 backdrop-blur-md hover:bg-black/75 p-1.5 sm:p-2 rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer"
              title="Save to favorites"
            >
              <Heart
                size={14}
                className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                  } ${isFav
                    ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                    : "text-white"
                  }`}
              />
            </button>
          </div>
          <div className="w-full border-t-[2px] border-dashed border-cardBorder relative"></div>
          <div className="p-2.5 sm:p-3 flex flex-col flex-grow bg-surface relative z-10">
            <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-rose-500 mb-1">
              <Store size={10} /> {item.business_category}
            </div>
            <h3 className="text-xs sm:text-sm font-black text-primaryText line-clamp-2 leading-tight group-hover:text-rose-500 transition-colors mb-1">
              {item.offer_headline}
            </h3>
            <div className="mt-auto flex items-center justify-between pt-1.5">
              {item.redemption_code ? (
                <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 font-mono text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-1">
                  <Scissors size={10} /> {item.redemption_code}
                </div>
              ) : (
                <span className="text-[9px] text-tertiaryText uppercase font-bold">
                  In-Store
                </span>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (currentTab === "institutes" || currentTab === "institute") {
      const mediaArray = Array.isArray(item.media_urls) ? item.media_urls : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const isFav = savedFavorites.has(item.id);
      const isAnimating = animatingHeart === item.id;
      const cardWrapClasses =
        listType === "horizontal"
          ? "w-[42vw] min-w-[150px] sm:min-w-0 sm:w-[210px] md:w-[235px] shrink-0 h-full snap-start"
          : "w-full h-full";

      const publishedReviews = (item.institute_reviews || []).filter(
        (r) => r.status === "published" || !r.status
      );
      const reviewCount = item.total_reviews || publishedReviews.length;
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

      const isOfferActive = item.has_offer && (!item.offer_valid_until || new Date(item.offer_valid_until) >= new Date());

      return (
        <div
          key={item.id}
          ref={isLastItem && !listType ? lastElementRef : null}
          onClick={(e) =>
            handleProtectedAction(e, `/institutes/view/${item.id}`)
          }
          className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-indigo-500/50 transition-all duration-300 cursor-pointer relative ${cardWrapClasses}`}
        >
          <div className={`w-full ${listType === "horizontal" ? "h-24 sm:h-32" : "h-32"} bg-mainBg relative border-b border-cardBorder overflow-hidden shrink-0 p-1.5`}>
            {coverImage ? (
              <img
                src={coverImage}
                alt="Cover"
                className="w-full h-full rounded-2xl object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full rounded-2xl flex flex-col items-center justify-center text-tertiaryText bg-zinc-100 dark:bg-zinc-800">
                <ImageOff size={24} opacity={0.5} />
              </div>
            )}
            <div className="absolute bottom-3 left-3 bg-indigo-600/90 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-black uppercase text-white shadow-sm flex items-center gap-1 z-20">
              <BookOpen size={10} className="text-white" /> {item.category}
            </div>

            {/* Glowing Active Offer Tag on Card Image */}
            {isOfferActive && (
              <div className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-md flex items-center gap-1 z-20 animate-pulse">
                <Sparkles size={10} /> {item.offer_discount || "Special Offer"}
              </div>
            )}

            <button
              onClick={(e) => handleFavoriteClick(e, item.id, "institutes")}
              className="absolute top-2.5 right-2.5 bg-black/50 backdrop-blur-md hover:bg-black/75 p-1.5 sm:p-2 rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer"
              title="Save to favorites"
            >
              <Heart
                size={14}
                className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                  } ${isFav
                    ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                    : "text-white"
                  }`}
              />
            </button>
          </div>
          <div className={`${listType === "horizontal" ? "p-2.5 sm:p-3" : "p-3"} flex flex-col flex-grow`}>
            <div className="flex justify-between items-start gap-1.5 mb-1">
              <h3 className={`${listType === "horizontal" ? "text-xs sm:text-sm" : "text-sm"} font-black text-primaryText line-clamp-2 group-hover:text-indigo-500 transition-colors leading-tight flex-1`}>
                {item.institute_name}
              </h3>
              <div className="flex items-center gap-1 bg-amber-50 border border-amber-100 dark:bg-amber-500/10 dark:border-amber-500/20 px-1.5 py-0.5 rounded text-[10px] text-amber-600 dark:text-amber-400 font-black shrink-0 shadow-xs">
                <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
                {avgRating ? avgRating : "New"}
              </div>
            </div>

            {/* Promotional Offer Tag in Card Body */}
            {isOfferActive && (
              <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md truncate">
                <Tag size={10} className="shrink-0" />
                <span className="truncate">{item.offer_title || item.offer_discount}</span>
              </div>
            )}

            <div className="mt-auto pt-2 flex items-center justify-between text-[10px] font-bold text-secondaryText">
              <span className="flex items-center gap-1.5 truncate">
                <MapPin size={12} className="text-rose-500 shrink-0" />{" "}
                {item.city}
              </span>
              {reviewCount > 0 && (
                <span className="text-tertiaryText shrink-0">
                  {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
                </span>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (currentTab === "fun") {
      const isTrip = item.listing_class === "trip";
      const mediaArray = Array.isArray(item.media_urls) ? item.media_urls : [];
      const coverImage =
        mediaArray.length > 0 ? getImageUrl(mediaArray[0]) : null;
      const isFav = savedFavorites.has(item.id);
      const isAnimating = animatingHeart === item.id;
      const cardWrapClasses =
        listType === "horizontal"
          ? "w-[42vw] min-w-[150px] sm:min-w-0 sm:w-[210px] md:w-[235px] shrink-0 h-full snap-start"
          : "w-full h-full";

      return (
        <div
          key={item.id}
          ref={isLastItem && !listType ? lastElementRef : null}
          onClick={(e) => handleProtectedAction(e, `/events/view/${item.id}`)}
          className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-[#5B4EE4]/50 transition-all duration-300 cursor-pointer relative ${cardWrapClasses}`}
        >
          <div className={`w-full ${listType === "horizontal" ? "h-24 sm:h-32" : "h-32"} bg-mainBg relative border-b border-cardBorder overflow-hidden shrink-0`}>
            {coverImage ? (
              <img
                src={coverImage}
                alt="Cover"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText">
                <ImageOff size={24} opacity={0.5} />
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
              onClick={(e) => handleFavoriteClick(e, item.id, "fun")}
              className="absolute top-2 right-2 bg-black/50 backdrop-blur-md hover:bg-black/75 p-1.5 sm:p-2 rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer"
              title="Save to favorites"
            >
              <Heart
                size={14}
                className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                  } ${isFav
                    ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                    : "text-white"
                  }`}
              />
            </button>
          </div>
          <div className={`${listType === "horizontal" ? "p-2.5 sm:p-3" : "p-3"} flex flex-col flex-grow`}>
            <h3 className={`${listType === "horizontal" ? "text-xs sm:text-sm" : "text-sm"} font-black text-primaryText line-clamp-2 mb-1.5 group-hover:text-[#5B4EE4] transition-colors leading-tight`}>
              {item.title}
            </h3>
            <div className="mt-auto flex flex-col gap-1 pt-2">
              <span className="text-[10px] font-bold text-secondaryText flex items-center gap-1.5 truncate">
                <Calendar size={12} className="text-sky-500 shrink-0" />{" "}
                {formatDate(item.start_date || item.event_date)}
              </span>
            </div>
          </div>
        </div>
      );
    }

    // DEFAULT ACCOMMODATION / TIFFIN
    const isTiffin = currentTab === "tiffin" || Boolean(item.provider_name);
    const primaryMedia = isTiffin
      ? item.tiffin_media?.find((m) => m.is_primary) || item.tiffin_media?.[0]
      : item.listing_media?.find((m) => m.is_primary) ||
      item.listing_media?.[0];
    const coverImg = primaryMedia
      ? getImageUrl(primaryMedia.url)
      : item.cover_image
        ? item.cover_image
        : "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80";
    const title = isTiffin ? item.provider_name : item.title;
    const linkUrl = isTiffin
      ? `/tiffins/view/${item.id}`
      : `/accommodations/view/${item.id}`;
    const isFav = savedFavorites.has(item.id);
    const isAnimating = animatingHeart === item.id;
    const hasReel =
      item.instagram_reel_url && item.instagram_reel_url.trim() !== "";

    const cardWrapClasses =
      listType === "horizontal"
        ? "w-[42vw] min-w-[150px] sm:min-w-0 sm:w-[210px] md:w-[235px] shrink-0 h-full snap-start"
        : "w-full h-full";

    return (
      <div
        key={item.id}
        ref={isLastItem && !listType ? lastElementRef : null}
        onClick={(e) => handleProtectedAction(e, linkUrl)}
        className={`bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-[#5B4EE4]/50 transition-all duration-300 cursor-pointer relative ${cardWrapClasses}`}
      >
        <div className={`relative ${listType === "horizontal" ? "h-28 sm:h-36" : "h-48"} w-full bg-mainBg overflow-hidden shrink-0`}>
          <img
            src={coverImg}
            alt="Cover"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

          {!isTiffin &&
            listType !== "horizontal" &&
            item.badges?.length > 0 &&
            renderVerticalBadges(item.badges)}

          {isTiffin && listType !== "horizontal" && (
            <div className="absolute bottom-2 left-2 flex flex-wrap gap-1 z-20">
              <span className="bg-black/75 backdrop-blur-md text-white text-[9px] font-black px-2 py-0.5 rounded-full border border-white/20 shadow-sm flex items-center gap-1">
                {(() => {
                  if (!item.delivery_available || item.delivery_radius_km === 0) {
                    return "Pickup only";
                  }
                  if (!item.delivery_charges || Number(item.delivery_charges) === 0) {
                    return item.delivery_radius_km
                      ? `Free delivery < ${item.delivery_radius_km}km`
                      : "Free delivery";
                  }
                  return `Delivery ₹${item.delivery_charges}`;
                })()}
              </span>
            </div>
          )}

          {item.is_featured_on_home && listType !== "horizontal" && (
            <div className="absolute top-2.5 left-2.5 w-6 h-6 sm:w-7 sm:h-7 bg-[#2563eb] rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(37,99,235,0.4)] border border-white/20 z-20">
              <BadgeCheck className="text-[#2563eb] fill-white w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          )}

          <button
            onClick={(e) => handleFavoriteClick(e, item.id, currentTab)}
            className={`absolute top-2.5 right-2.5 bg-black/50 backdrop-blur-md hover:bg-black/75 ${listType === "horizontal" ? "p-1.5 sm:p-2" : "p-2.5"} rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer`}
            title="Save to favorites"
          >
            <Heart
              size={listType === "horizontal" ? 14 : 18}
              className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                } ${isFav
                  ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                  : "text-white"
                }`}
            />
          </button>
        </div>

        <div className={`${listType === "horizontal" ? "p-2.5 sm:p-3 gap-1.5" : "p-4 gap-2.5"} flex flex-col flex-grow`}>
          <div className="flex justify-between items-start gap-1.5">
            <h3 className={`font-black ${listType === "horizontal" ? "text-xs sm:text-sm" : "text-base"} text-primaryText leading-tight line-clamp-1`}>
              {title}
            </h3>
            {listType !== "horizontal" && (
              <div className="flex items-center gap-1 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded text-[10px] text-amber-600 font-black shrink-0 shadow-sm">
                <Star size={10} className="fill-amber-500 text-amber-500" />{" "}
                {Number(item.rating_overall) > 0 ? item.rating_overall : "New"}
              </div>
            )}
          </div>
          <p className="text-[10px] sm:text-[11px] font-bold text-secondaryText flex items-center gap-1 truncate">
            <MapPin size={11} className="shrink-0 text-tertiaryText" />{" "}
            {item.locality}, {item.city}
          </p>
          <div className="flex flex-col gap-2 mt-1">
            <div className="flex flex-wrap items-center gap-2">
              {!isTiffin && renderGender(item.gender_preference)}
              {currentTab === "flat" && (
                <span className="bg-mainBg border border-cardBorder text-primaryText px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                  {item.bhk_type}
                </span>
              )}
              {currentTab === "pg" && (
                <>
                  {listType !== "horizontal" && (
                    <span className="bg-mainBg border border-cardBorder text-tertiaryText px-2 py-0.5 rounded text-[10px] font-black tracking-wide">
                      {renderOccupant(item.occupant_type)}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded border whitespace-nowrap ${item.listing_amenities?.food_included ||
                      (Array.isArray(item.listing_amenities) &&
                        item.listing_amenities[0]?.food_included)
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      : item.food_optional
                        ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                        : "bg-purple-500/10 text-purple-600 border-purple-500/20"
                      }`}
                  >
                    {item.listing_amenities?.food_included ||
                      (Array.isArray(item.listing_amenities) &&
                        item.listing_amenities[0]?.food_included) ? (
                      <>
                        <Utensils size={10} /> With Food
                      </>
                    ) : item.food_optional ? (
                      <>
                        <Utensils size={10} /> Food Opt.
                      </>
                    ) : (
                      <>
                        <UtensilsCrossed size={10} /> No Food
                      </>
                    )}
                  </span>
                </>
              )}
              {isTiffin && renderDietBadge(item.food_type)}
            </div>

            {isTiffin && Array.isArray(item.detailed_meal_plans) && item.detailed_meal_plans.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                {item.detailed_meal_plans.slice(0, 2).map((p, pIdx) => (
                  <span
                    key={p.id || pIdx}
                    className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#5B4EE4]/5 text-[#5B4EE4] border border-[#5B4EE4]/20"
                  >
                    {p.plan_name || p.meal_type}
                    {p.price_per_meal ? ` · ₹${p.price_per_meal}` : p.price_monthly ? ` · ₹${p.price_monthly}/m` : ""}
                  </span>
                ))}
                {item.detailed_meal_plans.length > 2 && (
                  <span className="text-[9px] font-bold text-tertiaryText">
                    +{item.detailed_meal_plans.length - 2} more
                  </span>
                )}
              </div>
            )}

            {currentTab === "flat" && (
              <>
                {item.listing_type === "flatmate_spot" ||
                  (item.current_occupants_count &&
                    item.current_occupants_count > 0) ? (
                  <div className="flex items-center gap-1.5 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider w-fit shadow-xs">
                    <Users size={12} className="shrink-0" />
                    <span>
                      {item.current_occupants_count || 1} Already Living Here
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider w-fit shadow-xs">
                    <HomeIcon size={12} className="shrink-0" />
                    <span>Completely Empty Flat</span>
                  </div>
                )}
              </>
            )}

            {currentTab === "flatmate_spot" && (
              <div className="flex items-center gap-1.5 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider w-fit shadow-xs">
                <Users size={12} className="shrink-0" />
                <span>
                  {item.current_occupants_count || 1} Already Living Here
                </span>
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
              <div className={`${listType === "horizontal" ? "text-sm sm:text-base" : "text-base sm:text-lg"} font-black text-primaryText leading-none mt-0.5`}>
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

            {hasReel && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.open(item.instagram_reel_url, "_blank");
                }}
                title="View Instagram Reel"
                className="w-7 h-7 rounded-md overflow-hidden shadow-sm hover:scale-105 hover:shadow-md active:scale-95 transition-all z-20 shrink-0 border border-cardBorder"
              >
                <img
                  src="/instagram-reel.jpg"
                  alt="Watch Reel"
                  className="w-full h-full object-cover"
                />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col overflow-hidden relative pb-10">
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
        className={`fixed z-[90] right-4 lg:right-8 bottom-24 lg:bottom-10 bg-[#5B4EE4] hover:bg-[#4b40ce] text-white p-3.5 rounded-full shadow-[0_8px_20px_rgba(91,78,228,0.4)] transition-all duration-300 transform ${showScrollTop
          ? "translate-y-0 opacity-100 scale-100"
          : "translate-y-12 opacity-0 scale-50 pointer-events-none"
          }`}
      >
        <ArrowUp size={22} strokeWidth={3} />
      </button>

      {toast && (
        <div
          className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[500] border shadow-2xl px-6 py-3.5 rounded-full flex items-center gap-2.5 max-w-[90vw] whitespace-nowrap overflow-hidden animate-in slide-in-from-bottom-8 zoom-in-95 duration-300 ease-out ${toast.type === "error"
            ? "bg-red-50 text-red-600 border-red-200"
            : "bg-emerald-50 border-emerald-200 text-emerald-600"
            }`}
        >
          <Info size={18} className="shrink-0" />
          <span className="text-sm font-black tracking-wide truncate">
            {toast.msg}
          </span>
        </div>
      )}

      {/* HERO BANNERS */}
      <section className="relative w-full max-w-[1440px] mx-auto px-4 lg:px-8 mt-3 md:mt-4 mb-16 md:mb-14 flex flex-col">
        <div
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0].clientX;
            touchStartYRef.current = e.touches[0].clientY;
            isSwipingRef.current = false;
          }}
          onTouchMove={(e) => {
            const deltaX = e.touches[0].clientX - touchStartXRef.current;
            const deltaY = e.touches[0].clientY - touchStartYRef.current;
            if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
              isSwipingRef.current = true;
            }
          }}
          onTouchEnd={(e) => {
            const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
            const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
            if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
              if (deltaX < 0) {
                setCurrentSlide((prev) =>
                  banners.length ? (prev + 1) % banners.length : 0
                );
              } else {
                setCurrentSlide((prev) =>
                  banners.length
                    ? prev === 0
                      ? banners.length - 1
                      : prev - 1
                    : 0
                );
              }
            }
            setTimeout(() => {
              isSwipingRef.current = false;
            }, 120);
          }}
          className="relative w-full h-[320px] sm:h-[380px] md:h-auto md:aspect-[16/9] lg:aspect-[21/9] max-h-[480px] rounded-2xl md:rounded-3xl overflow-hidden bg-zinc-900 border border-cardBorder shadow-sm select-none"
        >
          {banners.length > 0 &&
            banners.map((banner, index) => {
              const imgSource = banner?.image_url
                ? banner.image_url.startsWith("/seed-media/")
                  ? banner.image_url
                  : banner.image_url.startsWith("http")
                  ? banner.image_url
                  : `${API_BASE}${banner.image_url}`
                : "";
              const link = (
                banner.target_url ||
                banner.link_url ||
                banner.url
              )?.trim();
              const hasLink = Boolean(link);

              return (
                <div
                  key={banner.id}
                  onClick={() => {
                    if (isSwipingRef.current) return;
                    if (hasLink) {
                      if (
                        link.startsWith("http://") ||
                        link.startsWith("https://")
                      ) {
                        window.open(link, "_blank", "noopener,noreferrer");
                      } else {
                        navigate(link.startsWith("/") ? link : `/${link}`);
                      }
                    }
                  }}
                  className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
                    index === currentSlide
                      ? "opacity-100 z-10"
                      : "opacity-0 z-0 pointer-events-none"
                  } ${hasLink ? "cursor-pointer" : "cursor-default"}`}
                >
                  <img
                    src={imgSource}
                    alt={banner.title || "Banner"}
                    className="absolute inset-0 w-full h-full object-cover z-0"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent z-10 pointer-events-none"></div>
                  {banner.is_verified && (
                    <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 pointer-events-none flex items-center bg-[#2563eb] rounded-full p-1 shadow-lg shadow-blue-500/30 border border-blue-400/50">
                      <div className="bg-white rounded-full p-1 flex items-center justify-center shrink-0">
                        <BadgeCheck className="text-[#2563eb] fill-white w-3 h-3 sm:w-4 sm:h-4 drop-shadow-sm" />
                      </div>
                      <span className="text-white font-black text-[9px] sm:text-[10px] md:text-[11px] uppercase tracking-widest pl-2 pr-3 drop-shadow-md">
                        BB Verified
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-20 md:bottom-24 left-4 md:left-10 z-20 pr-6 flex flex-col gap-1.5 pointer-events-none">
                    {banner.title && (
                      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white drop-shadow-lg leading-tight">
                        {banner.title}
                      </h1>
                    )}
                    {banner.subtitle && (
                      <p className="text-gray-200 text-xs sm:text-sm font-medium max-w-xl drop-shadow-md line-clamp-2">
                        {banner.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

          {/* PC-Only Left & Right Arrow Buttons (Hidden on Mobile) */}
          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentSlide((prev) =>
                    prev === 0 ? banners.length - 1 : prev - 1
                  );
                }}
                aria-label="Previous slide"
                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer group"
              >
                <ChevronLeft
                  size={24}
                  strokeWidth={2.5}
                  className="group-hover:-translate-x-0.5 transition-transform"
                />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentSlide((prev) => (prev + 1) % banners.length);
                }}
                aria-label="Next slide"
                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer group"
              >
                <ChevronRight
                  size={24}
                  strokeWidth={2.5}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </button>

              {/* Slide Indicator Dots (Feedback for User) */}
              <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                {banners.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentSlide(dotIdx);
                    }}
                    aria-label={`Go to slide ${dotIdx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      dotIdx === currentSlide
                        ? "bg-white w-5 shadow-xs"
                        : "bg-white/40 hover:bg-white/75 w-1.5"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="absolute bottom-0 translate-y-1/2 left-1/2 -translate-x-1/2 w-[92%] md:w-[88%] max-w-4xl z-50">
          <div className="flex flex-col md:flex-row items-center bg-surface rounded-2xl md:rounded-full p-2 shadow-[0_15px_30px_-10px_rgba(0,0,0,0.1)] border border-cardBorder gap-2 md:gap-0 relative">
            <div
              className="flex-1 flex flex-col w-full relative"
              ref={locationSearchContainerRef}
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
                  value={locationInput}
                  onChange={handleLocationInputChange}
                  disabled={!isLoaded || !!loadError}
                  className="w-full bg-transparent border-none outline-none text-primaryText placeholder-tertiaryText font-semibold text-sm md:text-base disabled:opacity-50"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleLocationSearchSubmit();
                  }}
                />
              </div>
              {locationSuggestions.length > 0 && (
                <div className="absolute top-full left-0 mt-3 w-full md:w-[125%] bg-surface border border-cardBorder rounded-2xl shadow-2xl overflow-hidden z-[200] flex flex-col max-h-64 overflow-y-auto">
                  {locationSuggestions.map((suggestion) => (
                    <button
                      key={suggestion.placePrediction.placeId}
                      onClick={() => handleLocationSelect(suggestion)}
                      className="flex items-start gap-3 w-full px-4 py-3.5 text-left hover:bg-mainBg transition-colors border-b border-cardBorder last:border-0 group"
                    >
                      <MapPin
                        size={18}
                        className="text-tertiaryText shrink-0 mt-0.5 group-hover:text-[#5B4EE4] transition-colors"
                      />
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-primaryText leading-snug">
                          {suggestion.placePrediction.mainText.text}
                        </span>
                        {suggestion.placePrediction.secondaryText && (
                          <span className="text-xs text-secondaryText font-medium mt-0.5 leading-tight">
                            {suggestion.placePrediction.secondaryText.text}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="w-full h-px md:w-px md:h-7 bg-cardBorder mx-1 hidden md:block"></div>
            <div className="w-full md:w-auto flex gap-2 md:contents px-1 pb-1 md:p-0">
              <button
                onClick={handleUseCurrentLocation}
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 text-primaryText font-bold text-xs md:text-sm px-4 py-3.5 hover:bg-mainBg rounded-full md:rounded-full transition-colors border border-cardBorder md:border-transparent shrink-0"
              >
                <Crosshair
                  size={16}
                  className={`text-[#5B4EE4] ${isLocating ? "animate-spin" : ""
                    }`}
                />
                <span>{isLocating ? "Locating..." : "Locate Me"}</span>
              </button>
              <button
                onClick={handleLocationSearchSubmit}
                className="flex-1 md:flex-none bg-[#2563eb] text-white font-black py-3.5 px-5 rounded-full md:rounded-full shadow-md hover:bg-[#4b40ce] active:scale-95 transition-all shrink-0 text-sm"
              >
                Search
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. ALL 6 TABS (PGs, Flats, Tiffins, Fun, Offers, Institutes) */}
      {/* ========================================================================= */}
      <section className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 pt-3 pb-1">
        {/* Mobile Tabs Grid (Compact 3x2 with Colorful 3D Icons) */}
        <div className="sm:hidden w-full grid grid-cols-3 gap-2">
          {APP_TABS.filter((tab) => {
            if (tab.id === "fun" && !platformSettings.show_fun_tab) return false;
            if (tab.id === "offers" && !platformSettings.show_offers_tab) return false;
            if (tab.id === "institutes" && !platformSettings.show_institutes_tab) return false;
            return true;
          }).map((tab) => {
            const isActive = activeTab === tab.id;
            let activeStyle = "";
            let inactiveStyle = "bg-surface hover:bg-surface border-cardBorder text-secondaryText hover:text-primaryText shadow-xs";

            if (tab.color === "blue") {
              activeStyle = "bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400 font-black shadow-md shadow-blue-500/15";
            } else if (tab.color === "emerald") {
              activeStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-black shadow-md shadow-emerald-500/15";
            } else if (tab.color === "orange") {
              activeStyle = "bg-orange-500/10 border-orange-500 text-orange-600 dark:text-orange-400 font-black shadow-md shadow-orange-500/15";
            } else if (tab.color === "pink") {
              activeStyle = "bg-pink-500/10 border-pink-500 text-pink-600 dark:text-pink-400 font-black shadow-md shadow-pink-500/15";
            } else if (tab.color === "violet") {
              activeStyle = "bg-violet-500/10 border-violet-500 text-violet-600 dark:text-violet-400 font-black shadow-md shadow-violet-500/15";
            } else if (tab.color === "indigo") {
              activeStyle = "bg-indigo-500/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-black shadow-md shadow-indigo-500/15";
            }

            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`group relative flex flex-col items-center justify-center py-2 px-1.5 rounded-xl transition-all duration-200 active:scale-95 border-2 ${isActive ? activeStyle : inactiveStyle
                  }`}
              >
                <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                  <img
                    src={tab.iconUrl}
                    alt={tab.label}
                    className="w-full h-full object-contain"
                    loading="eager"
                  />
                </div>
                <span className="text-[11px] font-black uppercase tracking-tight truncate w-full text-center mt-0.5 leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop / Tablet Tabs Bar (Centered Floating Pill with Prominent 2D Icons) */}
        <div className="hidden sm:flex items-center justify-center w-full">
          <div className="inline-flex items-center gap-1.5 bg-surface/90 backdrop-blur-md p-1.5 rounded-full border border-cardBorder shadow-sm">
            {APP_TABS.filter((tab) => {
              if (tab.id === "fun" && !platformSettings.show_fun_tab) return false;
              if (tab.id === "offers" && !platformSettings.show_offers_tab) return false;
              if (tab.id === "institutes" && !platformSettings.show_institutes_tab) return false;
              return true;
            }).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`group relative flex items-center justify-center gap-2.5 px-5 py-2 rounded-full font-black text-sm transition-all duration-200 active:scale-95 ${isActive
                    ? "bg-[#5B4EE4] text-white shadow-lg shadow-[#5B4EE4]/35 scale-[1.02]"
                    : "text-secondaryText hover:text-primaryText hover:bg-mainBg"
                    }`}
                >
                  <div className="w-8 h-8 shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-115">
                    <img
                      src={tab.iconUrl}
                      alt={tab.label}
                      className="w-full h-full object-contain"
                      loading="eager"
                    />
                  </div>
                  <span className="whitespace-nowrap font-extrabold">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3B. COMPACT THINGS TO DO VIDEO BUTTON / BANNER (Admin Toggleable) */}
      {/* ========================================================================= */}
      {platformSettings?.show_things_to_do !== false && (
        <section className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 pt-2 pb-1">
          <div
            onClick={() => navigate("/explore")}
            style={{
              WebkitMaskImage: "-webkit-radial-gradient(white, black)",
              transform: "translateZ(0)",
            }}
            className="group relative w-full h-14 sm:h-16 rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:shadow-indigo-500/15 border border-indigo-500/30 hover:border-indigo-500/80 transition-all duration-300 cursor-pointer flex items-center justify-between px-3 sm:px-5 bg-zinc-950 isolate active:scale-[0.995]"
          >
            {/* Background Looping Creative Video */}
            <video
              ref={thingsVideoRef}
              autoPlay
              loop
              muted
              defaultMuted
              playsInline
              preload="metadata"
              poster="https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80"
              onPlay={(e) => {
                e.currentTarget.muted = true;
                e.currentTarget.volume = 0;
              }}
              onLoadedMetadata={(e) => {
                e.currentTarget.muted = true;
                e.currentTarget.volume = 0;
              }}
              className="absolute inset-0 w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 ease-out opacity-100 pointer-events-none"
              src={
                platformSettings.things_to_do_video_url ||
                "https://vjs.zencdn.net/v/oceans.mp4"
              }
            />

            {/* Left Content: Clean Icon + Title in Sleek Frosted Glass Capsule (No dark wash on video) */}
            <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 min-w-0 pr-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-xl sm:rounded-2xl border border-white/20 shadow-md">
              <div className="relative shrink-0 flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-[#5B4EE4] shadow-md border border-white/20 group-hover:scale-105 transition-transform">
                <Compass size={16} className="text-white" />
              </div>

              <div className="flex flex-col justify-center min-w-0">
                <div className="flex items-center gap-1.5 truncate">
                  <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate group-hover:text-indigo-200 transition-colors drop-shadow-sm">
                    Things to Do in Ahmedabad
                  </h3>
                  <span className="hidden md:inline text-xs text-white/80 font-normal truncate">
                    — Cafes, hangout spots &amp; weekend plans
                  </span>
                </div>
              </div>
            </div>

            {/* Right Action Button */}
            <div className="relative z-10 shrink-0">
              <div className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white text-zinc-950 font-bold text-xs sm:text-sm shadow-md flex items-center gap-1 sm:gap-1.5 group-hover:bg-[#5B4EE4] group-hover:text-white transition-all duration-300">
                <span>Explore</span>
                <ChevronRight
                  size={15}
                  strokeWidth={2.5}
                  className="text-[#5B4EE4] group-hover:text-white group-hover:translate-x-1 transition-all"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 4. DYNAMIC SEARCH BAR */}
      {/* ========================================================================= */}
      <section className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 py-2">
        <div className="relative w-full">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-tertiaryText pointer-events-none"
          />
          <input
            type="text"
            placeholder={
              activeTab === "pg"
                ? "Search PGs by name, area, sharing, or landmarks..."
                : activeTab === "flat"
                  ? "Search Flats by society, area, BHK, or furnishing..."
                  : activeTab === "tiffin"
                    ? "Search Tiffins by provider, cuisine, diet, or area..."
                    : activeTab === "fun"
                      ? "Search events, weekend trips, parties, workshops..."
                      : activeTab === "offers"
                        ? "Search student discounts, food offers, brand deals..."
                        : activeTab === "institutes"
                          ? "Search coaching institutes, colleges, or courses..."
                          : "Search directory across PGs, flats, tiffins, fun & more..."
            }
            value={filters.searchQuery}
            onChange={(e) =>
              setFilters({ ...filters, searchQuery: e.target.value })
            }
            className="w-full bg-surface border border-cardBorder rounded-2xl pl-11 pr-10 py-3.5 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] focus:ring-2 focus:ring-[#5B4EE4]/20 shadow-sm transition-all placeholder:text-tertiaryText placeholder:font-medium"
          />
          {filters.searchQuery && (
            <button
              onClick={() => setFilters({ ...filters, searchQuery: "" })}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-tertiaryText hover:text-primaryText hover:bg-mainBg transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. STRUCTURED FILTERS TOOLBAR AS PER TAB (AMAZON STYLE) */}
      {/* ========================================================================= */}
      {activeTab !== "mixed" && (
        <section className="max-w-[1440px] w-full mx-auto px-4 lg:px-8 pb-3">
        {/* PG TAB FILTERS */}
        {activeTab === "pg" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col gap-2 sm:gap-2.5">
            {/* Primary Grid Row: 2 cols on mobile, 4 cols on desktop */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 w-full">
              {/* 1. Location */}
              <CityAreaSelector
                city={filters.city}
                area={filters.area}
                onSelectLocation={(c, a) => setFilters((prev) => ({ ...prev, city: c, area: a }))}
                uniqueCities={uniqueCities}
                filteredOperatingAreas={filteredOperatingAreas}
                className="w-full"
              />

              {/* 2. Food Facility */}
              <CustomSelect
                value={filters.foodIncluded}
                onChange={(val) => setFilters((prev) => ({ ...prev, foodIncluded: val }))}
                options={foodFacilityOptions}
                icon={Utensils}
                className="w-full"
              />

              {/* 3. Budget */}
              <CustomSelect
                value={filters.maxRent}
                onChange={(val) => setFilters((prev) => ({ ...prev, maxRent: parseInt(val) }))}
                options={pgBudgetOptions}
                className="w-full"
              />

              {/* 4. Boys / Girls Toggle */}
              <GenderToggle
                value={filters.gender}
                onChange={(val) => setFilters((prev) => ({ ...prev, gender: val }))}
                className="w-full"
              />
            </div>

            {/* Quick Badges + Reset Row */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-cardBorder/60">
              <span className="text-[10px] font-black uppercase tracking-wider text-tertiaryText shrink-0 mr-1 hidden sm:inline">
                Badges:
              </span>
              {[
                {
                  id: "black",
                  label: "Premium",
                  icon: (
                    <Star
                      size={12}
                      className={
                        filters.badges.includes("black")
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-yellow-500 fill-yellow-500"
                      }
                    />
                  ),
                },
                {
                  id: "green",
                  label: "Prime Loc",
                  icon: (
                    <MapPin
                      size={12}
                      className={
                        filters.badges.includes("green")
                          ? "text-white"
                          : "text-emerald-500"
                      }
                    />
                  ),
                },
                {
                  id: "blue",
                  label: "Value Pick",
                  icon: (
                    <ShieldCheck
                      size={12}
                      className={
                        filters.badges.includes("blue")
                          ? "text-white"
                          : "text-blue-500"
                      }
                    />
                  ),
                },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      badges: prev.badges.includes(b.id)
                        ? prev.badges.filter((x) => x !== b.id)
                        : [...prev.badges, b.id],
                    }))
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 shadow-xs cursor-pointer shrink-0 ${filters.badges.includes(b.id)
                    ? "bg-[#5B4EE4] text-white border-[#5B4EE4]"
                    : "bg-mainBg text-secondaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:text-primaryText"
                    }`}
                >
                  {b.icon} {b.label}
                </button>
              ))}

              {/* Reset All Filters Button: placed right with badges, no ml-auto */}
              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* FLAT TAB FILTERS */}
        {activeTab === "flat" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col gap-2 sm:gap-2.5">
            {/* Primary Grid: 2 cols on mobile, 3 cols on tablet, 6 cols on desktop */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 w-full">
              {/* 1. Location */}
              <CityAreaSelector
                city={filters.city}
                area={filters.area}
                onSelectLocation={(c, a) => setFilters((prev) => ({ ...prev, city: c, area: a }))}
                uniqueCities={uniqueCities}
                filteredOperatingAreas={filteredOperatingAreas}
                className="w-full"
              />

              {/* 2. Flat Type */}
              <CustomSelect
                value={filters.flatType}
                onChange={(val) => setFilters((prev) => ({ ...prev, flatType: val }))}
                options={flatTypeOptions}
                icon={HomeIcon}
                className="w-full"
              />

              {/* 3. BHK */}
              <CustomSelect
                value={filters.bhk}
                onChange={(val) => setFilters((prev) => ({ ...prev, bhk: val }))}
                options={bhkOptions}
                className="w-full"
              />

              {/* 4. Furnishing */}
              <CustomSelect
                value={filters.furnishing}
                onChange={(val) => setFilters((prev) => ({ ...prev, furnishing: val }))}
                options={furnishingOptions}
                className="w-full"
              />

              {/* 5. Budget */}
              <CustomSelect
                value={filters.maxRent}
                onChange={(val) => setFilters((prev) => ({ ...prev, maxRent: parseInt(val) }))}
                options={flatBudgetOptions}
                className="w-full"
              />

              {/* 6. Boys / Girls Toggle */}
              <GenderToggle
                value={filters.gender}
                onChange={(val) => setFilters((prev) => ({ ...prev, gender: val }))}
                className="w-full"
              />
            </div>

            {/* Reset All Filters Button: placed cleanly on the left */}
            {isAnyFilterActive && (
              <div className="flex items-center pt-1.5 border-t border-cardBorder/60">
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TIFFIN TAB FILTERS */}
        {activeTab === "tiffin" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5">
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
              {/* 1. Location */}
              <CityAreaSelector
                city={filters.city}
                area={filters.area}
                onSelectLocation={(c, a) => setFilters((prev) => ({ ...prev, city: c, area: a }))}
                uniqueCities={uniqueCities}
                filteredOperatingAreas={filteredOperatingAreas}
                className="w-full sm:w-[200px]"
              />

              {/* 2. Diet */}
              <CustomSelect
                value={filters.diet}
                onChange={(val) => setFilters((prev) => ({ ...prev, diet: val }))}
                options={tiffinDietOptions}
                icon={Utensils}
                className="w-full sm:w-[170px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-cardBorder/60 sm:border-l sm:pl-2.5 sm:border-cardBorder/60">
              {/* 3. Jain Food Available */}
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    jainRequired: !prev.jainRequired,
                  }))
                }
                className={`h-[38px] flex items-center gap-1.5 px-3.5 rounded-full text-xs font-bold border transition-all active:scale-95 shadow-xs cursor-pointer ${filters.jainRequired
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-mainBg text-secondaryText border-cardBorder hover:border-emerald-500/50 hover:text-primaryText"
                  }`}
              >
                <Leaf size={12} />
                <span>Jain Food Available</span>
              </button>

              {/* Reset All Filters Button */}
              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="h-[38px] flex items-center gap-1.5 px-3.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* FUN TAB FILTERS */}
        {activeTab === "fun" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col gap-2.5">
            {/* Top Toolbar: Location, Fun Type Toggle, Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <CityAreaSelector
                city={filters.city}
                area={filters.area}
                onSelectLocation={(c, a) => setFilters((prev) => ({ ...prev, city: c, area: a }))}
                uniqueCities={uniqueCities}
                filteredOperatingAreas={filteredOperatingAreas}
                className="w-full sm:w-[220px]"
              />

              <button
                type="button"
                onClick={() => setFilters({ ...filters, funType: "all", funCategory: "all" })}
                className={`h-[38px] px-4 text-xs font-black rounded-xl transition-all shadow-xs cursor-pointer ${filters.funType === "all"
                  ? "bg-[#5B4EE4] text-white shadow-sm"
                  : "bg-mainBg text-secondaryText border border-cardBorder hover:text-primaryText hover:border-[#5B4EE4]/50"
                  }`}
              >
                All Fun & Activities
              </button>
              <button
                type="button"
                onClick={() => setFilters({ ...filters, funType: "trip", funCategory: "all" })}
                className={`h-[38px] flex items-center gap-1.5 px-4 text-xs font-black rounded-xl transition-all shadow-xs cursor-pointer ${filters.funType === "trip"
                  ? "bg-[#5B4EE4] text-white shadow-sm"
                  : "bg-mainBg text-secondaryText border border-cardBorder hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50"
                  }`}
              >
                <MapIcon size={14} />
                <span>Trips & Treks</span>
              </button>
              <button
                type="button"
                onClick={() => setFilters({ ...filters, funType: "event", funCategory: "all" })}
                className={`h-[38px] flex items-center gap-1.5 px-4 text-xs font-black rounded-xl transition-all shadow-xs cursor-pointer ${filters.funType === "event"
                  ? "bg-pink-500 text-white shadow-sm"
                  : "bg-mainBg text-secondaryText border border-cardBorder hover:text-pink-500 hover:border-pink-500/50"
                  }`}
              >
                <Ticket size={14} />
                <span>Events & Parties</span>
              </button>

              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="h-[38px] flex items-center gap-1.5 px-3.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              )}
            </div>

            {/* Horizontal Scrolling Fun Category Chips Row */}
            <div className="pt-2 border-t border-cardBorder/60">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 scroll-smooth">
                {/* 'All Categories' Chip */}
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, funCategory: "all" }))}
                  className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                    !filters.funCategory || filters.funCategory === "all"
                      ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                      : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                  }`}
                >
                  <img
                    src={getFunCategoryImg("all")}
                    alt="All Categories"
                    className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                      !filters.funCategory || filters.funCategory === "all"
                        ? "ring-2 ring-white/60"
                        : "ring-1 ring-cardBorder/80"
                    }`}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_FUN_CATEGORY_IMG;
                    }}
                  />
                  <span className="whitespace-nowrap">All Categories</span>
                </button>

                {/* Dynamic Category Chips */}
                {displayedFunCategories.map((cat) => {
                  const isSelected = filters.funCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          funCategory: isSelected ? "all" : cat,
                        }))
                      }
                      className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                        isSelected
                          ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                          : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                      }`}
                    >
                      <img
                        src={getFunCategoryImg(cat)}
                        alt={cat}
                        className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                          isSelected
                            ? "ring-2 ring-white/60"
                            : "ring-1 ring-cardBorder/80"
                        }`}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_FUN_CATEGORY_IMG;
                        }}
                      />
                      <span className="whitespace-nowrap">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* OFFERS TAB FILTERS */}
        {activeTab === "offers" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col gap-2.5">
            {/* Horizontal Scrolling Offer Category Chips Row */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 scroll-smooth">
              {/* 'All Categories' Chip */}
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, offerCategory: "all" }))}
                className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  !filters.offerCategory || filters.offerCategory === "all"
                    ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                    : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                }`}
              >
                <img
                  src={getOfferCategoryImg("all")}
                  alt="All Categories"
                  className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                    !filters.offerCategory || filters.offerCategory === "all"
                      ? "ring-2 ring-white/60"
                      : "ring-1 ring-cardBorder/80"
                  }`}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_OFFER_CATEGORY_IMG;
                  }}
                />
                <span className="whitespace-nowrap">All Categories</span>
              </button>

              {/* Dynamic Offer Category Chips */}
              {availableOfferCategories.map((cat) => {
                const isSelected = filters.offerCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        offerCategory: isSelected ? "all" : cat,
                      }))
                    }
                    className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                      isSelected
                        ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                        : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                    }`}
                  >
                    <img
                      src={getOfferCategoryImg(cat)}
                      alt={cat}
                      className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                        isSelected
                          ? "ring-2 ring-white/60"
                          : "ring-1 ring-cardBorder/80"
                      }`}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_OFFER_CATEGORY_IMG;
                      }}
                    />
                    <span className="whitespace-nowrap">{cat}</span>
                  </button>
                );
              })}

              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="h-[34px] flex items-center gap-1.5 px-3.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer ml-1"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* INSTITUTES TAB FILTERS */}
        {activeTab === "institutes" && (
          <div className="bg-surface border border-cardBorder rounded-2xl p-2.5 sm:p-3.5 shadow-sm flex flex-col gap-2.5">
            {/* Top Toolbar: Location, Offers, Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <CityAreaSelector
                city={filters.city}
                area={filters.area}
                onSelectLocation={(c, a) => setFilters((prev) => ({ ...prev, city: c, area: a }))}
                uniqueCities={uniqueCities}
                filteredOperatingAreas={filteredOperatingAreas}
                className="w-full sm:w-[220px]"
              />

              {/* Quick Toggle: Only Institutes with Offers Running */}
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, onlyOffers: !prev.onlyOffers }))}
                className={`h-[38px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-bold border transition-all active:scale-95 shadow-xs cursor-pointer ${
                  filters.onlyOffers
                    ? "bg-rose-500 text-white border-rose-500 font-black shadow-sm"
                    : "bg-mainBg text-secondaryText border-cardBorder hover:border-rose-500/50 hover:text-primaryText"
                }`}
              >
                <Sparkles size={12} className={filters.onlyOffers ? "text-white" : "text-amber-500"} />
                <span>Offers Running</span>
              </button>

              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={() => setFilters(defaultFilters)}
                  className="h-[38px] flex items-center gap-1.5 px-3.5 rounded-full text-xs font-black text-rose-600 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <X size={13} />
                  <span>Reset All</span>
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                </button>
              )}
            </div>

            {/* Horizontal Scrolling Institute Category Chips Row */}
            <div className="pt-2 border-t border-cardBorder/60">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 scroll-smooth">
                {/* 'All Categories' Chip */}
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, instituteCategory: "all" }))}
                  className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                    filters.instituteCategory === "all"
                      ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                      : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                  }`}
                >
                  <img
                    src={getInstituteCategoryImg("all")}
                    alt="All Categories"
                    className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                      filters.instituteCategory === "all"
                        ? "ring-2 ring-white/60"
                        : "ring-1 ring-cardBorder/80"
                    }`}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_INSTITUTE_CATEGORY_IMG;
                    }}
                  />
                  <span className="whitespace-nowrap">All Categories</span>
                </button>

                {/* Dynamic Category Chips */}
                {availableInstituteCategories.map((cat) => {
                  const isSelected = filters.instituteCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          instituteCategory: isSelected ? "all" : cat,
                        }))
                      }
                      className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                        isSelected
                          ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm font-black"
                          : "bg-mainBg text-secondaryText hover:text-primaryText border-cardBorder hover:border-[#5B4EE4]/50 hover:bg-cardBg"
                      }`}
                    >
                      <img
                        src={getInstituteCategoryImg(cat)}
                        alt={cat}
                        className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                          isSelected
                            ? "ring-2 ring-white/60"
                            : "ring-1 ring-cardBorder/80"
                        }`}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_INSTITUTE_CATEGORY_IMG;
                        }}
                      />
                      <span className="whitespace-nowrap">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        </section>
      )}



      {/* FEED CONTENT */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-2 w-full flex-grow">
        {loading ? (
          activeTab === "mixed" ? (
            <HomeMixedFeedSkeleton />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 w-full animate-in fade-in duration-300">
              {[...Array(8)].map((_, i) => (
                <PropertyCardSkeleton key={i} viewType="grid" />
              ))}
            </div>
          )
        ) : activeTab === "mixed" ? (
          (() => {
            const isMixedEmpty =
              mixedData.offers.length === 0 &&
              mixedData.pgs.length === 0 &&
              mixedData.fun.length === 0 &&
              mixedData.tiffins.length === 0 &&
              mixedData.institutes.length === 0;

            if (isMixedEmpty) {
              return (
                <div className="flex flex-col items-center justify-center py-16 text-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 bg-surface border border-cardBorder rounded-full flex items-center justify-center mb-4 shadow-sm">
                    <Search size={28} className="text-tertiaryText opacity-50" />
                  </div>
                  <h2 className="text-lg font-black text-primaryText mb-1">
                    No results found
                  </h2>
                  <p className="text-xs text-secondaryText mb-4 max-w-sm">
                    {filters.area !== "all"
                      ? `No featured stays or services found in ${filters.area}.`
                      : "Try selecting a different area or adjusting your search."}
                  </p>
                  <button
                    onClick={() => setFilters(defaultFilters)}
                    className="bg-[#5B4EE4] text-white px-5 py-2 rounded-xl font-black text-xs shadow-md hover:bg-[#4a3ecc] transition-all cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              );
            }

            return (
              <div className="flex flex-col gap-3.5 sm:gap-5 mt-1 mb-6">
                {/* 1. OFFERS */}
                {mixedData.offers.length > 0 && (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2 px-1">
                      <img src="/tab-icons/offers.png" alt="Offers" className="w-5.5 h-5.5 object-contain" />
                      <h2 className="text-base sm:text-lg font-black text-primaryText">
                        Exclusive Deals Near You
                      </h2>
                    </div>
                    <CarouselRow>
                      {mixedData.offers.map((item, idx) =>
                        renderCard(item, idx, "horizontal")
                      )}
                      <ViewMoreCard
                        label="All Deals"
                        onClick={() => handleTabChange("offers")}
                      />
                    </CarouselRow>
                  </div>
                )}

                {/* 2. FUN (Events & Trips) */}
                {mixedData.fun.length > 0 && (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2 px-1">
                      <img src="/tab-icons/fun.png" alt="Fun" className="w-5.5 h-5.5 object-contain" />
                      <h2 className="text-base sm:text-lg font-black text-primaryText">
                        Upcoming Experiences & Trips
                      </h2>
                    </div>
                    <CarouselRow>
                      {mixedData.fun.map((item, idx) =>
                        renderCard(item, idx, "horizontal")
                      )}
                      <ViewMoreCard
                        label="All Events"
                        onClick={() => handleTabChange("fun")}
                      />
                    </CarouselRow>
                  </div>
                )}

                {/* 3. INSTITUTES */}
                {mixedData.institutes.length > 0 && (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2 px-1">
                      <img src="/tab-icons/institutes.png" alt="Institutes" className="w-5.5 h-5.5 object-contain" />
                      <h2 className="text-base sm:text-lg font-black text-primaryText">
                        Top Institutes
                      </h2>
                    </div>
                    <CarouselRow>
                      {mixedData.institutes.map((item, idx) =>
                        renderCard(item, idx, "horizontal")
                      )}
                      <ViewMoreCard
                        label="All Institutes"
                        onClick={() => handleTabChange("institutes")}
                      />
                    </CarouselRow>
                  </div>
                )}

                {/* 4. TIFFINS */}
                {mixedData.tiffins.length > 0 && (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2 px-1">
                      <img src="/tab-icons/tiffin.png" alt="Tiffins" className="w-5.5 h-5.5 object-contain" />
                      <h2 className="text-base sm:text-lg font-black text-primaryText">
                        Home-style Food
                      </h2>
                    </div>
                    <CarouselRow>
                      {mixedData.tiffins.map((item, idx) =>
                        renderCard(item, idx, "horizontal")
                      )}
                      <ViewMoreCard
                        label="All Tiffins"
                        onClick={() => handleTabChange("tiffin")}
                      />
                    </CarouselRow>
                  </div>
                )}

                {/* 5. ACCOMMODATIONS */}
                {mixedData.pgs.length > 0 && (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2 px-1">
                      <img src="/tab-icons/pg.png" alt="Accommodations" className="w-5.5 h-5.5 object-contain" />
                      <h2 className="text-base sm:text-lg font-black text-primaryText">
                        Handpicked Stays
                      </h2>
                    </div>
                    <CarouselRow>
                      {mixedData.pgs.map((item, idx) =>
                        renderCard(item, idx, "horizontal")
                      )}
                      <ViewMoreCard
                        label="All Stays"
                        onClick={() => handleTabChange("pg")}
                      />
                    </CarouselRow>
                  </div>
                )}
              </div>
            );
          })()
        ) : feedError && !loading && listings.length === 0 ? (
          /* NETWORK ERROR RETRY FALLBACK */
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full flex items-center justify-center mb-4 shadow-sm">
              <Info size={28} />
            </div>
            <h2 className="text-xl font-bold text-primaryText mb-1.5">
              Network Busy or Slow Connection
            </h2>
            <p className="text-sm text-secondaryText mb-6 max-w-sm">
              We couldn't reach the server just now. Please tap below to try loading listings again.
            </p>
            <button
              onClick={() => {
                setFeedError(null);
                setPage(0);
                fetchFeedData(0, true);
              }}
              className="px-6 py-2.5 rounded-xl font-bold text-sm bg-[#5B4EE4] hover:bg-[#4a3ecc] text-white shadow-md active:scale-95 transition-all cursor-pointer"
            >
              Retry Loading
            </button>
          </div>
        ) : listings.length === 0 && unmatchedListings.length === 0 ? (
          /* EMPTY FALLBACK */
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-surface border border-cardBorder rounded-full flex items-center justify-center mb-5 shadow-sm">
              <Search size={36} className="text-tertiaryText opacity-50" />
            </div>
            <h2 className="text-xl font-black text-primaryText mb-2">
              No results found
            </h2>
            <p className="text-sm text-secondaryText mb-4 max-w-sm">
              {filters.area !== "all"
                ? `No listings currently match your criteria in ${filters.area}.`
                : "Try adjusting your filters or checking a different category."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {(activeTab === "pg" || activeTab === "flat") && (
                <button
                  onClick={() =>
                    setFilters({
                      ...filters,
                      gender:
                        filters.gender === "male_only"
                          ? "female_only"
                          : "male_only",
                    })
                  }
                  className="px-5 py-2.5 rounded-xl font-bold text-xs border border-[#5B4EE4] text-[#5B4EE4] bg-[#5B4EE4]/5 hover:bg-[#5B4EE4]/10 transition-all"
                >
                  Switch to {filters.gender === "male_only" ? "Girls" : "Boys"} Accommodations
                </button>
              )}
              <button
                onClick={() => {
                  setFilters(defaultFilters);
                  setSearchParams({ tab: activeTab });
                }}
                className="bg-[#5B4EE4] text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-md hover:bg-[#4a3ecc] transition-all"
              >
                Clear Filters
              </button>
            </div>
          </div>
        ) : (
          /* STANDARD CATEGORY FEED */
          <div className="flex flex-col gap-6">
            {(activeTab === "pg" || activeTab === "flat") &&
              featuredPGs.length > 0 && (
                <div className="mb-2 border-b border-cardBorder pb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <BadgeCheck size={18} className="text-blue-500" />
                    <h2 className="text-sm font-black text-primaryText uppercase tracking-widest">
                      Featured Accommodations
                    </h2>
                  </div>
                  <CarouselRow>
                    {featuredPGs.map((item, idx) =>
                      renderCard(item, idx, "horizontal")
                    )}
                    <ViewMoreCard
                      label="All Accommodations"
                      onClick={() => handleTabChange(activeTab === "flat" ? "flat" : "pg")}
                    />
                  </CarouselRow>
                </div>
              )}

            <div
              className={`grid gap-4 sm:gap-6 ${activeTab === "fun" ||
                activeTab === "offers" ||
                activeTab === "institutes"
                ? "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                }`}
            >
              {listings.map((item, index) => renderCard(item, index))}
            </div>

            {/* UNMATCHED "MIGHT LIKE" FALLBACKS */}
            {unmatchedListings.length > 0 && (
              <div className="mt-6 pt-6 border-t border-dashed border-cardBorder">
                <div className="flex flex-col mb-4">
                  <h2 className="text-sm font-black text-secondaryText uppercase tracking-widest">
                    You might also like
                  </h2>
                  <p className="text-xs text-tertiaryText">
                    These don't exactly match your selected badges, but are
                    great options.
                  </p>
                </div>
                <div
                  className={`grid gap-4 sm:gap-6 ${activeTab === "fun" ||
                    activeTab === "offers" ||
                    activeTab === "institutes"
                    ? "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    }`}
                >
                  {unmatchedListings.map((item, index) =>
                    renderCard(item, index)
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {loadingMore && (
          <div className="w-full flex justify-center py-6">
            <Loader2 className="animate-spin text-[#5B4EE4]" size={24} />
          </div>
        )}
      </div>
    </div>
  );
}
import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import {
  useSearchParams,
  useNavigate,
  Link,
  useLocation,
} from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  isEngineBusy,
  lockScrollForPath,
  startRouteTransition,
} from "../../lib/scrollRestorationEngine";
import { PropertyCardSkeleton } from "../../components/global/Skeletons";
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
  Truck,
  Leaf,
  Navigation,
  AlertCircle,
  Utensils,
  UtensilsCrossed,
  MapIcon,
  Check,
  ArrowUp,
  Info,
  ChevronLeft,
  ChevronRight,
  MapPinOff,
  Sparkles,
} from "lucide-react";
import PhoneVerificationModal from "../../components/auth/PhoneVerificationModal";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const MAP_LIBRARIES = ["places"];

// Known coordinate presets for major Gujarat cities
const CITY_COORDINATES = {
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Gandhinagar: { lat: 23.2156, lng: 72.6369 },
  Surat: { lat: 21.1702, lng: 72.8311 },
  Vadodara: { lat: 22.3072, lng: 73.1812 },
  Rajkot: { lat: 22.3039, lng: 70.8022 },
};

// --- GLOBALLY DEFINED FILTERS ---
const defaultFilters = {
  radiusKm: 3,
  maxRent: "",
  minRating: 0,
  gender: "all",
  foodIncluded: "all",
  sharing: "all",
  bhk: "all",
  furnishing: "all",
  occupantType: "all",
  flatState: "all",
  diet: "all",
  jainRequired: false,
  delivery: "all",
  badges: [],
};

// --- HAVERSINE DISTANCE CALCULATOR ---
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371e3;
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

// Format distance: meters if <1000m, km if >=1000m
const formatDistance = (meters) => {
  if (meters === undefined || meters === null || isNaN(meters)) return "";
  if (meters < 1000) {
    return `${Math.round(meters)}m away`;
  }
  return `${(meters / 1000).toFixed(1)} km away`;
};

// Currency formatter
const formatCurrency = (val) => {
  if (!val && val !== 0) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val);
};

const getImageUrl = (url) =>
  url
    ? url.startsWith("/seed-media/")
      ? url
      : url.startsWith("http")
      ? url
      : `${API_BASE}${url}`
    : null;

// Gender Pill
const renderGender = (pref) => {
  if (pref === "male_only")
    return (
      <span className="bg-blue-500/10 text-blue-600 border border-blue-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-xs">
        Boys Only
      </span>
    );
  if (pref === "female_only")
    return (
      <span className="bg-pink-500/10 text-pink-600 border border-pink-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-xs">
        Girls Only
      </span>
    );
  return (
    <span className="bg-purple-500/10 text-purple-600 border border-purple-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase shadow-xs">
      Unisex
    </span>
  );
};

// Occupant Pill (Intuitive human wording and natural pill styling)
const renderOccupant = (type) => {
  if (type === "students")
    return (
      <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs">
        Students Only
      </span>
    );
  if (type === "working_professionals")
    return (
      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs">
        Working Professionals
      </span>
    );
  return (
    <span className="bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs">
      Students & Professionals
    </span>
  );
};

// Badges on Lower Left of Image (matches Home.jsx)
const renderLowerLeftBadges = (badges) => {
  if (!badges || !Array.isArray(badges) || badges.length === 0) return null;
  return (
    <div className="absolute bottom-3 left-3 bg-white/20 dark:bg-black/50 backdrop-blur-md border border-white/40 dark:border-white/10 p-1 rounded-full flex items-center gap-1 z-20 shadow-md">
      {badges.includes("black") && (
        <div
          className="w-6 h-6 bg-black/90 rounded-full flex items-center justify-center shadow-xs"
          title="Premium"
        >
          <Star size={12} className="text-yellow-400 fill-yellow-400" />
        </div>
      )}
      {badges.includes("green") && (
        <div
          className="w-6 h-6 bg-emerald-500/95 rounded-full flex items-center justify-center shadow-xs"
          title="Prime Loc"
        >
          <MapPin size={12} className="text-white" />
        </div>
      )}
      {badges.includes("blue") && (
        <div
          className="w-6 h-6 bg-blue-500/95 rounded-full flex items-center justify-center shadow-xs"
          title="Value Pick"
        >
          <ShieldCheck size={12} className="text-white" />
        </div>
      )}
    </div>
  );
};

// Tiffin Badges
const renderDietBadge = (dietType) => {
  if (dietType === "pure_veg")
    return (
      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-xs">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Pure
        Veg
      </span>
    );
  if (dietType === "veg_nonveg_both")
    return (
      <span className="bg-red-500/10 text-red-600 border border-red-500/20 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-xs">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Veg &
        Non-Veg
      </span>
    );
  return null;
};

// --- CUSTOM STYLISH DROPDOWN (Matches Home.jsx design system) ---
const CustomSelect = ({
  value,
  onChange,
  options,
  icon: Icon,
  className = "",
  pill = false,
  compact = false,
  placeholder = "Select...",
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

  const selectedOption =
    options.find((o) => String(o.value) === String(value)) || options[0];
  const isDefault =
    value === "all" ||
    value === 0 ||
    value === "" ||
    value === options[0]?.value;

  if (pill) {
    return (
      <div className={`relative shrink-0 ${className}`} ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 ${
            compact ? "px-3 py-1.5 text-[11px]" : "px-3.5 py-1.5 text-xs"
          } font-bold rounded-full border transition-all shadow-xs outline-none cursor-pointer ${
            !isDefault
              ? "bg-[#5B4EE4]/10 text-[#5B4EE4] border-[#5B4EE4]"
              : "bg-surface text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
          }`}
        >
          {Icon && (
            <Icon
              size={compact ? 11 : 13}
              className={`${!isDefault ? "text-[#5B4EE4]" : "text-[#5B4EE4]"} shrink-0`}
            />
          )}
          <span className={compact ? "truncate max-w-[80px]" : "truncate"}>
            {selectedOption?.label || selectedOption?.value || placeholder}
          </span>
          <ChevronDown
            size={compact ? 12 : 13}
            className={`transition-transform duration-200 text-secondaryText shrink-0 ${
              open ? "rotate-180 text-[#5B4EE4]" : !isDefault ? "text-[#5B4EE4]" : ""
            }`}
          />
        </button>

        {open && (
          <div className="absolute top-full left-0 mt-2 min-w-[190px] w-max max-w-[260px] z-[250] bg-surface dark:bg-[#0c1427] border border-cardBorder rounded-2xl p-1.5 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95">
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#5B4EE4]/15 text-[#5B4EE4]"
                      : "text-primaryText hover:bg-mainBg"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check size={14} className="text-[#5B4EE4] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Standard box format (e.g. inside Drawer / Form)
  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm font-bold border flex items-center justify-between gap-1.5 transition-all outline-none cursor-pointer shadow-xs select-none text-left ${
          !isDefault
            ? "bg-[#5B4EE4]/10 text-[#5B4EE4] border-[#5B4EE4]"
            : "bg-mainBg text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
        }`}
      >
        <span className="truncate flex items-center gap-2">
          {Icon && (
            <Icon
              size={14}
              className={!isDefault ? "text-[#5B4EE4]" : "text-tertiaryText"}
            />
          )}
          <span className="truncate">
            {selectedOption?.label || selectedOption?.value || placeholder}
          </span>
        </span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 shrink-0 ${
            open
              ? "rotate-180 text-[#5B4EE4]"
              : !isDefault
              ? "text-[#5B4EE4]"
              : "text-tertiaryText"
          }`}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 w-full z-[250] bg-surface dark:bg-[#0c1427] border border-cardBorder rounded-2xl p-1.5 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95">
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#5B4EE4]/15 text-[#5B4EE4]"
                    : "text-primaryText hover:bg-mainBg"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check size={14} className="text-[#5B4EE4] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- UNIFIED CITY & AREA SELECTOR (Matches Home.jsx) ---
const CityAreaSelector = ({
  city,
  area,
  onSelectLocation,
  uniqueCities,
  filteredOperatingAreas,
  className = "",
  compact = false,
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
    <div className={`relative shrink-0 ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 ${
          compact ? "px-3 py-1.5 text-[11px]" : "px-3.5 py-1.5 text-xs"
        } font-bold rounded-full border transition-all shadow-xs outline-none cursor-pointer ${
          isFiltered
            ? "bg-[#5B4EE4]/10 text-[#5B4EE4] border-[#5B4EE4]"
            : "bg-surface text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
        }`}
      >
        <MapPin
          size={compact ? 11 : 13}
          className={`${isFiltered ? "text-[#5B4EE4]" : "text-tertiaryText"} shrink-0`}
        />
        <span className={compact ? "truncate max-w-[90px]" : "truncate max-w-[130px]"}>
          {displayText}
        </span>
        <ChevronDown
          size={compact ? 12 : 13}
          className={`transition-transform duration-200 text-secondaryText shrink-0 ${
            open ? "rotate-180 text-[#5B4EE4]" : isFiltered ? "text-[#5B4EE4]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-[310px] sm:w-[360px] z-[250] bg-surface dark:bg-[#0c1427] border border-cardBorder rounded-2xl p-3 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 flex flex-col gap-3 animate-in fade-in zoom-in-95">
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

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-secondaryText">
              Select City:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSelectLocation("all", "all")}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  city === "all"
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
                  onClick={() => onSelectLocation(c, "all")}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    city === c
                      ? "bg-[#5B4EE4] text-white shadow-xs"
                      : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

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
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  area === "all"
                    ? "bg-[#5B4EE4]/20 text-[#5B4EE4] border border-[#5B4EE4]/30"
                    : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                }`}
              >
                All Areas
              </button>
              {filteredOperatingAreas.map((a) => {
                const aName = a.area_name || a;
                const isSelected = area === aName;
                return (
                  <button
                    key={a.id || aName}
                    type="button"
                    onClick={() => {
                      onSelectLocation(a.city || city, aName);
                      setOpen(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#5B4EE4] text-white shadow-xs"
                        : "bg-mainBg text-secondaryText hover:text-primaryText border border-cardBorder"
                    }`}
                  >
                    {aName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- PRE-CONFIGURED FILTER OPTIONS ---
const foodFacilityOptions = [
  { value: "all", label: "All Food Options" },
  { value: "true", label: "With Food (Included)" },
  { value: "food_optional", label: "Food Optional" },
  { value: "false", label: "Without Food" },
];

const ratingOptions = [
  { value: 0, label: "Any Rating" },
  { value: 3, label: "3.0+ Stars" },
  { value: 4, label: "4.0+ Stars" },
  { value: 4.5, label: "4.5+ Stars" },
];

const sharingOptions = [
  { value: "all", label: "All Sharing Types" },
  { value: "single", label: "Single Sharing" },
  { value: "double", label: "Double Sharing" },
  { value: "triple", label: "Triple Sharing" },
  { value: "four", label: "4 Sharing" },
  { value: "five", label: "5 Sharing" },
  { value: "hall", label: "Hall Space" },
];

const occupantOptions = [
  { value: "all", label: "All Occupants" },
  { value: "students", label: "Students Only" },
  { value: "working_professionals", label: "Working Professionals Only" },
];

const bhkOptions = [
  { value: "all", label: "Any Configuration" },
  { value: "1 RK", label: "1 RK" },
  { value: "1 BHK", label: "1 BHK" },
  { value: "2 BHK", label: "2 BHK" },
  { value: "3 BHK", label: "3 BHK" },
  { value: "4 BHK", label: "4 BHK" },
];

const furnishingOptions = [
  { value: "all", label: "Any Furnishing" },
  { value: "fully_furnished", label: "Fully Furnished" },
  { value: "semi_furnished", label: "Semi Furnished" },
  { value: "unfurnished", label: "Unfurnished" },
];

const dietOptions = [
  { value: "all", label: "Any Diet" },
  { value: "pure_veg", label: "Pure Veg Only" },
  { value: "veg_nonveg_both", label: "Veg & Non-Veg Both" },
];

const deliveryOptions = [
  { value: "all", label: "Any Delivery Option" },
  { value: "free", label: "Free Delivery" },
  { value: "pickup", label: "Pickup Only" },
];

// App Tabs
const APP_TABS = [
  {
    id: "pg",
    icon: <Building2 size={16} className="sm:w-[18px] sm:h-[18px]" />,
    label: "PGs",
  },
  {
    id: "flat",
    icon: <HomeIcon size={16} className="sm:w-[18px] sm:h-[18px]" />,
    label: "Flats",
  },
  {
    id: "tiffin",
    icon: <Utensils size={16} className="sm:w-[18px] sm:h-[18px]" />,
    label: "Tiffins",
  },
];

export default function LocationSearch() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const targetLat = searchParams.get("lat");
  const targetLng = searchParams.get("lng");
  const urlLoc =
    searchParams.get("loc") ||
    searchParams.get("location") ||
    searchParams.get("q") ||
    searchParams.get("name") ||
    "";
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

  // Dynamic Cities & Operating Areas
  const [cities, setCities] = useState([]);
  const [operatingAreas, setOperatingAreas] = useState([]);
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedArea, setSelectedArea] = useState("all");
  const [selectedLocationName, setSelectedLocationName] = useState(
    urlLoc || (source === "gps" ? "Current Location" : "")
  );

  // Dropdown States
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);

  const cityDropdownRef = useRef(null);
  const areaDropdownRef = useRef(null);
  const searchContainerRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Search input state
  const [inputValue, setInputValue] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isLocating, setIsLocating] = useState(false);
  // Carousel ref and PC Left / Right arrow navigation
  const carouselRef = useRef(null);

  const scrollCarousel = (direction) => {
    if (!carouselRef.current) return;
    const cardWidth = 300;
    carouselRef.current.scrollBy({
      left: direction === "left" ? -cardWidth : cardWidth,
      behavior: "smooth",
    });
  };

  // Filters State
  const [activeTab, setActiveTab] = useState("pg");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: MAP_LIBRARIES,
    version: "weekly",
  });

  // Effective coordinates: URL lat/lng or default Ahmedabad coordinates
  const currentCenterLat = parseFloat(targetLat) || 23.0225;
  const currentCenterLng = parseFloat(targetLng) || 72.5714;

  const mapCenter = useMemo(
    () => ({
      lat: currentCenterLat,
      lng: currentCenterLng,
    }),
    [currentCenterLat, currentCenterLng]
  );

  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type, action });
      setTimeout(() => setToast(null), 3500);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (isEngineBusy()) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setShowScrollTop(y > 400);
      recordScroll(location.pathname + location.search, y);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [location.pathname, location.search]);

  useLayoutEffect(() => {
    const currentPath = location.pathname + location.search;
    const savedY = getSavedScroll(currentPath);
    if (typeof savedY === "number" && savedY > 0) {
      restoreScrollForRoute(currentPath, savedY);
    }
  }, [location.pathname, location.search]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  // 1. Fetch Dynamic Cities & Operating Areas from Supabase
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const { data: citiesData } = await supabase
          .from("cities")
          .select("name, display_order")
          .eq("is_active", true)
          .order("display_order", { ascending: true })
          .order("name", { ascending: true });

        const { data: areasData } = await supabase
          .from("operating_areas")
          .select("*")
          .eq("is_active", true)
          .order("area_name", { ascending: true });

        if (areasData) setOperatingAreas(areasData);

        if (citiesData && citiesData.length > 0) {
          setCities(citiesData.map((c) => c.name));
        } else if (areasData && areasData.length > 0) {
          const unique = [
            ...new Set(areasData.map((a) => a.city).filter(Boolean)),
          ].sort();
          setCities(unique);
        }
      } catch (err) {
        console.error("Error loading location metadata:", err);
      }
    };
    fetchLocations();
  }, []);

  // Sync selected location name from URL or reverse geocode if coordinates present
  useEffect(() => {
    const locParam =
      searchParams.get("loc") ||
      searchParams.get("q") ||
      searchParams.get("location") ||
      searchParams.get("name");
    if (locParam) {
      setSelectedLocationName(locParam);
      return;
    }

    if (source === "gps") {
      setSelectedLocationName("Current Location");
      return;
    }

    // If coordinates are provided in URL without location text, reverse geocode to get actual place name
    if (
      isLoaded &&
      targetLat &&
      targetLng &&
      !selectedLocationName &&
      window.google?.maps?.Geocoder
    ) {
      const geocoder = new window.google.maps.Geocoder();
      const latlng = { lat: parseFloat(targetLat), lng: parseFloat(targetLng) };
      geocoder.geocode({ location: latlng }, (results, status) => {
        if (status === "OK" && results && results[0]) {
          const localityComp = results[0].address_components?.find(
            (c) =>
              c.types.includes("sublocality") ||
              c.types.includes("locality") ||
              c.types.includes("neighborhood")
          );
          const name = localityComp
            ? localityComp.long_name
            : results[0].formatted_address?.split(",")[0] || "Selected Location";
          setSelectedLocationName(name);
        }
      });
    }
  }, [isLoaded, targetLat, targetLng, searchParams, source]);

  // Close search suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setSuggestions([]);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 2. Fetch User Favorites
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

  // 3. Fetch Listings from Supabase and calculate Haversine distance
  const checkAuthAndFetch = useCallback(async () => {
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
          .eq("status", "active")
          .limit(50);
      } else {
        query = supabase
          .from("pg_flat_listings")
          .select("*, listing_subscriptions (id, expiry_date, auto_delist_on_expiry, is_active), listing_media (url, is_primary), listing_amenities (food_included)")
          .eq("status", "active")
          .limit(50);

        if (activeTab === "flat") {
          query = query.in("listing_type", ["flat", "flatmate_spot"]);
        } else {
          query = query.eq("listing_type", "pg");
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      const todayStr = new Date().toISOString().split("T")[0];
      const validData = (data || []).filter((item) => {
        const sub = Array.isArray(item.listing_subscriptions)
          ? item.listing_subscriptions[0]
          : item.listing_subscriptions;
        if (sub && sub.auto_delist_on_expiry && sub.expiry_date && sub.expiry_date < todayStr) {
          return false;
        }
        return true;
      });

      const mapped = validData
        .map((item) => {
          const dist = calculateDistance(
            currentCenterLat,
            currentCenterLng,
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
  }, [currentCenterLat, currentCenterLng, activeTab]);

  useEffect(() => {
    checkAuthAndFetch();
    fetchUserFavorites();
  }, [checkAuthAndFetch]);

  // Geocoding effect if query exists in URL without coordinates
  useEffect(() => {
    if (isLoaded && searchQuery && (!targetLat || !targetLng)) {
      if (window.google?.maps?.Geocoder) {
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode(
          { address: searchQuery, componentRestrictions: { country: "in" } },
          (results, status) => {
            if (status === "OK" && results && results[0]) {
              const loc = results[0].geometry.location;
              navigate(
                `/location-search?lat=${loc.lat()}&lng=${loc.lng()}&q=${encodeURIComponent(
                  searchQuery
                )}&source=search`,
                { replace: true }
              );
            }
          }
        );
      }
    }
  }, [isLoaded, searchQuery, targetLat, targetLng, navigate]);

  // Filtered Operating Areas according to selected city
  const filteredOperatingAreas = useMemo(() => {
    if (selectedCity === "all") return operatingAreas;
    return operatingAreas.filter(
      (a) => a.city?.toLowerCase() === selectedCity.toLowerCase()
    );
  }, [operatingAreas, selectedCity]);

  // Handle City Selection
  const handleCitySelect = (cityName) => {
    setSelectedCity(cityName);
    setSelectedArea("all");
    setCityDropdownOpen(false);

    if (cityName === "all") {
      setSelectedLocationName("All Cities");
      return;
    }

    setSelectedLocationName(cityName);

    if (CITY_COORDINATES[cityName]) {
      const coords = CITY_COORDINATES[cityName];
      navigate(
        `/location-search?lat=${coords.lat}&lng=${coords.lng}&q=${encodeURIComponent(
          cityName
        )}&source=city`
      );
    } else if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode(
        { address: `${cityName}, Gujarat, India` },
        (results, status) => {
          if (status === "OK" && results && results[0]) {
            const loc = results[0].geometry.location;
            navigate(
              `/location-search?lat=${loc.lat()}&lng=${loc.lng()}&q=${encodeURIComponent(
                cityName
              )}&source=city`
            );
          }
        }
      );
    }
  };

  // Handle Area Selection
  const handleAreaSelect = (areaName) => {
    setSelectedArea(areaName);
    setAreaDropdownOpen(false);

    if (areaName === "all") {
      if (selectedCity !== "all") {
        handleCitySelect(selectedCity);
      }
      return;
    }

    const matchedArea = operatingAreas.find((a) => a.area_name === areaName);
    const cityName =
      matchedArea?.city || (selectedCity !== "all" ? selectedCity : (cities[0] || ""));

    const fullLocationText = cityName ? `${areaName}, ${cityName}` : areaName;
    setSelectedLocationName(fullLocationText);

    if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode(
        { address: `${areaName}, ${cityName}, India` },
        (results, status) => {
          if (status === "OK" && results && results[0]) {
            const loc = results[0].geometry.location;
            navigate(
              `/location-search?lat=${loc.lat()}&lng=${loc.lng()}&q=${encodeURIComponent(
                fullLocationText
              )}&source=area`
            );
          }
        }
      );
    }
  };

  // Autocomplete Input Change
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
        } catch (error) {
          console.error("Autocomplete error:", error);
        }
      }
    }, 300);
  };

  // Autocomplete Suggestion Selection - Strips input value
  const handleSelect = async (suggestion) => {
    const txt = suggestion.placePrediction.text.text;
    setInputValue("");
    setSuggestions([]);
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({ fields: ["location"] });
      const lat = place.location.lat();
      const lng = place.location.lng();
      setSelectedLocationName(txt);
      navigate(
        `/location-search?lat=${lat}&lng=${lng}&q=${encodeURIComponent(
          txt
        )}&source=search`
      );
    } catch (error) {
      console.error("Place fetch error:", error);
    }
  };

  // Search Submit Handler - Never wipes out coordinates
  const handleSearchSubmit = () => {
    const trimmed = inputValue.trim();

    if (!trimmed) {
      checkAuthAndFetch();
      return;
    }

    if (suggestions.length > 0) {
      handleSelect(suggestions[0]);
      return;
    }

    if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode(
        { address: trimmed, componentRestrictions: { country: "in" } },
        (results, status) => {
          if (status === "OK" && results && results[0]) {
            const loc = results[0].geometry.location;
            const formatted = results[0].formatted_address || trimmed;
            setInputValue("");
            setSelectedLocationName(formatted);
            navigate(
              `/location-search?lat=${loc.lat()}&lng=${loc.lng()}&q=${encodeURIComponent(
                formatted
              )}&source=search`
            );
          } else {
            showToast("Location not recognized. Please pick from autocomplete.", "error");
          }
        }
      );
      return;
    }

    setInputValue("");
  };

  // Geolocation Handler
  const handleUseCurrentLocation = () => {
    if ("geolocation" in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setIsLocating(false);
          setInputValue("");
          setSelectedLocationName("Your Current Location");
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
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const handleProtectedNavigate = async (url) => {
    const currentPath = location.pathname + location.search;
    lockScrollForPath(currentPath);
    startRouteTransition(currentPath);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) {
      sessionStorage.setItem("returnTo", url);
      navigate(`/login?redirect=${encodeURIComponent(url)}`, {
        state: { returnTo: url },
      });
      return;
    }
    navigate(url, { state: { from: currentPath } });
  };

  // Favorite handler
  const handleFavoriteClick = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      sessionStorage.setItem("returnTo", location.pathname + location.search);
      showToast("Please login to save favorites", "error");
      setTimeout(() => navigate("/login"), 1500);
      return;
    }

    const isFav = savedFavorites.has(id);
    setAnimatingHeart(id);
    setTimeout(() => setAnimatingHeart(null), 300);

    const payloadMatch =
      activeTab === "tiffin"
        ? { user_id: session.user.id, tiffin_id: id }
        : { user_id: session.user.id, listing_id: id };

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
        url: "/profile?section=activity",
      });
    }
  };

  // Toggle Badges in filters
  const toggleBadge = (badgeId) => {
    setFilters((prev) => ({
      ...prev,
      badges: prev.badges.includes(badgeId)
        ? prev.badges.filter((b) => b !== badgeId)
        : [...prev.badges, badgeId],
    }));
  };

  const clearFilters = () => setFilters(defaultFilters);

  // Active filter counter
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.maxRent) count++;
    if (filters.minRating > 0) count++;
    if (filters.foodIncluded !== "all") count++;
    if (filters.sharing !== "all") count++;
    if (filters.bhk !== "all") count++;
    if (filters.furnishing !== "all") count++;
    if (filters.occupantType !== "all") count++;
    if (filters.flatState !== "all") count++;
    if (filters.diet !== "all") count++;
    if (filters.jainRequired) count++;
    if (filters.delivery !== "all") count++;
    return count;
  }, [filters]);

  // Comprehensive Filter Engine
  const filteredListings = useMemo(() => {
    return listings.filter((l) => {
      // City & Area dropdown filters
      if (selectedCity !== "all") {
        if (!l.city || l.city.toLowerCase().trim() !== selectedCity.toLowerCase().trim()) {
          return false;
        }
      }
      if (selectedArea !== "all") {
        if (!l.locality) return false;
        const locLower = l.locality.toLowerCase().trim();
        const areaLower = selectedArea.toLowerCase().trim();
        if (
          locLower !== areaLower &&
          !locLower.includes(areaLower) &&
          !areaLower.includes(locLower)
        ) {
          return false;
        }
      }

      // Max Rent
      if (filters.maxRent) {
        const itemPrice = l.price_monthly_min || 0;
        if (itemPrice > Number(filters.maxRent)) return false;
      }

      // Min Rating
      if (
        filters.minRating > 0 &&
        (Number(l.rating_overall) || 0) < filters.minRating
      ) {
        return false;
      }

      // Tiffin Specific
      if (activeTab === "tiffin") {
        if (filters.diet !== "all" && l.food_type !== filters.diet) return false;
        if (filters.jainRequired && !l.jain_available) return false;
        if (
          filters.delivery === "free" &&
          (!l.delivery_available || l.delivery_charges > 0)
        )
          return false;
        if (filters.delivery === "available" && !l.delivery_available)
          return false;
        if (filters.delivery === "pickup" && l.delivery_available) return false;
      } else {
        // Gender filter: Unisex listings are shown in BOTH boys and girls searches
        if (filters.gender === "male_only") {
          if (
            l.gender_preference !== "male_only" &&
            l.gender_preference !== "any"
          ) {
            return false;
          }
        }
        if (filters.gender === "female_only") {
          if (
            l.gender_preference !== "female_only" &&
            l.gender_preference !== "any"
          ) {
            return false;
          }
        }

        // Badge filters
        if (filters.badges.length > 0) {
          if (!l.badges || !filters.badges.some((b) => l.badges.includes(b)))
            return false;
        }

        // Food included filter
        if (filters.foodIncluded !== "all") {
          const isFoodIncluded =
            l.listing_amenities?.food_included === true ||
            (Array.isArray(l.listing_amenities) &&
              l.listing_amenities[0]?.food_included === true);
          const isFoodOptional = l.food_optional === true;

          if (filters.foodIncluded === "true" && !isFoodIncluded) return false;
          if (filters.foodIncluded === "food_optional" && !isFoodOptional)
            return false;
          if (
            filters.foodIncluded === "false" &&
            (isFoodIncluded || isFoodOptional)
          )
            return false;
        }

        // Sharing filter
        if (filters.sharing !== "all") {
          if (
            !l.sharing_types ||
            !Array.isArray(l.sharing_types) ||
            !l.sharing_types.includes(filters.sharing)
          )
            return false;
        }

        // Occupant type filter
        if (filters.occupantType !== "all") {
          if (
            l.occupant_type !== filters.occupantType &&
            l.occupant_type !== "both"
          )
            return false;
        }

        // Flat specific
        if (activeTab === "flat") {
          if (filters.flatState === "empty" && l.listing_type !== "flat")
            return false;
          if (
            filters.flatState === "shared" &&
            l.listing_type !== "flatmate_spot"
          )
            return false;
          if (filters.bhk !== "all" && l.bhk_type !== filters.bhk) return false;
          if (
            filters.furnishing !== "all" &&
            l.furnishing_status !== filters.furnishing
          )
            return false;
        }
      }
      return true;
    });
  }, [listings, activeTab, filters, selectedCity, selectedArea]);

  const MAX_SERVICE_RADIUS_METERS = 25 * 1000; // 25 km threshold

  // Radius filtering
  const radiusMeters = filters.radiusKm * 1000;
  const inRadius = useMemo(
    () => filteredListings.filter((l) => l.dist_meters <= radiusMeters),
    [filteredListings, radiusMeters]
  );

  // Outside user's selected radius, but strictly capped at 25km max (never show listings 180km away!)
  const outOfRadius = useMemo(
    () =>
      filteredListings.filter(
        (l) => l.dist_meters > radiusMeters && l.dist_meters <= MAX_SERVICE_RADIUS_METERS
      ),
    [filteredListings, radiusMeters]
  );

  // Check if not a single location exists within a 25km radius from searched location
  const isOutOfServiceArea = useMemo(() => {
    if (listings.length === 0) return false;
    return listings.every((l) => l.dist_meters > MAX_SERVICE_RADIUS_METERS);
  }, [listings]);

  // Separate Featured vs Standard Listings
  // "only those which lies in user's search radius or in selected area and are featured too"
  const featuredListings = useMemo(() => {
    return filteredListings.filter((l) => {
      const isFeat = l.is_featured_on_home === true || l.is_featured === true;
      if (!isFeat) return false;

      const inSearchRadius = l.dist_meters <= radiusMeters;
      const inSelectedArea =
        selectedArea !== "all" &&
        l.locality &&
        (l.locality.toLowerCase().includes(selectedArea.toLowerCase().trim()) ||
          selectedArea.toLowerCase().trim().includes(l.locality.toLowerCase()));

      return inSearchRadius || inSelectedArea;
    });
  }, [filteredListings, radiusMeters, selectedArea]);

  const standardListings = useMemo(() => {
    // Show all listings within search radius sorted by distance (including featured properties)
    return [...inRadius].sort((a, b) => (a.dist_meters || 0) - (b.dist_meters || 0));
  }, [inRadius]);

  // Highlighted Search Panel text
  const displayLocation =
    selectedLocationName ||
    searchQuery ||
    (selectedCity !== "all"
      ? selectedCity
      : cities.length > 0
      ? cities[0]
      : "Selected Area");

  // Render Compact Card for Featured Carousel (Instagram Suggestion Style)
  const renderCompactCard = (item) => {
    const isTiffin = activeTab === "tiffin";
    const primaryMedia = isTiffin
      ? item.tiffin_media?.find((m) => m.is_primary) || item.tiffin_media?.[0]
      : item.listing_media?.find((m) => m.is_primary) || item.listing_media?.[0];
    const coverImg = primaryMedia
      ? getImageUrl(primaryMedia.url)
      : "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80";
    const titleText = isTiffin ? item.provider_name : item.title;
    const linkUrl = isTiffin
      ? `/tiffins/view/${item.id}`
      : `/accommodations/view/${item.id}`;
    const isFav = savedFavorites.has(item.id);
    const isAnimating = animatingHeart === item.id;

    return (
      <div
        key={`feat-${item.id}`}
        onClick={() => handleProtectedNavigate(linkUrl)}
        className="w-[260px] sm:w-[280px] shrink-0 snap-start bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-[#5B4EE4]/50 transition-all duration-300 cursor-pointer relative"
      >
        <div className="relative h-40 sm:h-44 w-full bg-mainBg overflow-hidden shrink-0">
          <img
            src={coverImg}
            alt={titleText}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity"></div>

          {/* Top-left: Verified Badge */}
          <div
            className="absolute top-2.5 left-2.5 w-7 h-7 bg-[#2563eb] rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(37,99,235,0.4)] border border-white/20 z-20"
            title="Verified Property"
          >
            <BadgeCheck className="text-[#2563eb] fill-white w-4 h-4" />
          </div>

          {/* Top-right: Heart Favorite button */}
          <button
            onClick={(e) => handleFavoriteClick(e, item.id)}
            className="absolute top-2.5 right-2.5 bg-black/50 backdrop-blur-md hover:bg-black/75 p-2 rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer"
            title="Save to favorites"
          >
            <Heart
              size={17}
              className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                } ${isFav
                  ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                  : "text-white"
                }`}
            />
          </button>

          {/* Lower-left: Badges */}
          {!isTiffin &&
            item.badges?.length > 0 &&
            renderLowerLeftBadges(item.badges)}

          {/* Lower-right: Distance Pill */}
          <div className="absolute bottom-2.5 right-2.5 bg-black/75 backdrop-blur-md border border-white/20 text-white px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 z-20">
            <Navigation size={10} className="text-sky-400 fill-sky-400/30" />
            <span>{formatDistance(item.dist_meters)}</span>
          </div>
        </div>

        <div className="p-3.5 flex flex-col flex-grow gap-2 z-10 bg-surface">
          <div className="flex justify-between items-start gap-1.5">
            <h3 className="font-black text-sm text-primaryText leading-tight line-clamp-1">
              {titleText}
            </h3>
            <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-[10px] text-amber-600 font-black shrink-0 shadow-xs">
              <Star size={10} className="fill-amber-500 text-amber-500" />
              <span>{Number(item.rating_overall) > 0 ? item.rating_overall : "New"}</span>
            </div>
          </div>

          <p className="text-[11px] font-bold text-secondaryText flex items-center gap-1.5 truncate">
            <MapPin size={11} className="shrink-0 text-[#5B4EE4]" />
            <span className="truncate">
              {item.locality}, {item.city}
            </span>
          </p>

          <div className="flex items-center gap-1.5 flex-wrap mt-auto pt-2 border-t border-cardBorder">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-secondaryText uppercase tracking-wider">
                Monthly Rent
              </span>
              <span className="text-sm font-black text-primaryText leading-none mt-0.5">
                {formatCurrency(item.price_monthly_min)}
                <span className="text-[10px] font-bold text-secondaryText ml-0.5">/mo</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render Full Accommodation Card matching Home.jsx design consistency
  const renderAccommodationCard = (item) => {
    const isTiffin = activeTab === "tiffin";
    const primaryMedia = isTiffin
      ? item.tiffin_media?.find((m) => m.is_primary) || item.tiffin_media?.[0]
      : item.listing_media?.find((m) => m.is_primary) || item.listing_media?.[0];
    const coverImg = primaryMedia
      ? getImageUrl(primaryMedia.url)
      : "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80";
    const titleText = isTiffin ? item.provider_name : item.title;
    const linkUrl = isTiffin
      ? `/tiffins/view/${item.id}`
      : `/accommodations/view/${item.id}`;
    const isFav = savedFavorites.has(item.id);
    const isAnimating = animatingHeart === item.id;
    const hasReel =
      item.instagram_reel_url && item.instagram_reel_url.trim() !== "";

    return (
      <div
        key={item.id}
        onMouseEnter={() => setHoveredId(item.id)}
        onMouseLeave={() => setHoveredId(null)}
        onClick={() => handleProtectedNavigate(linkUrl)}
        className="bg-surface rounded-2xl border border-cardBorder shadow-sm flex flex-col group overflow-hidden hover:shadow-xl hover:border-[#5B4EE4]/50 transition-all duration-300 cursor-pointer relative"
      >
        <div className="relative h-48 w-full bg-mainBg overflow-hidden shrink-0">
          <img
            src={coverImg}
            alt={titleText}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity"></div>

          {/* Top-left: Verified Badge if Featured */}
          {(item.is_featured_on_home || item.is_featured) && (
            <div
              className="absolute top-3 left-3 w-8 h-8 bg-[#2563eb] rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(37,99,235,0.4)] border border-white/20 z-20"
              title="Verified Property"
            >
              <BadgeCheck className="text-[#2563eb] fill-white w-5 h-5" />
            </div>
          )}

          {/* Top-right: Favorite Heart Button */}
          <button
            onClick={(e) => handleFavoriteClick(e, item.id)}
            className="absolute top-3 right-3 bg-black/50 backdrop-blur-md hover:bg-black/75 p-2.5 rounded-full transition-all border border-white/30 shadow-md z-20 group/btn hover:scale-110 active:scale-95 cursor-pointer"
            title="Save to favorites"
          >
            <Heart
              size={18}
              className={`transition-transform duration-300 ease-out ${isAnimating ? "scale-[1.7]" : "scale-100"
                } ${isFav
                  ? "text-pink-500 fill-pink-500 group-hover/btn:scale-110"
                  : "text-white"
                }`}
            />
          </button>

          {/* Lower-left: Badges (as on Home.jsx) */}
          {!isTiffin &&
            item.badges?.length > 0 &&
            renderLowerLeftBadges(item.badges)}

          {/* Lower-right: Distance Pill */}
          <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md border border-white/20 text-white px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 z-20">
            <Navigation size={10} className="text-sky-400 fill-sky-400/30" />
            <span>{formatDistance(item.dist_meters)}</span>
          </div>
        </div>

        <div className="p-4 flex flex-col flex-grow gap-2.5 z-10 bg-surface">
          <div className="flex justify-between items-start gap-2">
            <h3 className="font-black text-base text-primaryText leading-tight line-clamp-1">
              {titleText}
            </h3>
            <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-[10px] text-amber-600 font-black shrink-0 shadow-xs">
              <Star size={10} className="fill-amber-500 text-amber-500" />
              <span>{Number(item.rating_overall) > 0 ? item.rating_overall : "New"}</span>
            </div>
          </div>

          <p className="text-[11px] font-bold text-secondaryText flex items-center gap-1.5 truncate">
            <MapPin size={12} className="shrink-0 text-[#5B4EE4]" />
            <span className="truncate">
              {item.locality}, {item.city}
            </span>
          </p>

          <div className="flex flex-col gap-2 mt-1">
            <div className="flex flex-wrap items-center gap-2">
              {!isTiffin && renderGender(item.gender_preference)}
              {activeTab === "flat" && (
                <span className="bg-mainBg border border-cardBorder text-primaryText px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                  {item.bhk_type}
                </span>
              )}
              {activeTab === "pg" && (
                <>
                  {renderOccupant(item.occupant_type)}
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded border ${item.listing_amenities?.food_included ||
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
                        <Utensils size={10} /> Food Optional
                      </>
                    ) : (
                      <>
                        <UtensilsCrossed size={10} /> Without Food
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

            {activeTab === "flat" && (
              <>
                {item.listing_type === "flatmate_spot" ||
                  (item.current_occupants_count && item.current_occupants_count > 0) ? (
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
          </div>

          <div className="mt-auto pt-3 border-t border-cardBorder flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-secondaryText uppercase tracking-widest">
                {isTiffin
                  ? item.price_monthly_min
                    ? "Monthly From"
                    : "Per Meal"
                  : "Monthly Rent"}
              </span>
              <div className="text-base sm:text-lg font-black text-primaryText leading-none mt-0.5">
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
                className="w-7 h-7 rounded-md overflow-hidden shadow-xs hover:scale-105 hover:shadow-md active:scale-95 transition-all z-20 shrink-0 border border-cardBorder"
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
    <div className="w-full min-h-screen bg-mainBg flex flex-col font-sans animate-in fade-in pb-20">
      <PhoneVerificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        onSuccess={() => {
          setIsPhoneModalOpen(false);
          if (pendingAction) pendingAction();
        }}
      />

      {/* Toast Notification */}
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

      {/* 1. TOP GOOGLE MAPS SEARCH BAR */}
      <div className="bg-surface border-b border-cardBorder py-3 md:py-4 relative z-50">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row items-center bg-mainBg border border-cardBorder rounded-2xl md:rounded-full p-2 shadow-sm max-w-3xl mx-auto gap-2 md:gap-0 relative">
            {/* Input & Search Icon */}
            <div
              className="flex-1 flex items-center px-3 md:px-4 py-2 md:py-2.5 w-full relative min-w-0"
              ref={searchContainerRef}
            >
              <Search className="text-[#5B4EE4] mr-2.5 shrink-0" size={18} />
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
                className="w-full bg-transparent border-none outline-none text-primaryText placeholder-tertiaryText font-semibold text-sm md:text-base disabled:opacity-50 min-w-0"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearchSubmit();
                }}
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue("");
                    setSuggestions([]);
                  }}
                  className="p-1 text-tertiaryText hover:text-primaryText transition-colors shrink-0"
                  title="Clear search bar"
                >
                  <X size={16} />
                </button>
              )}

              {/* Autocomplete Predictions Popover */}
              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-3 bg-surface border border-cardBorder rounded-2xl shadow-2xl overflow-hidden z-[200] flex flex-col max-h-64 overflow-y-auto">
                  {suggestions.map((suggestion) => {
                    const mainText =
                      suggestion.placePrediction.mainText.text;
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

            {/* Actions: Locate Me and Search */}
            <div className="w-full md:w-auto flex gap-2 md:contents px-1 pb-1 md:p-0">
              <button
                onClick={handleUseCurrentLocation}
                type="button"
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 text-primaryText font-bold text-xs md:text-sm px-4 py-2.5 md:py-3 hover:bg-surface rounded-full transition-colors border border-cardBorder md:border-transparent shrink-0"
                title="Locate Me"
              >
                <Crosshair
                  size={16}
                  className={`text-[#5B4EE4] ${isLocating ? "animate-spin" : ""}`}
                />
                <span>
                  {isLocating ? "Locating..." : "Locate Me"}
                </span>
              </button>
              <button
                onClick={handleSearchSubmit}
                type="button"
                className="flex-1 md:flex-none bg-[#5B4EE4] hover:bg-[#4b40ce] text-white font-black py-2.5 md:py-3 px-6 rounded-full shadow-md active:scale-95 transition-all shrink-0 text-sm"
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
            <div className="flex flex-col gap-1.5 w-full">
              <h1 className="text-lg md:text-xl font-black text-primaryText leading-snug">
                Showing{" "}
                <span className="text-[#5B4EE4] font-black">
                  {isOutOfServiceArea ? 0 : inRadius.length}
                </span>{" "}
                results
              </h1>
              <div className="text-xs font-bold text-secondaryText leading-relaxed flex items-center flex-wrap gap-1.5 mt-0.5">
                <span>Near</span>
                <span className="bg-[#5B4EE4]/10 text-[#5B4EE4] px-2.5 py-0.5 rounded-lg font-black tracking-wide border border-[#5B4EE4]/20 shadow-xs break-all">
                  "{displayLocation}"
                </span>
              </div>
            </div>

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
              />
            </div>
          </div>

          <div className="w-full md:w-[65%] lg:w-[70%] h-[300px] md:h-full bg-zinc-100 relative border-t md:border-t-0 md:border-l border-cardBorder overflow-hidden">
            {isLoaded ? (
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

                {filteredListings
                  .filter((l) => l.dist_meters <= filters.radiusKm * 1000)
                  .map((listing) => (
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
                          handleProtectedNavigate(
                            activeTab === "tiffin"
                              ? `/tiffins/view/${listing.id}`
                              : `/accommodations/view/${listing.id}`
                          )
                        }
                        onMouseEnter={() => setHoveredId(listing.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="relative cursor-pointer group flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-full"
                      >
                        <div
                          className={`px-3 py-1.5 rounded-lg text-xs font-black shadow-lg border-2 transition-all flex items-center justify-center whitespace-nowrap ${hoveredId === listing.id
                              ? "bg-zinc-900 text-white border-white scale-110 z-50"
                              : "bg-[#FF2E51] text-white border-white group-hover:scale-110 z-40"
                            }`}
                        >
                          {formatCurrency(listing.price_monthly_min)}
                        </div>
                        <div
                          className={`w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent transition-all ${hoveredId === listing.id
                              ? "border-t-white scale-110 z-50"
                              : "border-t-white group-hover:scale-110 z-40"
                            }`}
                        ></div>
                      </div>
                    </OverlayView>
                  ))}

                {filteredListings
                  .filter((l) => l.dist_meters > filters.radiusKm * 1000)
                  .map((listing) => (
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
                          handleProtectedNavigate(
                            activeTab === "tiffin"
                              ? `/tiffins/view/${listing.id}`
                              : `/accommodations/view/${listing.id}`
                          )
                        }
                        className="relative cursor-pointer flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-full opacity-60 grayscale hover:opacity-100 hover:grayscale-0 transition-all z-20"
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
              <div className="w-full h-full flex flex-col items-center justify-center text-tertiaryText bg-mainBg">
                <Loader2 size={32} className="animate-spin mb-2" />
                <span className="text-sm font-bold">Loading Map...</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. STICKY TABS ROW ONLY (Compact centered pill capsule, never spans full width) */}
      <div
        style={{ top: "calc(var(--navbar-height, 64px) - 1px)" }}
        className="sticky bg-mainBg/95 dark:bg-mainBg/95 backdrop-blur-md z-30 py-2 border-b border-cardBorder shadow-xs"
      >
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 flex justify-center">
          <div className="inline-flex items-center bg-surface p-1 rounded-full border border-cardBorder shadow-xs">
            {APP_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setFilters(defaultFilters);
                }}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-black transition-all whitespace-nowrap ${activeTab === tab.id
                    ? "bg-[#5B4EE4] text-white shadow-md transform scale-100"
                    : "text-secondaryText hover:text-primaryText hover:bg-mainBg scale-95"
                  }`}
              >
                <div className="scale-90 sm:scale-100">{tab.icon}</div>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. NON-STICKY FILTERS TOOLBAR (Scrolls away naturally, not sticky) */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-3 w-full flex flex-col gap-3">
        {/* DESKTOP TOOLBAR (md:flex - All compact inline pills on 1 single line, NOT spanning full width) */}
        <div className="hidden md:flex items-center gap-2.5 w-full flex-wrap xl:flex-nowrap">
          {/* Unified Location Selector (City & Area) */}
          <CityAreaSelector
            city={selectedCity}
            area={selectedArea}
            onSelectLocation={(c, a) => {
              if (c !== selectedCity) {
                handleCitySelect(c);
              }
              if (a !== "all" && a !== selectedArea) {
                handleAreaSelect(a);
              } else if (a === "all" && selectedArea !== "all") {
                handleAreaSelect("all");
              }
            }}
            uniqueCities={cities}
            filteredOperatingAreas={filteredOperatingAreas}
          />

          {/* Boys / Girls Toggle */}
          {(activeTab === "pg" || activeTab === "flat") && (
            <div className="inline-flex items-center bg-surface border border-cardBorder rounded-full p-1 shadow-xs shrink-0">
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    gender: prev.gender === "male_only" ? "all" : "male_only",
                  }))
                }
                className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${filters.gender === "male_only"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-secondaryText hover:text-primaryText"
                  }`}
              >
                Boys
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    gender: prev.gender === "female_only" ? "all" : "female_only",
                  }))
                }
                className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all ${filters.gender === "female_only"
                    ? "bg-pink-600 text-white shadow-xs"
                    : "text-secondaryText hover:text-primaryText"
                  }`}
              >
                Girls
              </button>
            </div>
          )}

          {/* Flat State Toggle for Flats */}
          {activeTab === "flat" && (
            <div className="inline-flex items-center bg-surface border border-cardBorder rounded-full p-1 shadow-xs shrink-0">
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    flatState: prev.flatState === "empty" ? "all" : "empty",
                  }))
                }
                className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${filters.flatState === "empty"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-secondaryText hover:text-primaryText"
                  }`}
              >
                Whole Flat
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    flatState: prev.flatState === "shared" ? "all" : "shared",
                  }))
                }
                className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${filters.flatState === "shared"
                    ? "bg-pink-600 text-white shadow-xs"
                    : "text-secondaryText hover:text-primaryText"
                  }`}
              >
                Flatmates
              </button>
            </div>
          )}

          {/* Badges: Premium, Prime Loc, Value Pick (Compact pills matching reference Image 2!) */}
          {activeTab === "pg" && (
            <div className="inline-flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleBadge("black")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs border ${filters.badges.includes("black")
                    ? "bg-amber-500/20 text-amber-400 border-amber-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
                  }`}
              >
                <Star
                  size={13}
                  className="text-yellow-400 fill-yellow-400 shrink-0"
                />
                <span>Premium</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBadge("green")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs border ${filters.badges.includes("green")
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
                  }`}
              >
                <MapPin
                  size={13}
                  className="text-emerald-500 shrink-0"
                />
                <span>Prime Loc</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBadge("blue")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs border ${filters.badges.includes("blue")
                    ? "bg-blue-500/20 text-blue-400 border-blue-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder hover:border-[#5B4EE4]/50"
                  }`}
              >
                <ShieldCheck
                  size={13}
                  className="text-blue-500 shrink-0"
                />
                <span>Value Pick</span>
              </button>
            </div>
          )}

          {/* Food Option Dropdown */}
          {activeTab === "pg" && (
            <CustomSelect
              value={filters.foodIncluded}
              onChange={(val) =>
                setFilters((prev) => ({
                  ...prev,
                  foodIncluded: val,
                }))
              }
              options={foodFacilityOptions}
              icon={Utensils}
              pill={true}
            />
          )}

          {/* Filters Button aligned on right */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface border border-cardBorder text-primaryText font-bold text-xs hover:border-[#5B4EE4]/50 shadow-xs transition-all shrink-0 ml-auto"
          >
            <SlidersHorizontal size={13} className="text-[#5B4EE4] shrink-0" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#5B4EE4] text-white text-[9px] font-black flex items-center justify-center shrink-0">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* MOBILE TOOLBAR (< md:block - 3 neat structured rows for phone) */}
        <div className="flex md:hidden flex-col gap-2.5 w-full">
          {/* Line 1 on Mobile: Location Selector */}
          <div className="w-full">
            <CityAreaSelector
              city={selectedCity}
              area={selectedArea}
              onSelectLocation={(c, a) => {
                if (c !== selectedCity) {
                  handleCitySelect(c);
                }
                if (a !== "all" && a !== selectedArea) {
                  handleAreaSelect(a);
                } else if (a === "all" && selectedArea !== "all") {
                  handleAreaSelect("all");
                }
              }}
              uniqueCities={cities}
              filteredOperatingAreas={filteredOperatingAreas}
              className="w-full"
            />
          </div>

          {/* Line 2 on Mobile: Badges (Premium, Prime Loc, Value Pick) */}
          {activeTab === "pg" && (
            <div className="grid grid-cols-3 gap-1.5 w-full">
              <button
                type="button"
                onClick={() => toggleBadge("black")}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-full text-[11px] font-bold transition-all shadow-xs border ${filters.badges.includes("black")
                    ? "bg-amber-500/20 text-amber-400 border-amber-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder"
                  }`}
              >
                <Star
                  size={12}
                  className="text-yellow-400 fill-yellow-400 shrink-0"
                />
                <span className="truncate">Premium</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBadge("green")}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-full text-[11px] font-bold transition-all shadow-xs border ${filters.badges.includes("green")
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder"
                  }`}
              >
                <MapPin
                  size={12}
                  className="text-emerald-500 shrink-0"
                />
                <span className="truncate">Prime Loc</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBadge("blue")}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-full text-[11px] font-bold transition-all shadow-xs border ${filters.badges.includes("blue")
                    ? "bg-blue-500/20 text-blue-400 border-blue-500 shadow-xs"
                    : "bg-surface text-primaryText border-cardBorder"
                  }`}
              >
                <ShieldCheck
                  size={12}
                  className="text-blue-500 shrink-0"
                />
                <span className="truncate">Value Pick</span>
              </button>
            </div>
          )}

          {/* Line 3 on Mobile: Boys/Girls + Food + Filters (Never wraps or flows down) */}
          <div className="flex items-center justify-between gap-1.5 w-full flex-nowrap">
            <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
              {/* Boys / Girls Toggle */}
              {(activeTab === "pg" || activeTab === "flat") && (
                <div className="inline-flex items-center bg-surface border border-cardBorder rounded-full p-0.5 shadow-xs shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        gender: prev.gender === "male_only" ? "all" : "male_only",
                      }))
                    }
                    className={`px-3 py-1.5 text-[11px] font-bold rounded-full transition-all ${filters.gender === "male_only"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-secondaryText"
                      }`}
                  >
                    Boys
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        gender: prev.gender === "female_only" ? "all" : "female_only",
                      }))
                    }
                    className={`px-3 py-1.5 text-[11px] font-bold rounded-full transition-all ${filters.gender === "female_only"
                        ? "bg-pink-600 text-white shadow-xs"
                        : "text-secondaryText"
                      }`}
                  >
                    Girls
                  </button>
                </div>
              )}

              {/* Flat State Toggle for Flats */}
              {activeTab === "flat" && (
                <div className="inline-flex items-center bg-surface border border-cardBorder rounded-full p-0.5 shadow-xs shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        flatState: prev.flatState === "empty" ? "all" : "empty",
                      }))
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-bold rounded-full transition-all ${filters.flatState === "empty"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-secondaryText"
                      }`}
                  >
                    Whole Flat
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        flatState: prev.flatState === "shared" ? "all" : "shared",
                      }))
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-bold rounded-full transition-all ${filters.flatState === "shared"
                        ? "bg-pink-600 text-white shadow-xs"
                        : "text-secondaryText"
                      }`}
                  >
                    Flatmates
                  </button>
                </div>
              )}

              {/* Food Option Dropdown */}
              {activeTab === "pg" && (
                <CustomSelect
                  pill={true}
                  compact={true}
                  value={filters.foodIncluded}
                  onChange={(val) =>
                    setFilters((prev) => ({
                      ...prev,
                      foodIncluded: val,
                    }))
                  }
                  options={foodFacilityOptions}
                  icon={Utensils}
                />
              )}
            </div>

            {/* Filters Button on Mobile */}
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-cardBorder text-primaryText font-bold text-[11px] shadow-xs transition-all shrink-0 ml-auto whitespace-nowrap"
            >
              <SlidersHorizontal size={12} className="text-[#5B4EE4] shrink-0" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#5B4EE4] text-white text-[9px] font-black flex items-center justify-center shrink-0">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* FULL SLIDE-OVER FILTERS DRAWER */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-[300] flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in"
            onClick={() => setIsFilterOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative w-full max-w-lg bg-surface h-full shadow-2xl flex flex-col z-[310] animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-cardBorder">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal size={18} className="text-[#5B4EE4]" />
                <h3 className="text-base font-black text-primaryText">
                  Filter Properties
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-bold text-[#5B4EE4] hover:underline"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="p-1.5 rounded-full hover:bg-mainBg text-secondaryText hover:text-primaryText transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Filters Content */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              {/* Max Rent Filter */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                  Max Monthly Rent (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 15000"
                  value={filters.maxRent}
                  onChange={(e) =>
                    setFilters({ ...filters, maxRent: e.target.value })
                  }
                  className="w-full bg-mainBg border border-cardBorder rounded-xl px-4 py-3 text-sm font-bold text-primaryText outline-none focus:border-[#5B4EE4] transition-all"
                />
              </div>

              {/* Min Rating Filter */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                  Minimum Rating
                </label>
                <CustomSelect
                  value={filters.minRating}
                  onChange={(val) =>
                    setFilters({
                      ...filters,
                      minRating: Number(val),
                    })
                  }
                  options={ratingOptions}
                  icon={Star}
                />
              </div>

              {/* PG Food Facility Filter */}
              {activeTab === "pg" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                    Food Facility
                  </label>
                  <CustomSelect
                    value={filters.foodIncluded}
                    onChange={(val) =>
                      setFilters({ ...filters, foodIncluded: val })
                    }
                    options={foodFacilityOptions}
                    icon={Utensils}
                  />
                </div>
              )}

              {/* PG Sharing Filter */}
              {activeTab === "pg" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                    Sharing Type
                  </label>
                  <CustomSelect
                    value={filters.sharing}
                    onChange={(val) =>
                      setFilters({ ...filters, sharing: val })
                    }
                    options={sharingOptions}
                    icon={Users}
                  />
                </div>
              )}

              {/* PG Occupant Filter */}
              {activeTab === "pg" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                    Occupant Preference
                  </label>
                  <CustomSelect
                    value={filters.occupantType}
                    onChange={(val) =>
                      setFilters({ ...filters, occupantType: val })
                    }
                    options={occupantOptions}
                    icon={Users}
                  />
                </div>
              )}

              {/* Flat Configuration & Furnishing */}
              {activeTab === "flat" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                      BHK Configuration
                    </label>
                    <CustomSelect
                      value={filters.bhk}
                      onChange={(val) =>
                        setFilters({ ...filters, bhk: val })
                      }
                      options={bhkOptions}
                      icon={HomeIcon}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                      Furnishing Status
                    </label>
                    <CustomSelect
                      value={filters.furnishing}
                      onChange={(val) =>
                        setFilters({
                          ...filters,
                          furnishing: val,
                        })
                      }
                      options={furnishingOptions}
                      icon={Sparkles}
                    />
                  </div>
                </>
              )}

              {/* Tiffin Options */}
              {activeTab === "tiffin" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                      Diet Preference
                    </label>
                    <CustomSelect
                      value={filters.diet}
                      onChange={(val) =>
                        setFilters({ ...filters, diet: val })
                      }
                      options={dietOptions}
                      icon={Utensils}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                      Delivery Options
                    </label>
                    <CustomSelect
                      value={filters.delivery}
                      onChange={(val) =>
                        setFilters({ ...filters, delivery: val })
                      }
                      options={deliveryOptions}
                      icon={Navigation}
                    />
                  </div>

                  <div
                    className="flex items-center justify-between bg-mainBg border border-cardBorder p-4 rounded-xl cursor-pointer"
                    onClick={() =>
                      setFilters({
                        ...filters,
                        jainRequired: !filters.jainRequired,
                      })
                    }
                  >
                    <div>
                      <span className="block text-sm font-black text-primaryText">
                        Jain Meal Available
                      </span>
                      <span className="text-[11px] font-medium text-secondaryText">
                        Strictly without onion / garlic
                      </span>
                    </div>
                    <div
                      className={`w-10 h-6 rounded-full flex items-center p-1 transition-colors ${filters.jainRequired ? "bg-[#5B4EE4]" : "bg-cardBorder"
                        }`}
                    >
                      <div
                        className={`w-4 h-4 bg-white rounded-full transition-transform ${filters.jainRequired
                            ? "translate-x-4"
                            : "translate-x-0"
                          }`}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-5 border-t border-cardBorder bg-surface flex items-center gap-3">
              <button
                type="button"
                onClick={clearFilters}
                className="flex-1 py-3 rounded-xl text-sm font-bold text-secondaryText bg-mainBg hover:bg-mainBg/80 transition-colors"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="flex-1 py-3 rounded-xl text-sm font-black text-white bg-[#5B4EE4] hover:bg-[#4b40ce] shadow-md shadow-[#5B4EE4]/30 active:scale-95 transition-all"
              >
                Apply & View ({filteredListings.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. LISTINGS SECTION */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 w-full flex-grow relative z-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
            {[...Array(8)].map((_, i) => (
              <PropertyCardSkeleton key={i} viewType="grid" />
            ))}
          </div>
        ) : isOutOfServiceArea ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center max-w-lg mx-auto animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-[#5B4EE4]/10 border border-[#5B4EE4]/25 rounded-full flex items-center justify-center mb-5 shadow-xs text-[#5B4EE4]">
              <MapPinOff size={36} />
            </div>
            <span className="text-[11px] font-black uppercase tracking-widest text-[#5B4EE4] bg-[#5B4EE4]/10 px-3.5 py-1 rounded-full border border-[#5B4EE4]/20 mb-3">
              Outside Service Area
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-primaryText mb-2.5">
              BachelorBase isn't here yet
            </h2>
            <p className="text-xs sm:text-sm font-medium text-secondaryText leading-relaxed mb-6">
              We don't have any verified properties within a 25 km radius of{" "}
              <span className="font-bold text-primaryText">"{displayLocation}"</span>.
              {cities.length > 0
                ? ` We're currently active in ${cities.join(", ")} and expanding rapidly to other regions!`
                : " We're expanding rapidly to other regions!"}
            </p>
            <div className="flex items-center gap-3 flex-wrap justify-center">
              {cities.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleCitySelect(cities[0])}
                  className="bg-[#5B4EE4] hover:bg-[#4b40ce] text-white px-6 py-3 rounded-full font-bold text-xs sm:text-sm shadow-md active:scale-95 transition-all"
                >
                  Explore {cities[0]} Properties
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCitySelect("all")}
                  className="bg-[#5B4EE4] hover:bg-[#4b40ce] text-white px-6 py-3 rounded-full font-bold text-xs sm:text-sm shadow-md active:scale-95 transition-all"
                >
                  Explore All Properties
                </button>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="bg-surface hover:bg-mainBg text-primaryText border border-cardBorder px-6 py-3 rounded-full font-bold text-xs sm:text-sm shadow-xs transition-all"
              >
                Reset Search
              </button>
            </div>
          </div>
        ) : inRadius.length === 0 && outOfRadius.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-surface border border-cardBorder rounded-full flex items-center justify-center mb-5 shadow-sm">
              <Search size={36} className="text-tertiaryText opacity-50" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-primaryText mb-2">
              No properties found nearby
            </h2>
            <p className="text-sm font-medium text-secondaryText max-w-sm mb-6">
              Try increasing your search radius or changing city/area to discover more properties.
            </p>
            <button
              onClick={clearFilters}
              className="bg-[#5B4EE4] text-white px-8 py-3.5 rounded-xl font-black hover:bg-[#4b40ce] transition-colors shadow-md"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col w-full gap-8">
            {/* A. FEATURED PROPERTIES ROW (With PC Left/Right Navigation Arrows) */}
            {featuredListings.length > 0 && (
              <div className="flex flex-col gap-3 w-full relative group">
                <div className="flex items-center justify-between border-b border-cardBorder pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#2563eb] flex items-center justify-center shadow-xs">
                      <BadgeCheck size={14} className="fill-white text-[#2563eb]" />
                    </div>
                    <h2 className="text-sm sm:text-base font-black text-primaryText">
                      Featured Properties
                    </h2>
                  </div>
                  <span className="text-xs text-secondaryText font-bold bg-surface px-3 py-1 rounded-full border border-cardBorder whitespace-nowrap shrink-0">
                    {featuredListings.length} Featured
                  </span>
                </div>

                <div className="relative">
                  {/* PC Side Navigation Arrows (High z-index to stay above badges & always visible on PC) */}
                  <button
                    type="button"
                    onClick={() => scrollCarousel("left")}
                    aria-label="Scroll left"
                    className="hidden md:flex absolute -left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full bg-surface/95 backdrop-blur-md border border-cardBorder text-primaryText items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.22)] hover:bg-[#5B4EE4] hover:text-white hover:border-[#5B4EE4] hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <ChevronLeft size={22} strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCarousel("right")}
                    aria-label="Scroll right"
                    className="hidden md:flex absolute -right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full bg-surface/95 backdrop-blur-md border border-cardBorder text-primaryText items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.22)] hover:bg-[#5B4EE4] hover:text-white hover:border-[#5B4EE4] hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <ChevronRight size={22} strokeWidth={2.5} />
                  </button>

                  <div
                    ref={carouselRef}
                    className="flex gap-4 overflow-x-auto no-scrollbar pb-3 pt-1 select-none -mx-4 px-4 sm:mx-0 sm:px-0 snap-x scroll-smooth"
                  >
                    {featuredListings.map((item) => renderCompactCard(item))}
                  </div>
                </div>
              </div>
            )}

            {/* B. REGULAR LISTINGS */}
            {standardListings.length > 0 && (
              <div className="flex flex-col gap-4 w-full">
                <div className="flex items-center justify-between border-b border-cardBorder pb-2.5">
                  <h2 className="text-sm sm:text-base font-black text-primaryText flex items-center gap-2">
                    <Navigation size={15} className="text-[#5B4EE4]" />
                    <span>Nearby Properties</span>
                  </h2>
                  <span className="text-xs text-secondaryText font-bold bg-surface px-3 py-1 rounded-full border border-cardBorder whitespace-nowrap shrink-0">
                    {standardListings.length} Properties
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
                  {standardListings.map((item) => renderAccommodationCard(item))}
                </div>
              </div>
            )}

            {/* C. OUTSIDE RADIUS WARNING & SECTION */}
            {outOfRadius.length > 0 && (
              <div className="flex flex-col gap-6 mt-4">
                <div className="relative flex items-center w-full py-4 opacity-90">
                  <div className="flex-grow border-t-2 border-dashed border-rose-500/30"></div>
                  <div className="shrink-0 mx-4 bg-gradient-to-r from-rose-500 to-pink-500 p-[1px] rounded-full shadow-lg">
                    <span className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-zinc-900 px-5 py-2.5 rounded-full uppercase tracking-widest flex items-center gap-2">
                      <AlertCircle size={16} className="text-rose-500" /> Outside {filters.radiusKm}km Radius
                    </span>
                  </div>
                  <div className="flex-grow border-t-2 border-dashed border-rose-500/30"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full opacity-80 hover:opacity-100 transition-opacity">
                  {outOfRadius.map((item) => renderAccommodationCard(item))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Scroll to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed z-[90] right-4 lg:right-8 bottom-24 lg:bottom-10 bg-[#5B4EE4] hover:bg-[#4b40ce] text-white p-3.5 rounded-full shadow-[0_8px_20px_rgba(91,78,228,0.4)] transition-all duration-300 transform ${showScrollTop
            ? "translate-y-0 opacity-100 scale-100"
            : "translate-y-12 opacity-0 scale-50 pointer-events-none"
          }`}
      >
        <ArrowUp size={22} strokeWidth={3} />
      </button>
    </div>
  );
}

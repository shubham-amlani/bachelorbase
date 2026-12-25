import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
} from "../../lib/scrollRestorationEngine";
import {
  MapPin,
  Star,
  Share2,
  Heart,
  ChevronLeft,
  Wifi,
  Snowflake,
  Utensils,
  UtensilsCrossed,
  Sparkles,
  Bath,
  Tv,
  Droplet,
  Cctv,
  BatteryCharging,
  Bike,
  Car,
  Dumbbell,
  ChefHat,
  CheckCircle2,
  ShieldCheck,
  Info,
  Home,
  Users,
  Loader2,
  ChevronRight,
  X,
  Map as MapIcon,
  Edit3,
  ArrowLeft,
  Armchair,
  Building2,
  Maximize2,
  ShieldAlert,
  Zap,
  User,
  MessageSquare,
  Lock,
  Unlock,
  Send,
  Briefcase,
  Cigarette,
  Wine,
  Globe,
  Flame,
  Shirt,
  Refrigerator,
  BookOpen,
  DoorClosed,
  SunMedium,
  ArrowUpDown,
  Microwave,
  Bed,
  Fan,
  Clock,
  IndianRupee,
  Calendar,
  PhoneCall,
  Image as ImageIcon,
  Copy,
  Check,
  XCircle,
  Video,
  MessageCircle,
} from "lucide-react";
import PhoneVerificationModal from "../../components/auth/PhoneVerificationModal";
import { notifyRequestSent } from "../../services/emailService";
import { AccommodationDetailSkeleton } from "../../components/global/Skeletons";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// --- OFFICIAL WHATSAPP SVG ---
const WhatsAppIcon = ({ size = 24, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
);

// --- Formatting Helpers ---
const formatCurrency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val);
const formatDeposit = (dep) =>
  !dep || dep === "0"
    ? "No Deposit"
    : isNaN(Number(dep))
      ? dep
      : formatCurrency(dep);
const formatPropertyType = (type) =>
  type === "pg"
    ? "PG"
    : type === "flat"
      ? "Flat"
      : type === "flatmate_spot"
        ? "Flatmate Spot"
        : type;
const formatOccupantType = (type) =>
  type === "both" || type === "students_and_professionals"
    ? "Students & Professionals"
    : type.replace(/_/g, " ");

const InstagramIcon = ({ size = 16, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const getGenderColor = (pref) => {
  if (pref === "male_only")
    return "bg-blue-500 text-white shadow-md shadow-blue-500/30 border-blue-600";
  if (pref === "female_only")
    return "bg-pink-500 text-white shadow-md shadow-pink-500/30 border-pink-600";
  return "bg-purple-500 text-white shadow-md shadow-purple-500/30 border-purple-600";
};

// --- VERTICAL TICKET BADGE RENDERER ---
const renderVerticalBadges = (badges) => {
  if (!badges || !Array.isArray(badges) || badges.length === 0) return null;
  return (
    <div className="absolute bottom-4 left-4 bg-white/20 dark:bg-black/40 backdrop-blur-md border border-white/40 dark:border-white/10 p-1.5 rounded-full flex flex-col gap-2 z-20 shadow-xl pointer-events-none">
      {badges.includes("black") && (
        <div className="w-8 h-8 bg-black/90 rounded-full flex items-center justify-center shadow-md">
          <Star size={14} className="text-yellow-500 fill-yellow-500" />
        </div>
      )}
      {badges.includes("green") && (
        <div className="w-8 h-8 bg-emerald-500/95 rounded-full flex items-center justify-center shadow-md">
          <MapPin size={14} className="text-white" />
        </div>
      )}
      {badges.includes("blue") && (
        <div className="w-8 h-8 bg-blue-500/95 rounded-full flex items-center justify-center shadow-md">
          <ShieldCheck size={14} className="text-white" />
        </div>
      )}
    </div>
  );
};

const AMENITY_DISPLAY_NAMES = {
  wifi: "High-Speed WiFi",
  ac: "Air Conditioner (AC)",
  food_included: "Food Included",
  laundry: "Laundry Service",
  cleaning: "Cleaning / Housekeeping",
  attached_washroom: "Attached Washroom",
  refrigerator: "Refrigerator",
  ro_water: "RO Drinking Water",
  cctv_security: "CCTV Surveillance",
  power_backup: "Power Backup",
  parking_2wheeler: "2-Wheeler Parking",
  parking_4wheeler: "4-Wheeler Parking",
  gym: "Gym / Fitness Center",
  self_cooking_allowed: "Self Cooking Allowed",
  geyser: "Geyser / Hot Water",
  washing_machine: "Washing Machine",
  tv: "Television (TV)",
  study_table: "Study Table & Chair",
  wardrobe: "Wardrobe / Cupboard",
  balcony: "Balcony",
  lift: "Lift / Elevator",
  security_guard: "Security Guard / Warden",
  microwave: "Microwave Oven",
  cooking_gas: "Cooking Gas / Stove",
  sofa: "Sofa / Seating Area",
  dining_table: "Dining Table",
  mattress: "Bed & Mattress",
  air_cooler: "Air Cooler",
  no_curfew: "No Curfew (24/7 Entry)",
};

const formatKeyName = (key) =>
  AMENITY_DISPLAY_NAMES[key] ||
  key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

const getAmenityIcon = (key) => {
  const icons = {
    wifi: <Wifi size={18} />,
    ac: <Snowflake size={18} />,
    food_included: <Utensils size={18} />,
    laundry: <Shirt size={18} />,
    cleaning: <Sparkles size={18} />,
    attached_washroom: <Bath size={18} />,
    refrigerator: <Refrigerator size={18} />,
    ro_water: <Droplet size={18} />,
    cctv_security: <Cctv size={18} />,
    power_backup: <BatteryCharging size={18} />,
    parking_2wheeler: <Bike size={18} />,
    parking_4wheeler: <Car size={18} />,
    gym: <Dumbbell size={18} />,
    self_cooking_allowed: <ChefHat size={18} />,
    geyser: <Flame size={18} />,
    washing_machine: <Shirt size={18} />,
    tv: <Tv size={18} />,
    study_table: <BookOpen size={18} />,
    wardrobe: <DoorClosed size={18} />,
    balcony: <SunMedium size={18} />,
    lift: <ArrowUpDown size={18} />,
    security_guard: <ShieldCheck size={18} />,
    microwave: <Microwave size={18} />,
    cooking_gas: <Flame size={18} />,
    sofa: <Armchair size={18} />,
    dining_table: <UtensilsCrossed size={18} />,
    mattress: <Bed size={18} />,
    air_cooler: <Fan size={18} />,
    no_curfew: <Clock size={18} />,
  };
  return icons[key] || <CheckCircle2 size={18} />;
};

const RATING_FEEDBACK = {
  1: {
    emoji: "😡",
    text: "Terrible",
    color: "text-rose-800 dark:text-rose-200",
    bg: "bg-rose-100/90 border-rose-300 dark:bg-rose-950/60 dark:border-rose-800/60",
    starColor: "text-rose-500 fill-rose-500",
  },
  2: {
    emoji: "🙁",
    text: "Bad",
    color: "text-orange-800 dark:text-orange-200",
    bg: "bg-orange-100/90 border-orange-300 dark:bg-orange-950/60 dark:border-orange-800/60",
    starColor: "text-orange-500 fill-orange-500",
  },
  3: {
    emoji: "😐",
    text: "Average",
    color: "text-amber-900 dark:text-amber-200",
    bg: "bg-amber-100/90 border-amber-300 dark:bg-amber-950/60 dark:border-amber-800/60",
    starColor: "text-amber-500 fill-amber-500",
  },
  4: {
    emoji: "🙂",
    text: "Good",
    color: "text-emerald-800 dark:text-emerald-200",
    bg: "bg-emerald-100/90 border-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800/60",
    starColor: "text-emerald-500 fill-emerald-500",
  },
  5: {
    emoji: "🤩",
    text: "Excellent",
    color: "text-teal-900 dark:text-teal-100",
    bg: "bg-teal-100/90 border-teal-300 dark:bg-teal-950/60 dark:border-teal-700/60",
    starColor: "text-teal-500 fill-teal-500",
  },
};

const StarRatingInput = ({ label, subtitle, value, onChange }) => {
  const [hovered, setHovered] = useState(0);
  const displayRating = hovered || value || 5;
  const feedback = RATING_FEEDBACK[displayRating] || RATING_FEEDBACK[5];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 sm:py-2.5 border-b border-cardBorder/40 last:border-0 gap-1.5 sm:gap-4">
      <div className="flex flex-col min-w-0 pr-1">
        <span className="text-xs sm:text-sm font-bold text-primaryText leading-snug">
          {label}
        </span>
        {subtitle && (
          <span className="text-[10px] sm:text-[11px] text-secondaryText leading-tight">
            {subtitle}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black border transition-all shadow-2xs ${feedback.bg} ${feedback.color}`}
        >
          <span>{feedback.emoji}</span>
          <span>{feedback.text}</span>
        </span>

        <div
          className="flex items-center gap-0.5"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const isFilled = star <= displayRating;
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                onMouseEnter={() => setHovered(star)}
                className="p-1 hover:scale-115 active:scale-95 transition-transform focus:outline-none cursor-pointer"
                aria-label={`${star} stars`}
              >
                <Star
                  size={18}
                  className={
                    isFilled
                      ? feedback.starColor
                      : "text-zinc-300 dark:text-zinc-700 hover:text-amber-400"
                  }
                />
              </button>
            );
          })}
        </div>
        <span className="w-5 text-right text-xs font-black text-primaryText">
          {displayRating}★
        </span>
      </div>
    </div>
  );
};

const RoomPricingTable = ({ configurations }) => {
  if (!configurations || configurations.length === 0) return null;

  const hasAc = configurations.some((c) => c.price_ac != null && Number(c.price_ac) > 0);
  const hasNonAc = configurations.some((c) => c.price_non_ac != null && Number(c.price_non_ac) > 0);

  const showAc = hasAc || (!hasAc && !hasNonAc);
  const showNonAc = hasNonAc;
  const bothColumns = showAc && showNonAc;

  return (
    <div className="w-full overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 dark:border-cardBorder bg-white dark:bg-surface shadow-2xs">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 dark:bg-mainBg/70 border-b border-slate-200 dark:border-cardBorder">
            <th className="py-2.5 px-2.5 sm:px-3 text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-secondaryText uppercase tracking-wider">
              Room Type
            </th>
            {showAc && (
              <th className="py-2.5 px-2 sm:px-2.5 text-[10px] sm:text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider text-right whitespace-nowrap">
                {bothColumns ? "AC" : "Rent"}
              </th>
            )}
            {showNonAc && (
              <th className="py-2.5 px-2 sm:px-2.5 text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider text-right whitespace-nowrap">
                {bothColumns ? "Non-AC" : "Rent"}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-cardBorder/50 text-xs">
          {configurations.map((config, idx) => (
            <tr
              key={idx}
              className="hover:bg-slate-50/60 dark:hover:bg-mainBg/40 transition-colors"
            >
              <td className="py-2.5 px-2.5 sm:px-3 font-bold text-slate-900 dark:text-primaryText align-middle">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Home size={13} className="text-[#5B4EE4] shrink-0" />
                  <span className="leading-snug break-words">{config.room_type}</span>
                </div>
              </td>
              {showAc && (
                <td className="py-2.5 px-2 sm:px-2.5 text-right whitespace-nowrap align-middle">
                  {config.price_ac ? (
                    <span className="inline-block px-2 py-1 rounded-lg text-[11px] sm:text-xs font-black text-blue-700 dark:text-blue-300 bg-blue-500/10 border border-blue-500/20 shadow-2xs whitespace-nowrap">
                      {formatCurrency(config.price_ac)}
                    </span>
                  ) : (
                    <span className="text-secondaryText/60 font-medium whitespace-nowrap">—</span>
                  )}
                </td>
              )}
              {showNonAc && (
                <td className="py-2.5 px-2 sm:px-2.5 text-right whitespace-nowrap align-middle">
                  {config.price_non_ac ? (
                    <span className="inline-block px-2 py-1 rounded-lg text-[11px] sm:text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 shadow-2xs whitespace-nowrap">
                      {formatCurrency(config.price_non_ac)}
                    </span>
                  ) : (
                    <span className="text-secondaryText/60 font-medium whitespace-nowrap">—</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default function PublicAccommodationView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [listing, setListing] = useState(null);
  const [media, setMedia] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [landmarks, setLandmarks] = useState([]);
  const [tags, setTags] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [linkedFlatmates, setLinkedFlatmates] = useState([]);

  // --- DOUBLE-BLIND FLATMATE CONNECTION STATES ---
  const [connectionRequest, setConnectionRequest] = useState(null);
  const [isProfileCompleteModalOpen, setIsProfileCompleteModalOpen] =
    useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [introMessage, setIntroMessage] = useState("");
  const [targetFlatmateId, setTargetFlatmateId] = useState(null);

  // --- ROOMMATE GROUP MOVE-IN REQUEST STATES ---
  const [roommateCodeInput, setRoommateCodeInput] = useState("");
  const [dontHaveCode, setDontHaveCode] = useState(true);
  const [validatingCode, setValidatingCode] = useState(false);
  const [codeValidation, setCodeValidation] = useState({
    valid: null,
    message: "",
    creatorName: null,
  });
  const [groupCoApplicants, setGroupCoApplicants] = useState([]);
  const [isSuccessCodeModalOpen, setIsSuccessCodeModalOpen] = useState(false);
  const [createdRoommateCode, setCreatedRoommateCode] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const generateRoommateCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "RM-";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleValidateCode = async (codeStr) => {
    const clean = codeStr.trim().toUpperCase();
    if (!clean || clean.length < 4) {
      setCodeValidation({ valid: null, message: "", creatorName: null });
      return;
    }
    setValidatingCode(true);
    try {
      const { data, error } = await supabase
        .from("flatmate_requests")
        .select(
          "id, roommate_code, requester_id, users!flatmate_requests_requester_id_fkey(full_name)"
        )
        .eq("listing_id", listing?.id || id)
        .ilike("roommate_code", clean)
        .limit(1);

      if (error || !data || data.length === 0) {
        setCodeValidation({
          valid: false,
          message: "No existing request found with this code for this flat.",
          creatorName: null,
        });
      } else {
        const name = data[0].users?.full_name || "your friend";
        setCodeValidation({
          valid: true,
          message: `Valid group code! You will be linked with ${name}.`,
          creatorName: name,
        });
      }
    } catch (err) {
      setCodeValidation({
        valid: false,
        message: "Error verifying code.",
        creatorName: null,
      });
    } finally {
      setValidatingCode(false);
    }
  };

  // --- FLATMATE PROFILE MODAL ---
  const [selectedFlatmate, setSelectedFlatmate] = useState(null);

  // --- UNIFIED FLATMATES OVERVIEW MODAL (for flatmate_spot double-blind) ---
  const [isFlatmatesModalOpen, setIsFlatmatesModalOpen] = useState(false);
  const [activeFlatmateTab, setActiveFlatmateTab] = useState(0);

  // --- WHATSAPP INQUIRY PREFILL MODAL STATES ---
  const [isWhatsAppInquiryModalOpen, setIsWhatsAppInquiryModalOpen] = useState(false);
  const [whatsAppInquiryUser, setWhatsAppInquiryUser] = useState(null);
  const [inquiryMoveInDate, setInquiryMoveInDate] = useState("");
  const [inquiryBudget, setInquiryBudget] = useState("");
  const [inquirySharing, setInquirySharing] = useState("Single");
  const [inquiryGender, setInquiryGender] = useState("Male");
  const [inquiryDuration, setInquiryDuration] = useState("6 Months");

  // Normalized sharing options with deduplication and "Five", "Other" options
  const availableSharingOptions = useMemo(() => {
    const baseOrder = ["Single", "Double", "Triple", "Four", "Five"];
    const optionsMap = {};

    if (Array.isArray(listing?.sharing_types)) {
      listing.sharing_types.forEach((t) => {
        if (!t || typeof t !== "string") return;
        const clean = t.trim();
        const lower = clean.toLowerCase();
        if (lower === "single" || lower === "1" || lower === "1 sharing" || lower === "single sharing") {
          optionsMap["single"] = "Single";
        } else if (lower === "double" || lower === "2" || lower === "2 sharing" || lower === "double sharing") {
          optionsMap["double"] = "Double";
        } else if (lower === "triple" || lower === "3" || lower === "3 sharing" || lower === "triple sharing") {
          optionsMap["triple"] = "Triple";
        } else if (lower === "four" || lower === "4" || lower === "4 sharing" || lower === "four sharing" || lower === "4+ sharing") {
          optionsMap["four"] = "Four";
        } else if (lower === "five" || lower === "5" || lower === "5 sharing" || lower === "five sharing" || lower === "5+ sharing") {
          optionsMap["five"] = "Five";
        } else {
          const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
          optionsMap[lower] = formatted;
        }
      });
    }

    baseOrder.forEach((opt) => {
      const lower = opt.toLowerCase();
      if (!optionsMap[lower]) {
        optionsMap[lower] = opt;
      }
    });

    optionsMap["other"] = "Other";

    const result = Object.values(optionsMap).filter((v) => v !== "Other");
    result.sort((a, b) => {
      const idxA = baseOrder.indexOf(a);
      const idxB = baseOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
    result.push("Other");

    return result;
  }, [listing?.sharing_types]);

  // --- QUICK CALLBACK REQUEST MODAL STATES ---
  const [isCallbackModalOpen, setIsCallbackModalOpen] = useState(false);
  const [callbackName, setCallbackName] = useState("");
  const [callbackPhone, setCallbackPhone] = useState("");
  const [callbackPreferredTime, setCallbackPreferredTime] = useState("Anytime");
  const [callbackNotes, setCallbackNotes] = useState("");
  const [isSubmittingCallback, setIsSubmittingCallback] = useState(false);

  // --- FLOATING CONTACT MENU POPUP STATE ---
  const [isContactMenuOpen, setIsContactMenuOpen] = useState(false);

  // Gallery & Swipe States
  const galleryRef = useRef(null);
  const thumbnailsRef = useRef(null);
  const categoryTabsRef = useRef(null);
  const lightboxScrollRef = useRef(null);
  const isProgrammaticGalleryScroll = useRef(false);
  const programmaticScrollTimer = useRef(null);
  const galleryTouchStartPos = useRef({ x: 0, y: 0 });
  const galleryHasSwiped = useRef(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [isFullScreenViewerOpen, setIsFullScreenViewerOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [selectedGalleryCategory, setSelectedGalleryCategory] = useState("All");

  const handleGoBack = () => {
    const currentPath = location.pathname + location.search;
    startRouteTransition(currentPath);

    const origin = location.state?.from;
    if (origin && typeof origin === "string" && origin !== currentPath) {
      navigate(origin, { state: { fromDetail: true } });
    } else {
      navigate("/", { state: { fromDetail: true } });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (isEngineBusy()) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(y > 80);
      recordScroll(location.pathname + location.search, y);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [location.pathname, location.search]);

  const galleryCategories = useMemo(() => {
    if (!media || media.length === 0) return [];
    const cats = new Set();
    media.forEach((m) => {
      const c = (m.media_category || "General").trim();
      if (c) cats.add(c);
    });
    return Array.from(cats);
  }, [media]);

  const galleryCategoryCounts = useMemo(() => {
    const counts = {};
    media.forEach((m) => {
      const c = (m.media_category || "General").trim();
      counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }, [media]);

  // Always keep full category-grouped media in the horizontal gallery so swiping
  // past the last photo of one category seamlessly continues into the next category.
  const filteredMedia = media;

  const handleSelectGalleryCategory = (cat) => {
    setSelectedGalleryCategory(cat);
    const targetIndex =
      cat === "All"
        ? 0
        : media.findIndex(
            (m) =>
              (m.media_category || "General").trim().toLowerCase() ===
              cat.toLowerCase()
          );
    const safeIdx = targetIndex >= 0 ? targetIndex : 0;
    setActivePhotoIndex(safeIdx);
    if (galleryRef.current) {
      const itemWidth = galleryRef.current.clientWidth;
      isProgrammaticGalleryScroll.current = true;
      if (programmaticScrollTimer.current) {
        clearTimeout(programmaticScrollTimer.current);
      }
      galleryRef.current.scrollTo({
        left: safeIdx * itemWidth,
        behavior: "smooth",
      });
      programmaticScrollTimer.current = setTimeout(() => {
        isProgrammaticGalleryScroll.current = false;
      }, 450);
    }
  };

  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    cleanliness: 5,
    amenities: 5,
    location: 5,
    owner_behavior: 5,
    value: 5,
    food: 5,
    text: "",
  });

  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        const returnUrl = location.pathname + location.search;
        sessionStorage.setItem("returnTo", returnUrl);
        navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, { replace: true });
        return;
      }
      setCurrentUser(session.user);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        const returnUrl = location.pathname + location.search;
        sessionStorage.setItem("returnTo", returnUrl);
        navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, { replace: true });
        return;
      }
      setCurrentUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [location, navigate]);

  const isUserLinkedToListing = useMemo(() => {
    if (!currentUser) return false;
    if (listing?.owner_user_id && listing.owner_user_id === currentUser.id) return true;
    if (listing?.user_id && listing.user_id === currentUser.id) return true;
    if (linkedFlatmates && linkedFlatmates.some((f) => f.id === currentUser.id || f.user_id === currentUser.id)) return true;
    const cleanUserPhone = (currentUser?.phone_number || currentUser?.user_metadata?.phone_number || currentUser?.phone || "").replace(/\D/g, "").slice(-10);
    const cleanOwnerPhone = (listing?.owner_phone || "").replace(/\D/g, "").slice(-10);
    if (cleanUserPhone && cleanOwnerPhone && cleanUserPhone === cleanOwnerPhone) return true;
    return false;
  }, [currentUser, listing?.owner_user_id, listing?.user_id, listing?.owner_phone, linkedFlatmates]);

  const existingUserReview = useMemo(() => {
    if (!currentUser || !reviews || reviews.length === 0) return null;
    return reviews.find((r) => r.user_id === currentUser.id) || null;
  }, [currentUser, reviews]);

  const handleOpenReviewModal = () => {
    if (existingUserReview) {
      setReviewForm({
        cleanliness: existingUserReview.rating_cleanliness || 5,
        amenities: existingUserReview.rating_amenities || 5,
        location: existingUserReview.rating_location || 5,
        owner_behavior: existingUserReview.rating_owner_behavior || 5,
        value: existingUserReview.rating_value || 5,
        food: existingUserReview.rating_food || 5,
        text: existingUserReview.review_text || "",
      });
    }
    setIsReviewOpen(true);
  };

  const [loading, setLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [toast, setToast] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [animatingHeart, setAnimatingHeart] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const showToast = (msg, type = "success", action = null) => {
    if (typeof window !== "undefined" && window.showToast) {
      window.showToast(msg, type, action);
    } else {
      setToast({ msg, type, action });
      setTimeout(() => setToast(null), 3500);
    }
  };

  const logActivity = async (activityType, metadata = null) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      let sessionId = sessionStorage.getItem("bb_session_id");
      if (!sessionId) {
        sessionId = `anon_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem("bb_session_id", sessionId);
      }
      await supabase.from("user_activity_logs").insert({
        user_id: session?.user?.id || null,
        session_id: sessionId,
        activity_type: activityType,
        target_entity: "pg_flat_listings",
        target_entity_id: id,
        metadata: metadata || null,
      });
    } catch (err) { }
  };

  // Auto-trigger connect flow when returning after completing flatmate profile
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("flatmate_ready") === "true") {
      showToast("Flatmate profile completed! You can now connect with roommates.", "success");
      params.delete("flatmate_ready");
      const remainingSearch = params.toString();
      navigate(`${location.pathname}${remainingSearch ? `?${remainingSearch}` : ""}`, {
        replace: true,
      });

      if (linkedFlatmates.length > 0) {
        setTargetFlatmateId(linkedFlatmates[0].id);
        setRoommateCodeInput("");
        setDontHaveCode(true);
        setCodeValidation({ valid: null, message: "", creatorName: null });
        setIsConnectModalOpen(true);
      }
    }
  }, [location.search, linkedFlatmates.length]);

  useEffect(() => {
    const fetchListing = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("pg_flat_listings")
        .select(
          `*, listing_subscriptions(id, expiry_date, auto_delist_on_expiry, is_active), listing_media(*), listing_amenities(*), listing_landmarks_proximity(*), listing_highlight_tags(highlight_tags(*)), property_reviews(*, user:users(full_name, avatar_url))`
        )
        .eq("id", id)
        .eq("status", "active")
        .single();

      if (data) {
        const sub = Array.isArray(data.listing_subscriptions)
          ? data.listing_subscriptions[0]
          : data.listing_subscriptions;
        const todayStr = new Date().toISOString().split("T")[0];
        if (sub && sub.auto_delist_on_expiry && sub.expiry_date && sub.expiry_date < todayStr) {
          supabase.from("pg_flat_listings").update({ status: "delisted" }).eq("id", data.id);
          setListing(null);
          setLoading(false);
          return;
        }

        setListing(data);
        // Preserve admin-defined category order via display_order, grouping each category's
        // photos contiguously (with primary photo first within its category).
        const rawSortedMedia = [...(data.listing_media || [])].sort(
          (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
        );
        const groupedMediaMap = new Map();
        rawSortedMedia.forEach((m) => {
          const catKey = (m.media_category || "General").trim() || "General";
          if (!groupedMediaMap.has(catKey)) {
            groupedMediaMap.set(catKey, []);
          }
          groupedMediaMap.get(catKey).push(m);
        });
        const sortedMedia = Array.from(groupedMediaMap.values()).flatMap((catPhotos) =>
          catPhotos.sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
        );
        setMedia(sortedMedia);
        setLandmarks(data.listing_landmarks_proximity || []);
        if (data.listing_highlight_tags)
          setTags(
            data.listing_highlight_tags
              .map((t) => t.highlight_tags)
              .filter(Boolean)
          );
        if (data.property_reviews)
          setReviews(
            data.property_reviews
              .filter((r) => r.status === "published")
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          );

        let parsedAmenities = [];
        const amData = Array.isArray(data.listing_amenities)
          ? data.listing_amenities[0]
          : data.listing_amenities;
        if (amData) {
          const standardAms = Object.entries(amData)
            .filter(
              ([k, v]) =>
                v === true &&
                ![
                  "listing_id",
                  "custom_amenities",
                  "ac_bill_separate",
                  "electricity_bill_separate",
                  "id",
                ].includes(k)
            )
            .map(([k]) => ({ name: formatKeyName(k), iconKey: k }));
          const customAms = (amData.custom_amenities || []).map((name) => {
            const matchedKey = Object.keys(AMENITY_DISPLAY_NAMES).find(
              (k) =>
                k.toLowerCase() === name.toLowerCase() ||
                AMENITY_DISPLAY_NAMES[k].toLowerCase() === name.toLowerCase()
            );
            return {
              name: matchedKey ? AMENITY_DISPLAY_NAMES[matchedKey] : name,
              iconKey: matchedKey || "custom",
            };
          });

          // Deduplicate amenities by name
          const seen = new Set();
          parsedAmenities = [...standardAms, ...customAms].filter((item) => {
            const lower = item.name.toLowerCase();
            if (seen.has(lower)) return false;
            seen.add(lower);
            return true;
          });
          setAmenities(parsedAmenities);
        }

        if (data.listing_type === "flatmate_spot" || data.listing_type === "flat") {
          // Fetch users AND their flatmate_profiles directly
          const { data: linkedData } = await supabase
            .from("listing_linked_flatmates")
            .select("user_id, users(id, full_name, avatar_url)")
            .eq("listing_id", data.id);

          let userIds = (linkedData || [])
            .map((l) => l.users?.id || l.user_id)
            .filter(Boolean);

          // If no linked flatmates but owner_user_id exists, include owner profile
          if (userIds.length === 0 && data.owner_user_id) {
            userIds = [data.owner_user_id];
          }

          if (userIds.length > 0) {
            const [{ data: profiles }, { data: usersData }] = await Promise.all([
              supabase.from("flatmate_profiles").select("*").in("user_id", userIds),
              supabase
                .from("users")
                .select("id, full_name, avatar_url")
                .in("id", userIds),
            ]);
            let profileMap = {};
            let userMap = {};
            if (profiles) {
              profiles.forEach((p) => {
                profileMap[p.user_id] = p;
              });
            }
            if (usersData) {
              usersData.forEach((u) => {
                userMap[u.id] = u;
              });
            }

            const formatted = (linkedData && linkedData.length > 0)
              ? linkedData
                  .map((l) => {
                    const uid = l.users?.id || l.user_id;
                    const u = l.users || userMap[uid];
                    if (!u) return null;
                    return {
                      ...u,
                      profile: profileMap[uid] || null,
                    };
                  })
                  .filter(Boolean)
              : userIds
                  .map((uid) => {
                    const u = userMap[uid];
                    if (!u) return null;
                    return {
                      ...u,
                      profile: profileMap[uid] || null,
                    };
                  })
                  .filter(Boolean);

            setLinkedFlatmates(formatted);
          } else {
            setLinkedFlatmates([]);
          }
        }

        // Curb duplicate views per session to prevent artificial inflation
        const viewedKey = `bb_viewed_${data.id}`;
        if (!sessionStorage.getItem(viewedKey)) {
          sessionStorage.setItem(viewedKey, Date.now().toString());
          try {
            await supabase.rpc("increment_listing_views", { row_id: data.id });
          } catch (e) {
            try {
              await supabase
                .from("pg_flat_listings")
                .update({ views_count: (data.views_count || 0) + 1 })
                .eq("id", data.id);
            } catch (err) {}
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session) {
          const { data: favData } = await supabase
            .from("saved_favorites")
            .select("id")
            .eq("user_id", session.user.id)
            .eq("listing_id", data.id)
            .maybeSingle();
          if (favData) setIsFavorite(true);

          if (data.listing_type === "flatmate_spot" || data.listing_type === "flat") {
            const { data: reqData } = await supabase
              .from("flatmate_requests")
              .select("*")
              .eq("requester_id", session.user.id)
              .eq("listing_id", id)
              .maybeSingle();
            if (reqData) {
              setConnectionRequest(reqData);
              if (reqData.roommate_code) {
                const { data: coApps } = await supabase
                  .from("flatmate_requests")
                  .select(
                    "id, requester_id, roommate_code, status, users!flatmate_requests_requester_id_fkey(full_name, avatar_url)"
                  )
                  .eq("listing_id", id)
                  .eq("roommate_code", reqData.roommate_code)
                  .neq("requester_id", session.user.id);
                if (coApps) setGroupCoApplicants(coApps);
              }
            }
          }
        }
      }
      setLoading(false);
      const currentPath = location.pathname + location.search;
      const savedY = getSavedScroll(currentPath);
      if (typeof savedY === "number" && savedY > 0) {
        restoreScrollForRoute(currentPath, savedY);
      }
    };
    fetchListing();
  }, [id, location.pathname, location.search]);

  useLayoutEffect(() => {
    const currentPath = location.pathname + location.search;
    const savedY = getSavedScroll(currentPath);
    if (typeof savedY === "number" && savedY > 0) {
      restoreScrollForRoute(currentPath, savedY);
    }
  }, [id, location.pathname, location.search]);

  const requireVerifiedPhone = async (actionCallback) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      sessionStorage.setItem("returnTo", location.pathname);
      showToast("Please login to continue.", "error");
      setTimeout(() => navigate("/login"), 1500);
      return;
    }
    const { data: profile } = await supabase
      .from("users")
      .select("id, full_name, phone_number, is_phone_verified")
      .eq("id", session.user.id)
      .single();
    if (!(profile?.is_phone_verified || !!session.user.phone)) {
      setPendingAction(() => async () => {
        const {
          data: { session: freshSession },
        } = await supabase.auth.getSession();
        const { data: freshProf } = await supabase
          .from("users")
          .select("id, full_name, phone_number, is_phone_verified")
          .eq("id", freshSession?.user?.id)
          .maybeSingle();
        actionCallback({
          id: freshSession?.user?.id,
          full_name:
            freshProf?.full_name ||
            freshSession?.user?.user_metadata?.full_name ||
            freshSession?.user?.email?.split("@")[0] ||
            "User",
          phone_number: freshProf?.phone_number || freshSession?.user?.phone || "",
        });
      });
      setIsPhoneModalOpen(true);
      return;
    }
    actionCallback({
      id: session.user.id,
      full_name:
        profile?.full_name ||
        session.user.user_metadata?.full_name ||
        session.user.email?.split("@")[0] ||
        "User",
      phone_number: profile?.phone_number || session.user.phone || "",
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    const title = listing?.title || "BachelorBase Property";
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch (err) {
        if (err.name !== "AbortError") await navigator.clipboard.writeText(url);
        showToast("Link copied!");
      }
    } else {
      await navigator.clipboard.writeText(url);
      showToast("Link copied to clipboard!");
    }
  };

  const handleFavorite = async () => {
    requireVerifiedPhone(async (user) => {
      setAnimatingHeart(true);
      setTimeout(() => setAnimatingHeart(false), 300);
      if (isFavorite) {
        setIsFavorite(false);
        await supabase
          .from("saved_favorites")
          .delete()
          .match({ user_id: user.id, listing_id: listing.id });
        await supabase
          .from("property_interests")
          .delete()
          .match({ user_id: user.id, listing_id: listing.id });
        showToast("Removed from favorites", "success");
      } else {
        setIsFavorite(true);
        await supabase
          .from("saved_favorites")
          .insert({ user_id: user.id, listing_id: listing.id });
        await supabase
          .from("property_interests")
          .upsert({ user_id: user.id, listing_id: listing.id, status: "pending" });
        showToast("Added to favorites!", "success", {
          label: "View",
          url: "/favorites",
        });
      }
    });
  };

  // --- DOUBLE BLIND CONNECTION HANDLERS ---
  const handleDoubleBlindClick = (specificUserId = null) => {
    requireVerifiedPhone(async (user) => {
      if (
        isUserLinkedToListing ||
        (listing?.owner_user_id && listing.owner_user_id === user.id) ||
        linkedFlatmates.some((f) => f.id === user.id || f.user_id === user.id) ||
        (specificUserId && specificUserId === user.id)
      ) {
        showToast(
          "You are linked to this listing. You cannot send a connection request to yourself.",
          "info"
        );
        return;
      }
      if (linkedFlatmates.length === 0) {
        showToast(
          "No user is currently linked to this listing to receive requests.",
          "error"
        );
        return;
      }

      const { data: profile } = await supabase
        .from("flatmate_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!profile) {
        setIsProfileCompleteModalOpen(true);
      } else {
        setTargetFlatmateId(specificUserId || linkedFlatmates[0].id);
        setRoommateCodeInput("");
        setDontHaveCode(true);
        setCodeValidation({ valid: null, message: "", creatorName: null });
        setIsConnectModalOpen(true);
        setSelectedFlatmate(null); // Close profile modal if open
      }
    });
  };

  const submitConnectionRequest = async () => {
    setIsConnecting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (
        isUserLinkedToListing ||
        targetFlatmateId === session.user.id ||
        (listing?.owner_user_id && listing.owner_user_id === session.user.id) ||
        linkedFlatmates.some((f) => f.id === session.user.id || f.user_id === session.user.id)
      ) {
        showToast("You cannot send a connection request to yourself.", "error");
        setIsConnecting(false);
        return;
      }

      let finalCode = "";
      if (dontHaveCode || !roommateCodeInput.trim()) {
        finalCode = generateRoommateCode();
      } else {
        const cleanCode = roommateCodeInput.trim().toUpperCase();
        const { data: existingReqs, error: verifyError } = await supabase
          .from("flatmate_requests")
          .select(
            "id, roommate_code, users!flatmate_requests_requester_id_fkey(full_name)"
          )
          .eq("listing_id", listing.id)
          .ilike("roommate_code", cleanCode)
          .limit(1);

        if (verifyError || !existingReqs || existingReqs.length === 0) {
          showToast("Invalid roommate code for this flat listing.", "error");
          setIsConnecting(false);
          return;
        }
        finalCode = existingReqs[0].roommate_code;
      }

      const { data: insertedReq, error } = await supabase
        .from("flatmate_requests")
        .insert({
          requester_id: session.user.id,
          listing_id: listing.id,
          target_user_id: targetFlatmateId,
          intro_message: introMessage,
          roommate_code: finalCode,
        })
        .select()
        .single();

      if (error) throw error;

      setConnectionRequest(
        insertedReq || {
          status: "pending",
          roommate_code: finalCode,
          listing_id: listing.id,
          requester_id: session.user.id,
        }
      );
      setIsConnectModalOpen(false);

      // --- DISPATCH EMAIL NOTIFICATIONS ASYNCHRONOUSLY ---
      (async () => {
        try {
          let requesterName = session.user.user_metadata?.full_name || "";
          let requesterEmail = session.user.email || "";

          const { data: reqUser } = await supabase
            .from("users")
            .select("full_name, email")
            .eq("id", session.user.id)
            .maybeSingle();
          if (reqUser) {
            if (reqUser.full_name) requesterName = reqUser.full_name;
            if (reqUser.email) requesterEmail = reqUser.email;
          }

          let hostEmail = "";
          let hostName = "";

          if (targetFlatmateId) {
            const { data: targetUser } = await supabase
              .from("users")
              .select("full_name, email")
              .eq("id", targetFlatmateId)
              .maybeSingle();
            if (targetUser) {
              hostEmail = targetUser.email || "";
              hostName = targetUser.full_name || "";
            }
          }

          if (!hostEmail && linkedFlatmates && linkedFlatmates.length > 0) {
            const matched =
              linkedFlatmates.find((m) => m.id === targetFlatmateId) ||
              linkedFlatmates[0];
            if (matched) {
              hostEmail = matched.email || "";
              hostName = matched.full_name || matched.name || "";
            }
          }

          if (!hostEmail && listing?.owner_user_id) {
            const { data: ownerUser } = await supabase
              .from("users")
              .select("full_name, email")
              .eq("id", listing.owner_user_id)
              .maybeSingle();
            if (ownerUser) {
              hostEmail = ownerUser.email || "";
              hostName = ownerUser.full_name || listing.owner_name || "";
            }
          }

          if (!hostName) {
            hostName = listing?.owner_name || "Flatmate Lister";
          }

          notifyRequestSent({
            requesterEmail,
            requesterName,
            hostEmail,
            hostName,
            listingTitle: listing.title || "Flatmate Spot",
            roommateCode: finalCode,
            introMessage: introMessage || "",
            isGroup: !(dontHaveCode || !roommateCodeInput.trim()),
          }).catch((err) => console.warn("Email dispatch error:", err));
        } catch (mailErr) {
          console.warn("Could not dispatch request sent emails:", mailErr);
        }
      })();

      if (dontHaveCode || !roommateCodeInput.trim()) {
        setCreatedRoommateCode(finalCode);
        setIsSuccessCodeModalOpen(true);
        showToast("Connection request sent! Share code with your friends.", "success");
      } else {
        showToast(
          `Joined group request with ${codeValidation.creatorName || "your friend"}!`,
          "success"
        );
        const { data: coApps } = await supabase
          .from("flatmate_requests")
          .select(
            "id, requester_id, roommate_code, status, users!flatmate_requests_requester_id_fkey(full_name, avatar_url)"
          )
          .eq("listing_id", listing.id)
          .eq("roommate_code", finalCode)
          .neq("requester_id", session.user.id);
        if (coApps) setGroupCoApplicants(coApps);
      }
    } catch (err) {
      console.error("Submit request error:", err);
      showToast(err.message || "Failed to send request.", "error");
    } finally {
      setIsConnecting(false);
    }
  };

  // Direct WhatsApp Connection for Standard Flat Listings (empty flats - no modal, direct redirect)
  const handleFlatWhatsAppConnect = async () => {
    requireVerifiedPhone(async (user) => {
      if (
        isUserLinkedToListing ||
        (listing?.owner_user_id && listing.owner_user_id === user.id) ||
        (listing?.user_id && listing.user_id === user.id) ||
        linkedFlatmates.some((f) => f.id === user.id || f.user_id === user.id)
      ) {
        showToast("You posted this listing. You cannot connect to yourself.", "info");
        return;
      }

      const rawWa = (listing?.owner_whatsapp || listing?.owner_phone || "").replace(/\D/g, "");
      if (!rawWa) {
        showToast("Owner contact number is not available for this listing.", "error");
        return;
      }

      setIsConnecting(true);
      try {
        const { data: userProfile } = await supabase
          .from("users")
          .select("full_name, phone_number")
          .eq("id", user.id)
          .maybeSingle();

        const userName =
          userProfile?.full_name ||
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Interested Seeker";
        const userPhone =
          userProfile?.phone_number ||
          user.phone ||
          user.user_metadata?.phone_number ||
          "";

        const cleanPhone = (userPhone || "").replace(/\D/g, "").slice(-10);
        const locationStr = [listing.locality, listing.city].filter(Boolean).join(", ");

        const message = [
          `Hi, I found your listing "${listing.title}"${locationStr ? ` in ${locationStr}` : ""} on BachelorBase.`,
          "",
          "I am interested in this flat and would like to know more details.",
          "",
          `Name: ${userName}`,
          cleanPhone ? `Phone: +91 ${cleanPhone}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        // Log lead in database: update existing record if user already contacted, else insert
        let existingLeadQuery = supabase
          .from("whatsapp_leads")
          .select("id")
          .eq("listing_id", listing.id);

        if (user?.id) {
          existingLeadQuery = existingLeadQuery.eq("user_id", user.id);
        } else if (cleanPhone) {
          existingLeadQuery = existingLeadQuery.ilike("user_phone", `%${cleanPhone}%`);
        }

        const { data: existingLead } = await existingLeadQuery
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existingLead?.id) {
          await supabase
            .from("whatsapp_leads")
            .update({
              user_name: userName,
              user_phone: userPhone,
              prefilled_message: message,
              created_at: new Date().toISOString(),
            })
            .eq("id", existingLead.id);
        } else {
          await supabase.from("whatsapp_leads").insert({
            listing_id: listing.id,
            user_id: user.id,
            user_name: userName,
            user_phone: userPhone,
            prefilled_message: message,
          });
        }

        try {
          await supabase.rpc("increment_whatsapp_clicks", { row_id: listing.id });
        } catch (rpcErr) {
          console.warn("Could not increment whatsapp clicks:", rpcErr);
        }

        logActivity("whatsapp_connect_clicked");

        try {
          if (navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(message);
          }
        } catch (clipErr) {
          console.warn("Could not copy message to clipboard:", clipErr);
        }

        const waLink = `https://wa.me/91${rawWa.slice(-10)}?text=${encodeURIComponent(message)}`;
        window.open(waLink, "_blank");
        showToast("Opening WhatsApp...", "success");
      } catch (error) {
        console.error("Flat WhatsApp connect error:", error);
        showToast("Something went wrong. Please try again.", "error");
      } finally {
        setIsConnecting(false);
      }
    });
  };

  // Standard WhatsApp Connection: Opens inquiry prefill modal (for PG listings)
  const handleConnectClick = async () => {
    requireVerifiedPhone(async (user) => {
      if (
        isUserLinkedToListing ||
        (listing?.owner_user_id && listing.owner_user_id === user.id) ||
        (listing?.user_id && listing.user_id === user.id) ||
        linkedFlatmates.some((f) => f.id === user.id || f.user_id === user.id)
      ) {
        showToast("You are the owner of this PG. You cannot send an inquiry to yourself.", "info");
        return;
      }

      // Fetch full profile info so name is available
      const { data: userProfile } = await supabase
        .from("users")
        .select("full_name, phone_number")
        .eq("id", user.id)
        .maybeSingle();

      setWhatsAppInquiryUser({
        ...user,
        full_name: userProfile?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "",
      });

      // Load saved preferences from localStorage
      let saved = null;
      try {
        const raw = localStorage.getItem("bb_whatsapp_inquiry_pref");
        if (raw) saved = JSON.parse(raw);
      } catch (e) {
        console.error("Error reading saved inquiry pref:", e);
      }

      if (saved) {
        if (saved.moveInDate) setInquiryMoveInDate(saved.moveInDate);
        if (saved.budget) setInquiryBudget(saved.budget);
        if (saved.sharing) setInquirySharing(saved.sharing);
        if (saved.gender) setInquiryGender(saved.gender);
        if (saved.duration) setInquiryDuration(saved.duration);
      } else {
        // Smart defaults based on current listing
        const today = new Date();
        today.setDate(today.getDate() + 1);
        const tomorrowStr = today.toISOString().split("T")[0];
        setInquiryMoveInDate(tomorrowStr);
        setInquiryBudget(listing?.price_monthly_min ? String(listing.price_monthly_min) : "");
        setInquirySharing(
          listing?.sharing_types && listing.sharing_types.length > 0
            ? listing.sharing_types[0]
            : "Single"
        );
        setInquiryGender(
          listing?.gender_preference === "girls"
            ? "Female"
            : listing?.gender_preference === "boys"
              ? "Male"
              : "Male"
        );
        setInquiryDuration("6 Months");
      }

      setIsWhatsAppInquiryModalOpen(true);
    });
  };

  const submitWhatsAppInquiry = async (e) => {
    if (e) e.preventDefault();
    if (!inquiryMoveInDate) {
      showToast("Please select your expected move-in date.", "error");
      return;
    }
    if (!inquiryBudget || isNaN(Number(inquiryBudget))) {
      showToast("Please enter a valid monthly budget.", "error");
      return;
    }

    setIsConnecting(true);
    try {
      const user = whatsAppInquiryUser;
      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();
      const userName = profile?.full_name || user.email?.split("@")[0] || "Guest";
      const userPhone = profile?.phone_number || user.phone || "Not Provided";

      // Save to localStorage for future pre-filling
      const prefPayload = {
        moveInDate: inquiryMoveInDate,
        budget: inquiryBudget,
        sharing: inquirySharing,
        gender: inquiryGender,
        duration: inquiryDuration,
      };
      try {
        localStorage.setItem("bb_whatsapp_inquiry_pref", JSON.stringify(prefPayload));
      } catch (err) {
        console.error("Failed saving to localStorage", err);
      }

      // Format date for message
      const formattedDate = new Date(inquiryMoveInDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      // Short, memorable user identifier (first 8 hex characters of UID in uppercase, e.g. D5A20F9B)
      const shortUserId = (user?.id ? user.id.replace(/-/g, "").slice(0, 8) : "").toUpperCase();

      const message = [
        `Hi, I found your listing "${listing.title}" on BachelorBase.`,
        "",
        "Here are my requirements:",
        `Name: ${userName}`,
        `Move-in Date: ${formattedDate}`,
        `Budget: Rs. ${Number(inquiryBudget).toLocaleString("en-IN")}/month`,
        `Sharing: ${inquirySharing}`,
        `Gender: ${inquiryGender}`,
        `Duration of Stay: ${inquiryDuration}`,
        `User ID: ${shortUserId}`,
        "",
        "Please let me know if it is available.",
      ].join("\n");

      // Duration months parsing
      let durMonths = null;
      if (inquiryDuration.includes("1 Year") || inquiryDuration.includes("12")) durMonths = 12;
      else if (inquiryDuration.includes("11")) durMonths = 11;
      else if (inquiryDuration.includes("6")) durMonths = 6;
      else if (inquiryDuration.includes("3")) durMonths = 3;
      else durMonths = parseInt(inquiryDuration) || null;

      // Log in database: update existing record if user already contacted, else insert
      const cleanPhone = (userPhone || "").replace(/\D/g, "").slice(-10);
      let existingLeadQuery = supabase
        .from("whatsapp_leads")
        .select("id")
        .eq("listing_id", listing.id);

      if (user?.id) {
        existingLeadQuery = existingLeadQuery.eq("user_id", user.id);
      } else if (cleanPhone) {
        existingLeadQuery = existingLeadQuery.ilike("user_phone", `%${cleanPhone}%`);
      }

      const { data: existingLead } = await existingLeadQuery
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingLead?.id) {
        await supabase
          .from("whatsapp_leads")
          .update({
            user_name: userName,
            user_phone: userPhone,
            prefilled_message: message,
            move_in_date: inquiryMoveInDate,
            budget_max: parseInt(inquiryBudget) || null,
            sharing_preference: inquirySharing,
            gender: inquiryGender,
            duration_months: durMonths,
            created_at: new Date().toISOString(),
          })
          .eq("id", existingLead.id);
      } else {
        await supabase.from("whatsapp_leads").insert({
          listing_id: listing.id,
          user_id: user.id,
          user_name: userName,
          user_phone: userPhone,
          prefilled_message: message,
          move_in_date: inquiryMoveInDate,
          budget_max: parseInt(inquiryBudget) || null,
          sharing_preference: inquirySharing,
          gender: inquiryGender,
          duration_months: durMonths,
        });
      }

      await supabase.rpc("increment_whatsapp_clicks", { row_id: listing.id });
      logActivity("whatsapp_connect_clicked");

      // Also copy clean message to clipboard as a reliable backup
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        }
      } catch (clipErr) {
        console.warn("Could not copy message to clipboard:", clipErr);
      }

      // Redirect to WhatsApp
      const rawWa = (listing.owner_whatsapp || listing.owner_phone || "").replace(/\D/g, "");
      const waLink = `https://wa.me/91${rawWa}?text=${encodeURIComponent(message)}`;
      window.open(waLink, "_blank");

      setIsWhatsAppInquiryModalOpen(false);
      showToast("Opening WhatsApp...", "success");
    } catch (error) {
      console.error("WhatsApp inquiry error:", error);
      showToast("Something went wrong. Please try again.", "error");
    } finally {
      setIsConnecting(false);
    }
  };

  // Virtual Tour Video Call Request
  const handleVirtualTourClick = async () => {
    requireVerifiedPhone(async (user) => {
      setIsContactMenuOpen(false);
      const rawWa = (listing?.owner_whatsapp || listing?.owner_phone || "").replace(/\D/g, "");
      if (!rawWa) {
        showToast("Owner WhatsApp contact is not available for this listing.", "error");
        return;
      }

      const userName = user?.full_name || "Student";
      const userPhone = user?.phone_number || "";
      const propertyTitle = listing?.title || "your property";
      const locationInfo = listing?.locality ? ` in ${listing.locality}` : "";

      const message = [
        `Hi, I found your listing "${propertyTitle}"${locationInfo} on BachelorBase.`,
        "",
        "📹 I would like to request a quick Virtual / Video Call Tour of the PG to see the room and facilities.",
        "",
        `Name: ${userName}`,
        userPhone ? `Phone: +91 ${userPhone.replace(/\D/g, "").slice(-10)}` : "",
        "",
        "Could you please let me know a suitable time for a quick WhatsApp video call tour?",
      ].filter(Boolean).join("\n");

      try {
        await supabase.rpc("increment_whatsapp_clicks", { row_id: listing.id });
        logActivity("virtual_tour_requested");
        // Log in database: update existing record if user already contacted, else insert
        const cleanPhone = (userPhone || "").replace(/\D/g, "").slice(-10);
        let existingLeadQuery = supabase
          .from("whatsapp_leads")
          .select("id")
          .eq("listing_id", listing.id);

        if (user?.id) {
          existingLeadQuery = existingLeadQuery.eq("user_id", user.id);
        } else if (cleanPhone) {
          existingLeadQuery = existingLeadQuery.ilike("user_phone", `%${cleanPhone}%`);
        }

        const { data: existingLead } = await existingLeadQuery
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existingLead?.id) {
          await supabase
            .from("whatsapp_leads")
            .update({
              user_name: userName,
              user_phone: userPhone,
              prefilled_message: message,
              sharing_preference: "Virtual Tour",
              created_at: new Date().toISOString(),
            })
            .eq("id", existingLead.id);
        } else {
          await supabase.from("whatsapp_leads").insert({
            listing_id: listing.id,
            user_id: user.id,
            user_name: userName,
            user_phone: userPhone,
            prefilled_message: message,
            sharing_preference: "Virtual Tour",
          });
        }
      } catch (err) {
        console.warn("Virtual tour lead log skipped:", err);
      }

      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        }
      } catch (e) {
        console.warn("Clipboard copy fallback:", e);
      }

      const waLink = `https://wa.me/91${rawWa}?text=${encodeURIComponent(message)}`;
      window.open(waLink, "_blank");
      showToast("Opening WhatsApp for Virtual Tour request...", "success");
    });
  };

  const submitReview = async () => {
    requireVerifiedPhone(async (user) => {
      setIsSubmittingReview(true);
      try {
        const hasFood =
          listing?.listing_type === "pg" &&
          Boolean(
            (Array.isArray(listing.listing_amenities)
              ? listing.listing_amenities[0]?.food_included
              : listing.listing_amenities?.food_included) ||
            listing?.food_optional
          );

        const sumScores =
          Number(reviewForm.cleanliness) +
          Number(reviewForm.amenities) +
          Number(reviewForm.location) +
          Number(reviewForm.owner_behavior) +
          Number(reviewForm.value) +
          (hasFood ? Number(reviewForm.food) : 0);
        const countCategories = hasFood ? 6 : 5;
        const overall = (sumScores / countCategories).toFixed(1);

        const payload = {
          listing_id: listing.id,
          user_id: user.id,
          rating_cleanliness: Number(reviewForm.cleanliness) || 5,
          rating_amenities: Number(reviewForm.amenities) || 5,
          rating_location: Number(reviewForm.location) || 5,
          rating_owner_behavior: Number(reviewForm.owner_behavior) || 5,
          rating_value: Number(reviewForm.value) || 5,
          rating_food: hasFood ? (Number(reviewForm.food) || 5) : null,
          rating_overall: parseFloat(overall),
          review_text: (reviewForm.text || "").trim(),
          status: "published",
        };
        if (existingUserReview) {
          const { data, error } = await supabase
            .from("property_reviews")
            .update(payload)
            .eq("id", existingUserReview.id)
            .select("*, user:users(full_name, avatar_url)")
            .single();

          if (error) throw error;
          const updatedReviews = reviews.map((r) => (r.id === data.id ? data : r));
          setReviews(updatedReviews);
          const newAvg = (
            updatedReviews.reduce((sum, r) => sum + Number(r.rating_overall || 0), 0) /
            updatedReviews.length
          ).toFixed(1);
          setListing((prev) => ({ ...prev, rating_overall: newAvg }));
          try {
            await supabase
              .from("pg_flat_listings")
              .update({ rating_overall: newAvg })
              .eq("id", listing.id);
          } catch (e) {
            console.error("Error updating listing overall rating", e);
          }
          logActivity("review_modified", {
            review_id: data?.id || existingUserReview?.id,
            rating: parseFloat(overall),
            review_text: (reviewForm.text || "").trim(),
          });
          showToast("Review modified successfully! Thank you for your feedback.");
          setIsReviewOpen(false);
        } else {
          const { data, error } = await supabase
            .from("property_reviews")
            .insert(payload)
            .select("*, user:users(full_name, avatar_url)")
            .single();
          if (error) {
            if (error.code === "23505")
              showToast("You have already reviewed this property.", "error");
            else throw error;
          } else {
            const updatedReviews = [data, ...reviews];
            setReviews(updatedReviews);
            const newAvg = (
              updatedReviews.reduce((sum, r) => sum + Number(r.rating_overall || 0), 0) /
              updatedReviews.length
            ).toFixed(1);
            setListing((prev) => ({ ...prev, rating_overall: newAvg }));
            try {
              await supabase
                .from("pg_flat_listings")
                .update({ rating_overall: newAvg })
                .eq("id", listing.id);
            } catch (e) {
              console.error("Error updating listing overall rating", e);
            }
            logActivity("review_submitted", {
              review_id: data?.id,
              rating: parseFloat(overall),
              review_text: (reviewForm.text || "").trim(),
            });
            showToast("Review submitted successfully! Thank you for sharing your feedback.");
            setIsReviewOpen(false);
            setReviewForm({
              cleanliness: 5,
              amenities: 5,
              location: 5,
              owner_behavior: 5,
              value: 5,
              food: 5,
              text: "",
            });
          }
        }
      } catch (err) {
        console.error(err);
        showToast("Failed to submit review.", "error");
      } finally {
        setIsSubmittingReview(false);
      }
    });
  };

  // --- NATIVE IMAGE GALLERY LOGIC ---
  const handleScrollUpdateActiveIndex = () => {
    if (!galleryRef.current) return;
    const scrollPosition = galleryRef.current.scrollLeft;
    const itemWidth = galleryRef.current.clientWidth;
    if (!itemWidth) return;
    const newIndex = Math.round(scrollPosition / itemWidth);
    if (newIndex >= 0 && newIndex < filteredMedia.length) {
      if (newIndex !== activePhotoIndex) {
        setActivePhotoIndex(newIndex);
      }
      // Auto-sync the active category pill when swiping past the end of one category into the next
      if (!isProgrammaticGalleryScroll.current && selectedGalleryCategory !== "All") {
        const currentPhotoCat = (
          filteredMedia[newIndex]?.media_category || "General"
        ).trim();
        if (
          currentPhotoCat &&
          currentPhotoCat.toLowerCase() !== selectedGalleryCategory.toLowerCase()
        ) {
          setSelectedGalleryCategory(currentPhotoCat);
        }
      }
    }
  };

  const scrollToImage = (index) => {
    if (!galleryRef.current) return;
    const itemWidth = galleryRef.current.clientWidth;
    if (!itemWidth) return;
    isProgrammaticGalleryScroll.current = true;
    if (programmaticScrollTimer.current) {
      clearTimeout(programmaticScrollTimer.current);
    }
    galleryRef.current.scrollTo({
      left: index * itemWidth,
      behavior: "smooth",
    });
    setActivePhotoIndex(index);
    if (selectedGalleryCategory !== "All" && filteredMedia[index]) {
      const targetCat = (filteredMedia[index].media_category || "General").trim();
      if (targetCat && targetCat.toLowerCase() !== selectedGalleryCategory.toLowerCase()) {
        setSelectedGalleryCategory(targetCat);
      }
    }
    programmaticScrollTimer.current = setTimeout(() => {
      isProgrammaticGalleryScroll.current = false;
    }, 450);
  };

  // Keep active thumbnail centered horizontally WITHOUT scrollIntoView (which causes vertical jumping on iOS Safari)
  useEffect(() => {
    const container = thumbnailsRef.current;
    const activeThumb = container?.children?.[activePhotoIndex];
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
  }, [activePhotoIndex]);

  // Keep active category pill centered horizontally on auto-category-switch
  useEffect(() => {
    const container = categoryTabsRef.current;
    if (!container) return;
    const activePill = container.querySelector('[data-active-cat="true"]');
    if (activePill) {
      const targetLeft =
        activePill.offsetLeft -
        container.clientWidth / 2 +
        activePill.clientWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  }, [selectedGalleryCategory]);

  // Lock background page scrolling while fullscreen lightbox is open (prevents iOS vertical bounce)
  useEffect(() => {
    if (!isFullScreenViewerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullScreenViewerOpen]);

  // --- NATIVE SMOOTH LIGHTBOX & GALLERY LOGIC ---
  const closeLightbox = () => {
    setLightboxIndex(null);
    setIsFullScreenViewerOpen(false);
  };

  const openLightboxAt = (idx) => {
    setLightboxIndex(idx);
    setIsFullScreenViewerOpen(true);
  };

  // Sync scroll position when lightbox opens
  useEffect(() => {
    if (isFullScreenViewerOpen && lightboxScrollRef.current && lightboxIndex !== null) {
      const scrollEl = lightboxScrollRef.current;
      const w = scrollEl.clientWidth;
      if (w) {
        scrollEl.scrollTo({
          left: lightboxIndex * w,
          behavior: "instant",
        });
      }
    }
  }, [isFullScreenViewerOpen]);

  const handleLightboxScroll = (e) => {
    const el = e.currentTarget;
    if (!el || !el.clientWidth) return;
    const newIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (newIdx >= 0 && newIdx < media.length && newIdx !== lightboxIndex) {
      setLightboxIndex(newIdx);
    }
  };

  const scrollToLightboxIndex = (index) => {
    setLightboxIndex(index);
    if (lightboxScrollRef.current) {
      const w = lightboxScrollRef.current.clientWidth;
      lightboxScrollRef.current.scrollTo({
        left: index * w,
        behavior: "smooth",
      });
    }
  };

  const prevImage = (e) => {
    e?.stopPropagation?.();
    if (lightboxIndex > 0) scrollToLightboxIndex(lightboxIndex - 1);
  };

  const nextImage = (e) => {
    e?.stopPropagation?.();
    if (lightboxIndex < media.length - 1) scrollToLightboxIndex(lightboxIndex + 1);
  };

  // Gallery swipe gesture detection to prevent accidental clicks while dragging
  const handleGalleryTouchStart = (e) => {
    if (e.touches?.[0]) {
      galleryTouchStartPos.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      galleryHasSwiped.current = false;
    }
  };

  const handleGalleryTouchMove = (e) => {
    if (e.touches?.[0]) {
      const dx = Math.abs(e.touches[0].clientX - galleryTouchStartPos.current.x);
      const dy = Math.abs(e.touches[0].clientY - galleryTouchStartPos.current.y);
      if (dx > 8 || dy > 8) {
        galleryHasSwiped.current = true;
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isFullScreenViewerOpen) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight" && lightboxIndex < media.length - 1)
        scrollToLightboxIndex(lightboxIndex + 1);
      if (e.key === "ArrowLeft" && lightboxIndex > 0)
        scrollToLightboxIndex(lightboxIndex - 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullScreenViewerOpen, lightboxIndex, media?.length]);

  // Parameter-wise & overall rating calculations (called unconditionally before early returns)
  const ratingMetrics = useMemo(() => {
    const rawAms = listing?.listing_amenities
      ? Array.isArray(listing.listing_amenities)
        ? listing.listing_amenities[0]
        : listing.listing_amenities
      : null;

    const hasFood = Boolean(
      listing?.listing_type === "pg" &&
      (rawAms?.food_included || listing?.food_optional)
    );

    if (!reviews || reviews.length === 0) {
      return {
        count: 0,
        overall: null,
        cleanliness: null,
        amenities: null,
        location: null,
        ownerBehavior: null,
        value: null,
        food: null,
        foodCount: 0,
      };
    }

    const count = reviews.length;
    const sumCleanliness = reviews.reduce((acc, r) => acc + (Number(r.rating_cleanliness) || 0), 0);
    const sumAmenities = reviews.reduce((acc, r) => acc + (Number(r.rating_amenities) || 0), 0);
    const sumLocation = reviews.reduce((acc, r) => acc + (Number(r.rating_location) || 0), 0);
    const sumOwner = reviews.reduce((acc, r) => acc + (Number(r.rating_owner_behavior) || 0), 0);
    const sumValue = reviews.reduce((acc, r) => acc + (Number(r.rating_value) || 0), 0);

    const foodReviews = reviews.filter((r) => r.rating_food != null && Number(r.rating_food) > 0);
    const sumFood = foodReviews.reduce((acc, r) => acc + Number(r.rating_food), 0);
    const avgFood = foodReviews.length > 0 ? (sumFood / foodReviews.length).toFixed(1) : null;

    const sumOverall = reviews.reduce((acc, r) => acc + (Number(r.rating_overall) || 0), 0);

    return {
      count,
      overall: (sumOverall / count).toFixed(1),
      cleanliness: (sumCleanliness / count).toFixed(1),
      amenities: (sumAmenities / count).toFixed(1),
      location: (sumLocation / count).toFixed(1),
      ownerBehavior: (sumOwner / count).toFixed(1),
      value: (sumValue / count).toFixed(1),
      food: avgFood,
      foodCount: foodReviews.length,
    };
  }, [
    reviews,
    listing?.rating_overall,
    listing?.listing_type,
    listing?.listing_amenities,
    listing?.food_optional,
    listing?.food_preference_rule,
  ]);

  if (loading) return <AccommodationDetailSkeleton />;
  if (!listing)
    return (
      <div className="min-h-screen bg-mainBg flex flex-col items-center justify-center">
        <h1 className="text-xl font-black text-primaryText mb-2">
          Listing Not Found
        </h1>
        <button
          onClick={handleGoBack}
          className="text-[#5B4EE4] font-bold"
        >
          Go Back
        </button>
      </div>
    );

  const isPg = listing.listing_type === "pg";
  const isFlat = listing.listing_type === "flat";
  const isFlatmate = listing.listing_type === "flatmate_spot";
  const hasBrokerage =
    (isFlat || isFlatmate) &&
    Boolean(listing.brokerage_amount && listing.brokerage_amount.trim());
  const getImageUrlStr = (url) =>
    !url
      ? ""
      : url.startsWith("/seed-media/")
      ? url
      : url.startsWith("http")
      ? url
      : `${API_BASE}${url}`;

  // Add the rawAmenities declaration right here!
  const rawAmenities = Array.isArray(listing.listing_amenities)
    ? listing.listing_amenities[0]
    : listing.listing_amenities;

  const hasFoodFacility =
    isPg &&
    Boolean(
      rawAmenities?.food_included ||
      listing?.food_optional
    );

  const isDoubleBlindLocked =
    isFlatmate && connectionRequest?.status !== "accepted";
  const displayPhone = isDoubleBlindLocked
    ? "+91 ••••• •••••"
    : listing.owner_phone;
  const displayWa = isDoubleBlindLocked
    ? "+91 ••••• •••••"
    : listing.owner_whatsapp || listing.owner_phone;

  return (
    <div className="w-full min-h-screen bg-mainBg font-sans pb-24 lg:pb-12 animate-in fade-in relative">
      <PhoneVerificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        onSuccess={() => {
          setIsPhoneModalOpen(false);
          if (pendingAction) pendingAction();
        }}
      />

      {toast && (
        <div
          className={`fixed bottom-[95px] lg:bottom-10 left-1/2 -translate-x-1/2 z-[500] border shadow-2xl px-6 py-3.5 rounded-full flex items-center gap-2.5 max-w-[90vw] whitespace-nowrap overflow-hidden animate-in slide-in-from-bottom-8 zoom-in-95 duration-300 ease-out ${toast.type === "error"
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


      {/* --- FLATMATE PROFILE MODAL --- */}
      {selectedFlatmate && (
        <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 border border-cardBorder">
            <div className="p-6 text-center flex flex-col items-center border-b border-cardBorder bg-gradient-to-b from-indigo-500/10 to-transparent">
              <div className="w-20 h-20 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-2xl mb-3 shadow-sm overflow-hidden border-2 border-indigo-200">
                {selectedFlatmate.avatar_url ? (
                  <img
                    src={selectedFlatmate.avatar_url}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  selectedFlatmate.full_name?.charAt(0)
                )}
              </div>
              <h3 className="text-xl font-black text-primaryText">
                {selectedFlatmate.full_name}
              </h3>
              <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest mt-1">
                Verified User
              </p>
            </div>

            <div className="p-6 grid grid-cols-2 gap-4 bg-mainBg">
              {selectedFlatmate.profile ? (
                <>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                      Age
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {selectedFlatmate.profile.age} Yrs
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                      Gender
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {selectedFlatmate.profile.gender}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 col-span-2">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <Globe size={12} /> Hometown
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {selectedFlatmate.profile.native_place}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <Briefcase size={12} /> Purpose
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {selectedFlatmate.profile.purpose_of_living}
                    </span>
                  </div>
                  {selectedFlatmate.profile.institute_or_company && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                        Institute / Work
                      </span>
                      <span
                        className="text-sm font-black text-primaryText truncate"
                        title={selectedFlatmate.profile.institute_or_company}
                      >
                        {selectedFlatmate.profile.institute_or_company}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <ChefHat size={12} /> Diet
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {selectedFlatmate.profile.dietary_preference}
                    </span>
                  </div>

                  {selectedFlatmate.profile.religion_caste && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                        Religion / Caste
                      </span>
                      <span className="text-sm font-black text-primaryText">
                        {selectedFlatmate.profile.religion_caste}
                      </span>
                    </div>
                  )}

                  {(selectedFlatmate.profile.instagram_url || selectedFlatmate.profile.instagram_handle) && (
                    <div className="flex flex-col gap-1 col-span-2">
                      <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                        <InstagramIcon size={12} className="text-[#E1306C]" /> Instagram
                      </span>
                      <span className="text-sm font-bold text-[#5B4EE4]">
                        @{(selectedFlatmate.profile.instagram_url || selectedFlatmate.profile.instagram_handle).replace(/^@/, "")}
                      </span>
                    </div>
                  )}

                  <div className="col-span-2 flex gap-3 mt-2">
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${selectedFlatmate.profile.habits_smoking
                        ? "bg-red-500/10 text-red-600 border border-red-500/20"
                        : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                        }`}
                    >
                      <Cigarette size={14} />{" "}
                      {selectedFlatmate.profile.habits_smoking
                        ? "Smokes"
                        : "No Smoking"}
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${selectedFlatmate.profile.habits_drinking
                        ? "bg-red-500/10 text-red-600 border border-red-500/20"
                        : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                        }`}
                    >
                      <Wine size={14} />{" "}
                      {selectedFlatmate.profile.habits_drinking
                        ? "Drinks"
                        : "No Drinking"}
                    </span>
                  </div>

                  {selectedFlatmate.profile.bio && (
                    <div className="col-span-2 mt-2 p-3 bg-surface border border-cardBorder rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-secondaryText uppercase tracking-widest mb-1.5">
                        About Me
                      </p>
                      <p className="text-xs font-medium text-primaryText leading-relaxed italic">
                        "{selectedFlatmate.profile.bio}"
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="col-span-2 text-center py-6 text-tertiaryText text-sm font-bold italic flex flex-col items-center">
                  <User size={32} className="mb-2 opacity-50" />
                  User hasn't completed their public profile yet.
                </div>
              )}
            </div>

            <div className="p-4 border-t border-cardBorder flex gap-3 bg-surface shrink-0">
              <button
                onClick={() => setSelectedFlatmate(null)}
                className="flex-1 py-3.5 bg-mainBg border border-cardBorder text-primaryText rounded-xl font-black text-sm transition-colors hover:text-rose-500"
              >
                Close
              </button>
              {isUserLinkedToListing || selectedFlatmate?.id === currentUser?.id ? (
                <div className="flex-[2] py-3.5 rounded-xl font-black text-xs text-center flex items-center justify-center bg-surface border border-cardBorder text-secondaryText">
                  You are linked to this listing
                </div>
              ) : isFlatmate ? (
                <button
                  onClick={() => handleDoubleBlindClick(selectedFlatmate.id)}
                  disabled={connectionRequest?.status === "pending"}
                  className={`flex-[2] py-3.5 rounded-xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 ${connectionRequest?.status === "pending"
                    ? "bg-amber-500/10 text-amber-600 border border-amber-500/30 cursor-default"
                    : "bg-[#5B4EE4] text-white hover:bg-[#4b40ce] cursor-pointer"
                    }`}
                >
                  {connectionRequest?.status === "pending" ? (
                    <>
                      <Clock size={16} className="text-amber-500" />
                      Request Pending
                    </>
                  ) : (
                    "Request to Connect"
                  )}
                </button>
              ) : isFlat ? (
                <button
                  onClick={() => {
                    setSelectedFlatmate(null);
                    handleFlatWhatsAppConnect();
                  }}
                  disabled={isConnecting}
                  className="flex-[2] py-3.5 bg-[#25D366] hover:bg-[#20b858] text-white rounded-xl font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70 cursor-pointer"
                >
                  {isConnecting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <WhatsAppIcon size={16} />
                  )}{" "}
                  Connect on WhatsApp
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      requireVerifiedPhone((user) => {
                        setCallbackName(user?.full_name || "User");
                        setCallbackPhone(user?.phone_number || "");
                        setIsCallbackModalOpen(true);
                      });
                    }}
                    className="flex-1 py-3.5 bg-surface hover:bg-[#5B4EE4]/10 border border-[#5B4EE4]/30 text-[#5B4EE4] rounded-xl font-black text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    <PhoneCall size={15} /> Quick Call Back
                  </button>

                  <button
                    onClick={() => {
                      setSelectedFlatmate(null);
                      handleConnectClick();
                    }}
                    disabled={isConnecting}
                    className="flex-[1.5] py-3.5 bg-[#25D366] hover:bg-[#20b858] text-white rounded-xl font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70 cursor-pointer"
                  >
                    {isConnecting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <WhatsAppIcon size={16} />
                    )}{" "}
                    WhatsApp
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- UNIFIED FLATMATES OVERVIEW MODAL (Double-Blind Flatmate Spot) --- */}
      {isFlatmatesModalOpen && isFlatmate && linkedFlatmates.length > 0 && (() => {
        const activeUser = linkedFlatmates[Math.min(activeFlatmateTab, linkedFlatmates.length - 1)];
        if (!activeUser) return null;
        return (
          <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-surface rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 border border-cardBorder max-h-[92vh] flex flex-col">
              {/* Header */}
              <div className="px-5 py-4 border-b border-cardBorder flex items-center justify-between bg-gradient-to-r from-[#5B4EE4]/10 to-transparent shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center shrink-0">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-primaryText leading-tight">Meet Your Potential Flatmates</h3>
                    <p className="text-[10px] text-secondaryText">{linkedFlatmates.length} {linkedFlatmates.length === 1 ? "person" : "people"} living here</p>
                  </div>
                </div>
                <button onClick={() => setIsFlatmatesModalOpen(false)} className="text-secondaryText hover:text-primaryText p-1.5 rounded-full hover:bg-mainBg transition-colors">
                  <X size={20} />
                </button>
              </div>

              {/* Tab Bar (only if more than 1 flatmate) */}
              {linkedFlatmates.length > 1 && (
                <div className="flex border-b border-cardBorder bg-mainBg shrink-0 overflow-x-auto">
                  {linkedFlatmates.map((user, idx) => (
                    <button
                      key={user.id}
                      onClick={() => setActiveFlatmateTab(idx)}
                      className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all border-b-2 shrink-0 ${activeFlatmateTab === idx
                        ? "border-[#5B4EE4] text-[#5B4EE4] bg-[#5B4EE4]/5"
                        : "border-transparent text-secondaryText hover:text-primaryText"
                        }`}
                    >
                      <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 overflow-hidden flex items-center justify-center font-black text-[10px] shrink-0 border border-indigo-200">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} className="w-full h-full object-cover" />
                        ) : (
                          user.full_name?.charAt(0)
                        )}
                      </div>
                      {user.full_name?.split(" ")[0]}
                    </button>
                  ))}
                </div>
              )}

              {/* Profile Content */}
              <div className="flex-1 overflow-y-auto">
                {/* Avatar & Name Header */}
                <div className="p-5 text-center flex flex-col items-center border-b border-cardBorder bg-gradient-to-b from-indigo-500/10 to-transparent">
                  <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xl mb-2 shadow-sm overflow-hidden border-2 border-indigo-200">
                    {activeUser.avatar_url ? (
                      <img src={activeUser.avatar_url} className="w-full h-full object-cover" />
                    ) : (
                      activeUser.full_name?.charAt(0)
                    )}
                  </div>
                  <h3 className="text-base font-black text-primaryText">{activeUser.full_name}</h3>
                  <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mt-0.5">Verified User</p>
                </div>

                {/* Profile Fields */}
                <div className="p-5 bg-mainBg">
                  {activeUser.profile ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">Age</span>
                        <span className="text-sm font-black text-primaryText">{activeUser.profile.age} Yrs</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">Gender</span>
                        <span className="text-sm font-black text-primaryText">{activeUser.profile.gender}</span>
                      </div>
                      <div className="flex flex-col gap-1 col-span-2">
                        <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1"><Globe size={11} /> Hometown</span>
                        <span className="text-sm font-black text-primaryText">{activeUser.profile.native_place}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1"><Briefcase size={11} /> Purpose</span>
                        <span className="text-sm font-black text-primaryText">{activeUser.profile.purpose_of_living}</span>
                      </div>
                      {activeUser.profile.institute_or_company && (
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">Institute / Work</span>
                          <span className="text-sm font-black text-primaryText truncate" title={activeUser.profile.institute_or_company}>{activeUser.profile.institute_or_company}</span>
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1"><ChefHat size={11} /> Diet</span>
                        <span className="text-sm font-black text-primaryText">{activeUser.profile.dietary_preference}</span>
                      </div>
                      {activeUser.profile.religion_caste && (
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">Religion / Caste</span>
                          <span className="text-sm font-black text-primaryText">{activeUser.profile.religion_caste}</span>
                        </div>
                      )}
                      {(activeUser.profile.instagram_url || activeUser.profile.instagram_handle) && (
                        <div className="flex flex-col gap-1 col-span-2">
                          <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1"><InstagramIcon size={11} className="text-[#E1306C]" /> Instagram</span>
                          <span className="text-sm font-bold text-[#5B4EE4]">@{(activeUser.profile.instagram_url || activeUser.profile.instagram_handle).replace(/^@/, "")}</span>
                        </div>
                      )}
                      <div className="col-span-2 flex gap-3 mt-1">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${activeUser.profile.habits_smoking ? "bg-red-500/10 text-red-600 border border-red-500/20" : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"}`}>
                          <Cigarette size={13} /> {activeUser.profile.habits_smoking ? "Smokes" : "No Smoking"}
                        </span>
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${activeUser.profile.habits_drinking ? "bg-red-500/10 text-red-600 border border-red-500/20" : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"}`}>
                          <Wine size={13} /> {activeUser.profile.habits_drinking ? "Drinks" : "No Drinking"}
                        </span>
                      </div>
                      {activeUser.profile.bio && (
                        <div className="col-span-2 p-3 bg-surface border border-cardBorder rounded-xl shadow-sm">
                          <p className="text-[10px] font-bold text-secondaryText uppercase tracking-widest mb-1.5">About Me</p>
                          <p className="text-xs font-medium text-primaryText leading-relaxed italic">"{activeUser.profile.bio}"</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-tertiaryText text-sm font-bold italic flex flex-col items-center">
                      <User size={32} className="mb-2 opacity-50" />
                      Profile not completed yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Footer: Single shared Connect button */}
              <div className="p-4 border-t border-cardBorder flex gap-3 bg-surface shrink-0">
                <button onClick={() => setIsFlatmatesModalOpen(false)} className="flex-1 py-3 bg-mainBg border border-cardBorder text-primaryText rounded-xl font-black text-sm hover:text-rose-500 transition-colors">
                  Close
                </button>
                {isUserLinkedToListing ? (
                  <div className="flex-[2] py-3 rounded-xl font-bold text-xs bg-mainBg border border-cardBorder text-secondaryText flex items-center justify-center">
                    You are linked to this listing
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setIsFlatmatesModalOpen(false);
                      handleDoubleBlindClick();
                    }}
                    disabled={connectionRequest?.status === "pending"}
                    className={`flex-[2] py-3 rounded-xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 ${connectionRequest?.status === "pending"
                      ? "bg-amber-500/10 text-amber-600 border border-amber-500/30 cursor-default"
                      : "bg-[#5B4EE4] text-white hover:bg-[#4b40ce] cursor-pointer active:scale-95"
                      }`}
                  >
                    {connectionRequest?.status === "pending" ? (
                      <><Clock size={16} className="text-amber-500" /> Request Pending</>
                    ) : (
                      <><Send size={16} /> Request to Connect</>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* --- PRIVACY MODALS --- */}
      {isProfileCompleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-2xl w-full max-w-sm text-center animate-in zoom-in-95">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
              <User size={32} />
            </div>
            <h3 className="text-xl font-black text-primaryText mb-2">
              Profile Required
            </h3>
            <p className="text-sm font-medium text-secondaryText mb-6">
              To ensure safety and compatibility, you must complete your
              Flatmate Profile before sending connection requests.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  const currentPath = location.pathname + location.search;
                  try {
                    sessionStorage.setItem("flatmate_redirect_returnTo", currentPath);
                  } catch (e) { }
                  navigate(
                    `/profile?action=create_flatmate&returnTo=${encodeURIComponent(currentPath)}`,
                    { state: { returnTo: currentPath, autoOpenFlatmate: true } }
                  );
                }}
                className="w-full bg-[#5B4EE4] hover:bg-[#4b40ce] text-white py-3.5 rounded-xl font-black transition-all shadow-md hover:scale-[1.02] active:scale-[0.98]"
              >
                Complete Flatmate Profile
              </button>
              <button
                onClick={() => setIsProfileCompleteModalOpen(false)}
                className="w-full py-3.5 text-secondaryText font-bold hover:text-primaryText transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {isConnectModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-2xl w-full max-w-md animate-in zoom-in-95 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-primaryText flex items-center gap-2">
                <ShieldCheck size={20} className="text-[#5B4EE4]" /> Request Connection
              </h3>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="text-tertiaryText hover:text-red-500 transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-xs font-medium text-secondaryText leading-relaxed">
              Introduce yourself briefly. If the flatmates find your profile compatible, you'll instantly unlock their contact details!
            </p>
            <textarea
              rows="3"
              placeholder="Hi, I'm looking for a flatmate and your place looks great. I am a clean and quiet student..."
              value={introMessage}
              onChange={(e) => setIntroMessage(e.target.value)}
              className="w-full bg-mainBg border border-cardBorder rounded-xl p-3.5 text-sm font-medium outline-none focus:border-[#5B4EE4] resize-none"
            />

            {/* Roommate Group Code Section */}
            <div className="bg-mainBg border border-cardBorder rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-primaryText flex items-center gap-1.5">
                  <Users size={14} className="text-[#5B4EE4]" /> Group Move-in (Moving with friends?)
                </label>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-secondaryText select-none">
                <input
                  type="checkbox"
                  checked={dontHaveCode}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setDontHaveCode(checked);
                    if (checked) {
                      setRoommateCodeInput("");
                      setCodeValidation({ valid: null, message: "", creatorName: null });
                    }
                  }}
                  className="mt-0.5 rounded border-cardBorder text-[#5B4EE4] focus:ring-[#5B4EE4] cursor-pointer"
                />
                <span>
                  I don't have a group request code <span className="text-tertiaryText font-normal">(I'm requesting solo or starting a new group)</span>
                </span>
              </label>

              {!dontHaveCode && (
                <div className="flex flex-col gap-2 pt-1 animate-in fade-in">
                  <label className="text-[11px] font-bold text-secondaryText uppercase tracking-wider">
                    Enter Friend's Request Code:
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. RM-X4K9L2"
                      value={roommateCodeInput}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setRoommateCodeInput(val);
                        handleValidateCode(val);
                      }}
                      className="w-full bg-surface border border-cardBorder rounded-xl px-3.5 py-2.5 text-xs font-bold tracking-wider outline-none focus:border-[#5B4EE4] uppercase"
                    />
                    {validatingCode && (
                      <div className="absolute right-3 top-2.5">
                        <Loader2 size={16} className="animate-spin text-[#5B4EE4]" />
                      </div>
                    )}
                  </div>
                  {codeValidation.valid === true && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0" />
                      <span>{codeValidation.message}</span>
                    </div>
                  )}
                  {codeValidation.valid === false && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold flex items-center gap-2">
                      <Info size={15} className="shrink-0" />
                      <span>{codeValidation.message}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={submitConnectionRequest}
              disabled={isConnecting || !introMessage.trim() || (!dontHaveCode && codeValidation.valid !== true)}
              className="w-full bg-[#5B4EE4] hover:bg-[#4b40ce] text-white py-3.5 rounded-xl font-black transition-all shadow-md disabled:opacity-50 flex justify-center items-center gap-2 cursor-pointer active:scale-95"
            >
              {isConnecting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}{" "}
              {!dontHaveCode && codeValidation.valid === true ? "Join Group & Send Request" : "Send Request"}
            </button>
          </div>
        </div>
      )}

      {/* --- SUCCESS CODE MODAL (WHEN A NEW GROUP CODE IS GENERATED) --- */}
      {isSuccessCodeModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-2xl w-full max-w-md animate-in zoom-in-95 flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center shrink-0">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-primaryText">Request Sent!</h3>
                  <p className="text-xs font-semibold text-secondaryText">Here is your Roommate Group Code</p>
                </div>
              </div>
              <button
                onClick={() => setIsSuccessCodeModalOpen(false)}
                className="text-tertiaryText hover:text-red-500 transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-mainBg border border-[#5B4EE4]/20 flex flex-col gap-2.5">
              <span className="text-[11px] font-bold text-secondaryText uppercase tracking-wider">
                Group Request Code
              </span>
              <div className="flex items-center justify-between bg-surface border border-cardBorder rounded-xl px-4 py-3">
                <span className="text-lg font-black tracking-widest text-[#5B4EE4] select-all">
                  {createdRoommateCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(createdRoommateCode);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 text-[#5B4EE4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedCode ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  <span>{copiedCode ? "Copied!" : "Copy Code"}</span>
                </button>
              </div>
              <p className="text-xs text-secondaryText leading-relaxed">
                Want to move in together with friends? Share this code with them. When they request this same flat, they can enter this code to automatically submit a <strong>Combined Group Request</strong>!
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `Hey! I'm requesting a flatmate spot for "${listing?.title || "this flat"}" on BachelorBase so we can move in together! Use my group code: *${createdRoommateCode}* when requesting here: ${window.location.href}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#25D366] hover:bg-[#20b858] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <WhatsAppIcon size={16} /> Share Code on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setIsSuccessCodeModalOpen(false)}
                className="w-full bg-surface hover:bg-mainBg text-primaryText border border-cardBorder py-2.5 rounded-xl font-bold text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- WHATSAPP INQUIRY PREFILL MODAL --- */}
      {isWhatsAppInquiryModalOpen && (
        <div className="fixed inset-0 z-[350] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-cardBorder max-h-[92vh] flex flex-col animate-in zoom-in-95">
            {/* Header */}
            <div className="px-5 py-4 border-b border-cardBorder flex items-center justify-between bg-gradient-to-r from-emerald-500/10 to-transparent shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0 border border-[#25D366]/30 shadow-xs">
                  <WhatsAppIcon size={22} />
                </div>
                <div>
                  <h3 className="text-base font-black text-primaryText leading-tight">
                    Connect on WhatsApp
                  </h3>
                  <p className="text-[11px] font-bold text-secondaryText truncate max-w-[240px]">
                    {listing?.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWhatsAppInquiryModalOpen(false)}
                className="text-secondaryText hover:text-primaryText p-2 rounded-full hover:bg-mainBg transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Form */}
            <form onSubmit={submitWhatsAppInquiry} className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 bg-mainBg/40">
              {/* Privacy/Notice Pill */}
              <div className="p-3 bg-[#5B4EE4]/5 border border-[#5B4EE4]/20 rounded-2xl flex items-start gap-2.5">
                <ShieldCheck size={16} className="text-[#5B4EE4] shrink-0 mt-0.5" />
                <p className="text-[11px] font-medium text-secondaryText leading-relaxed">
                  These details and your unique <b className="text-primaryText">User ID</b> will be pre-filled in your WhatsApp message so the owner can respond faster.
                </p>
              </div>

              {/* 1. Move-in Date & Budget (2 cols) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-secondaryText uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Calendar size={12} className="text-[#5B4EE4]" /> Move-in Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    value={inquiryMoveInDate}
                    onChange={(e) => setInquiryMoveInDate(e.target.value)}
                    className="w-full bg-surface border border-cardBorder rounded-xl px-3.5 py-2.5 text-xs font-bold text-primaryText outline-none focus:border-[#5B4EE4] transition-colors shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-secondaryText uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <IndianRupee size={12} className="text-emerald-500" /> Monthly Budget *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-secondaryText">₹</span>
                    <input
                      type="number"
                      required
                      placeholder={`e.g. ${listing?.price_monthly_min || 8000}`}
                      value={inquiryBudget}
                      onChange={(e) => setInquiryBudget(e.target.value)}
                      className="w-full bg-surface border border-cardBorder rounded-xl pl-8 pr-3.5 py-2.5 text-xs font-bold text-primaryText outline-none focus:border-[#5B4EE4] transition-colors shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Sharing Preference */}
              <div>
                <label className="block text-[10px] font-black text-secondaryText uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Users size={12} className="text-[#5B4EE4]" /> Sharing Preference *
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {availableSharingOptions.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setInquirySharing(type)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center truncate ${inquirySharing.toLowerCase() === type.toLowerCase()
                        ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-xs"
                        : "bg-surface border-cardBorder text-secondaryText hover:text-primaryText hover:border-[#5B4EE4]/40"
                        }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Gender */}
              <div>
                <label className="block text-[10px] font-black text-secondaryText uppercase tracking-wider mb-1.5">
                  Gender *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["Male", "Female", "Other"].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setInquiryGender(g)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${inquiryGender === g
                        ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-xs"
                        : "bg-surface border-cardBorder text-secondaryText hover:text-primaryText hover:border-[#5B4EE4]/40"
                        }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Duration of Stay */}
              <div>
                <label className="block text-[10px] font-black text-secondaryText uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Clock size={12} className="text-amber-500" /> Expected Duration of Stay *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {["3 Months", "6 Months", "11 Months", "1 Year+"].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setInquiryDuration(dur)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center truncate ${inquiryDuration === dur
                        ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-xs"
                        : "bg-surface border-cardBorder text-secondaryText hover:text-primaryText hover:border-[#5B4EE4]/40"
                        }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. User Details & ID Badge */}
              <div className="bg-surface border border-cardBorder rounded-2xl p-3.5 shadow-2xs flex flex-col gap-1.5">
                <span className="text-[10px] font-black text-secondaryText uppercase tracking-wider">
                  Verified Details Sent with Message
                </span>
                <div className="flex items-center justify-between text-xs bg-mainBg px-3.5 py-2 rounded-xl border border-cardBorder/60 text-primaryText">
                  <div className="flex items-center gap-2 truncate">
                    {whatsAppInquiryUser?.full_name && (
                      <span className="font-bold text-xs text-primaryText truncate max-w-[140px]">
                        {whatsAppInquiryUser.full_name}
                      </span>
                    )}
                    {whatsAppInquiryUser?.full_name && <span className="text-secondaryText">•</span>}
                    <span className="font-mono font-black text-sm tracking-wider text-primaryText">
                      UID: {whatsAppInquiryUser?.id ? whatsAppInquiryUser.id.replace(/-/g, "").slice(0, 8).toUpperCase() : "..."}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded shrink-0">
                    Verified
                  </span>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsWhatsAppInquiryModalOpen(false)}
                  className="flex-1 py-3 bg-surface border border-cardBorder text-secondaryText hover:text-primaryText rounded-xl font-black text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="flex-[2] py-3 bg-[#25D366] hover:bg-[#20b858] text-white rounded-xl font-black text-xs shadow-md flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70 cursor-pointer"
                >
                  {isConnecting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <WhatsAppIcon size={16} />
                  )}
                  <span>Open in WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- QUICK CALLBACK REQUEST MODAL --- */}
      {isCallbackModalOpen && (
        <div className="fixed inset-0 z-[350] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-cardBorder max-h-[92vh] flex flex-col animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-cardBorder flex items-center justify-between bg-gradient-to-r from-[#5B4EE4]/10 to-transparent shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#5B4EE4]/15 text-[#5B4EE4] flex items-center justify-center shrink-0 border border-[#5B4EE4]/30 shadow-xs">
                  <PhoneCall size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-primaryText leading-tight">
                    Quick Call Back Request
                  </h3>
                  <p className="text-[11px] font-semibold text-secondaryText">
                    PG Owner will call you back directly
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCallbackModalOpen(false)}
                className="w-8 h-8 rounded-full bg-mainBg border border-cardBorder flex items-center justify-center text-secondaryText hover:text-primaryText transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanP = callbackPhone.replace(/\D/g, "").slice(-10);
                if (!cleanP || cleanP.length < 10) {
                  showToast("Please ensure your verified phone number is linked.", "error");
                  return;
                }
                setIsSubmittingCallback(true);
                try {
                  const { data: { session } } = await supabase.auth.getSession();
                  const { error } = await supabase.from("callback_requests").insert({
                    listing_id: listing.id,
                    user_id: session?.user?.id || null,
                    user_name: callbackName.trim() || "Student",
                    user_phone: cleanP,
                    preferred_time: callbackPreferredTime,
                    notes: callbackNotes.trim() || null,
                    status: "pending",
                  });
                  if (error) throw error;
                  setIsCallbackModalOpen(false);
                  showToast("Call back requested! The PG owner has been notified.", "success");
                } catch (err) {
                  showToast(err.message || "Failed to submit callback request.", "error");
                } finally {
                  setIsSubmittingCallback(false);
                }
              }}
              className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 bg-mainBg/40"
            >
              {/* Confirmed Student Details from Database */}
              <div className="p-3.5 rounded-2xl bg-surface border border-cardBorder flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center font-black text-sm shrink-0">
                    {callbackName ? callbackName.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-primaryText flex items-center gap-1.5 truncate">
                      <span className="truncate">{callbackName || "Registered User"}</span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full shrink-0">
                        <CheckCircle2 size={11} /> Verified
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-secondaryText mt-0.5">
                      +91 {callbackPhone ? callbackPhone.replace(/\D/g, "").slice(-10) : "••••••••••"}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold text-tertiaryText block">Owner will call</span>
                  <span className="text-[11px] font-black text-[#5B4EE4]">Directly</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-wider text-secondaryText block mb-1">
                  Preferred Time for Call
                </label>
                <select
                  value={callbackPreferredTime}
                  onChange={(e) => setCallbackPreferredTime(e.target.value)}
                  className="w-full bg-surface border border-cardBorder rounded-xl px-3.5 py-2.5 text-xs font-bold text-primaryText outline-none focus:border-[#5B4EE4]"
                >
                  <option value="Anytime">Anytime Today</option>
                  <option value="Morning (9 AM - 12 PM)">Morning (9 AM - 12 PM)</option>
                  <option value="Afternoon (12 PM - 4 PM)">Afternoon (12 PM - 4 PM)</option>
                  <option value="Evening (4 PM - 8 PM)">Evening (4 PM - 8 PM)</option>
                  <option value="Tomorrow Morning">Tomorrow Morning</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-wider text-secondaryText block mb-1">
                  Note for Owner (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Looking for double sharing from next Monday"
                  value={callbackNotes}
                  onChange={(e) => setCallbackNotes(e.target.value)}
                  className="w-full bg-surface border border-cardBorder rounded-xl px-3.5 py-2 text-xs text-primaryText outline-none focus:border-[#5B4EE4]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCallbackModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-secondaryText hover:bg-cardBorder/40 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCallback}
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#5B4EE4] hover:bg-[#4d40d4] text-white shadow-md active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmittingCallback ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <PhoneCall size={14} />
                  )}
                  <span>Request Call Back</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULL SCREEN LIGHTBOX VIEWER */}
      {isFullScreenViewerOpen && media.length > 0 && (
        <div
          className="fixed inset-0 h-[100dvh] z-[999] bg-black/98 backdrop-blur-xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-200 select-none overflow-hidden overscroll-none"
          onClick={closeLightbox}
        >
          {/* Lightbox Top Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 shrink-0 z-50 pointer-events-none w-full gap-2">
            <div className="flex items-center gap-2 pointer-events-auto">
              <span className="text-white font-black text-xs bg-[#5B4EE4] px-3 py-1 rounded-full uppercase tracking-wider shadow-lg">
                {media[lightboxIndex]?.media_category || "General"}
              </span>
              <span className="text-white/90 font-bold text-xs bg-white/10 px-3 py-1 rounded-full border border-white/20 backdrop-blur-md">
                {lightboxIndex + 1} / {media.length}
              </span>
            </div>

            {/* In-Lightbox Quick Category Jump */}
            {galleryCategories.length > 1 && (
              <div className="hidden md:flex items-center gap-1.5 bg-black/60 border border-white/15 rounded-full px-2.5 py-1 backdrop-blur-md pointer-events-auto">
                {galleryCategories.map((cat) => {
                  const isCurrentCat =
                    (media[lightboxIndex]?.media_category || "General").trim().toLowerCase() ===
                    cat.toLowerCase();
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const firstIdx = media.findIndex(
                          (m) =>
                            (m.media_category || "General").trim().toLowerCase() ===
                            cat.toLowerCase()
                        );
                        if (firstIdx !== -1) scrollToLightboxIndex(firstIdx);
                      }}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full transition-all cursor-pointer ${isCurrentCat
                        ? "bg-[#5B4EE4] text-white shadow"
                        : "text-white/60 hover:text-white"
                        }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={closeLightbox}
              className="bg-white/10 border border-white/20 p-2 sm:p-2.5 rounded-full text-white hover:bg-white/20 transition-colors pointer-events-auto cursor-pointer"
              title="Close (Esc)"
            >
              <X size={20} />
            </button>
          </div>

          {/* Lightbox Center Image Viewport - Native 120fps Smooth Snap Scroll */}
          <div className="flex-1 relative min-h-0 w-full h-full overflow-hidden">
            {media.length > 1 && lightboxIndex > 0 && (
              <button
                type="button"
                onClick={prevImage}
                className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-50 p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all cursor-pointer"
                title="Previous Image (Left Arrow)"
              >
                <ChevronLeft size={36} />
              </button>
            )}

            <div
              ref={lightboxScrollRef}
              onScroll={handleLightboxScroll}
              className="w-full h-full flex overflow-x-auto overflow-y-hidden overscroll-none touch-pan-x snap-x snap-mandatory no-scrollbar select-none"
              onClick={(e) => e.stopPropagation()}
            >
              {media.map((m, i) => (
                <div
                  key={i}
                  className="w-full min-w-full h-full shrink-0 snap-center snap-always flex items-center justify-center p-2 sm:p-12 select-none overflow-hidden"
                >
                  <img
                    src={getImageUrlStr(m.url)}
                    className="max-w-full max-h-full object-contain drop-shadow-2xl rounded-xl pointer-events-none select-none"
                    alt={`Property view ${i + 1}`}
                    draggable={false}
                  />
                </div>
              ))}
            </div>

            {media.length > 1 && lightboxIndex < media.length - 1 && (
              <button
                type="button"
                onClick={nextImage}
                className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-50 p-3 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all cursor-pointer"
                title="Next Image (Right Arrow)"
              >
                <ChevronRight size={36} />
              </button>
            )}
          </div>

          {/* Lightbox Bottom Thumbnails Strip */}
          <div className="shrink-0 p-3 sm:p-4 z-50 flex justify-center w-full pointer-events-none">
            <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-[95vw] sm:max-w-[75vw] p-2 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 pointer-events-auto">
              {media.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToLightboxIndex(i);
                  }}
                  className={`relative w-12 h-9 sm:w-16 sm:h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${lightboxIndex === i
                    ? "border-[#5B4EE4] ring-2 ring-white/60 scale-105 opacity-100"
                    : "border-transparent opacity-45 hover:opacity-90"
                    }`}
                  title={`${m.media_category || "General"} (${i + 1})`}
                >
                  <img
                    src={getImageUrlStr(m.url)}
                    alt={`Thumbnail ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Clean, Professional Review Modal */}
      {isReviewOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-2xl w-full max-w-xl my-auto max-h-[90vh] overflow-y-auto custom-scrollbar flex flex-col gap-4">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-cardBorder pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-primaryText">
                  {existingUserReview ? "Modify Your Review" : "Write a Review"}
                </h3>
                <p className="text-xs text-secondaryText mt-0.5">
                  {existingUserReview
                    ? "Update your ratings or feedback for this accommodation."
                    : "Share your authentic stay experience to help future residents."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="text-secondaryText hover:text-primaryText p-1.5 rounded-lg hover:bg-mainBg transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Ratings Section */}
            <div className="flex flex-col">
              <span className="text-[11px] font-bold uppercase tracking-wider text-secondaryText mb-1.5">
                Accommodation Ratings
              </span>
              <div className="bg-mainBg/40 border border-cardBorder rounded-xl px-3.5 py-1">
                <StarRatingInput
                  label="Cleanliness & Hygiene"
                  subtitle="Rooms, washrooms & common spaces"
                  value={reviewForm.cleanliness}
                  onChange={(v) => setReviewForm({ ...reviewForm, cleanliness: v })}
                />
                <StarRatingInput
                  label="Amenities & Maintenance"
                  subtitle="Wi-Fi, power backup & appliances"
                  value={reviewForm.amenities}
                  onChange={(v) => setReviewForm({ ...reviewForm, amenities: v })}
                />
                <StarRatingInput
                  label="Location & Safety"
                  subtitle="Neighborhood safety & accessibility"
                  value={reviewForm.location}
                  onChange={(v) => setReviewForm({ ...reviewForm, location: v })}
                />
                <StarRatingInput
                  label="Staff & Owner Behavior"
                  subtitle="Helpfulness & responsiveness to issues"
                  value={reviewForm.owner_behavior}
                  onChange={(v) => setReviewForm({ ...reviewForm, owner_behavior: v })}
                />
                <StarRatingInput
                  label="Value for Money"
                  subtitle="Rent fairness relative to stay"
                  value={reviewForm.value}
                  onChange={(v) => setReviewForm({ ...reviewForm, value: v })}
                />
              </div>
            </div>

            {/* Dedicated Food Review (If PG with food) */}
            {hasFoodFacility && (
              <div className="flex flex-col">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5 flex items-center gap-1.5">
                  <ChefHat size={14} /> Food & Mess Rating
                </span>
                <div className="bg-amber-500/[0.03] border border-amber-500/25 rounded-xl px-3.5 py-1">
                  <StarRatingInput
                    label="Food Taste & Quality"
                    subtitle="Taste, daily hygiene & meals"
                    value={reviewForm.food}
                    onChange={(v) => setReviewForm({ ...reviewForm, food: v })}
                  />
                </div>
              </div>
            )}

            {/* Written Review */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-secondaryText">
                  Detailed Feedback (Optional)
                </label>
                <span className="text-[10px] text-secondaryText">
                  {reviewForm.text.length} / 600
                </span>
              </div>
              <textarea
                rows="3"
                maxLength={600}
                placeholder="Share advice for future residents, details on food, landlord rules..."
                value={reviewForm.text}
                onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })}
                className="w-full bg-mainBg border border-cardBorder rounded-xl p-3 text-xs sm:text-sm outline-none focus:border-[#5B4EE4] focus:ring-1 focus:ring-[#5B4EE4]/30 transition-all resize-none text-primaryText placeholder:text-secondaryText/60"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-cardBorder">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-secondaryText hover:text-primaryText hover:bg-mainBg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitReview}
                disabled={isSubmittingReview}
                className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#5B4EE4] hover:bg-[#4d40db] text-white shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingReview && <Loader2 size={14} className="animate-spin" />}
                {existingUserReview ? "Update Review" : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STICKY TOP NAV BAR (With PG Title, Back, Share & Favorites on Scroll) */}
      <div
        style={{ top: "calc(var(--navbar-height, 64px) - 1px)" }}
        className={`sticky z-[90] transition-all duration-200 bg-surface/95 dark:bg-surface/95 backdrop-blur-xl border-b border-cardBorder py-3 sm:py-3.5 ${isScrolled
            ? "block shadow-md"
            : "lg:hidden shadow-xs"
          }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 flex items-center justify-between gap-3">
          <button
            onClick={handleGoBack}
            className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 bg-mainBg border border-cardBorder rounded-full text-xs sm:text-sm font-black text-primaryText shadow-xs hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Back</span>
          </button>

          {/* PG Title in Center (Appears when scrolled) */}
          <div
            className={`flex-1 min-w-0 transition-all duration-200 ${isScrolled ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"
              }`}
          >
            <h2 className="text-xs sm:text-sm md:text-base font-black text-primaryText truncate tracking-tight">
              {listing.title}
            </h2>
            {listing.locality && (
              <span className="text-[10px] sm:text-xs font-semibold text-secondaryText truncate block">
                {listing.locality}, {listing.city}
              </span>
            )}
          </div>

          {/* Actions: Share & Save */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 bg-mainBg border border-cardBorder rounded-full text-xs font-bold text-primaryText hover:border-[#5B4EE4] hover:text-[#5B4EE4] transition-colors shadow-xs cursor-pointer"
              title="Share"
            >
              <Share2 size={16} />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              onClick={handleFavorite}
              className={`flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 bg-mainBg border border-cardBorder rounded-full text-xs font-bold transition-all shadow-xs cursor-pointer ${isFavorite
                  ? "border-pink-200 text-pink-500 bg-pink-50/40 dark:bg-pink-500/10"
                  : "text-primaryText hover:border-pink-500 hover:text-pink-500"
                }`}
              title={isFavorite ? "Saved" : "Save"}
            >
              <Heart
                size={16}
                className={`transition-transform duration-300 ease-out ${animatingHeart ? "scale-[1.7]" : "scale-100"
                  }`}
                fill={isFavorite ? "#FF2E51" : "transparent"}
                color={isFavorite ? "#FF2E51" : "currentColor"}
              />
              <span className="hidden sm:inline">{isFavorite ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 mt-4 lg:mt-6">
        {/* BREADCRUMBS & DESKTOP NAV */}
        <div className="hidden lg:flex items-center justify-between mb-8">
          <div className="flex items-center gap-3 text-xs font-bold text-secondaryText">
            <button
              onClick={handleGoBack}
              className="flex items-center gap-2 px-5 py-2.5 bg-surface border border-cardBorder rounded-2xl shadow-sm hover:shadow-md hover:border-[#5B4EE4] hover:text-[#5B4EE4] transition-all font-black text-sm text-primaryText active:scale-95"
            >
              <ArrowLeft size={18} /> Back to Search
            </button>
            <span className="text-cardBorder mx-1">|</span>
            <span className="uppercase tracking-widest">
              {formatPropertyType(listing.listing_type)}s in {listing.city}
            </span>
            <span>/</span>
            <span className="text-primaryText truncate">
              {listing.locality}
            </span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2.5 bg-surface border border-cardBorder rounded-xl text-xs font-bold hover:border-[#5B4EE4] hover:text-[#5B4EE4] transition-colors shadow-sm"
            >
              <Share2 size={14} /> Share
            </button>
            <button
              onClick={handleFavorite}
              className={`flex items-center gap-2 px-4 py-2.5 bg-surface border border-cardBorder rounded-xl text-xs font-bold transition-all shadow-sm ${isFavorite
                ? "border-pink-200 text-pink-500 bg-pink-50/30 dark:bg-pink-500/10"
                : "hover:border-pink-500 hover:text-pink-500"
                }`}
            >
              <Heart
                size={14}
                className={`transition-transform duration-300 ease-out ${animatingHeart ? "scale-[1.7]" : "scale-100"
                  }`}
                fill={isFavorite ? "#FF2E51" : "transparent"}
                color={isFavorite ? "#FF2E51" : "currentColor"}
              />{" "}
              {isFavorite ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {/* MAIN GRID LAYOUT */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 lg:gap-10">
          {/* LEFT COLUMN: Content */}
          <div className="lg:col-span-8 flex flex-col gap-6 sm:gap-8">
            {/* 1. Header Information */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest border ${getGenderColor(
                    listing.gender_preference
                  )}`}
                >
                  {listing.gender_preference === "male_only"
                    ? "Boys Only"
                    : listing.gender_preference === "female_only"
                      ? "Girls Only"
                      : "Unisex"}
                </span>
                <span className="bg-surface border border-cardBorder px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest text-secondaryText shadow-sm">
                  {formatPropertyType(listing.listing_type)}
                </span>
                <span className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest text-amber-600 flex items-center gap-1 shadow-sm">
                  <Star size={10} className="fill-amber-500" />{" "}
                  {reviews.length > 0 ? ratingMetrics.overall : "New"}
                </span>
                {isPg && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest border flex items-center gap-1 shadow-sm ${rawAmenities?.food_included
                      ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600"
                      : "bg-zinc-50 dark:bg-zinc-500/10 border-zinc-200 dark:border-zinc-500/20 text-zinc-600 dark:text-zinc-400"
                      }`}
                  >
                    {rawAmenities?.food_included ? (
                      <><Utensils size={10} /> With Food</>
                    ) : (
                      <><UtensilsCrossed size={10} /> Without Food</>
                    )}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-primaryText leading-snug tracking-tight">
                {listing.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-1">
                <span className="text-sm font-bold text-secondaryText flex items-center gap-1.5">
                  <MapPin size={16} className="text-[#5B4EE4]" />{" "}
                  {listing.locality}, {listing.city}
                </span>
              </div>
            </div>

            {/* 2. NATIVE SWIPEABLE INLINE PHOTO GALLERY & THUMBNAILS */}
            {media.length > 0 ? (
              <div className="flex flex-col gap-3 w-full">
                {/* Category Filter Pills */}
                {galleryCategories.length > 1 && (
                  <div
                    ref={categoryTabsRef}
                    className="flex items-center gap-2 overflow-x-auto overflow-y-hidden no-scrollbar pb-1"
                  >
                    <button
                      type="button"
                      data-active-cat={selectedGalleryCategory === "All" ? "true" : "false"}
                      onClick={() => handleSelectGalleryCategory("All")}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all shrink-0 cursor-pointer ${selectedGalleryCategory === "All"
                        ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm"
                        : "bg-surface text-secondaryText border-cardBorder hover:text-primaryText hover:border-[#5B4EE4]/40"
                        }`}
                    >
                      All ({media.length})
                    </button>
                    {galleryCategories.map((cat) => {
                      const count = galleryCategoryCounts[cat] || 0;
                      const isSelected =
                        selectedGalleryCategory.toLowerCase() ===
                        cat.toLowerCase();
                      return (
                        <button
                          key={cat}
                          type="button"
                          data-active-cat={isSelected ? "true" : "false"}
                          onClick={() => handleSelectGalleryCategory(cat)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${isSelected
                            ? "bg-[#5B4EE4] text-white border-[#5B4EE4] shadow-sm"
                            : "bg-surface text-secondaryText border-cardBorder hover:text-primaryText hover:border-[#5B4EE4]/40"
                            }`}
                        >
                          <span>{cat}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected
                              ? "bg-white/20 text-white"
                              : "bg-mainBg text-secondaryText"
                              }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Horizontal Snap Scroll Container */}
                {filteredMedia.length > 0 ? (
                  <div className="relative w-full rounded-2xl overflow-hidden shadow-sm border border-cardBorder bg-slate-950">
                    <div
                      ref={galleryRef}
                      onScroll={handleScrollUpdateActiveIndex}
                      onTouchStart={handleGalleryTouchStart}
                      onTouchMove={handleGalleryTouchMove}
                      className="flex overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory no-scrollbar w-full h-[270px] sm:h-[400px] md:h-[460px]"
                    >
                      {filteredMedia.map((m, i) => {
                        const targetLightboxIdx = i;
                        return (
                          <div
                            key={m.id || i}
                            onClick={() => {
                              if (galleryHasSwiped.current) return;
                              openLightboxAt(targetLightboxIdx);
                            }}
                            className="w-full min-w-full shrink-0 snap-center snap-always h-full relative overflow-hidden bg-slate-950 flex items-center justify-center cursor-pointer select-none"
                          >
                            <img
                              src={getImageUrlStr(m.url)}
                              className="w-full h-full object-cover pointer-events-none select-none"
                              alt={`${m.media_category || "Property"} ${i + 1}`}
                              loading={i === 0 ? "eager" : "lazy"}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 opacity-60 pointer-events-none"></div>

                            {/* Mobile Counter Pill (Bottom Left) */}
                            <div className="absolute bottom-3.5 left-3.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-lg border border-white/15 sm:hidden z-10">
                              {i + 1} / {filteredMedia.length}
                            </div>

                            {/* Bottom-Right: Photo Category Tag on immediate left of Full Screen Icon */}
                            <div className="absolute bottom-3.5 right-3.5 flex items-center gap-2 z-10">
                              <div className="bg-black/70 hover:bg-black/85 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-white/20 shadow-lg flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#5B4EE4]"></span>
                                <span>{m.media_category || "General"}</span>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openLightboxAt(targetLightboxIdx);
                                }}
                                className="flex items-center justify-center p-2 sm:px-3 sm:py-1.5 bg-black/70 hover:bg-black/85 backdrop-blur-md text-white rounded-xl text-xs font-bold border border-white/20 shadow-lg transition-all cursor-pointer active:scale-95"
                                title="Click to view full screen"
                              >
                                <Maximize2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Navigation Arrows */}
                    {filteredMedia.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.max(0, activePhotoIndex - 1));
                          }}
                          disabled={activePhotoIndex === 0}
                          className={`hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-all z-20 cursor-pointer border border-white/20 shadow-md ${activePhotoIndex === 0 ? "opacity-0 pointer-events-none" : "opacity-90 hover:scale-105"
                            }`}
                          title="Previous Photo"
                        >
                          <ChevronLeft size={20} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToImage(Math.min(filteredMedia.length - 1, activePhotoIndex + 1));
                          }}
                          disabled={activePhotoIndex === filteredMedia.length - 1}
                          className={`hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-all z-20 cursor-pointer border border-white/20 shadow-md ${activePhotoIndex === filteredMedia.length - 1 ? "opacity-0 pointer-events-none" : "opacity-90 hover:scale-105"
                            }`}
                          title="Next Photo"
                        >
                          <ChevronRight size={20} />
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-[200px] rounded-2xl bg-surface border border-cardBorder border-dashed flex flex-col items-center justify-center text-secondaryText gap-2">
                    <ImageIcon size={32} opacity={0.3} />
                    <p className="text-xs font-semibold">
                      No photos available for {selectedGalleryCategory}.
                    </p>
                  </div>
                )}

                {/* Thumbnails Row */}
                {media.length > 1 && (
                  <div
                    ref={thumbnailsRef}
                    className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
                  >
                    {filteredMedia.map((m, i) => (
                      <button
                        key={m.id || i}
                        onClick={() => scrollToImage(i)}
                        className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all shadow-sm cursor-pointer ${activePhotoIndex === i
                          ? "border-[#5B4EE4] opacity-100 ring-2 ring-[#5B4EE4]/30"
                          : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                      >
                        <img
                          src={getImageUrlStr(m.url)}
                          alt={`Thumb ${i + 1}`}
                          draggable="false"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxIndex(0);
                        setIsFullScreenViewerOpen(true);
                      }}
                      className="relative h-14 sm:h-16 px-4 bg-surface hover:bg-mainBg border border-cardBorder rounded-xl shrink-0 flex items-center gap-2 text-xs font-bold text-primaryText transition-colors shadow-sm cursor-pointer"
                    >
                      <ImageIcon size={15} className="text-[#5B4EE4]" />
                      <span>View All ({media.length})</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full aspect-[16/9] rounded-2xl bg-surface border border-cardBorder flex items-center justify-center text-tertiaryText shadow-sm">
                <Building2 size={48} opacity={0.3} />
              </div>
            )}

            {/* BADGES & USER-DEFINED REASONS STRIP */}
            {listing.badges?.length > 0 && (
              <div className="flex flex-col gap-2 pt-0.5">
                <div className="flex flex-wrap gap-2.5">
                  {listing.badges.map((b) => {
                    const reason =
                      listing.badge_reasons?.[b] ||
                      (listing.badges.length === 1 && listing.badge_reason
                        ? listing.badge_reason
                        : null);

                    let badgeConfig = {
                      name: "Verified",
                      icon: <CheckCircle2 size={13} />,
                      badgeCls: "bg-slate-900 text-white border-slate-900 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700",
                      cardCls: "bg-slate-100 border-slate-300 text-slate-900 dark:bg-zinc-900/80 dark:border-zinc-700 dark:text-zinc-200",
                      reasonCls: "text-slate-900 dark:text-zinc-100",
                    };

                    if (b === "black") {
                      badgeConfig = {
                        name: "Premium",
                        icon: <Star size={12} className="text-amber-300 fill-amber-300" />,
                        badgeCls: "bg-zinc-950 text-amber-300 border-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:border-amber-400 font-black",
                        cardCls: "bg-amber-50 border-amber-300/80 text-amber-950 dark:bg-amber-950/40 dark:border-amber-700/60 dark:text-amber-100",
                        reasonCls: "text-amber-950 dark:text-amber-100",
                      };
                    } else if (b === "green") {
                      badgeConfig = {
                        name: "Prime Location",
                        icon: <MapPin size={12} className="text-white dark:text-zinc-950" />,
                        badgeCls: "bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-zinc-950 dark:border-emerald-500 font-black",
                        cardCls: "bg-emerald-50 border-emerald-300/80 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-700/60 dark:text-emerald-100",
                        reasonCls: "text-emerald-950 dark:text-emerald-100",
                      };
                    } else if (b === "blue") {
                      badgeConfig = {
                        name: "Affordable",
                        icon: <IndianRupee size={12} className="text-white dark:text-zinc-950" />,
                        badgeCls: "bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:text-zinc-950 dark:border-blue-500 font-black",
                        cardCls: "bg-blue-50 border-blue-300/80 text-blue-950 dark:bg-blue-950/40 dark:border-blue-700/60 dark:text-blue-100",
                        reasonCls: "text-blue-950 dark:text-blue-100",
                      };
                    }

                    return (
                      <div
                        key={b}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs shadow-2xs ${badgeConfig.cardCls}`}
                      >
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-2xs ${badgeConfig.badgeCls}`}
                        >
                          {badgeConfig.icon}
                          {badgeConfig.name}
                        </span>
                        {reason && (
                          <span className={`font-bold text-xs ${badgeConfig.reasonCls}`}>
                            {reason}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. STRUCTURED KEY PROPERTY SPECIFICATIONS */}
            <div className="flex flex-col gap-3">
              <div className={`grid grid-cols-2 ${isPg ? "lg:grid-cols-4" : "sm:grid-cols-3"} gap-3 sm:gap-4`}>
                {/* Card 1: Setup & Type */}
                <div className="bg-surface border border-cardBorder rounded-2xl p-3.5 flex flex-col shadow-2xs hover:border-[#5B4EE4]/30 hover:shadow-sm transition-all group">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300 border border-indigo-500/20 dark:border-indigo-500/30 flex items-center justify-center shrink-0 shadow-2xs">
                      <Building2 size={16} />
                    </div>
                  </div>
                  <div>
                    <span className="text-base sm:text-lg font-black text-primaryText leading-snug truncate block" title={formatPropertyType(listing.listing_type)}>
                      {formatPropertyType(listing.listing_type)}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-cardBorder/60">
                    <span className="text-xs font-semibold text-secondaryText truncate block" title={isPg ? (listing.sharing_types?.length > 0 ? listing.sharing_types.map(formatKeyName).join(" · ") : "Multiple Sharing Available") : (listing.bhk_type ? `${listing.bhk_type} · ${formatKeyName(listing.furnishing_status)}` : "Standard Setup")}>
                      {isPg
                        ? (listing.sharing_types?.length > 0
                          ? listing.sharing_types.map(formatKeyName).join(" · ")
                          : "Multiple Sharing Available")
                        : (listing.bhk_type
                          ? `${listing.bhk_type} · ${formatKeyName(listing.furnishing_status)}`
                          : "Standard Setup")}
                    </span>
                  </div>
                </div>

                {/* Card 2: Community & Gender */}
                <div className="bg-surface border border-cardBorder rounded-2xl p-3.5 flex flex-col shadow-2xs hover:border-[#5B4EE4]/30 hover:shadow-sm transition-all group">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300 border border-purple-500/20 dark:border-purple-500/30 flex items-center justify-center shrink-0 shadow-2xs">
                      <Users size={16} />
                    </div>
                  </div>
                  <div>
                    <span className="text-base sm:text-lg font-black text-primaryText leading-snug truncate block">
                      {listing.gender_preference === "male_only"
                        ? "Boys Only"
                        : listing.gender_preference === "female_only"
                          ? "Girls Only"
                          : "Co-living (All)"}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-cardBorder/60">
                    <span className="text-xs font-semibold text-secondaryText truncate block" title={formatOccupantType(listing.occupant_type)}>
                      {formatOccupantType(listing.occupant_type)}
                    </span>
                  </div>
                </div>

                {/* Card 3: Dining & Food (PG Only) */}
                {isPg && (
                <div className="bg-surface border border-cardBorder rounded-2xl p-3.5 flex flex-col shadow-2xs hover:border-[#5B4EE4]/30 hover:shadow-sm transition-all group">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs border ${rawAmenities?.food_included
                      ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-500/20 dark:border-emerald-500/30"
                      : "bg-slate-500/10 text-slate-600 dark:bg-zinc-700/30 dark:text-zinc-400 border-slate-500/20 dark:border-zinc-700"
                      }`}>
                      {rawAmenities?.food_included ? (
                        <Utensils size={16} />
                      ) : (
                        <UtensilsCrossed size={16} />
                      )}
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-secondaryText px-2 py-0.5 rounded-md bg-mainBg border border-cardBorder/60">
                      Dining
                    </span>
                  </div>
                  <div>
                    <span className="text-base sm:text-lg font-black text-primaryText leading-snug truncate block">
                      {rawAmenities?.food_included
                        ? "With Food"
                        : "Without Food"}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-cardBorder/60">
                    <span
                      className="text-xs font-semibold text-secondaryText truncate block"
                      title={
                        listing.food_preference_rule === "pure_veg_only"
                          ? "Pure Veg"
                          : listing.food_preference_rule === "veg_and_nonveg"
                          ? "Veg & Non-Veg"
                          : listing.food_preference_rule === "jain_preferred"
                          ? "Jain & Veg"
                          : listing.food_preference_rule
                          ? formatKeyName(listing.food_preference_rule)
                          : rawAmenities?.food_included
                          ? "Daily meals included"
                          : "Self-cooking facility"
                      }
                    >
                      {listing.food_preference_rule === "pure_veg_only"
                        ? "Pure Veg"
                        : listing.food_preference_rule === "veg_and_nonveg"
                        ? "Veg & Non-Veg"
                        : listing.food_preference_rule === "jain_preferred"
                        ? "Jain & Veg"
                        : listing.food_preference_rule
                        ? formatKeyName(listing.food_preference_rule)
                        : rawAmenities?.food_included
                        ? "Daily meals included"
                        : "Self-cooking facility"}
                    </span>
                  </div>
                </div>
                )}

                {/* Card 4: Notice & Deposit */}
                <div className="bg-surface border border-cardBorder rounded-2xl p-3.5 flex flex-col shadow-2xs hover:border-[#5B4EE4]/30 hover:shadow-sm transition-all group">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/20 dark:border-sky-500/30 flex items-center justify-center shrink-0 shadow-2xs">
                      <ShieldCheck size={16} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-secondaryText px-2 py-0.5 rounded-md bg-mainBg border border-cardBorder/60">
                      Policy
                    </span>
                  </div>
                  <div>
                    <span className="text-base sm:text-lg font-black text-primaryText leading-snug truncate block">
                      {listing.notice_period_days} Days Notice
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-cardBorder/60">
                    <span
                      className="text-xs font-semibold text-secondaryText truncate block"
                      title={
                        hasBrokerage
                          ? `Deposit: ${formatDeposit(listing.deposit_amount)} · Brokerage: ${listing.brokerage_amount}`
                          : `Deposit: ${formatDeposit(listing.deposit_amount)}`
                      }
                    >
                      Deposit: {formatDeposit(listing.deposit_amount)}
                      {hasBrokerage ? ` · ${listing.brokerage_amount}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Extra context row if flat features (carpet area / occupants / brokerage) */}
              {(isFlat || isFlatmate) &&
                (listing.carpet_area_sqft ||
                  listing.current_occupants_count > 0 ||
                  hasBrokerage) && (
                  <div className="bg-surface border border-cardBorder rounded-xl p-3 flex flex-wrap gap-4 text-xs font-semibold text-secondaryText shadow-2xs">
                    {listing.carpet_area_sqft && (
                      <span className="flex items-center gap-1.5">
                        <Maximize2 size={13} className="text-[#5B4EE4]" />
                        Carpet Area:{" "}
                        <b className="text-primaryText font-bold">
                          {listing.carpet_area_sqft} sq ft
                        </b>
                      </span>
                    )}
                    {isFlatmate && listing.current_occupants_count > 0 && (
                      <span className="flex items-center gap-1.5">
                        <Users size={13} className="text-[#5B4EE4]" />
                        Current Occupants:{" "}
                        <b className="text-primaryText font-bold">
                          {listing.current_occupants_count}
                        </b>
                      </span>
                    )}
                    {hasBrokerage && (
                      <span className="flex items-center gap-1.5">
                        <Briefcase size={13} className="text-[#5B4EE4]" />
                        Brokerage:{" "}
                        <b
                          className={`font-black ${listing.brokerage_amount.toLowerCase().includes("no") ||
                            listing.brokerage_amount.toLowerCase().includes("zero") ||
                            listing.brokerage_amount === "0"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-primaryText"
                            }`}
                        >
                          {listing.brokerage_amount}
                        </b>
                      </span>
                    )}
                  </div>
                )}
            </div>

            <hr className="border-cardBorder" />

            {/* Linked Flatmates UI (Public Read-Only) */}
            {isFlatmate && linkedFlatmates.length > 0 && (
              <>
                <div className="bg-[#5B4EE4]/5 border border-[#5B4EE4]/20 p-5 sm:p-6 rounded-3xl flex flex-col gap-5 shadow-sm mt-2">
                  <h2 className="text-sm font-black text-[#5B4EE4] uppercase tracking-wider flex items-center gap-2">
                    <Users size={18} /> Meet Your Potential Flatmates
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {linkedFlatmates.map((user, idx) => (
                      <div
                        key={user.id}
                        onClick={() => {
                          setActiveFlatmateTab(idx);
                          setIsFlatmatesModalOpen(true);
                        }}
                        className="flex items-center justify-between p-4 bg-surface border border-cardBorder shadow-sm rounded-2xl cursor-pointer hover:border-[#5B4EE4]/50 transition-all hover:-translate-y-0.5 group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-mainBg text-[#5B4EE4] flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden border border-cardBorder shadow-inner">
                            {user.avatar_url ? (
                              <img
                                src={user.avatar_url}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User size={20} className="text-secondaryText" />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-primaryText truncate group-hover:text-[#5B4EE4] transition-colors">
                              {user.full_name}
                            </span>
                            <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest mt-0.5">
                              View Profile
                            </span>
                          </div>
                        </div>
                        <ChevronRight
                          size={18}
                          className="text-tertiaryText group-hover:text-[#5B4EE4] transition-colors"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <hr className="border-cardBorder mt-2" />
              </>
            )}

            {/* 4. Amenities Matrix */}
            <div className="flex flex-col gap-4 mt-2">
              <h2 className="text-xl font-black text-primaryText flex items-center gap-2">
                <Sparkles className="text-pink-500" /> What this place offers
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-5 gap-x-4 bg-surface border border-cardBorder p-5 sm:p-6 rounded-3xl shadow-sm">
                {amenities.length > 0 ? (
                  amenities.map((am, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 text-sm font-bold text-primaryText"
                    >
                      <div className="p-2.5 bg-indigo-500/5 text-indigo-600 border border-indigo-500/10 rounded-xl shadow-sm shrink-0">
                        {getAmenityIcon(am.iconKey)}
                      </div>
                      <span className="leading-snug">{am.name}</span>
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-secondaryText italic col-span-3">
                    No amenities listed by owner.
                  </span>
                )}
              </div>
            </div>

            <hr className="border-cardBorder" />

            {/* 5. Highlights & Landmarks */}
            {(tags.length > 0 || landmarks.length > 0) && (
              <div className="flex flex-col gap-6">
                {tags.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h2 className="text-xl font-black text-primaryText">
                      Property Highlights
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag, i) => (
                        <span
                          key={i}
                          className="bg-pink-500/5 text-pink-600 border border-pink-500/20 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm"
                        >
                          {tag.tag_name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {landmarks.length > 0 && (
                  <div className="flex flex-col gap-4 mt-2">
                    <h2 className="text-xl font-black text-primaryText">
                      Proximity & Landmarks
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {landmarks.map((lm) => (
                        <div
                          key={lm.id}
                          className="flex items-center gap-4 bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-2xl shadow-sm hover:border-emerald-500/50 transition-colors"
                        >
                          <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
                            <MapIcon size={18} />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-primaryText truncate">
                              {lm.landmark_name}
                            </span>
                            <span className="text-xs font-bold text-secondaryText mt-0.5">
                              {lm.walking_time_mins} mins walk •{" "}
                              {lm.distance_meters}m
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <hr className="border-cardBorder mt-2" />
              </div>
            )}

            {/* 6. MOBILE PRICING & TERMS (Includes Detailed Pricing) */}
            <div className="lg:hidden bg-gradient-to-br from-surface to-mainBg p-6 rounded-3xl border border-cardBorder shadow-md mb-2 flex flex-col gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-extrabold text-secondaryText uppercase tracking-widest mb-1">
                  {isPg ? "Rent Starts From" : "Monthly Rent"}
                </span>
                <div className="flex items-end gap-1 flex-wrap">
                  <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 leading-none drop-shadow-sm">
                    {formatCurrency(listing.price_monthly_min)}
                  </span>
                  {listing.price_monthly_max > listing.price_monthly_min && (
                    <span className="text-xl font-bold text-secondaryText mb-[2px]">
                      {" "}
                      - {formatCurrency(listing.price_monthly_max)}
                    </span>
                  )}
                </div>
              </div>

              {/* Detailed Room Pricing Menu */}
              {isPg && listing.pricing_configurations?.length > 0 && (
                <div className="flex flex-col gap-2 mt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-[#5B4EE4] uppercase tracking-widest">
                      Room Pricing Menu
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-secondaryText font-medium">Per Person / Month</span>
                  </div>
                  <RoomPricingTable configurations={listing.pricing_configurations} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 mt-2">
                <div className="bg-surface p-3.5 rounded-2xl border border-cardBorder shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-secondaryText block mb-0.5">
                    Security Deposit
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-primaryText capitalize">
                    {formatDeposit(listing.deposit_amount)}
                  </span>
                </div>
                <div className="bg-surface p-3.5 rounded-2xl border border-cardBorder shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-secondaryText block mb-0.5">
                    Notice Period
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-primaryText">
                    {listing.notice_period_days} Days
                  </span>
                </div>
              </div>
              {isPg && listing.sharing_types.length > 0 && (
                <div className="pt-3 mt-1 border-t border-cardBorder">
                  <span className="text-[10px] font-extrabold text-secondaryText uppercase tracking-widest block mb-2">
                    Available Sharing Types
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.sharing_types.map((type) => (
                      <span
                        key={type}
                        className="bg-mainBg border border-cardBorder text-primaryText px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-sm"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <hr className="lg:hidden border-cardBorder" />

            {/* 7. Rules & Utilities Block (PG Only) */}
            {isPg && (
            <>
            <div className="bg-indigo-500/5 p-5 sm:p-6 rounded-3xl border border-indigo-500/20 shadow-sm">
              <h2 className="text-sm font-black text-indigo-600 dark:text-indigo-400 mb-4 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert size={18} /> Rules & Utilities
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <div className="bg-surface p-4 rounded-2xl border border-cardBorder flex items-center gap-3.5 shadow-sm hover:border-indigo-500/30 transition-colors">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${rawAmenities?.food_included
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-zinc-500/10 text-zinc-500"
                      }`}
                  >
                    {rawAmenities?.food_included ? (
                      <Utensils size={18} />
                    ) : (
                      <UtensilsCrossed size={18} />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[10px] sm:text-[11px] font-bold text-secondaryText uppercase tracking-wider mb-0.5">
                      Food Facility
                    </span>
                    <span className="text-xs sm:text-sm font-black text-primaryText leading-snug break-words">
                      {rawAmenities?.food_included
                        ? "With Food (Included)"
                        : "Without Food"}
                    </span>
                  </div>
                </div>
                <div className="bg-surface p-4 rounded-2xl border border-cardBorder flex items-center gap-3.5 shadow-sm hover:border-indigo-500/30 transition-colors">
                  <div className="p-2.5 bg-indigo-500/10 text-indigo-600 rounded-xl shrink-0">
                    <ChefHat size={18} />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[10px] sm:text-[11px] font-bold text-secondaryText uppercase tracking-wider mb-0.5">
                      Food Rule
                    </span>
                    <span className="text-xs sm:text-sm font-black text-primaryText leading-snug break-words">
                      {listing.food_preference_rule === "pure_veg_only"
                        ? "Pure Veg"
                        : listing.food_preference_rule === "veg_and_nonveg"
                        ? "Veg & Non-Veg"
                        : listing.food_preference_rule === "jain_preferred"
                        ? "Jain & Veg"
                        : (listing.food_preference_rule || "Not Specified").replace(
                            /_/g,
                            " "
                          )}
                    </span>
                  </div>
                </div>
                <div className="bg-surface p-4 rounded-2xl border border-cardBorder flex items-center gap-3.5 shadow-sm hover:border-indigo-500/30 transition-colors">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${rawAmenities?.ac_bill_separate
                      ? "bg-amber-500/10 text-amber-600"
                      : "bg-emerald-500/10 text-emerald-600"
                      }`}
                  >
                    <Zap size={18} />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[10px] sm:text-[11px] font-bold text-secondaryText uppercase tracking-wider mb-0.5">
                      AC Bill
                    </span>
                    <span className="text-xs sm:text-sm font-black text-primaryText leading-snug break-words">
                      {rawAmenities?.ac_bill_separate
                        ? "Paid Separately"
                        : "Included in Rent"}
                    </span>
                  </div>
                </div>
                <div className="bg-surface p-4 rounded-2xl border border-cardBorder flex items-center gap-3.5 shadow-sm hover:border-indigo-500/30 transition-colors">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${rawAmenities?.electricity_bill_separate
                      ? "bg-amber-500/10 text-amber-600"
                      : "bg-emerald-500/10 text-emerald-600"
                      }`}
                  >
                    <Zap size={18} />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[10px] sm:text-[11px] font-bold text-secondaryText uppercase tracking-wider mb-0.5">
                      Electricity
                    </span>
                    <span className="text-xs sm:text-sm font-black text-primaryText leading-snug break-words">
                      {rawAmenities?.electricity_bill_separate
                        ? "Paid Separately"
                        : "Included in Rent"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-cardBorder" />
            </>
            )}

            {/* 8. Description */}
            <div className="flex flex-col gap-3">
              <h2 className="text-xl font-black text-primaryText">
                About this property
              </h2>
              <p className="text-sm font-medium text-secondaryText leading-relaxed whitespace-pre-wrap">
                {listing.description}
              </p>
            </div>

            {listing.rules_and_regulations && listing.rules_and_regulations.length > 0 && (
              <>
                <hr className="border-cardBorder" />
                <div className="flex flex-col gap-3">
                  <h2 className="text-xl font-black text-primaryText flex items-center gap-2">
                    <ShieldAlert size={20} className="text-amber-500" /> Rules & Regulations
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm font-medium text-secondaryText leading-relaxed">
                    {listing.rules_and_regulations.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            <hr className="border-cardBorder" />

            {/* Reviews Section */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 border-b border-cardBorder/60 pb-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-primaryText">
                    {hasFoodFacility ? "Resident & Food Reviews" : "Resident Reviews"}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-cardBorder text-secondaryText shadow-2xs">
                    {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenReviewModal}
                  className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-[#5B4EE4] hover:bg-[#4d40db] text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  <Edit3 size={14} />
                  {existingUserReview ? "Modify Your Review" : "Write a Review"}
                </button>
              </div>

              {reviews.length === 0 ? (
                /* Clean Empty State: Zero dummy data, zero fake claims */
                <div className="bg-surface border border-cardBorder rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center gap-2 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-mainBg border border-cardBorder flex items-center justify-center text-secondaryText/70 mb-1">
                    <Star size={18} />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-primaryText">No ratings to show</h3>
                  <p className="text-xs text-secondaryText max-w-sm">
                    No verified reviews have been submitted for this property yet. Be the first to share your experience.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenReviewModal}
                    className="mt-2 text-xs font-bold text-[#5B4EE4] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Write the first review
                  </button>
                </div>
              ) : (
                /* Real Reviews Display: Small attribute ratings table + Clean review cards */
                <div className="flex flex-col gap-4">
                  {/* Small Attributes Ratings Table */}
                  <div className="bg-surface border border-cardBorder rounded-2xl p-4 sm:p-5 shadow-sm">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      {/* Overall Score Box */}
                      <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-4 bg-mainBg/40 border border-cardBorder/70 rounded-xl">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-black text-primaryText">
                            {ratingMetrics.overall}
                          </span>
                          <span className="text-xs font-bold text-secondaryText">/ 5</span>
                        </div>
                        <div className="flex items-center gap-1 text-amber-500 mt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={14}
                              className={
                                star <= Math.round(Number(ratingMetrics.overall))
                                  ? "fill-amber-500 text-amber-500"
                                  : "text-zinc-300 dark:text-zinc-700"
                              }
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-secondaryText mt-1">
                          Based on {reviews.length} authentic {reviews.length === 1 ? "review" : "reviews"}
                        </span>
                      </div>

                      {/* Small Attribute Table */}
                      <div className="md:col-span-8">
                        <table className="w-full text-xs">
                          <tbody>
                            {[
                              { label: "Cleanliness & Hygiene", score: ratingMetrics.cleanliness },
                              { label: "Amenities & Maintenance", score: ratingMetrics.amenities },
                              { label: "Location & Safety", score: ratingMetrics.location },
                              { label: "Staff & Owner Behavior", score: ratingMetrics.ownerBehavior },
                              { label: "Value for Money", score: ratingMetrics.value },
                              ...(hasFoodFacility && ratingMetrics.food
                                ? [{ label: "Food & Mess Quality", score: ratingMetrics.food, isFood: true }]
                                : []),
                            ].map((attr, idx) => {
                              const numScore = Number(attr.score) || 0;
                              const widthPct = Math.min(100, Math.max(0, (numScore / 5) * 100));
                              return (
                                <tr key={idx} className="border-b border-cardBorder/40 last:border-0">
                                  <td className="py-1.5 pr-2 font-medium text-primaryText whitespace-nowrap">
                                    {attr.label}
                                  </td>
                                  <td className="py-1.5 px-2 w-full min-w-[100px]">
                                    <div className="w-full bg-mainBg h-1.5 rounded-full overflow-hidden border border-cardBorder/40">
                                      <div
                                        className={`h-full rounded-full ${attr.isFood ? "bg-amber-500" : "bg-[#5B4EE4]"}`}
                                        style={{ width: `${widthPct}%` }}
                                      />
                                    </div>
                                  </td>
                                  <td className="py-1.5 pl-2 text-right font-bold text-primaryText whitespace-nowrap">
                                    {attr.score ? `${attr.score} ★` : "—"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Real Reviews Cards */}
                  <div className="flex flex-col gap-3">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-surface border border-cardBorder p-4 rounded-2xl flex flex-col gap-2.5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-mainBg border border-cardBorder text-primaryText flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                              {rev.user?.avatar_url ? (
                                <img
                                  src={rev.user.avatar_url}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              ) : (
                                (rev.user?.full_name || "U")[0].toUpperCase()
                              )}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-primaryText truncate">
                                {rev.user?.full_name || "Verified Resident"}
                              </span>
                              <span className="text-[10px] text-secondaryText">
                                {rev.created_at
                                  ? new Date(rev.created_at).toLocaleDateString("en-IN", {
                                    month: "short",
                                    year: "numeric",
                                  })
                                  : "Verified Stay"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {rev.rating_food && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                <Utensils size={10} /> Food: {rev.rating_food}★
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-mainBg border border-cardBorder text-primaryText flex items-center gap-1">
                              <Star size={11} className="fill-amber-500 text-amber-500" />
                              {rev.rating_overall}
                            </span>
                          </div>
                        </div>

                        {rev.review_text && (
                          <p className="text-xs sm:text-sm text-primaryText/90 leading-relaxed font-normal">
                            {rev.review_text}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="h-4 lg:h-10"></div>
          </div>

          {/* ==================================================== */}
          {/* RIGHT COLUMN: Sticky Desktop Pricing & Shield        */}
          {/* ==================================================== */}
          <div className="hidden lg:block lg:col-span-4 relative">
            <div className="sticky top-28 bg-gradient-to-br from-surface to-mainBg border border-cardBorder rounded-3xl p-6 shadow-xl flex flex-col gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-extrabold text-secondaryText uppercase tracking-widest mb-1">
                  {isPg ? "Rent Starts From" : "Monthly Rent"}
                </span>
                <div className="flex items-end gap-1 flex-wrap">
                  <span className="text-4xl font-black text-emerald-600 dark:text-emerald-400 leading-none drop-shadow-sm">
                    {formatCurrency(listing.price_monthly_min)}
                  </span>
                  {listing.price_monthly_max > listing.price_monthly_min && (
                    <span className="text-xl font-bold text-secondaryText mb-[2px]">
                      {" "}
                      - {formatCurrency(listing.price_monthly_max)}
                    </span>
                  )}
                </div>
              </div>

              <hr className="border-cardBorder" />

              {/* Detailed Room Pricing Menu */}
              {isPg && listing.pricing_configurations?.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-[#5B4EE4] uppercase tracking-widest">
                      Room Pricing Menu
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-secondaryText font-medium">Per Person / Month</span>
                  </div>
                  <RoomPricingTable configurations={listing.pricing_configurations} />
                </div>
              )}

              {/* Security Deposit & Notice Period - Side-by-Side Stat Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-surface p-3.5 rounded-2xl border border-cardBorder shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-secondaryText block mb-1">
                    Security Deposit
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-primaryText capitalize">
                    {formatDeposit(listing.deposit_amount)}
                  </span>
                </div>
                <div className="bg-surface p-3.5 rounded-2xl border border-cardBorder shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-secondaryText block mb-1">
                    Notice Period
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-primaryText">
                    {listing.notice_period_days} Days
                  </span>
                </div>
                {hasBrokerage && (
                  <div className="col-span-2 bg-surface p-3 rounded-2xl border border-cardBorder shadow-2xs flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-secondaryText flex items-center gap-1.5">
                      <Briefcase size={13} className="text-[#5B4EE4]" />
                      Brokerage
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-black ${listing.brokerage_amount.toLowerCase().includes("no") ||
                        listing.brokerage_amount.toLowerCase().includes("zero") ||
                        listing.brokerage_amount === "0"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-primaryText"
                        }`}
                    >
                      {listing.brokerage_amount}
                    </span>
                  </div>
                )}
              </div>

              {isPg && listing.sharing_types.length > 0 && (
                <div className="pt-2 border-t border-cardBorder">
                  <span className="text-[10px] font-extrabold text-secondaryText uppercase tracking-widest block mb-2.5">
                    Available Sharing Types
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.sharing_types.map((type) => (
                      <span
                        key={type}
                        className="bg-mainBg border border-cardBorder text-primaryText px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-2xs"
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS (DESKTOP SIDEBAR) */}
              {isFlatmate ? (
                <div className="flex flex-col gap-2 w-full">
                  {isUserLinkedToListing ? (
                    <div className="w-full py-3.5 rounded-2xl font-bold text-xs bg-surface border border-cardBorder text-secondaryText flex items-center justify-center gap-2">
                      <Users size={16} className="text-[#5B4EE4]" />
                      You are linked to this listing
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (linkedFlatmates.length > 0) {
                          setIsFlatmatesModalOpen(true);
                        } else {
                          handleDoubleBlindClick();
                        }
                      }}
                      className={`w-full py-3.5 rounded-2xl font-black text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${connectionRequest?.status === "pending"
                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/30 hover:bg-amber-500/20"
                        : connectionRequest?.status === "declined"
                          ? "bg-mainBg border border-cardBorder text-primaryText hover:border-[#5B4EE4] hover:text-[#5B4EE4]"
                          : "bg-[#5B4EE4] text-white hover:bg-[#4b40ce]"
                        }`}
                    >
                      {connectionRequest?.status === "pending" ? (
                        <Clock size={18} className="text-amber-500" />
                      ) : (
                        <Users size={18} />
                      )}
                      {connectionRequest?.status === "pending"
                        ? "Request Pending"
                        : connectionRequest?.status === "declined"
                          ? "Send New Request"
                          : "Connect with Flatmates"}
                    </button>
                  )}

                  {/* ROOMMATE GROUP CODE & CO-APPLICANTS DISPLAY */}
                  {connectionRequest && connectionRequest.roommate_code && (
                    <div className="p-3.5 rounded-2xl bg-surface border border-cardBorder flex flex-col gap-2.5 text-xs shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-secondaryText flex items-center gap-1">
                          <Users size={12} className="text-[#5B4EE4]" /> Group Code:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(connectionRequest.roommate_code);
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 font-mono font-bold text-xs text-[#5B4EE4] bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 px-2 py-1 rounded-lg cursor-pointer transition-colors"
                          title="Click to copy code"
                        >
                          <span>{connectionRequest.roommate_code}</span>
                          {copiedCode ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                        </button>
                      </div>

                      {groupCoApplicants.length > 0 ? (
                        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-cardBorder">
                          <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                            Linked Group Members ({groupCoApplicants.length + 1}):
                          </span>
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="px-2 py-0.5 rounded-full bg-[#5B4EE4]/15 text-[#5B4EE4] text-[10px] font-bold">
                              You
                            </span>
                            {groupCoApplicants.map((co) => (
                              <span
                                key={co.id}
                                className="px-2 py-0.5 rounded-full bg-mainBg border border-cardBorder text-primaryText text-[10px] font-bold"
                              >
                                {co.users?.full_name || "Friend"}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-[10px] text-secondaryText leading-tight">
                          Want friends to move in with you? Share code <strong>{connectionRequest.roommate_code}</strong> with them to request together!
                        </p>
                      )}
                    </div>
                  )}

                  {connectionRequest?.status === "pending" && (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold text-center flex items-center justify-center gap-1 mt-0.5">
                      <Clock size={11} /> Waiting for prospective flatmate to respond
                    </span>
                  )}

                  {connectionRequest?.status === "declined" && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col gap-1.5 text-xs animate-in fade-in">
                      <div className="flex items-center gap-1.5 text-rose-500 font-bold">
                        <XCircle size={15} />
                        <span>Request Declined by Host</span>
                      </div>
                      <p className="text-[11px] text-secondaryText leading-relaxed">
                        Reason: <span className="font-semibold text-primaryText">{connectionRequest.rejection_reason || "Already found flatmates / spot filled"}</span>
                      </p>
                    </div>
                  )}
                </div>
              ) : isFlat ? (
                <div className="flex flex-col gap-2 w-full">
                  {isUserLinkedToListing ? (
                    <div className="w-full py-3.5 rounded-2xl font-bold text-xs bg-surface border border-cardBorder text-secondaryText flex items-center justify-center gap-2">
                      <Users size={16} className="text-emerald-500" />
                      You posted this listing
                    </div>
                  ) : (
                    <button
                      onClick={handleFlatWhatsAppConnect}
                      disabled={isConnecting}
                      className="w-full bg-[#25D366] hover:bg-[#20b858] text-white py-3.5 rounded-2xl font-black text-sm transition-all shadow-[0_4px_14px_0_rgba(37,211,102,0.39)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70 cursor-pointer"
                    >
                      {isConnecting ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : (
                        <WhatsAppIcon size={20} />
                      )}{" "}
                      Connect on WhatsApp
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {isUserLinkedToListing ? (
                    <div className="w-full py-3.5 rounded-2xl font-bold text-xs bg-surface border border-cardBorder text-secondaryText flex items-center justify-center gap-2">
                      <Building2 size={16} className="text-[#5B4EE4]" />
                      You are the owner of this PG
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={handleConnectClick}
                        disabled={isConnecting}
                        className="w-full bg-[#25D366] hover:bg-[#20b858] text-white py-3.5 rounded-2xl font-black text-sm transition-all shadow-[0_4px_14px_0_rgba(37,211,102,0.39)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70 cursor-pointer"
                      >
                        {isConnecting ? (
                          <Loader2 size={20} className="animate-spin" />
                        ) : (
                          <WhatsAppIcon size={20} />
                        )}{" "}
                        Connect on WhatsApp
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            requireVerifiedPhone((user) => {
                              if (
                                isUserLinkedToListing ||
                                (listing?.owner_user_id && listing.owner_user_id === user.id) ||
                                (listing?.user_id && listing.user_id === user.id) ||
                                linkedFlatmates.some((f) => f.id === user.id || f.user_id === user.id)
                              ) {
                                showToast("You are the owner of this listing.", "info");
                                return;
                              }
                              setCallbackName(user?.full_name || "User");
                              setCallbackPhone(user?.phone_number || "");
                              setIsCallbackModalOpen(true);
                            });
                          }}
                          className="py-2.5 px-3 rounded-xl bg-surface hover:bg-[#5B4EE4]/10 border border-cardBorder hover:border-[#5B4EE4]/30 text-primaryText font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <PhoneCall size={14} className="text-[#5B4EE4]" />
                          <span>Call Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleVirtualTourClick}
                          className="py-2.5 px-3 rounded-xl bg-surface hover:bg-rose-500/10 border border-cardBorder hover:border-rose-500/30 text-primaryText font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Video size={14} className="text-rose-500" />
                          <span>Virtual Tour</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Dynamic Info Alert */}
              <div
                className={`p-4 border rounded-2xl flex gap-3 items-start shadow-sm ${isFlatmate
                  ? "bg-[#5B4EE4]/5 border-[#5B4EE4]/20"
                  : "bg-emerald-500/5 border-emerald-500/20"
                  }`}
              >
                {isFlatmate ? (
                  <>
                    <ShieldCheck
                      size={18}
                      className="text-[#5B4EE4] shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] font-bold text-secondaryText leading-relaxed">
                      <span className="text-[#5B4EE4]">Privacy Protected.</span>{" "}
                      Contact numbers are masked for security. Send a connection
                      request to unlock the host's details.
                    </p>
                  </>
                ) : (
                  <>
                    <Unlock
                      size={18}
                      className="text-emerald-500 shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] font-bold text-secondaryText leading-relaxed">
                      <span className="text-emerald-500">Direct Contact.</span>{" "}
                      {isFlat
                        ? "This is an independent flat listing. Connect directly with the owner on WhatsApp to schedule a visit or ask questions."
                        : "Feel free to connect directly with the PG owner via WhatsApp, request a callback, or schedule a virtual tour."}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================== */}
      {/* FLOATING CONNECT BUTTON (Bottom-Right of screen)     */}
      {/* ==================================================== */}
      <div className="fixed z-[120] right-4 sm:right-6 lg:right-8 bottom-24 lg:bottom-8 animate-in fade-in slide-in-from-bottom-6 duration-300">
        {isFlatmate ? (
          isUserLinkedToListing ? (
            <div className="flex items-center gap-2 px-5 py-3 rounded-full font-bold text-xs text-secondaryText bg-surface border border-cardBorder shadow-lg">
              <Users size={16} className="text-[#5B4EE4]" />
              <span>Your Listing</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (linkedFlatmates.length > 0) {
                  setIsFlatmatesModalOpen(true);
                } else {
                  handleDoubleBlindClick();
                }
              }}
              className={`flex items-center gap-2 px-5 py-3 rounded-full font-black text-xs sm:text-sm text-white shadow-[0_8px_30px_rgba(91,78,228,0.55)] border border-white/20 hover:scale-105 active:scale-95 transition-all cursor-pointer ${connectionRequest?.status === "pending"
                ? "bg-amber-600 hover:bg-amber-700 shadow-[0_8px_30px_rgba(217,119,6,0.55)]"
                : "bg-gradient-to-r from-[#5B4EE4] to-[#7B6EF6] hover:brightness-110"
                }`}
            >
              {connectionRequest?.status === "pending" ? (
                <Clock size={17} className="text-amber-200" />
              ) : (
                <Users size={17} />
              )}
              <span>
                {connectionRequest?.status === "pending"
                  ? "Request Pending"
                  : "Connect"}
              </span>
            </button>
          )
        ) : isFlat ? (
          isUserLinkedToListing ? (
            <div className="flex items-center gap-2 px-5 py-3 rounded-full font-bold text-xs text-secondaryText bg-surface border border-cardBorder shadow-lg">
              <Users size={16} className="text-emerald-500" />
              <span>Your Listing</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFlatWhatsAppConnect}
              disabled={isConnecting}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full font-black text-xs sm:text-sm text-white shadow-[0_8px_30px_rgba(37,211,102,0.45)] bg-[#25D366] hover:bg-[#20b858] border border-white/20 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-70"
            >
              {isConnecting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <WhatsAppIcon size={18} />
              )}
              <span>Connect on WhatsApp</span>
            </button>
          )
        ) : (
          isUserLinkedToListing ? (
            <div className="flex items-center gap-2 px-5 py-3 rounded-full font-bold text-xs text-secondaryText bg-surface border border-cardBorder shadow-lg">
              <Building2 size={16} className="text-[#5B4EE4]" />
              <span>Your PG</span>
            </div>
          ) : (
            <div className="relative">
              {/* Backdrop click dismiss */}
              {isContactMenuOpen && (
                <div
                  className="fixed inset-0 z-[125]"
                  onClick={() => setIsContactMenuOpen(false)}
                />
              )}

              {/* Popup Menu with 3 Options */}
              {isContactMenuOpen && (
                <div className="absolute bottom-16 right-0 mb-2 w-72 sm:w-80 bg-surface border border-cardBorder rounded-3xl shadow-2xl p-3 flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-3 zoom-in-95 duration-200 z-[130]">
                  <div className="px-2 py-1.5 flex items-center justify-between border-b border-cardBorder/60">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[11px] font-black text-primaryText uppercase tracking-wider">
                        Connect with Owner
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsContactMenuOpen(false)}
                      className="w-6 h-6 rounded-full hover:bg-mainBg flex items-center justify-center text-secondaryText hover:text-primaryText transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* Option 1: WhatsApp Connect */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsContactMenuOpen(false);
                      handleConnectClick();
                    }}
                    disabled={isConnecting}
                    className="w-full p-2.5 rounded-2xl bg-surface hover:bg-[#25D366]/10 border border-cardBorder hover:border-[#25D366]/40 transition-all flex items-center gap-3 text-left group cursor-pointer active:scale-98"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0 border border-[#25D366]/30 group-hover:scale-105 transition-transform">
                      <WhatsAppIcon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-primaryText group-hover:text-[#25D366] transition-colors truncate">
                          Chat on WhatsApp
                        </span>
                        <span className="text-[9px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full shrink-0">
                          Instant
                        </span>
                      </div>
                      <p className="text-[11px] text-secondaryText truncate">
                        Direct messaging with PG owner
                      </p>
                    </div>
                  </button>

                  {/* Option 2: Quick Call Back */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsContactMenuOpen(false);
                      requireVerifiedPhone((user) => {
                        if (
                          isUserLinkedToListing ||
                          (listing?.owner_user_id && listing.owner_user_id === user.id) ||
                          (listing?.user_id && listing.user_id === user.id) ||
                          linkedFlatmates.some((f) => f.id === user.id || f.user_id === user.id)
                        ) {
                          showToast("You are the owner of this PG.", "info");
                          return;
                        }
                        setCallbackName(user?.full_name || "User");
                        setCallbackPhone(user?.phone_number || "");
                        setIsCallbackModalOpen(true);
                      });
                    }}
                    className="w-full p-2.5 rounded-2xl bg-surface hover:bg-[#5B4EE4]/10 border border-cardBorder hover:border-[#5B4EE4]/40 transition-all flex items-center gap-3 text-left group cursor-pointer active:scale-98"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#5B4EE4]/15 text-[#5B4EE4] flex items-center justify-center shrink-0 border border-[#5B4EE4]/30 group-hover:scale-105 transition-transform">
                      <PhoneCall size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-primaryText group-hover:text-[#5B4EE4] transition-colors truncate">
                          Quick Call Back
                        </span>
                        <span className="text-[9px] font-bold text-[#5B4EE4] bg-[#5B4EE4]/10 px-1.5 py-0.5 rounded-full shrink-0">
                          Free
                        </span>
                      </div>
                      <p className="text-[11px] text-secondaryText truncate">
                        Owner will call your phone number
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Virtual Tour */}
                  <button
                    type="button"
                    onClick={handleVirtualTourClick}
                    className="w-full p-2.5 rounded-2xl bg-surface hover:bg-rose-500/10 border border-cardBorder hover:border-rose-500/40 transition-all flex items-center gap-3 text-left group cursor-pointer active:scale-98"
                  >
                    <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/30 group-hover:scale-105 transition-transform">
                      <Video size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-primaryText group-hover:text-rose-500 transition-colors truncate">
                          Request Virtual Tour
                        </span>
                        <span className="text-[9px] font-bold text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded-full shrink-0">
                          Video Call
                        </span>
                      </div>
                      <p className="text-[11px] text-secondaryText truncate">
                        Request a live video tour of the PG
                      </p>
                    </div>
                  </button>
                </div>
              )}

              {/* Compact Floating Contact Icon Button */}
              <button
                type="button"
                onClick={() => setIsContactMenuOpen(!isContactMenuOpen)}
                className={`h-12 sm:h-13 px-4 sm:px-5 rounded-full font-black text-xs sm:text-sm text-white shadow-[0_10px_25px_rgba(91,78,228,0.45)] border-2 border-white/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer z-[130] ${isContactMenuOpen
                  ? "bg-slate-800 text-white"
                  : "bg-gradient-to-r from-[#5B4EE4] to-[#7B6EF6] hover:brightness-110"
                  }`}
                aria-label="Contact Owner"
              >
                {isContactMenuOpen ? (
                  <>
                    <X size={17} />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <PhoneCall size={17} />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#5B4EE4] animate-ping" />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#5B4EE4]" />
                    </div>
                    <span>Contact</span>
                  </>
                )}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}


import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useNavigate, Link, useSearchParams, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getSavedScroll,
  recordScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isEngineBusy,
  isPageReload,
} from "../../lib/scrollRestorationEngine";
import { UserProfileSkeleton } from "../../components/global/Skeletons";
import { compressImage } from "../../lib/compressImage";
import { useTheme } from "../../context/ThemeContext";
import {
  User,
  Phone,
  Mail,
  ShieldCheck,
  Loader2,
  Edit3,
  KeyRound,
  Heart,
  ChevronRight,
  ChevronDown,
  Save,
  CheckCircle2,
  LogIn,
  UserPlus,
  Building2,
  Info,
  LogOut,
  MapPin,
  Star,
  Users,
  Activity,
  Check,
  UserCheck,
  PhoneCall,
  Sun,
  Moon,
  HelpCircle,
  Calendar,
  BadgeCheck,
  X,
  Eye,
  Clock,
  Briefcase,
  Globe,
  ChefHat,
  Cigarette,
  Wine,
  Copy,
  XCircle,
  AlertCircle,
  Camera,
  Upload,
  Trash2,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import PhoneVerificationModal from "../../components/auth/PhoneVerificationModal";
import {
  notifyRequestAccepted,
  notifyRequestDeclined,
} from "../../services/emailService";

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

const formatDate = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatMonthYear = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
};

const PROFILE_CONTEXT_KEY = "bb_profile_context";
const getSavedProfileContext = () => {
  try {
    if (isPageReload()) {
      sessionStorage.removeItem(PROFILE_CONTEXT_KEY);
      return null;
    }
    const raw = sessionStorage.getItem(PROFILE_CONTEXT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDarkMode, toggleMode, mode } = useTheme();

  const savedProfileRef = useRef(null);
  if (savedProfileRef.current === null) {
    savedProfileRef.current = getSavedProfileContext();
  }
  const savedProfile = savedProfileRef.current;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);

  // Return target if redirected from a listing
  const [returnToUrl, setReturnToUrl] = useState(() => {
    return (
      searchParams.get("returnTo") ||
      location.state?.returnTo ||
      sessionStorage.getItem("flatmate_redirect_returnTo") ||
      null
    );
  });
  const [saveSuccessMessage, setSaveSuccessMessage] = useState("");

  // Avatar Upload States
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const fileInputRef = useRef(null);

  // Active expanded section ("personal", "flatmate", "activity", "security", "verification", "about", or null)
  const [expandedSection, setExpandedSection] = useState(() => savedProfile?.expandedSection || null);

  // Activity Sub-tab ("contacted", "reviews", "favorites")
  const [activitySubTab, setActivitySubTab] = useState(() => savedProfile?.activitySubTab || "contacted");

  const latestProfileRef = useRef({});
  const profileScrollYRef = useRef(savedProfile?.scrollY || 0);

  useEffect(() => {
    latestProfileRef.current = {
      expandedSection,
      activitySubTab,
      scrollY: profileScrollYRef.current,
      timestamp: Date.now(),
    };
  });

  useEffect(() => {
    const handleScrollPos = () => {
      if (isEngineBusy()) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      profileScrollYRef.current = y;
      recordScroll(location.pathname + location.search, y);
    };
    window.addEventListener("scroll", handleScrollPos, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollPos);
  }, [location.pathname, location.search]);

  useEffect(() => {
    return () => {
      try {
        const s = latestProfileRef.current;
        if (s) {
          const finalY = profileScrollYRef.current || getSavedScroll(location.pathname + location.search) || 0;
          if (finalY > 0) {
            sessionStorage.setItem(
              PROFILE_CONTEXT_KEY,
              JSON.stringify({ ...s, scrollY: finalY })
            );
            recordScroll(location.pathname + location.search, finalY);
          }
        }
      } catch (e) {}
    };
  }, [location.pathname, location.search]);

  useLayoutEffect(() => {
    const targetY = savedProfile?.scrollY ?? getSavedScroll(location.pathname + location.search);
    if (typeof targetY === "number" && targetY > 0) {
      restoreScrollForRoute(location.pathname + location.search, targetY);
    }
  }, [location.pathname, location.search]);

  // Dashboard Data States
  const [linkedFlatmateListings, setLinkedFlatmateListings] = useState([]);
  const [contactedProperties, setContactedProperties] = useState([]);
  const [userReviews, setUserReviews] = useState([]);
  const [savedFavoritesCount, setSavedFavoritesCount] = useState(0);

  // Flatmate Profile States
  const [flatmateProfile, setFlatmateProfile] = useState(null);
  const [isEditingFlatmate, setIsEditingFlatmate] = useState(false);
  const [flatmateForm, setFlatmateForm] = useState({
    age: "",
    gender: "Male",
    native_place: "",
    purpose_of_living: "Student",
    institute_or_company: "",
    religion_caste: "",
    dietary_preference: "Vegetarian",
    habits_smoking: false,
    habits_drinking: false,
    bio: "",
    instagram_url: "",
  });

  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [viewingRequester, setViewingRequester] = useState(null);
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  // Decline Reason Modal States
  const [declineModalTarget, setDeclineModalTarget] = useState(null);
  const [selectedReasonChip, setSelectedReasonChip] = useState(
    "Already found flatmates / spot filled"
  );
  const [customDeclineReason, setCustomDeclineReason] = useState("");
  const [isSubmittingDecline, setIsSubmittingDecline] = useState(false);

  const openDeclineModal = (target) => {
    setDeclineModalTarget(target);
    setSelectedReasonChip("Already found flatmates / spot filled");
    setCustomDeclineReason("");
  };

  const handleCopyCode = (code, id) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleOpenRequesterProfile = async (req) => {
    let profileToView = req.requester_profile;
    if (!profileToView) {
      const { data: prof } = await supabase
        .from("flatmate_profiles")
        .select("*")
        .eq("user_id", req.requester_id)
        .maybeSingle();
      if (prof) {
        profileToView = prof;
      }
    }
    setViewingRequester({
      ...req,
      requester_profile: profileToView,
    });
  };

  // Personal Info Editing
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [availableCities, setAvailableCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const cityDropdownRef = useRef(null);
  const [updateLoading, setUpdateLoading] = useState(false);

  // Fetch dynamic cities from Supabase (cities table or operating_areas fallback)
  useEffect(() => {
    const fetchCities = async () => {
      setCitiesLoading(true);
      try {
        // Query cities table first
        const { data: citiesData, error: citiesError } = await supabase
          .from("cities")
          .select("name, display_order")
          .eq("is_active", true)
          .order("display_order", { ascending: true })
          .order("name", { ascending: true });

        if (!citiesError && citiesData && citiesData.length > 0) {
          const names = citiesData.map((c) => c.name);
          setAvailableCities(names);
          setEditCity((prev) => prev || names[0] || "");
        } else {
          // Dynamic fallback to operating_areas distinct cities
          const { data: areaData } = await supabase
            .from("operating_areas")
            .select("city")
            .eq("is_active", true);

          if (areaData && areaData.length > 0) {
            const unique = [
              ...new Set(areaData.map((a) => a.city).filter(Boolean)),
            ].sort();
            setAvailableCities(unique);
            setEditCity((prev) => prev || unique[0] || "");
          }
        }
      } catch (err) {
        console.error("Error loading cities dynamically:", err);
      } finally {
        setCitiesLoading(false);
      }
    };

    fetchCities();
  }, []);

  // Password Change State
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordStatus, setPasswordStatus] = useState({
    type: "",
    message: "",
  });

  useEffect(() => {
    fetchProfileAndDashboardData();
  }, []);

  // Close custom city dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        cityDropdownRef.current &&
        !cityDropdownRef.current.contains(e.target)
      ) {
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Catch redirect action to open Flatmate Profile instantly
  useEffect(() => {
    const action = searchParams.get("action");
    const section = searchParams.get("section") || searchParams.get("tab");
    const returnTo =
      searchParams.get("returnTo") ||
      location.state?.returnTo ||
      sessionStorage.getItem("flatmate_redirect_returnTo");

    if (returnTo) {
      setReturnToUrl(returnTo);
    }

    if (
      action === "create_flatmate" ||
      section === "flatmate" ||
      location.state?.autoOpenFlatmate
    ) {
      setExpandedSection("flatmate");
      setIsEditingFlatmate(true);
      setTimeout(() => {
        const el = document.getElementById("flatmate-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 300);
    } else if (section) {
      setExpandedSection(section);
    }
  }, [searchParams, location.state]);

  // Ensure navigating back from /profile cleanly transitions without momentarily flashing /explore or intermediate routes
  useEffect(() => {
    const handlePopState = () => {
      startRouteTransition(location.pathname + location.search);
      const target = returnToUrl || "/";
      navigate(target, { replace: true });
    };

    try {
      window.history.pushState({ isProfileStack: true }, "", window.location.href);
      window.addEventListener("popstate", handlePopState);
    } catch (e) {}

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate, returnToUrl, location.pathname, location.search]);

  const fetchProfileAndDashboardData = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      sessionStorage.removeItem("returnTo");
      navigate("/login", { replace: true });
      return;
    }

    setIsGuest(false);
    setSession(session);

    // 1. Fetch User Profile
    const { data: userData } = await supabase
      .from("users")
      .select("*")
      .eq("id", session.user.id)
      .single();
    if (userData) {
      setProfile(userData);
      setEditName(userData.full_name || "");
      if (userData.search_city) {
        setEditCity(userData.search_city);
      }
    }

    // 2. Fetch Flatmate Profile
    const { data: fmProfile } = await supabase
      .from("flatmate_profiles")
      .select("*")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (fmProfile) {
      setFlatmateProfile(fmProfile);
      setFlatmateForm({
        age: fmProfile.age || "",
        gender: fmProfile.gender || "Male",
        native_place: fmProfile.native_place || "",
        purpose_of_living: fmProfile.purpose_of_living || "Student",
        institute_or_company: fmProfile.institute_or_company || "",
        religion_caste: fmProfile.religion_caste || "",
        dietary_preference: fmProfile.dietary_preference || "Vegetarian",
        habits_smoking: fmProfile.habits_smoking || false,
        habits_drinking: fmProfile.habits_drinking || false,
        bio: fmProfile.bio || "",
        instagram_url: fmProfile.instagram_url || "",
      });
    }

    // 3. Fetch Linked Listings
    const { data: linkedData } = await supabase
      .from("listing_linked_flatmates")
      .select(
        `listing_id, pg_flat_listings(id, title, locality, city, price_monthly_min, listing_media(url, is_primary))`
      )
      .eq("user_id", session.user.id);
    if (linkedData)
      setLinkedFlatmateListings(linkedData.map((d) => d.pg_flat_listings));

    // 4. Fetch Requests
    const { data: outReq } = await supabase
      .from("flatmate_requests")
      .select(
        `*, pg_flat_listings(title, locality, owner_name, owner_whatsapp, owner_phone)`
      )
      .eq("requester_id", session.user.id)
      .order("created_at", { ascending: false });

    if (outReq && outReq.length > 0) {
      const codes = outReq
        .filter((r) => r.roommate_code)
        .map((r) => r.roommate_code);
      let coAppMap = {};
      if (codes.length > 0) {
        const { data: allGroupReqs } = await supabase
          .from("flatmate_requests")
          .select(
            "id, requester_id, listing_id, roommate_code, users!flatmate_requests_requester_id_fkey(full_name, avatar_url)"
          )
          .in("roommate_code", codes);
        if (allGroupReqs) {
          allGroupReqs.forEach((gr) => {
            if (gr.requester_id !== session.user.id) {
              const k = `${gr.listing_id}_${gr.roommate_code}`;
              if (!coAppMap[k]) coAppMap[k] = [];
              coAppMap[k].push(gr);
            }
          });
        }
      }
      const mappedOutReqs = outReq.map((r) => ({
        ...r,
        co_applicants: r.roommate_code
          ? coAppMap[`${r.listing_id}_${r.roommate_code}`] || []
          : [],
      }));
      setOutgoingRequests(mappedOutReqs);
    } else {
      setOutgoingRequests([]);
    }

    const { data: incReq } = await supabase
      .from("flatmate_requests")
      .select(
        `*, users!flatmate_requests_requester_id_fkey(full_name, phone_number, avatar_url, email), pg_flat_listings(title, locality)`
      )
      .eq("target_user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (incReq && incReq.length > 0) {
      const reqIds = incReq.map((r) => r.requester_id);
      const { data: reqProfiles } = await supabase
        .from("flatmate_profiles")
        .select("*")
        .in("user_id", reqIds);
      const mappedIncReqs = incReq.map((r) => ({
        ...r,
        requester_profile: reqProfiles?.find(
          (p) => p.user_id === r.requester_id
        ),
      }));

      // Group by listing_id & roommate_code
      const groupsMap = new Map();
      mappedIncReqs.forEach((req) => {
        const groupKey = req.roommate_code
          ? `grp_${req.listing_id}_${req.roommate_code}`
          : `single_${req.id}`;

        if (!groupsMap.has(groupKey)) {
          groupsMap.set(groupKey, {
            groupKey,
            roommate_code: req.roommate_code || null,
            listing_id: req.listing_id,
            listing_title: req.pg_flat_listings?.title || "Flat Listing",
            locality: req.pg_flat_listings?.locality || "",
            created_at: req.created_at,
            members: [],
          });
        }
        groupsMap.get(groupKey).members.push(req);
      });

      const groupedIncReqs = Array.from(groupsMap.values()).map((grp) => {
        const statuses = grp.members.map((m) => m.status);
        let status = "pending";
        if (statuses.every((s) => s === "accepted")) {
          status = "accepted";
        } else if (statuses.every((s) => s === "declined")) {
          status = "declined";
        } else if (statuses.includes("pending")) {
          status = "pending";
        } else {
          status = statuses[0];
        }
        return {
          ...grp,
          status,
          isGroup: grp.members.length > 1,
        };
      });

      setIncomingRequests(groupedIncReqs);
    } else {
      setIncomingRequests([]);
    }

    // 5. Activity Stats (Favorites, Inquiries, Reviews)
    const { count } = await supabase
      .from("saved_favorites")
      .select("*", { count: "exact", head: true })
      .eq("user_id", session.user.id);
    setSavedFavoritesCount(count || 0);

    const { data: leadsData } = await supabase
      .from("whatsapp_leads")
      .select(`created_at, pg_flat_listings(id, title, locality, listing_type)`)
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    if (leadsData) setContactedProperties(leadsData);

    const { data: propReviews } = await supabase
      .from("property_reviews")
      .select(
        `id, rating_overall, review_text, created_at, pg_flat_listings(id, title)`
      )
      .eq("user_id", session.user.id)
      .eq("status", "published");
    const { data: tiffReviews } = await supabase
      .from("tiffin_reviews")
      .select(
        `id, rating_overall, review_text, created_at, tiffin_services(id, provider_name)`
      )
      .eq("user_id", session.user.id)
      .eq("status", "published");

    let consolidatedReviews = [];
    if (propReviews)
      consolidatedReviews = [
        ...consolidatedReviews,
        ...propReviews.map((r) => ({
          ...r,
          target_name: r.pg_flat_listings?.title,
          type: "property",
          target_id: r.pg_flat_listings?.id,
        })),
      ];
    if (tiffReviews)
      consolidatedReviews = [
        ...consolidatedReviews,
        ...tiffReviews.map((r) => ({
          ...r,
          target_name: r.tiffin_services?.provider_name,
          type: "tiffin",
          target_id: r.tiffin_services?.id,
        })),
      ];

    consolidatedReviews.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
    setUserReviews(consolidatedReviews);

    setLoading(false);
  };

  // --- Actions ---
  const toggleSection = (sectionKey) => {
    setExpandedSection((prev) => (prev === sectionKey ? null : sectionKey));
  };

  const handleSavePersonalProfile = async (e) => {
    e?.preventDefault?.();
    if (!editName.trim()) return;
    setUpdateLoading(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          full_name: editName.trim(),
          search_city: editCity,
        })
        .eq("id", session.user.id);
      await supabase.auth.updateUser({
        data: { full_name: editName.trim() },
      });
      if (!error) {
        setProfile((prev) => ({
          ...prev,
          full_name: editName.trim(),
          search_city: editCity,
        }));
        setExpandedSection(null);
        setSaveSuccessMessage("Personal details updated successfully!");
        setTimeout(() => setSaveSuccessMessage(""), 4000);
      }
    } catch (err) {
      alert("Failed to update profile.");
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleAvatarFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be selected again
    e.target.value = "";

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Image file must be under 5MB.");
      return;
    }

    setAvatarError("");
    setAvatarUploading(true);

    try {
      // Compress image client-side before transmission to save bandwidth
      const uploadFile = await compressImage(file, 1200, 0.85);

      const HOSTINGER_SECRET =
        import.meta.env.VITE_HOSTINGER_UPLOAD_SECRET || "BachelorBase@990044";
      const API_BASE =
        import.meta.env.VITE_API_BASE_URL || "https://bachelorbase.com";

      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("folder", "avatars");
      formData.append("secret_key", HOSTINGER_SECRET);

      let uploadedUrl = null;

      try {
        const res = await fetch(`${API_BASE}/api/upload-media.php`, {
          method: "POST",
          headers: {
            "X-ADMIN-SECRET-KEY": HOSTINGER_SECRET,
          },
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.url) {
            uploadedUrl = data.url.startsWith("http")
              ? data.url
              : `${API_BASE}${data.url}`;
          }
        }
      } catch (uploadErr) {
        console.warn("PHP Upload network attempt:", uploadErr);
      }

      // Supabase storage fallback if PHP upload is unreachable
      if (!uploadedUrl) {
        const fileExt = uploadFile.name.split(".").pop();
        const fileName = `avatars/avatar_${session.user.id}_${Date.now()}.${fileExt}`;
        const { data: sData, error: sErr } = await supabase.storage
          .from("listing-media")
          .upload(fileName, uploadFile, { upsert: true });

        if (!sErr && sData?.path) {
          const { data: pubData } = supabase.storage
            .from("listing-media")
            .getPublicUrl(sData.path);
          if (pubData?.publicUrl) {
            uploadedUrl = pubData.publicUrl;
          }
        }
      }

      if (!uploadedUrl) {
        throw new Error("Failed to upload image. Please try again.");
      }

      // Update users table in Supabase
      const { error: dbError } = await supabase
        .from("users")
        .update({ avatar_url: uploadedUrl })
        .eq("id", session.user.id);

      if (dbError) throw dbError;

      // Update auth metadata
      await supabase.auth.updateUser({
        data: { avatar_url: uploadedUrl },
      });

      // Update local state
      setProfile((prev) => ({ ...prev, avatar_url: uploadedUrl }));
      setSaveSuccessMessage("Profile photo updated successfully!");
      setTimeout(() => setSaveSuccessMessage(""), 4000);
    } catch (err) {
      console.error("Avatar upload error:", err);
      setAvatarError(err.message || "Failed to update profile photo.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!confirm("Are you sure you want to remove your profile photo?")) return;
    setAvatarUploading(true);
    setAvatarError("");
    try {
      const { error: dbError } = await supabase
        .from("users")
        .update({ avatar_url: null })
        .eq("id", session.user.id);

      if (dbError) throw dbError;

      await supabase.auth.updateUser({
        data: { avatar_url: null },
      });

      setProfile((prev) => ({ ...prev, avatar_url: null }));
      setSaveSuccessMessage("Profile photo removed.");
      setTimeout(() => setSaveSuccessMessage(""), 4000);
    } catch (err) {
      console.error("Remove avatar error:", err);
      setAvatarError("Failed to remove profile photo.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveFlatmateProfile = async (e) => {
    e.preventDefault();
    // Mandatory validation
    const missing = [];
    if (!flatmateForm.age || isNaN(parseInt(flatmateForm.age))) missing.push("Age");
    if (!flatmateForm.native_place?.trim()) missing.push("Hometown");
    if (!flatmateForm.religion_caste?.trim()) missing.push("Religion / Caste");
    if (!flatmateForm.institute_or_company?.trim()) missing.push("Institute or Company");
    if (missing.length > 0) {
      alert(`Please fill in all required fields: ${missing.join(", ")}`);
      return;
    }
    setUpdateLoading(true);
    try {
      const payload = {
        user_id: session.user.id,
        age: parseInt(flatmateForm.age),
        gender: flatmateForm.gender || "Male",
        native_place: flatmateForm.native_place.trim(),
        purpose_of_living: flatmateForm.purpose_of_living || "Student",
        institute_or_company: flatmateForm.institute_or_company.trim(),
        religion_caste: flatmateForm.religion_caste.trim(),
        dietary_preference: flatmateForm.dietary_preference || "Vegetarian",
        habits_smoking: Boolean(flatmateForm.habits_smoking),
        habits_drinking: Boolean(flatmateForm.habits_drinking),
        bio: flatmateForm.bio || "",
        instagram_url: flatmateForm.instagram_url || "",
      };

      if (flatmateProfile) {
        await supabase
          .from("flatmate_profiles")
          .update(payload)
          .eq("user_id", session.user.id);
      } else {
        await supabase.from("flatmate_profiles").insert(payload);
      }

      setFlatmateProfile(payload);
      setIsEditingFlatmate(false);

      const targetReturn =
        returnToUrl ||
        searchParams.get("returnTo") ||
        sessionStorage.getItem("flatmate_redirect_returnTo");

      if (targetReturn) {
        try {
          sessionStorage.removeItem("flatmate_redirect_returnTo");
        } catch (e) {}
        setSaveSuccessMessage(
          "Flatmate profile completed! Redirecting back to your listing..."
        );
        const separator = targetReturn.includes("?") ? "&" : "?";
        const redirectUrl = targetReturn.includes("flatmate_ready=true")
          ? targetReturn
          : `${targetReturn}${separator}flatmate_ready=true`;
        setTimeout(() => {
          navigate(redirectUrl, { replace: true });
        }, 800);
      } else {
        setSaveSuccessMessage("Flatmate profile saved successfully!");
        setTimeout(() => setSaveSuccessMessage(""), 4000);
      }
    } catch (err) {
      alert("Failed to save flatmate profile.");
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleRequestAction = async (requestId, newStatus) => {
    try {
      await supabase
        .from("flatmate_requests")
        .update({ status: newStatus })
        .eq("id", requestId);
      fetchProfileAndDashboardData();
    } catch (err) {
      alert("Action failed.");
    }
  };

  const handleGroupRequestAction = async (group, newStatus) => {
    try {
      if (group.roommate_code) {
        await supabase
          .from("flatmate_requests")
          .update({ status: newStatus })
          .eq("listing_id", group.listing_id)
          .eq("roommate_code", group.roommate_code);
      } else {
        const reqId = group.members ? group.members[0]?.id : group.id;
        if (reqId) {
          await supabase
            .from("flatmate_requests")
            .update({ status: newStatus })
            .eq("id", reqId);
        }
      }

      if (newStatus === "accepted") {
        const members = group.members || [group];
        let requesterEmails = members
          .map((m) => m.users?.email)
          .filter(Boolean);

        if (requesterEmails.length < members.length) {
          const missingIds = members
            .filter((m) => !m.users?.email)
            .map((m) => m.requester_id || m.id);
          if (missingIds.length > 0) {
            const { data: usersData } = await supabase
              .from("users")
              .select("id, email")
              .in("id", missingIds);
            if (usersData) {
              usersData.forEach((u) => {
                if (u.email && !requesterEmails.includes(u.email)) {
                  requesterEmails.push(u.email);
                }
              });
            }
          }
        }

        notifyRequestAccepted({
          requesterEmails,
          hostName: profile?.full_name || "The Host",
          hostPhone: profile?.phone_number || "",
          listingTitle: group.listing_title || "Flatmate Spot",
          roommateCode: group.roommate_code || "",
          isGroup: Boolean(group.isGroup),
        }).catch((err) => console.warn("Accept email notify error:", err));
      }

      fetchProfileAndDashboardData();
    } catch (err) {
      console.error("Group action failed:", err);
      alert("Action failed.");
    }
  };

  const handleConfirmDecline = async () => {
    if (!declineModalTarget) return;
    setIsSubmittingDecline(true);

    const finalReason =
      customDeclineReason.trim() ||
      selectedReasonChip ||
      "Already found flatmates / spot filled";

    try {
      const target = declineModalTarget;
      const isGroup = Boolean(
        target.isGroup ||
          (target.group?.members && target.group.members.length > 1)
      );
      const group = target.group || target;

      // 1. Try updating Supabase with rejection_reason
      const updatePayload = {
        status: "declined",
        rejection_reason: finalReason,
      };

      let updateQuery;
      if (group.roommate_code) {
        updateQuery = supabase
          .from("flatmate_requests")
          .update(updatePayload)
          .eq("listing_id", group.listing_id)
          .eq("roommate_code", group.roommate_code);
      } else {
        const reqId = group.members ? group.members[0]?.id : group.id;
        updateQuery = supabase
          .from("flatmate_requests")
          .update(updatePayload)
          .eq("id", reqId);
      }

      const { error } = await updateQuery;

      // Fallback if rejection_reason column is not yet migrated in Supabase
      if (
        error &&
        (error.code === "42703" || error.message?.includes("rejection_reason"))
      ) {
        console.warn(
          "rejection_reason column not yet added in Supabase. Falling back to status update."
        );
        if (group.roommate_code) {
          await supabase
            .from("flatmate_requests")
            .update({ status: "declined" })
            .eq("listing_id", group.listing_id)
            .eq("roommate_code", group.roommate_code);
        } else {
          const reqId = group.members ? group.members[0]?.id : group.id;
          await supabase
            .from("flatmate_requests")
            .update({ status: "declined" })
            .eq("id", reqId);
        }
      }

      // 2. Collect emails of applicants to notify
      const members = group.members || [group];
      let requesterEmails = members
        .map((m) => m.users?.email)
        .filter(Boolean);

      if (requesterEmails.length < members.length) {
        const missingIds = members
          .filter((m) => !m.users?.email)
          .map((m) => m.requester_id || m.id);
        if (missingIds.length > 0) {
          const { data: usersData } = await supabase
            .from("users")
            .select("id, email")
            .in("id", missingIds);
          if (usersData) {
            usersData.forEach((u) => {
              if (u.email && !requesterEmails.includes(u.email)) {
                requesterEmails.push(u.email);
              }
            });
          }
        }
      }

      // 3. Dispatch decline email notification
      notifyRequestDeclined({
        requesterEmails,
        hostName: profile?.full_name || "The Host",
        listingTitle: group.listing_title || "Flatmate Spot",
        reason: finalReason,
        isGroup,
      }).catch((err) => console.warn("Decline email notify error:", err));

      if (viewingRequester) {
        setViewingRequester((prev) =>
          prev
            ? { ...prev, status: "declined", rejection_reason: finalReason }
            : null
        );
      }

      setDeclineModalTarget(null);
      fetchProfileAndDashboardData();
    } catch (err) {
      console.error("Decline error:", err);
      alert("Failed to decline request.");
    } finally {
      setIsSubmittingDecline(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: "", message: "" });
    if (passwordForm.newPassword !== passwordForm.confirmPassword)
      return setPasswordStatus({
        type: "error",
        message: "Passwords do not match.",
      });
    if (passwordForm.newPassword.length < 6)
      return setPasswordStatus({
        type: "error",
        message: "Password must be at least 6 characters.",
      });

    setUpdateLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: passwordForm.newPassword,
    });
    if (error) {
      setPasswordStatus({ type: "error", message: error.message });
    } else {
      setPasswordStatus({
        type: "success",
        message: "Password successfully updated.",
      });
      setPasswordForm({ newPassword: "", confirmPassword: "" });
      setTimeout(() => {
        setPasswordStatus({ type: "", message: "" });
        setExpandedSection(null);
      }, 1500);
    }
    setUpdateLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setIsGuest(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) return <UserProfileSkeleton />;

  if (isGuest) {
    return (
      <div className="w-full min-h-screen bg-mainBg flex justify-center py-10 px-4 animate-in fade-in pb-24">
        <div className="w-full max-w-xl flex flex-col gap-6">
          <div className="bg-surface rounded-3xl p-8 sm:p-12 shadow-sm relative overflow-hidden flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-mainBg rounded-2xl flex items-center justify-center mb-6 text-[#5B4EE4]">
              <User size={38} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-primaryText tracking-tight">
              Welcome to BachelorBase
            </h1>
            <p className="text-sm font-medium text-secondaryText mt-2.5 max-w-md leading-relaxed">
              Sign in to manage your flatmate profile, track inquiries, and view
              your saved places.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md mt-8">
              <Link
                to="/login"
                className="w-full flex items-center justify-center gap-2 bg-mainBg text-primaryText font-bold py-3.5 rounded-xl hover:text-[#5B4EE4] transition-all text-sm"
              >
                <LogIn size={18} /> Sign In
              </Link>
              <Link
                to="/register"
                className="w-full flex items-center justify-center gap-2 bg-[#5B4EE4] hover:bg-[#4d40d9] text-white font-bold py-3.5 rounded-xl shadow-xs transition-all text-sm"
              >
                <UserPlus size={18} /> Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const pendingRequestsCount = incomingRequests.filter(
    (r) => r.status === "pending"
  ).length;

  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col items-center py-6 sm:py-8 px-4 animate-in fade-in pb-28">
      <PhoneVerificationModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        onSuccess={() => {
          setIsPhoneModalOpen(false);
          fetchProfileAndDashboardData();
        }}
      />

      {/* Prospective Flatmate Requester Profile Modal */}
      {viewingRequester && (
        <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 border border-cardBorder max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-6 text-center flex flex-col items-center border-b border-cardBorder bg-gradient-to-b from-[#5B4EE4]/10 to-transparent relative shrink-0">
              <button
                onClick={() => setViewingRequester(null)}
                className="absolute top-4 right-4 text-secondaryText hover:text-primaryText p-1.5 rounded-full hover:bg-mainBg transition-colors"
              >
                <X size={20} />
              </button>
              <div className="w-20 h-20 rounded-full bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center font-black text-2xl mb-3 shadow-sm overflow-hidden border-2 border-[#5B4EE4]/20">
                {viewingRequester.users?.avatar_url ? (
                  <img
                    src={viewingRequester.users.avatar_url}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  viewingRequester.users?.full_name?.charAt(0) || <User size={28} />
                )}
              </div>
              <h3 className="text-xl font-black text-primaryText">
                {viewingRequester.users?.full_name}
              </h3>
              <p className="text-xs font-bold text-[#5B4EE4] uppercase tracking-widest mt-1 flex items-center gap-1">
                <Users size={13} /> Roommate Connection Request
              </p>
              {viewingRequester.roommate_code && (
                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#5B4EE4]/10 text-[#5B4EE4] text-[10px] font-black tracking-wider uppercase inline-flex items-center gap-1">
                  <Users size={11} /> Group Code: {viewingRequester.roommate_code}
                </span>
              )}
              <span className="text-[11px] text-secondaryText mt-1">
                For {viewingRequester.pg_flat_listings?.title}
              </span>
            </div>

            {/* Profile Content */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-mainBg flex flex-col gap-4">
              {viewingRequester.intro_message && (
                <div className="p-3 bg-surface border border-cardBorder rounded-xl">
                  <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest block mb-1">
                    Introduction Message
                  </span>
                  <p className="text-xs text-primaryText italic">
                    "{viewingRequester.intro_message}"
                  </p>
                </div>
              )}

              {viewingRequester.requester_profile ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                      Age
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {viewingRequester.requester_profile.age} Yrs
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                      Gender
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {viewingRequester.requester_profile.gender}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 col-span-2">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <Globe size={12} /> Hometown
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {viewingRequester.requester_profile.native_place}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <Briefcase size={12} /> Purpose
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {viewingRequester.requester_profile.purpose_of_living}
                    </span>
                  </div>
                  {viewingRequester.requester_profile.institute_or_company && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                        Institute / Company
                      </span>
                      <span
                        className="text-sm font-black text-primaryText truncate"
                        title={viewingRequester.requester_profile.institute_or_company}
                      >
                        {viewingRequester.requester_profile.institute_or_company}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                      <ChefHat size={12} /> Dietary Preference
                    </span>
                    <span className="text-sm font-black text-primaryText">
                      {viewingRequester.requester_profile.dietary_preference}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest">
                      Religion / Caste
                    </span>
                    <span className="text-sm font-black text-primaryText truncate">
                      {viewingRequester.requester_profile.religion_caste || "—"}
                    </span>
                  </div>

                  {(viewingRequester.requester_profile.instagram_url || viewingRequester.requester_profile.instagram_handle) && (
                    <div className="flex flex-col gap-1 col-span-2">
                      <span className="text-[10px] font-bold text-secondaryText uppercase tracking-widest flex items-center gap-1">
                        <InstagramIcon size={12} className="text-[#E1306C]" /> Instagram
                      </span>
                      <span className="text-sm font-bold text-[#5B4EE4]">
                        @{(viewingRequester.requester_profile.instagram_url || viewingRequester.requester_profile.instagram_handle).replace(/^@/, "")}
                      </span>
                    </div>
                  )}

                  <div className="col-span-2 flex gap-3 mt-1">
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                        viewingRequester.requester_profile.habits_smoking
                          ? "bg-red-500/10 text-red-600 border border-red-500/20"
                          : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      }`}
                    >
                      <Cigarette size={14} />{" "}
                      {viewingRequester.requester_profile.habits_smoking
                        ? "Smokes"
                        : "No Smoking"}
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                        viewingRequester.requester_profile.habits_drinking
                          ? "bg-red-500/10 text-red-600 border border-red-500/20"
                          : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      }`}
                    >
                      <Wine size={14} />{" "}
                      {viewingRequester.requester_profile.habits_drinking
                        ? "Drinks"
                        : "No Drinking"}
                    </span>
                  </div>

                  {viewingRequester.requester_profile.bio && (
                    <div className="col-span-2 mt-2 p-3 bg-surface border border-cardBorder rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-secondaryText uppercase tracking-widest mb-1.5">
                        About Me
                      </p>
                      <p className="text-xs font-medium text-primaryText leading-relaxed italic">
                        "{viewingRequester.requester_profile.bio}"
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-tertiaryText text-sm font-bold italic flex flex-col items-center">
                  <User size={32} className="mb-2 opacity-50" />
                  User hasn't completed their public roommate profile yet.
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-cardBorder flex gap-3 bg-surface shrink-0">
              {viewingRequester.status === "pending" ? (
                <>
                  <button
                    onClick={() => {
                      openDeclineModal(viewingRequester);
                    }}
                    className="flex-1 py-3 bg-mainBg border border-cardBorder text-red-500 hover:bg-red-500/10 rounded-xl font-black text-xs transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    onClick={async () => {
                      if (viewingRequester.roommate_code) {
                        await supabase
                          .from("flatmate_requests")
                          .update({ status: "accepted" })
                          .eq("listing_id", viewingRequester.listing_id)
                          .eq("roommate_code", viewingRequester.roommate_code);
                      } else {
                        await handleRequestAction(viewingRequester.id, "accepted");
                      }

                      notifyRequestAccepted({
                        requesterEmails: [viewingRequester.users?.email].filter(Boolean),
                        hostName: profile?.full_name || "The Host",
                        hostPhone: profile?.phone_number || "",
                        listingTitle: viewingRequester.pg_flat_listings?.title || "Flatmate Spot",
                        roommateCode: viewingRequester.roommate_code,
                        isGroup: Boolean(viewingRequester.roommate_code),
                      }).catch((err) => console.warn("Accept email notify error:", err));

                      setViewingRequester((prev) => prev ? { ...prev, status: "accepted" } : null);
                      fetchProfileAndDashboardData();
                    }}
                    className="flex-[2] py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black text-xs shadow-md transition-colors cursor-pointer"
                  >
                    Accept & Share Contact
                  </button>
                </>
              ) : viewingRequester.status === "accepted" ? (
                <div className="w-full flex items-center justify-between p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <PhoneCall size={14} /> {viewingRequester.users?.phone_number || "Contact Shared"}
                  </span>
                  <button
                    onClick={() => setViewingRequester(null)}
                    className="text-xs font-bold text-secondaryText hover:text-primaryText px-3 py-1 bg-surface rounded-lg border border-cardBorder cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setViewingRequester(null)}
                  className="w-full py-3 bg-mainBg border border-cardBorder text-primaryText rounded-xl font-black text-xs hover:bg-surface cursor-pointer"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- DECLINE REASON MODAL --- */}
      {declineModalTarget && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-2xl w-full max-w-md text-left flex flex-col gap-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-cardBorder">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                  <XCircle size={22} />
                </div>
                <div>
                  <h3 className="text-base font-black text-primaryText">
                    Decline Connection Request
                  </h3>
                  <p className="text-xs text-secondaryText">
                    {declineModalTarget.isGroup ||
                    declineModalTarget.group?.isGroup
                      ? "Let this group know why you couldn't accept"
                      : "Let this applicant know why you couldn't accept"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeclineModalTarget(null)}
                className="text-tertiaryText hover:text-primaryText p-1.5 rounded-xl hover:bg-mainBg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Reason Chips */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-primaryText">
                Select a Reason:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Already found flatmates / spot filled",
                  "Don't find profile compliant / lifestyle mismatch",
                  "Move-in date or budget mismatch",
                  "Dietary or house rules mismatch",
                  "Other reason",
                ].map((chip) => {
                  const isSelected = selectedReasonChip === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setSelectedReasonChip(chip);
                        if (chip !== "Other reason") {
                          setCustomDeclineReason("");
                        }
                      }}
                      className={`text-[11px] font-semibold px-3 py-1.5 rounded-xl border transition-all text-left cursor-pointer ${
                        isSelected
                          ? "bg-red-500 text-white border-red-500 shadow-sm"
                          : "bg-mainBg border-cardBorder text-secondaryText hover:border-red-500/40 hover:text-primaryText"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Reason Textarea */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-primaryText flex items-center justify-between">
                <span>Custom Note / Additional Details:</span>
                <span className="text-[10px] text-tertiaryText font-normal">
                  Optional
                </span>
              </label>
              <textarea
                rows={3}
                value={customDeclineReason}
                onChange={(e) => setCustomDeclineReason(e.target.value)}
                placeholder={
                  selectedReasonChip === "Other reason"
                    ? "Please write a brief reason so the person knows why..."
                    : "Add any specific context or note (optional)..."
                }
                className="w-full p-3 rounded-xl bg-mainBg border border-cardBorder text-xs text-primaryText placeholder:text-tertiaryText focus:outline-none focus:border-red-500/60 focus:ring-1 focus:ring-red-500/60 resize-none transition-all"
              />
              <p className="text-[10px] text-tertiaryText leading-tight">
                This reason will be included in the email notification to the
                applicant and displayed on their dashboard.
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-cardBorder">
              <button
                type="button"
                onClick={() => setDeclineModalTarget(null)}
                disabled={isSubmittingDecline}
                className="flex-1 py-2.5 rounded-xl bg-mainBg border border-cardBorder text-xs font-bold text-secondaryText hover:text-primaryText hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecline}
                disabled={isSubmittingDecline}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 active:scale-98 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
              >
                {isSubmittingDecline ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Declining...</span>
                  </>
                ) : (
                  <>
                    <XCircle size={14} />
                    <span>Confirm & Notify</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Profile Avatar File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarFileSelect}
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
      />

      {/* Floating Save Notification Toast */}
      {saveSuccessMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[500] bg-emerald-600 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      <div className="w-full max-w-2xl flex flex-col gap-4">
        {/* Navigation Back Button */}
        <div className="flex items-center justify-between w-full">
          <button
            onClick={() => {
              startRouteTransition(location.pathname + location.search);
              const target = returnToUrl || "/";
              navigate(target, { replace: true });
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-surface border border-cardBorder rounded-full text-xs font-bold text-primaryText shadow-xs hover:text-[#5B4EE4] hover:border-[#5B4EE4]/50 transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} /> Back to Home
          </button>
        </div>

        {/* =====================================================================
            1. CLEAN PROFILE HEADER CARD (BORDERLESS, SOFT & NATURAL)
        ===================================================================== */}
        <div className="bg-surface rounded-3xl p-6 sm:p-7 shadow-xs relative overflow-hidden flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            {/* User Avatar with Verification Dot & Upload Trigger */}
            <div className="relative shrink-0 group">
              <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-[#5B4EE4]/10 shadow-xs flex items-center justify-center overflow-hidden border border-cardBorder relative">
                {avatarUploading ? (
                  <div className="flex flex-col items-center justify-center gap-1 text-[#5B4EE4]">
                    <Loader2 size={24} className="animate-spin" />
                    <span className="text-[9px] font-bold">Uploading...</span>
                  </div>
                ) : profile?.avatar_url ? (
                  <img
                    src={
                      profile.avatar_url.startsWith("http")
                        ? profile.avatar_url
                        : `${import.meta.env.VITE_API_BASE_URL || "https://bachelorbase.com"}${profile.avatar_url}`
                    }
                    alt="User Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl sm:text-3xl font-black text-[#5B4EE4] uppercase">
                    {profile?.full_name?.charAt(0) || "U"}
                  </span>
                )}

                {/* Hover overlay button to upload / change photo */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarUploading}
                  className="absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:opacity-0"
                  title="Change Profile Photo"
                >
                  <Camera size={20} />
                  <span className="text-[10px] font-bold">Change</span>
                </button>
              </div>

              {/* Mobile photo trigger button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarUploading}
                className="absolute -top-1 -right-1 bg-surface border border-cardBorder text-[#5B4EE4] hover:bg-[#5B4EE4] hover:text-white p-1.5 rounded-full shadow-md transition-all sm:hidden cursor-pointer"
                title="Upload Photo"
              >
                <Camera size={13} />
              </button>

              <div
                className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-lg shadow-xs"
                title="Verified User"
              >
                <ShieldCheck size={14} />
              </div>
            </div>

            {/* User Details */}
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left min-w-0 flex-grow">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-primaryText tracking-tight truncate">
                  {profile?.full_name || "User"}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck size={12} /> Verified
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setExpandedSection("personal");
                    setTimeout(() => {
                      const el = document.getElementById("personal-profile-section");
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }, 80);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#5B4EE4]/10 text-[#5B4EE4] border border-[#5B4EE4]/25 hover:bg-[#5B4EE4] hover:text-white active:scale-95 transition-all cursor-pointer shadow-xs"
                  title="Edit Personal Profile"
                >
                  <Edit3 size={12} />
                  <span>Edit</span>
                </button>
              </div>

              {/* Informational Pills Matrix (Clean borderless capsules) */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2.5">
                <div className="bg-mainBg px-3 py-1.5 rounded-xl text-xs font-bold text-secondaryText flex items-center gap-1.5">
                  <Mail size={13} className="text-sky-500 shrink-0" />
                  <span className="truncate max-w-[190px]">
                    {profile?.email}
                  </span>
                  {profile?.is_email_verified && (
                    <CheckCircle2 size={12} className="text-emerald-500" />
                  )}
                </div>

                {profile?.phone_number ? (
                  <div className="bg-mainBg px-3 py-1.5 rounded-xl text-xs font-bold text-secondaryText flex items-center gap-1.5">
                    <Phone size={13} className="text-emerald-500 shrink-0" />
                    <span>{profile.phone_number}</span>
                    {profile.is_phone_verified ? (
                      <CheckCircle2 size={12} className="text-emerald-500" />
                    ) : (
                      <button
                        onClick={() => setIsPhoneModalOpen(true)}
                        className="text-[10px] text-amber-500 font-bold uppercase underline ml-1 hover:text-amber-600"
                      >
                        Verify
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => setIsPhoneModalOpen(true)}
                    className="bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Phone size={13} />
                    <span>Verify Phone</span>
                  </button>
                )}

                <div className="bg-mainBg px-3 py-1.5 rounded-xl text-xs font-bold text-secondaryText flex items-center gap-1.5">
                  <MapPin size={13} className="text-amber-500 shrink-0" />
                  <span>{profile?.search_city || editCity || (availableCities[0] || "Select City")}</span>
                </div>

                <div className="bg-mainBg px-3 py-1.5 rounded-xl text-xs font-bold text-tertiaryText flex items-center gap-1.5">
                  <Calendar size={13} className="shrink-0" />
                  <span>Joined {formatMonthYear(profile?.created_at)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar (Clean, Borderless, Tactile) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
            <button
              onClick={() => {
                setExpandedSection("activity");
                setActivitySubTab("favorites");
              }}
              className="bg-mainBg hover:bg-mainBg/80 p-3 rounded-2xl flex items-center gap-3 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Heart size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-black text-primaryText leading-none">
                  {savedFavoritesCount}
                </span>
                <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider mt-1 truncate">
                  Favorites
                </span>
              </div>
            </button>

            <button
              onClick={() => {
                setExpandedSection("activity");
                setActivitySubTab("contacted");
              }}
              className="bg-mainBg hover:bg-mainBg/80 p-3 rounded-2xl flex items-center gap-3 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <PhoneCall size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-black text-primaryText leading-none">
                  {contactedProperties.length}
                </span>
                <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider mt-1 truncate">
                  Inquiries
                </span>
              </div>
            </button>

            <button
              onClick={() => {
                setExpandedSection("activity");
                setActivitySubTab("reviews");
              }}
              className="bg-mainBg hover:bg-mainBg/80 p-3 rounded-2xl flex items-center gap-3 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Star size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-black text-primaryText leading-none">
                  {userReviews.length}
                </span>
                <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider mt-1 truncate">
                  Reviews
                </span>
              </div>
            </button>

            <button
              onClick={() => toggleSection("flatmate")}
              className="bg-mainBg hover:bg-mainBg/80 p-3 rounded-2xl flex items-center gap-3 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-[#5B4EE4] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Users size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-black text-primaryText leading-none">
                  {linkedFlatmateListings.length}
                </span>
                <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider mt-1 truncate">
                  Listings
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* =====================================================================
            2. GROUPED LIST OF SECTIONS (BORDERLESS & HUMAN-FRIENDLY NAMES)
        ===================================================================== */}
        <div className="flex flex-col gap-6">
          {/* --- GROUP 1: ACCOUNT --- */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold text-secondaryText uppercase tracking-wider px-2">
              Account
            </h2>

            {/* ITEM 1: Personal Profile */}
            <div
              id="personal-profile-section"
              className={`scroll-mt-24 bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "personal"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("personal")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
                    <User size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      Personal Profile
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      Name, city, and phone number
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {expandedSection === "personal" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {/* Expanded Personal Details Form */}
              {expandedSection === "personal" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in">
                  <form
                    onSubmit={handleSavePersonalProfile}
                    className="flex flex-col gap-4"
                  >
                    {/* OPTIONAL PROFILE PHOTO UPLOAD */}
                    <div className="p-4 rounded-2xl bg-mainBg border border-cardBorder flex flex-col sm:flex-row items-center gap-4">
                      <div className="relative w-16 h-16 rounded-2xl bg-[#5B4EE4]/10 border border-cardBorder overflow-hidden flex items-center justify-center shrink-0">
                        {avatarUploading ? (
                          <Loader2 size={20} className="animate-spin text-[#5B4EE4]" />
                        ) : profile?.avatar_url ? (
                          <img
                            src={
                              profile.avatar_url.startsWith("http")
                                ? profile.avatar_url
                                : `${import.meta.env.VITE_API_BASE_URL || "https://bachelorbase.com"}${profile.avatar_url}`
                            }
                            alt="Avatar Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xl font-black text-[#5B4EE4] uppercase">
                            {profile?.full_name?.charAt(0) || "U"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 min-w-0 flex-grow text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                          <span className="text-xs font-bold text-primaryText">
                            Profile Photo
                          </span>
                          <span className="text-[10px] font-semibold text-secondaryText bg-surface px-2 py-0.5 rounded-md border border-cardBorder">
                            Optional
                          </span>
                        </div>
                        <p className="text-[11px] text-secondaryText leading-relaxed">
                          Add a photo so potential roommates and property owners can recognize you. JPG, PNG, or WebP up to 5MB.
                        </p>
                        {avatarError && (
                          <p className="text-[11px] font-bold text-red-500 animate-in fade-in">
                            {avatarError}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={avatarUploading}
                          className="px-3.5 py-2 bg-[#5B4EE4] hover:bg-[#4b40ce] active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {avatarUploading ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Upload size={13} />
                          )}
                          <span>
                            {profile?.avatar_url ? "Change Photo" : "Upload Photo"}
                          </span>
                        </button>
                        {profile?.avatar_url && (
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            disabled={avatarUploading}
                            className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Remove Photo"
                          >
                            <Trash2 size={13} />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="bg-mainBg rounded-xl px-3.5 py-2.5 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50 transition-all"
                          placeholder="Your display name"
                        />
                      </div>

                      {/* CUSTOM RELIABLE DYNAMIC CITY DROPDOWN (NO NATIVE SELECT OS POPUP GLITCHES) */}
                      <div className="flex flex-col gap-1.5 relative" ref={cityDropdownRef}>
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          City
                        </label>
                        <button
                          type="button"
                          onClick={() => setCityDropdownOpen((prev) => !prev)}
                          className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-sm font-bold text-primaryText flex items-center justify-between outline-none focus:ring-2 focus:ring-[#5B4EE4]/50 transition-all text-left"
                        >
                          <span>{editCity || (citiesLoading ? "Loading cities..." : "Select city")}</span>
                          <ChevronDown
                            size={16}
                            className={`text-secondaryText transition-transform duration-200 ${
                              cityDropdownOpen ? "rotate-180 text-[#5B4EE4]" : ""
                            }`}
                          />
                        </button>

                        {cityDropdownOpen && (
                          <div className="absolute top-full left-0 right-0 mt-1.5 bg-surface rounded-2xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 p-1.5 z-50 animate-in fade-in zoom-in-95 max-h-60 overflow-y-auto">
                            {citiesLoading ? (
                              <div className="px-3.5 py-3 text-xs font-semibold text-secondaryText text-center">
                                Loading cities...
                              </div>
                            ) : availableCities.length === 0 ? (
                              <div className="px-3.5 py-3 text-xs font-semibold text-secondaryText text-center">
                                No active cities found
                              </div>
                            ) : (
                              availableCities.map((city) => (
                                <button
                                  key={city}
                                  type="button"
                                  onClick={() => {
                                    setEditCity(city);
                                    setCityDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-bold text-left flex items-center justify-between transition-colors ${
                                    editCity === city
                                      ? "bg-[#5B4EE4]/10 text-[#5B4EE4]"
                                      : "text-primaryText hover:bg-mainBg"
                                  }`}
                                >
                                  <span>{city}</span>
                                  {editCity === city && (
                                    <Check size={16} className="text-[#5B4EE4]" />
                                  )}
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          Email (Read-Only)
                        </label>
                        <input
                          type="email"
                          disabled
                          value={profile?.email || ""}
                          className="bg-mainBg/60 rounded-xl px-3.5 py-2.5 text-sm font-medium text-tertiaryText outline-none cursor-not-allowed"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          Phone Number
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            disabled
                            value={profile?.phone_number || "Not Linked"}
                            className="bg-mainBg/60 rounded-xl px-3.5 py-2.5 text-sm font-bold text-primaryText outline-none flex-grow"
                          />
                          <button
                            type="button"
                            onClick={() => setIsPhoneModalOpen(true)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shrink-0 transition-colors shadow-xs"
                          >
                            {profile?.is_phone_verified
                              ? "Change"
                              : "Verify Phone"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => toggleSection("personal")}
                        className="px-4 py-2 text-xs font-bold text-secondaryText hover:text-primaryText rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={updateLoading}
                        className="bg-[#5B4EE4] hover:bg-[#4d40d9] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition-all active:scale-95"
                      >
                        {updateLoading ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Save size={15} />
                        )}
                        Save Changes
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* ITEM 2: Flatmate Profile */}
            <div
              id="flatmate-section"
              className={`bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "flatmate"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("flatmate")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-[#5B4EE4] flex items-center justify-center shrink-0">
                    <Users size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      Flatmate Profile
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      Your preferences, habits, and roommate requests
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pendingRequestsCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-500 text-white animate-pulse">
                      {pendingRequestsCount} Pending
                    </span>
                  )}
                  {expandedSection === "flatmate" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {/* Expanded Flatmate Details */}
              {expandedSection === "flatmate" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in flex flex-col gap-5">
                  {/* ATTENTION BANNER WHEN REDIRECTED FROM A LISTING */}
                  {returnToUrl && (
                    <div className="bg-gradient-to-r from-[#5B4EE4]/15 via-purple-500/10 to-[#5B4EE4]/15 border-2 border-[#5B4EE4]/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-sm animate-in fade-in slide-in-from-top-2">
                      <div className="w-10 h-10 rounded-xl bg-[#5B4EE4] text-white flex items-center justify-center shrink-0 shadow-md">
                        <Sparkles size={20} />
                      </div>
                      <div className="flex-grow min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                          <h4 className="text-sm sm:text-base font-black text-primaryText">
                            Complete Your Profile to Connect
                          </h4>
                          <span className="text-[10px] font-black uppercase tracking-wider bg-[#5B4EE4] text-white px-2.5 py-0.5 rounded-full">
                            Required for Roommates
                          </span>
                        </div>
                        <p className="text-xs font-medium text-secondaryText leading-relaxed mb-3">
                          To ensure safety and compatibility, a completed Flatmate Profile is required before requesting roommate connections. Fill in your lifestyle preferences below and click <strong>Save & Return to Listing</strong> — you will be immediately redirected back to your listing so you can connect!
                        </p>
                        <Link
                          to={returnToUrl}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B4EE4] hover:underline bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <ArrowLeft size={13} /> Return to listing without saving
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="bg-mainBg rounded-2xl p-4 sm:p-5">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-xs font-bold text-primaryText uppercase tracking-wider flex items-center gap-2">
                        <UserCheck size={16} className="text-[#5B4EE4]" /> Your
                        Flatmate Profile
                      </h3>
                      {flatmateProfile && !isEditingFlatmate && (
                        <button
                          onClick={() => setIsEditingFlatmate(true)}
                          className="text-xs font-bold text-[#5B4EE4] bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 px-3 py-1 rounded-lg transition-colors"
                        >
                          Edit Profile
                        </button>
                      )}
                    </div>

                    {!flatmateProfile && !isEditingFlatmate ? (
                      <div className="text-center py-6">
                        <Users
                          size={36}
                          className="mx-auto text-tertiaryText mb-2"
                        />
                        <p className="text-sm font-bold text-primaryText mb-1">
                          No profile created yet
                        </p>
                        <p className="text-xs text-secondaryText mb-4 max-w-sm mx-auto">
                          Create your roommate profile so potential flatmates can
                          view your lifestyle preferences.
                        </p>
                        <button
                          onClick={() => setIsEditingFlatmate(true)}
                          className="bg-[#5B4EE4] hover:bg-[#4d40d9] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all"
                        >
                          Create Profile
                        </button>
                      </div>
                    ) : isEditingFlatmate ? (
                      <form
                        onSubmit={handleSaveFlatmateProfile}
                        className="flex flex-col gap-4 animate-in fade-in"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Age
                            </label>
                            <input
                              type="number"
                              required
                              min="16"
                              max="99"
                              value={flatmateForm.age}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  age: e.target.value,
                                })
                              }
                              className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                            />
                          </div>

                          {/* GENDER TACTILE PILLS */}
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Gender
                            </label>
                            <div className="flex gap-2">
                              {["Male", "Female", "Other"].map((g) => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() =>
                                    setFlatmateForm({
                                      ...flatmateForm,
                                      gender: g,
                                    })
                                  }
                                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                                    flatmateForm.gender === g
                                      ? "bg-[#5B4EE4] text-white shadow-xs"
                                      : "bg-surface text-secondaryText hover:text-primaryText"
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Hometown / Native Place
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Rajkot, Gujarat"
                              value={flatmateForm.native_place}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  native_place: e.target.value,
                                })
                              }
                              className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                            />
                          </div>

                          {/* PURPOSE TACTILE PILLS */}
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Living Purpose
                            </label>
                            <div className="flex gap-2">
                              {[
                                { id: "Student", label: "Student" },
                                { id: "Professional", label: "Working Pro" },
                              ].map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() =>
                                    setFlatmateForm({
                                      ...flatmateForm,
                                      purpose_of_living: p.id,
                                    })
                                  }
                                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                                    flatmateForm.purpose_of_living === p.id
                                      ? "bg-[#5B4EE4] text-white shadow-xs"
                                      : "bg-surface text-secondaryText hover:text-primaryText"
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Institute or Company Name
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Nirma University or TCS"
                              value={flatmateForm.institute_or_company}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  institute_or_company: e.target.value,
                                })
                              }
                              className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                            />
                          </div>

                          {/* DIET PILLS */}
                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Dietary Preference
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {[
                                "Vegetarian",
                                "Non-Vegetarian",
                                "Eggitarian",
                                "Jain",
                              ].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() =>
                                    setFlatmateForm({
                                      ...flatmateForm,
                                      dietary_preference: d,
                                    })
                                  }
                                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                    flatmateForm.dietary_preference === d
                                      ? "bg-[#5B4EE4] text-white shadow-xs"
                                      : "bg-surface text-secondaryText hover:text-primaryText"
                                  }`}
                                >
                                  {d}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Religion / Caste <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Hindu / Brahmin, Muslim / General"
                              value={flatmateForm.religion_caste}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  religion_caste: e.target.value,
                                })
                              }
                              className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                            />
                          </div>

                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label className="text-[10px] font-bold text-secondaryText uppercase">
                              Instagram Handle (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. shubham_23"
                              value={flatmateForm.instagram_url}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  instagram_url: e.target.value,
                                })
                              }
                              className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                            />
                          </div>
                        </div>

                        <div className="flex gap-4 p-3 bg-surface rounded-xl">
                          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer text-primaryText">
                            <input
                              type="checkbox"
                              checked={flatmateForm.habits_smoking}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  habits_smoking: e.target.checked,
                                })
                              }
                              className="accent-[#5B4EE4] w-4 h-4"
                            />{" "}
                            I Smoke
                          </label>
                          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer text-primaryText">
                            <input
                              type="checkbox"
                              checked={flatmateForm.habits_drinking}
                              onChange={(e) =>
                                setFlatmateForm({
                                  ...flatmateForm,
                                  habits_drinking: e.target.checked,
                                })
                              }
                              className="accent-[#5B4EE4] w-4 h-4"
                            />{" "}
                            I Drink
                          </label>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-secondaryText uppercase">
                            About You & Routine
                          </label>
                          <textarea
                            rows="3"
                            placeholder="Tell roommates about your sleep schedule, hobbies, preferences..."
                            value={flatmateForm.bio}
                            onChange={(e) =>
                              setFlatmateForm({
                                ...flatmateForm,
                                bio: e.target.value,
                              })
                            }
                            className="bg-surface rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50 resize-none"
                          />
                        </div>

                        <div className="flex justify-end gap-2.5 pt-2">
                          {returnToUrl ? (
                            <Link
                              to={returnToUrl}
                              className="px-4 py-2 text-xs font-bold text-secondaryText hover:text-primaryText rounded-xl transition-all flex items-center gap-1.5"
                            >
                              <ArrowLeft size={13} /> Cancel & Return
                            </Link>
                          ) : flatmateProfile ? (
                            <button
                              type="button"
                              onClick={() => {
                                setIsEditingFlatmate(false);
                                setFlatmateForm(flatmateProfile);
                              }}
                              className="px-4 py-2 text-xs font-bold text-secondaryText hover:text-primaryText rounded-xl transition-all"
                            >
                              Cancel
                            </button>
                          ) : null}
                          <button
                            type="submit"
                            disabled={updateLoading}
                            className="bg-[#5B4EE4] hover:bg-[#4d40d9] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                          >
                            {updateLoading ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                <span>Saving...</span>
                              </>
                            ) : returnToUrl ? (
                              <>
                                <Sparkles size={14} />
                                <span>Save & Return to Listing</span>
                              </>
                            ) : (
                              <span>Save Profile</span>
                            )}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3.5 gap-x-2 text-xs">
                        <div>
                          <p className="text-[10px] text-secondaryText uppercase font-bold">
                            Profile
                          </p>
                          <p className="font-bold text-primaryText capitalize mt-0.5">
                            {flatmateProfile.age} yo • {flatmateProfile.gender}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-secondaryText uppercase font-bold">
                            Hometown
                          </p>
                          <p className="font-bold text-primaryText truncate mt-0.5">
                            {flatmateProfile.native_place}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-secondaryText uppercase font-bold">
                            Occupation
                          </p>
                          <p className="font-bold text-primaryText truncate mt-0.5">
                            {flatmateProfile.purpose_of_living}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[10px] text-secondaryText uppercase font-bold">
                            Work / College
                          </p>
                          <p className="font-bold text-primaryText truncate mt-0.5">
                            {flatmateProfile.institute_or_company ||
                              "Not Specified"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-secondaryText uppercase font-bold">
                            Diet
                          </p>
                          <p className="font-bold text-primaryText truncate mt-0.5">
                            {flatmateProfile.dietary_preference}
                          </p>
                        </div>
                        {flatmateProfile.instagram_url && (
                          <div className="col-span-2">
                            <p className="text-[10px] text-secondaryText uppercase font-bold">
                              Instagram
                            </p>
                            <p className="font-bold text-[#5B4EE4] truncate mt-0.5">
                              @{flatmateProfile.instagram_url.replace("@", "")}
                            </p>
                          </div>
                        )}
                        <div className="col-span-3 pt-1 flex gap-2">
                          {flatmateProfile.habits_smoking && (
                            <span className="text-[10px] font-bold bg-red-500/10 text-red-600 px-2.5 py-0.5 rounded-md">
                              Smokes
                            </span>
                          )}
                          {flatmateProfile.habits_drinking && (
                            <span className="text-[10px] font-bold bg-amber-500/10 text-amber-600 px-2.5 py-0.5 rounded-md">
                              Drinks
                            </span>
                          )}
                          {!flatmateProfile.habits_smoking &&
                            !flatmateProfile.habits_drinking && (
                              <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-600 px-2.5 py-0.5 rounded-md">
                                Non-smoker, Non-drinker
                              </span>
                            )}
                        </div>
                        {flatmateProfile.bio && (
                          <div className="col-span-3 pt-1">
                            <p className="text-xs text-secondaryText italic pl-3 py-0.5">
                              "{flatmateProfile.bio}"
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Received Requests */}
                  {linkedFlatmateListings.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <h4 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                        Received Requests
                      </h4>
                      {incomingRequests.length > 0 ? (
                        incomingRequests.map((grp) => {
                          if (grp.isGroup) {
                            return (
                              <div
                                key={grp.groupKey}
                                className="bg-mainBg border border-[#5B4EE4]/30 p-4 rounded-2xl flex flex-col gap-3.5 shadow-xs"
                              >
                                {/* Group Header */}
                                <div className="flex items-center justify-between gap-2 pb-3 border-b border-cardBorder">
                                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#5B4EE4]/10 text-[#5B4EE4] text-[11px] font-black tracking-wide shrink-0">
                                      <Users size={13} className="shrink-0" />
                                      <span>Group Request • {grp.members.length} Applicants</span>
                                    </div>
                                    {grp.roommate_code && (
                                      <span className="font-mono text-[10px] font-bold text-secondaryText bg-surface border border-cardBorder px-2 py-0.5 rounded-md shrink-0">
                                        Code: {grp.roommate_code}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                                      grp.status === "pending"
                                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                        : grp.status === "accepted"
                                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                        : "bg-red-500/10 text-red-600 border border-red-500/20"
                                    }`}
                                  >
                                    {grp.status}
                                  </span>
                                </div>

                                {/* Listing Info */}
                                <div className="flex flex-col">
                                  <span className="text-xs font-black text-primaryText leading-snug">
                                    For {grp.listing_title}
                                  </span>
                                  <span className="text-[11px] text-secondaryText mt-0.5">
                                    These {grp.members.length} friends want to move in together as roommates.
                                  </span>
                                </div>

                                {/* Members List */}
                                <div className="flex flex-col gap-2.5">
                                  {grp.members.map((member) => (
                                    <div
                                      key={member.id}
                                      className="p-3 bg-surface border border-cardBorder rounded-xl flex flex-col gap-2.5 transition-all hover:border-[#5B4EE4]/40"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        {/* User Details */}
                                        <div
                                          onClick={() => handleOpenRequesterProfile(member)}
                                          className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
                                          title="Click to view flatmate profile"
                                        >
                                          <div className="w-9 h-9 rounded-full bg-mainBg border border-cardBorder group-hover:border-[#5B4EE4] flex items-center justify-center shrink-0 overflow-hidden text-secondaryText transition-colors shadow-2xs">
                                            {member.users?.avatar_url ? (
                                              <img
                                                src={member.users.avatar_url}
                                                className="w-full h-full object-cover"
                                                alt={member.users.full_name}
                                              />
                                            ) : (
                                              <User size={16} />
                                            )}
                                          </div>
                                          <div className="flex flex-col min-w-0">
                                            <span className="text-xs font-bold text-primaryText truncate group-hover:text-[#5B4EE4] transition-colors">
                                              {member.users?.full_name}
                                            </span>
                                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                              {member.requester_profile?.gender && (
                                                <span className="px-1.5 py-0.5 rounded bg-mainBg border border-cardBorder text-[10px] font-semibold text-secondaryText">
                                                  {member.requester_profile.gender}
                                                </span>
                                              )}
                                              {member.requester_profile?.age && (
                                                <span className="px-1.5 py-0.5 rounded bg-mainBg border border-cardBorder text-[10px] font-semibold text-secondaryText">
                                                  {member.requester_profile.age} yrs
                                                </span>
                                              )}
                                              {member.requester_profile?.institute_or_company && (
                                                <span
                                                  className="px-1.5 py-0.5 rounded bg-mainBg border border-cardBorder text-[10px] font-semibold text-secondaryText truncate max-w-[130px]"
                                                  title={member.requester_profile.institute_or_company}
                                                >
                                                  {member.requester_profile.institute_or_company}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Single Clean Profile Action Button */}
                                        <button
                                          type="button"
                                          onClick={() => handleOpenRequesterProfile(member)}
                                          className="px-2.5 py-1.5 rounded-lg bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 text-[#5B4EE4] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                        >
                                          <Eye size={12} />
                                          <span>View Profile</span>
                                        </button>
                                      </div>

                                      {/* Intro Message */}
                                      {member.intro_message && (
                                        <div className="p-2.5 rounded-xl bg-mainBg/70 border border-cardBorder/60 text-xs text-secondaryText italic leading-relaxed">
                                          "{member.intro_message}"
                                        </div>
                                      )}

                                      {/* Unlocked Contact Details */}
                                      {grp.status === "accepted" && (
                                        <div className="flex items-center gap-2 pt-1 text-xs font-bold text-emerald-600">
                                          <PhoneCall size={13} className="shrink-0" />
                                          <span>{member.users?.phone_number || "Contact Shared"}</span>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>

                                {/* Group Action Buttons */}
                                {grp.status === "pending" ? (
                                  <div className="flex items-center gap-2 pt-2 border-t border-cardBorder">
                                    <button
                                      type="button"
                                      onClick={() => handleGroupRequestAction(grp, "accepted")}
                                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black py-2.5 px-3 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                                    >
                                      <Check size={15} className="shrink-0" />
                                      <span>Accept Group & Share Contact</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openDeclineModal({ group: grp, isGroup: true })}
                                      className="px-4 py-2.5 bg-surface hover:bg-red-500/10 text-red-500 border border-cardBorder hover:border-red-500/30 text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                ) : grp.status === "accepted" ? (
                                  <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl text-xs font-bold text-center">
                                    Group Request Accepted • Contacts Unlocked
                                  </div>
                                ) : null}
                              </div>
                            );
                          }

                          // Single applicant request
                          const req = grp.members[0];
                          return (
                            <div
                              key={grp.groupKey}
                              className="bg-mainBg border border-cardBorder p-4 rounded-2xl flex flex-col gap-3 shadow-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div
                                  onClick={() => handleOpenRequesterProfile(req)}
                                  className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
                                  title="Click to view flatmate profile"
                                >
                                  <div className="w-9 h-9 rounded-full bg-surface border border-cardBorder group-hover:border-[#5B4EE4] flex items-center justify-center shrink-0 overflow-hidden text-secondaryText transition-colors shadow-2xs">
                                    {req.users?.avatar_url ? (
                                      <img
                                        src={req.users.avatar_url}
                                        className="w-full h-full object-cover"
                                        alt={req.users.full_name}
                                      />
                                    ) : (
                                      <User size={16} />
                                    )}
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-bold text-primaryText truncate group-hover:text-[#5B4EE4] transition-colors">
                                      {req.users?.full_name}
                                    </span>
                                    <span className="text-[10px] text-secondaryText truncate">
                                      For {grp.listing_title}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {grp.roommate_code && (
                                    <span className="font-mono text-[9px] font-bold text-tertiaryText bg-surface border border-cardBorder px-1.5 py-0.5 rounded">
                                      {grp.roommate_code}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                      grp.status === "pending"
                                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                        : grp.status === "accepted"
                                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                        : "bg-red-500/10 text-red-600 border border-red-500/20"
                                    }`}
                                  >
                                    {grp.status}
                                  </span>
                                </div>
                              </div>

                              {/* Info tags and Single View Profile button */}
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {req.requester_profile?.gender && (
                                    <span className="px-1.5 py-0.5 rounded bg-surface border border-cardBorder text-[10px] font-semibold text-secondaryText">
                                      {req.requester_profile.gender}
                                    </span>
                                  )}
                                  {req.requester_profile?.age && (
                                    <span className="px-1.5 py-0.5 rounded bg-surface border border-cardBorder text-[10px] font-semibold text-secondaryText">
                                      {req.requester_profile.age} yrs
                                    </span>
                                  )}
                                  {req.requester_profile?.institute_or_company && (
                                    <span
                                      className="px-1.5 py-0.5 rounded bg-surface border border-cardBorder text-[10px] font-semibold text-secondaryText truncate max-w-[140px]"
                                      title={req.requester_profile.institute_or_company}
                                    >
                                      {req.requester_profile.institute_or_company}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleOpenRequesterProfile(req)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 text-[#5B4EE4] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                >
                                  <Eye size={12} />
                                  <span>View Profile</span>
                                </button>
                              </div>

                              {req.intro_message && (
                                <div className="p-2.5 rounded-xl bg-surface border border-cardBorder/60 text-xs text-secondaryText italic leading-relaxed">
                                  "{req.intro_message}"
                                </div>
                              )}

                              {grp.status === "pending" ? (
                                <div className="flex items-center gap-2 pt-2 border-t border-cardBorder">
                                  <button
                                    type="button"
                                    onClick={() => handleGroupRequestAction(grp, "accepted")}
                                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black py-2.5 px-3 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                                  >
                                    <Check size={15} className="shrink-0" />
                                    <span>Accept & Share Contact</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openDeclineModal({ group: grp, isGroup: false })}
                                    className="px-4 py-2.5 bg-surface hover:bg-red-500/10 text-red-500 border border-cardBorder hover:border-red-500/30 text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                                  >
                                    Decline
                                  </button>
                                </div>
                              ) : grp.status === "accepted" ? (
                                <div className="flex items-center justify-center gap-2 p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl text-xs font-bold">
                                  <PhoneCall size={13} />{" "}
                                  <span>{req.users?.phone_number || "Contact Shared"}</span>
                                </div>
                              ) : null}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-tertiaryText italic text-center py-2">
                          No received requests yet.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Sent Requests */}
                  <div className="flex flex-col gap-3">
                    <h4 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                      Sent Requests
                    </h4>
                    {outgoingRequests.length > 0 ? (
                      outgoingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-mainBg p-3.5 rounded-xl flex flex-col gap-2.5"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex flex-col min-w-0 pr-2">
                              <span className="text-xs font-bold text-primaryText truncate">
                                {req.pg_flat_listings?.title}
                              </span>
                              <span className="text-[10px] text-secondaryText truncate">
                                {req.pg_flat_listings?.locality}
                              </span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                req.status === "pending"
                                  ? "bg-amber-500/10 text-amber-600"
                                  : req.status === "accepted"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : "bg-red-500/10 text-red-600"
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>

                          {/* Roommate Code & Co-applicants */}
                          {req.roommate_code && (
                            <div className="p-2.5 rounded-lg bg-surface border border-cardBorder flex flex-col gap-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-secondaryText flex items-center gap-1">
                                  <Users size={11} className="text-[#5B4EE4]" /> Group Code:
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(req.roommate_code, req.id)}
                                  className="inline-flex items-center gap-1 font-mono font-bold text-[11px] text-[#5B4EE4] bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                  title="Copy roommate code"
                                >
                                  <span>{req.roommate_code}</span>
                                  {copiedCodeId === req.id ? (
                                    <Check size={11} className="text-emerald-500" />
                                  ) : (
                                    <Copy size={11} />
                                  )}
                                </button>
                              </div>

                              {req.co_applicants && req.co_applicants.length > 0 ? (
                                <div className="text-[10px] text-secondaryText flex items-center gap-1 flex-wrap pt-0.5">
                                  <span className="font-bold">Group with:</span>
                                  {req.co_applicants.map((co) => (
                                    <span
                                      key={co.id}
                                      className="px-1.5 py-0.2 rounded bg-mainBg border border-cardBorder font-semibold text-primaryText"
                                    >
                                      {co.users?.full_name || "Friend"}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[9px] text-tertiaryText">
                                  Share this code with friends so they can link to your request!
                                </span>
                              )}
                            </div>
                          )}

                          {req.status === "accepted" ? (
                            <div className="p-2.5 bg-emerald-500/10 rounded-lg text-xs font-bold text-emerald-600 flex items-center justify-between">
                              <span>Host: {req.pg_flat_listings?.owner_name || "Lister"}</span>
                              <span>{req.pg_flat_listings?.owner_phone || req.pg_flat_listings?.owner_whatsapp || "Contact Unlocked"}</span>
                            </div>
                          ) : req.status === "declined" ? (
                            <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-xs flex flex-col gap-1">
                              <span className="font-bold text-red-500 flex items-center gap-1.5">
                                <XCircle size={13} className="shrink-0" /> Request Declined
                              </span>
                              <p className="text-[11px] text-secondaryText leading-relaxed">
                                Reason: <span className="font-semibold text-primaryText">{req.rejection_reason || "Already found flatmates / spot filled"}</span>
                              </p>
                            </div>
                          ) : (
                            <p className="text-[10px] font-bold text-amber-500">
                              Waiting for host to accept.
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-tertiaryText italic text-center py-2">
                        You haven't sent any requests.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* --- GROUP 2: ACTIVITY --- */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold text-secondaryText uppercase tracking-wider px-2">
              Activity
            </h2>

            {/* ITEM 3: My Activity */}
            <div
              className={`bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "activity"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("activity")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                    <Activity size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      My Activity
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      Your inquiries, reviews, and saved places
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {expandedSection === "activity" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {/* Expanded Activity Content */}
              {expandedSection === "activity" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in flex flex-col gap-4">
                  {/* Activity Sub-Tab Switcher */}
                  <div className="flex items-center gap-2 bg-mainBg p-1.5 rounded-xl">
                    <button
                      onClick={() => setActivitySubTab("contacted")}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                        activitySubTab === "contacted"
                          ? "bg-surface text-primaryText shadow-xs"
                          : "text-secondaryText hover:text-primaryText"
                      }`}
                    >
                      Inquiries ({contactedProperties.length})
                    </button>
                    <button
                      onClick={() => setActivitySubTab("reviews")}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                        activitySubTab === "reviews"
                          ? "bg-surface text-primaryText shadow-xs"
                          : "text-secondaryText hover:text-primaryText"
                      }`}
                    >
                      Reviews ({userReviews.length})
                    </button>
                    <button
                      onClick={() => setActivitySubTab("favorites")}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                        activitySubTab === "favorites"
                          ? "bg-surface text-primaryText shadow-xs"
                          : "text-secondaryText hover:text-primaryText"
                      }`}
                    >
                      Favorites ({savedFavoritesCount})
                    </button>
                  </div>

                  {/* Sub-Tab 1: Contacted */}
                  {activitySubTab === "contacted" && (
                    <div className="flex flex-col gap-2.5">
                      {contactedProperties.length > 0 ? (
                        contactedProperties.map((lead, idx) => (
                          <Link
                            key={idx}
                            to={`/accommodations/view/${lead.pg_flat_listings?.id}`}
                            className="flex items-center justify-between p-3.5 bg-mainBg hover:bg-mainBg/70 rounded-xl transition-all group"
                          >
                            <div className="flex flex-col min-w-0 pr-3">
                              <span className="text-xs font-bold text-primaryText truncate group-hover:text-[#5B4EE4] transition-colors">
                                {lead.pg_flat_listings?.title}
                              </span>
                              <span className="text-[10px] text-secondaryText uppercase tracking-wider mt-0.5">
                                {lead.pg_flat_listings?.listing_type?.replace(
                                  "_",
                                  " "
                                )}{" "}
                                • {lead.pg_flat_listings?.locality}
                              </span>
                            </div>
                            <span className="text-[10px] text-tertiaryText shrink-0 font-medium">
                              {formatDate(lead.created_at)}
                            </span>
                          </Link>
                        ))
                      ) : (
                        <p className="text-xs text-tertiaryText italic text-center py-4">
                          No inquiries logged yet.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Sub-Tab 2: Reviews */}
                  {activitySubTab === "reviews" && (
                    <div className="flex flex-col gap-2.5">
                      {userReviews.length > 0 ? (
                        userReviews.map((review) => (
                          <div
                            key={review.id}
                            className="p-3.5 bg-mainBg rounded-xl flex flex-col gap-1.5"
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-xs font-bold text-primaryText truncate">
                                {review.target_name}
                              </span>
                              <div className="flex items-center gap-1 bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded text-[10px] font-bold">
                                <Star size={10} className="fill-amber-500" />{" "}
                                {review.rating_overall}
                              </div>
                            </div>
                            <p className="text-xs text-secondaryText italic">
                              "{review.review_text}"
                            </p>
                            <span className="text-[9px] text-tertiaryText font-bold uppercase tracking-wider mt-1">
                              {review.type} • {formatDate(review.created_at)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-tertiaryText italic text-center py-4">
                          No reviews published yet.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Sub-Tab 3: Favorites */}
                  {activitySubTab === "favorites" && (
                    <div className="flex flex-col items-center justify-center p-6 bg-mainBg rounded-xl text-center gap-3">
                      <Heart size={30} className="text-rose-500" />
                      <div>
                        <p className="text-sm font-bold text-primaryText">
                          {savedFavoritesCount} Saved Places
                        </p>
                        <p className="text-xs text-secondaryText mt-0.5">
                          View your bookmarked PGs, Flats, and Tiffins.
                        </p>
                      </div>
                      <Link
                        to="/favorites"
                        className="bg-[#5B4EE4] hover:bg-[#4d40d9] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all"
                      >
                        View All Favorites
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ITEM 4: Favorites Shortcut */}
            <Link
              to="/favorites"
              className="bg-surface hover:shadow-sm rounded-2xl p-4 sm:p-4.5 flex items-center justify-between transition-all group shadow-xs"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Heart size={20} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                    Favorites
                  </span>
                  <span className="text-xs font-medium text-secondaryText truncate">
                    {savedFavoritesCount} saved places
                  </span>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="text-secondaryText group-hover:translate-x-1 transition-transform"
              />
            </Link>
          </div>

          {/* --- GROUP 3: PREFERENCES & SECURITY --- */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold text-secondaryText uppercase tracking-wider px-2">
              Preferences & Security
            </h2>

            {/* ITEM 5: Theme */}
            <div className="bg-surface rounded-2xl p-4 sm:p-4.5 flex items-center justify-between transition-all shadow-xs">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/15 text-amber-500 flex items-center justify-center shrink-0">
                  {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                    Theme
                  </span>
                  <span className="text-xs font-medium text-secondaryText truncate">
                    {mode} mode
                  </span>
                </div>
              </div>

              {/* Direct Clean Toggle Switch */}
              <button
                type="button"
                onClick={toggleMode}
                className="flex items-center gap-2 bg-mainBg px-3.5 py-1.5 rounded-xl text-xs font-bold text-primaryText hover:text-[#5B4EE4] transition-all cursor-pointer shadow-xs active:scale-95"
              >
                {isDarkMode ? (
                  <>
                    <Moon size={14} className="text-amber-400" />
                    <span>Dark</span>
                  </>
                ) : (
                  <>
                    <Sun size={14} className="text-amber-500" />
                    <span>Light</span>
                  </>
                )}
              </button>
            </div>

            {/* ITEM 6: Verification */}
            <div
              className={`bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "verification"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("verification")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-teal-500/10 text-teal-500 flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      Verification
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      Phone & email status
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {profile?.is_phone_verified ? (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      Verified
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-md">
                      Action Needed
                    </span>
                  )}
                  {expandedSection === "verification" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {expandedSection === "verification" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in flex flex-col gap-3">
                  <div className="p-3.5 bg-mainBg rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Mail size={16} className="text-sky-500" />
                      <span className="text-xs font-bold text-primaryText">
                        Email ({profile?.email})
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                      Verified ✓
                    </span>
                  </div>

                  <div className="p-3.5 bg-mainBg rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Phone size={16} className="text-emerald-500" />
                      <span className="text-xs font-bold text-primaryText">
                        Phone ({profile?.phone_number || "Not linked"})
                      </span>
                    </div>
                    {profile?.is_phone_verified ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                        Verified ✓
                      </span>
                    ) : (
                      <button
                        onClick={() => setIsPhoneModalOpen(true)}
                        className="text-[10px] font-bold text-white bg-amber-500 hover:bg-amber-600 px-3 py-1.5 rounded-lg shadow-xs transition-all"
                      >
                        Verify Phone
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ITEM 7: Change Password */}
            <div
              id="section-security"
              className={`bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "security"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("security")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0">
                    <KeyRound size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      Change Password
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      Update your login password
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {expandedSection === "security" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {expandedSection === "security" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in flex flex-col gap-3">
                  <form
                    onSubmit={handleUpdatePassword}
                    className="flex flex-col gap-3.5"
                  >
                    {passwordStatus.message && (
                      <div
                        className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                          passwordStatus.type === "error"
                            ? "bg-red-500/10 text-red-600"
                            : "bg-emerald-500/10 text-emerald-600"
                        }`}
                      >
                        {passwordStatus.type === "success" && (
                          <CheckCircle2 size={15} />
                        )}
                        {passwordStatus.message}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              newPassword: e.target.value,
                            })
                          }
                          className="bg-mainBg rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                          placeholder="At least 6 characters"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">
                          Confirm Password
                        </label>
                        <input
                          type="password"
                          required
                          value={passwordForm.confirmPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              confirmPassword: e.target.value,
                            })
                          }
                          className="bg-mainBg rounded-xl px-3 py-2 text-sm font-bold text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/50"
                          placeholder="Re-enter password"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => toggleSection("security")}
                        className="px-4 py-2 text-xs font-bold text-secondaryText hover:text-primaryText rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={updateLoading}
                        className="bg-[#5B4EE4] hover:bg-[#4d40d9] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2"
                      >
                        {updateLoading ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          "Save Password"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* --- GROUP 4: HELP & MORE --- */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-bold text-secondaryText uppercase tracking-wider px-2">
              Help & More
            </h2>

            {/* ITEM 8: List a Property */}
            <Link
              to="/list-property"
              className="bg-surface hover:shadow-sm rounded-2xl p-4 sm:p-4.5 flex items-center justify-between transition-all group shadow-xs"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Building2 size={20} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                    List a Property or Business
                  </span>
                  <span className="text-xs font-medium text-secondaryText truncate">
                    Post a PG, flat, tiffin, institute, event, or offer
                  </span>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="text-secondaryText group-hover:translate-x-1 transition-transform"
              />
            </Link>

            {/* ITEM 9: Help & Support */}
            <Link
              to="/contact"
              className="bg-surface hover:shadow-sm rounded-2xl p-4 sm:p-4.5 flex items-center justify-between transition-all group shadow-xs"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-pink-500/10 text-pink-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <HelpCircle size={20} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                    Help & Support
                  </span>
                  <span className="text-xs font-medium text-secondaryText truncate">
                    Contact our team or get help
                  </span>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="text-secondaryText group-hover:translate-x-1 transition-transform"
              />
            </Link>

            {/* ITEM 10: About Us */}
            <div
              className={`bg-surface rounded-2xl shadow-xs transition-all ${
                expandedSection === "about"
                  ? "ring-2 ring-[#5B4EE4]/40 shadow-md"
                  : "hover:shadow-sm"
              }`}
            >
              <div
                onClick={() => toggleSection("about")}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                    <Info size={20} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-primaryText tracking-tight">
                      About Us
                    </span>
                    <span className="text-xs font-medium text-secondaryText truncate">
                      App Version 1.0.0
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {expandedSection === "about" ? (
                    <ChevronDown size={18} className="text-secondaryText" />
                  ) : (
                    <ChevronRight size={18} className="text-secondaryText" />
                  )}
                </div>
              </div>

              {expandedSection === "about" && (
                <div className="px-5 pb-5 pt-2 animate-in fade-in flex flex-col gap-3 text-xs text-secondaryText leading-relaxed">
                  <p>
                    <strong className="text-primaryText">BachelorBase</strong>{" "}
                    helps bachelors and students find verified rooms, flats,
                    and roommates without dealing with heavy brokerage.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to="/about"
                      className="text-[#5B4EE4] font-bold hover:underline"
                    >
                      Read Our Story
                    </Link>
                    <span>•</span>
                    <Link
                      to="/contact"
                      className="text-[#5B4EE4] font-bold hover:underline"
                    >
                      Contact Team
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* =====================================================================
            3. OUTSIDE ACTIONS (CLEAN BORDERLESS ROW + LOGOUT BUTTON)
        ===================================================================== */}
        <div className="flex flex-col gap-3 pt-1">
          {/* Quick Action Buttons Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-bold text-secondaryText">
            <button
              onClick={() => {
                setExpandedSection("security");
                const el = document.getElementById("section-security");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="p-3 bg-surface hover:bg-surface/80 rounded-xl transition-all hover:text-primaryText shadow-xs"
            >
              Change Password
            </button>
            <Link
              to="/contact"
              className="p-3 bg-surface hover:bg-surface/80 rounded-xl transition-all hover:text-primaryText shadow-xs"
            >
              Help & Contact
            </Link>
            <Link
              to="/about"
              className="p-3 bg-surface hover:bg-surface/80 rounded-xl transition-all hover:text-primaryText shadow-xs"
            >
              About Us
            </Link>
            <Link
              to="/list-property"
              className="p-3 bg-surface hover:bg-surface/80 rounded-xl transition-all hover:text-primaryText shadow-xs"
            >
              List a Space
            </Link>
          </div>

          {/* Simple, Human, Clean Log Out Button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 font-bold py-3.5 rounded-2xl transition-all shadow-xs active:scale-95 text-sm"
          >
            <LogOut size={17} /> Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

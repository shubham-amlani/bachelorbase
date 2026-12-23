import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Eye,
  MessageCircle,
  PhoneCall,
  IndianRupee,
  Plus,
  Trash2,
  Check,
  X,
  Save,
  Phone,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  MapPin,
  ExternalLink,
  Info,
  Search,
  Copy,
  CalendarDays,
  AlertTriangle,
  LayoutDashboard,
  ArrowRight,
  Download,
  Filter,
  ArrowUpDown,
  Calendar,
  RotateCcw,
  Sparkles,
  Star,
} from "lucide-react";
import OwnerLayout from "../../layouts/OwnerLayout";
import { supabase } from "../../lib/supabase";
import { getLiveListingUrl } from "../../lib/domainUrls";
import { OwnerDashboardSkeleton } from "../../components/global/Skeletons";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://bachelorbase.com";

export const getMediaUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const cleanBase = API_BASE.replace(/\/$/, "");
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${cleanBase}${cleanPath}`;
};

const PRESET_SHARING_TYPES = [
  { value: "single", label: "Single Sharing Room" },
  { value: "double", label: "Double Sharing (2 Beds)" },
  { value: "triple", label: "Triple Sharing (3 Beds)" },
  { value: "four", label: "4-Sharing Room" },
  { value: "five", label: "5-Sharing Room" },
  { value: "six", label: "6-Sharing Room" },
  { value: "hall", label: "Hall / Dormitory" },
];

export default function OwnerDashboard() {
  const navigate = useNavigate();

  // Auth & Profile State
  const [currentUser, setCurrentUser] = useState(null);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Listings State
  const [listings, setListings] = useState([]);
  const [activeListingId, setActiveListingId] = useState(null);
  const [loadingListings, setLoadingListings] = useState(true);

  // Dashboard Tabs: 'overview' | 'pricing' | 'leads' | 'search' | 'details'
  const [activeTab, setActiveTab] = useState("overview");

  // Pricing Editor State
  const [pricingConfigs, setPricingConfigs] = useState([]);
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingToast, setPricingToast] = useState(null);

  // Leads & Inquiries State with Search, Multi-Day Filtering & Quick Actions
  const [leadsSearchQuery, setLeadsSearchQuery] = useState("");
  const [leadsDateFilter, setLeadsDateFilter] = useState("all"); // 'all' | 'today' | '7days' | '30days'
  const [leadsTypeFilter, setLeadsTypeFilter] = useState("all"); // 'all' | 'callback' | 'whatsapp'
  const [leadsStatusFilter, setLeadsStatusFilter] = useState("all"); // 'all' | 'pending' | 'called' | 'completed'
  const [leadsSortOrder, setLeadsSortOrder] = useState("newest"); // 'newest' | 'oldest'
  const [leadsPropertyScope, setLeadsPropertyScope] = useState("active"); // 'active' | 'all'
  const [copiedLeadId, setCopiedLeadId] = useState(null);
  const [copiedAllPhones, setCopiedAllPhones] = useState(false);
  const [callbacks, setCallbacks] = useState([]);
  const [whatsappLeads, setWhatsappLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);

  // Subscription State
  const [subscription, setSubscription] = useState(null);
  const [loadingSubscription, setLoadingSubscription] = useState(false);

  // Student Search State (Privacy Protected)
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [studentSearchResult, setStudentSearchResult] = useState(null);
  const [studentSearchNotFound, setStudentSearchNotFound] = useState(false);
  const [lastSearchedQuery, setLastSearchedQuery] = useState("");
  const [copiedUid, setCopiedUid] = useState(false);

  // 1. Authenticate user on mount
  useEffect(() => {
    let isMounted = true;

    const safetyTimeout = setTimeout(() => {
      if (isMounted) {
        setLoadingUser((loading) => {
          if (loading) {
            navigate("/login", { replace: true });
          }
          return false;
        });
      }
    }, 4000);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        clearTimeout(safetyTimeout);
        if (!session?.user) {
          navigate("/login", { replace: true });
          return;
        }
        setCurrentUser(session.user);
        fetchOwnerProfile(session.user);
      })
      .catch((err) => {
        console.error("Owner auth verification error:", err);
        if (isMounted) {
          clearTimeout(safetyTimeout);
          navigate("/login", { replace: true });
        }
      });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
    };
  }, [navigate]);

  const fetchOwnerProfile = async (user) => {
    try {
      // 1. Resolve owner's 10-digit mobile number from every available source
      const emailPhone = user.email?.includes("@owner.bachelorbase.com")
        ? user.email.split("@")[0].replace(/\D/g, "").slice(-10)
        : "";
      const metaPhone = (user.user_metadata?.phone_number || user.phone || "").replace(/\D/g, "").slice(-10);

      // Claim any PG listings matching this owner's phone number via database RPC
      try {
        await supabase.rpc("claim_pg_owner_listings");
      } catch (claimErr) {
        // Fallback or non-blocking if RPC is newly deployed
      }

      const { data, error } = await supabase
        .from("users")
        .select("id, full_name, email, phone_number, role")
        .eq("id", user.id)
        .maybeSingle();

      const userDbPhone = data?.phone_number ? data.phone_number.replace(/\D/g, "").slice(-10) : "";
      const resolvedPhone = userDbPhone || emailPhone || metaPhone;

      // If user profile is missing phone_number or role, sync it to public.users immediately
      if (resolvedPhone && (!data?.phone_number || data?.role !== "pg_owner")) {
        try {
          await supabase
            .from("users")
            .upsert({
              id: user.id,
              email: user.email || (resolvedPhone ? `${resolvedPhone}@owner.bachelorbase.com` : undefined),
              full_name: data?.full_name || user.user_metadata?.full_name || "PG Owner",
              phone_number: resolvedPhone,
              role: "pg_owner",
              is_phone_verified: true,
              is_email_verified: true,
              updated_at: new Date().toISOString(),
            });
        } catch (syncErr) {
          console.warn("Could not sync owner phone to public.users:", syncErr);
        }
      }

      setOwnerProfile({
        id: user.id,
        full_name: data?.full_name || user.user_metadata?.full_name || "PG Owner",
        email: data?.email || user.email,
        phone_number: resolvedPhone,
        role: "pg_owner",
      });

      fetchOwnerListings(user, resolvedPhone);
    } catch (e) {
      console.error("Error fetching owner profile:", e);
    } finally {
      setLoadingUser(false);
    }
  };

  // 2. Fetch all listings linked to this owner
  const fetchOwnerListings = async (user, phone) => {
    setLoadingListings(true);
    try {
      const emailPhone = user.email?.includes("@owner.bachelorbase.com")
        ? user.email.split("@")[0].replace(/\D/g, "").slice(-10)
        : "";
      const cleanPhone = (phone ? phone.replace(/\D/g, "").slice(-10) : "") || emailPhone;

      let query = supabase
        .from("pg_flat_listings")
        .select(
          `
          *,
          listing_media ( id, url, is_primary, media_category ),
          listing_amenities ( * )
        `
        )
        .eq("listing_type", "pg")
        .order("created_at", { ascending: false });

      if (cleanPhone) {
        query = query.or(
          `owner_user_id.eq.${user.id},owner_phone.ilike.%${cleanPhone}%,owner_whatsapp.ilike.%${cleanPhone}%`
        );
      } else {
        query = query.eq("owner_user_id", user.id);
      }

      const { data, error } = await query;
      if (error) throw error;

      const loadedListings = data || [];
      setListings(loadedListings);

      if (loadedListings.length > 0) {
        const initialId =
          activeListingId && loadedListings.some((l) => l.id === activeListingId)
            ? activeListingId
            : loadedListings[0].id;
        setActiveListingId(initialId);
        loadListingDetails(loadedListings.find((l) => l.id === initialId));
        fetchListingSubscription(initialId);
        fetchListingReviews(initialId);

        // Fetch leads for all loaded listings immediately
        fetchLeads(loadedListings.map((l) => l.id));

        // Auto-link any matching listings where owner_user_id is not yet set
        loadedListings.forEach((l) => {
          if (!l.owner_user_id || l.owner_user_id !== user.id) {
            supabase
              .from("pg_flat_listings")
              .update({ owner_user_id: user.id })
              .eq("id", l.id)
              .then(() => {});
          }
        });
      } else {
        setCallbacks([]);
        setWhatsappLeads([]);
      }
    } catch (err) {
      console.error("Error fetching owner listings:", err);
    } finally {
      setLoadingListings(false);
    }
  };

  const activeListing = useMemo(() => {
    return listings.find((l) => l.id === activeListingId) || listings[0] || null;
  }, [listings, activeListingId]);

  const loadListingDetails = useCallback((listing) => {
    if (!listing) return;
    const rawConfigs = Array.isArray(listing.pricing_configurations)
      ? listing.pricing_configurations
      : [];

    setPricingConfigs(
      rawConfigs.map((c) => ({
        room_type: c.room_type || "",
        price_ac: c.price_ac ? String(c.price_ac) : "",
        price_non_ac: c.price_non_ac ? String(c.price_non_ac) : "",
        deposit: c.deposit ? String(c.deposit) : "",
        is_available: c.is_available !== false,
      }))
    );
  }, []);

  // 3. Fetch Subscription Details for active listing
  const fetchListingSubscription = async (listingId) => {
    if (!listingId) return;
    setLoadingSubscription(true);
    try {
      const { data, error } = await supabase
        .from("listing_subscriptions")
        .select("*")
        .eq("listing_id", listingId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        setSubscription(data);
      } else {
        setSubscription(null);
      }
    } catch (err) {
      console.warn("Error fetching subscription:", err);
      setSubscription(null);
    } finally {
      setLoadingSubscription(false);
    }
  };

  // 3b. Fetch Property Reviews & Ratings breakdown for active listing
  const [listingReviews, setListingReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const fetchListingReviews = async (listingId) => {
    if (!listingId) return;
    setLoadingReviews(true);
    try {
      const { data, error } = await supabase
        .from("property_reviews")
        .select(
          "id, rating_overall, rating_cleanliness, rating_amenities, rating_location, rating_owner_behavior, rating_value, rating_food, review_text, created_at, status"
        )
        .eq("listing_id", listingId)
        .eq("status", "published");

      if (!error && data) {
        setListingReviews(data);
      } else {
        setListingReviews([]);
      }
    } catch (err) {
      console.warn("Error fetching reviews:", err);
      setListingReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  const reviewMetrics = useMemo(() => {
    const count = listingReviews.length;
    if (count === 0) {
      return {
        count: 0,
        overall: null,
        cleanliness: null,
        amenities: null,
        location: null,
        ownerBehavior: null,
        value: null,
        food: null,
      };
    }

    const sumOverall = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_overall) || 0),
      0
    );
    const sumClean = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_cleanliness) || 0),
      0
    );
    const sumAmen = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_amenities) || 0),
      0
    );
    const sumLoc = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_location) || 0),
      0
    );
    const sumOwner = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_owner_behavior) || 0),
      0
    );
    const sumVal = listingReviews.reduce(
      (sum, r) => sum + (Number(r.rating_value) || 0),
      0
    );

    const foodReviews = listingReviews.filter(
      (r) => r.rating_food != null && Number(r.rating_food) > 0
    );
    const sumFood = foodReviews.reduce(
      (sum, r) => sum + Number(r.rating_food),
      0
    );

    return {
      count,
      overall: (sumOverall / count).toFixed(1),
      cleanliness: (sumClean / count).toFixed(1),
      amenities: (sumAmen / count).toFixed(1),
      location: (sumLoc / count).toFixed(1),
      ownerBehavior: (sumOwner / count).toFixed(1),
      value: (sumVal / count).toFixed(1),
      food:
        foodReviews.length > 0
          ? (sumFood / foodReviews.length).toFixed(1)
          : null,
    };
  }, [listingReviews]);

  // Calculate Subscription Days Remaining and Alerts
  const subscriptionStatus = useMemo(() => {
    if (!subscription || !subscription.expiry_date) {
      return {
        hasSubscription: false,
        daysRemaining: null,
        expiryDateFormatted: null,
        isExpiringSoon: false,
        isExpired: false,
        isActive: false,
      };
    }

    const expiryDate = new Date(subscription.expiry_date);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const expDay = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());
    const diffTime = expDay.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const expiryDateFormatted = expiryDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const isExpired = daysRemaining <= 0;
    const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 7;

    return {
      hasSubscription: true,
      planName: subscription.plan_name || "Standard",
      daysRemaining,
      expiryDateFormatted,
      isExpiringSoon,
      isExpired,
      isActive: subscription.is_active !== false && !isExpired,
    };
  }, [subscription]);

  const whatsappRenewUrl = useMemo(() => {
    if (!activeListing) return "https://wa.me/919313286974";
    const text = `Hi BachelorBase, I would like to renew the subscription for my PG "${activeListing.title}" (ID: ${activeListing.id}).`;
    return `https://wa.me/919313286974?text=${encodeURIComponent(text)}`;
  }, [activeListing]);

  // When active listing changes, reload pricing, leads, subscription, reviews, and reset search
  useEffect(() => {
    if (activeListing) {
      loadListingDetails(activeListing);
      fetchLeads();
      fetchListingSubscription(activeListing.id);
      fetchListingReviews(activeListing.id);
      setStudentSearchResult(null);
      setStudentSearchNotFound(false);
      setStudentSearchQuery("");
      setLastSearchedQuery("");
    }
  }, [activeListingId, activeListing, loadListingDetails]);

  // 4. Fetch Leads & Inquiries for all owner listings
  const fetchLeads = async (explicitIds) => {
    let targetIds = [];
    if (Array.isArray(explicitIds) && explicitIds.length > 0) {
      targetIds = explicitIds.filter(Boolean);
    } else if (typeof explicitIds === "string" && explicitIds) {
      targetIds = [explicitIds];
    } else {
      const allListingIds = (listings || []).map((l) => l.id).filter(Boolean);
      targetIds = allListingIds.length > 0
        ? allListingIds
        : activeListingId
          ? [activeListingId]
          : [];
    }

    if (targetIds.length === 0) return;
    setLoadingLeads(true);
    try {
      const [cbRes, waRes] = await Promise.all([
        supabase
          .from("callback_requests")
          .select("*")
          .in("listing_id", targetIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("whatsapp_leads")
          .select("*")
          .in("listing_id", targetIds)
          .order("created_at", { ascending: false }),
      ]);

      setCallbacks(cbRes.data || []);
      setWhatsappLeads(waRes.data || []);
    } catch (err) {
      console.error("Error fetching leads:", err);
    } finally {
      setLoadingLeads(false);
    }
  };

  // 5. Update Callback Request Status
  const handleUpdateCallbackStatus = async (callbackId, newStatus) => {
    try {
      const { error } = await supabase
        .from("callback_requests")
        .update({ status: newStatus })
        .eq("id", callbackId);

      if (!error) {
        setCallbacks((prev) =>
          prev.map((cb) =>
            cb.id === callbackId ? { ...cb, status: newStatus } : cb
          )
        );
      }
    } catch (e) {
      console.error("Failed to update callback status:", e);
    }
  };

  // 6. Pricing Configuration Actions
  const handleAddPricingRow = (presetType = "") => {
    const selectedPreset = PRESET_SHARING_TYPES.find(
      (p) => p.value === presetType
    );
    const roomName = selectedPreset ? selectedPreset.label : "";
    setPricingConfigs((prev) => [
      ...prev,
      {
        room_type: roomName,
        price_ac: "",
        price_non_ac: "",
        deposit: "",
        is_available: true,
      },
    ]);
  };

  const handleRemovePricingRow = (index) => {
    setPricingConfigs((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePricingFieldChange = (index, field, value) => {
    setPricingConfigs((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSavePricing = async () => {
    if (!activeListing) return;
    setSavingPricing(true);
    setPricingToast(null);

    try {
      const cleanConfigs = pricingConfigs
        .map((c) => ({
          room_type: c.room_type ? c.room_type.trim() : "",
          price_ac: c.price_ac ? parseInt(c.price_ac, 10) : null,
          price_non_ac: c.price_non_ac ? parseInt(c.price_non_ac, 10) : null,
          deposit: c.deposit ? c.deposit.trim() : null,
          is_available: c.is_available !== false,
        }))
        .filter((c) => c.room_type || c.price_ac || c.price_non_ac);

      const allPrices = [];
      cleanConfigs.forEach((c) => {
        if (c.price_ac && c.price_ac > 0) allPrices.push(c.price_ac);
        if (c.price_non_ac && c.price_non_ac > 0) allPrices.push(c.price_non_ac);
      });

      const newMin =
        allPrices.length > 0
          ? Math.min(...allPrices)
          : activeListing.price_monthly_min || 0;
      const newMax =
        allPrices.length > 0
          ? Math.max(...allPrices)
          : activeListing.price_monthly_max || 0;

      const { error } = await supabase
        .from("pg_flat_listings")
        .update({
          pricing_configurations: cleanConfigs,
          price_monthly_min: newMin,
          price_monthly_max: newMax,
          updated_at: new Date().toISOString(),
        })
        .eq("id", activeListing.id);

      if (error) throw error;

      setListings((prev) =>
        prev.map((l) =>
          l.id === activeListing.id
            ? {
              ...l,
              pricing_configurations: cleanConfigs,
              price_monthly_min: newMin,
              price_monthly_max: newMax,
            }
            : l
        )
      );

      setPricingToast({
        type: "success",
        msg: "Room prices & availability updated successfully!",
      });
      setTimeout(() => setPricingToast(null), 4000);
    } catch (err) {
      console.error("Error saving pricing:", err);
      setPricingToast({
        type: "error",
        msg: err.message || "Failed to update prices.",
      });
    } finally {
      setSavingPricing(false);
    }
  };

  // Helper: check if a date string is within the specified filter range
  const isDateInRange = (dateStr, range) => {
    if (!dateStr || range === "all") return true;
    const leadDate = new Date(dateStr);
    if (isNaN(leadDate.getTime())) return true;
    const now = new Date();

    if (range === "today") {
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return leadDate >= todayStart;
    }
    if (range === "7days") {
      const past7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return leadDate >= past7;
    }
    if (range === "30days") {
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return leadDate >= past30;
    }
    return true;
  };

  const isToday = (dateStr) => {
    if (!dateStr) return false;
    const leadDate = new Date(dateStr);
    if (isNaN(leadDate.getTime())) return false;
    const now = new Date();
    return (
      leadDate.getDate() === now.getDate() &&
      leadDate.getMonth() === now.getMonth() &&
      leadDate.getFullYear() === now.getFullYear()
    );
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return "";
    const leadDate = new Date(dateStr);
    if (isNaN(leadDate.getTime())) return "";
    const now = new Date();
    const diffSec = Math.floor((now - leadDate) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return leadDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };

  // Helper: search matches student name, phone, user/student ID, notes, sharing, budget, etc.
  const matchesSearch = (lead, query) => {
    if (!query || !query.trim()) return true;
    const q = query.trim().toLowerCase();
    const qDigits = query.replace(/\D/g, "");

    // Student Name
    if (lead.userName && lead.userName.toLowerCase().includes(q)) return true;

    // Phone number (match partial numbers or cleaned 10-digit)
    if (lead.userPhone) {
      const phoneDigits = lead.userPhone.replace(/\D/g, "");
      if (qDigits && phoneDigits.includes(qDigits)) return true;
      if (lead.userPhone.toLowerCase().includes(q)) return true;
    }

    // Student / User ID or Short ID
    if (lead.userId) {
      const shortId = lead.userId.replace(/-/g, "").slice(0, 8).toLowerCase();
      if (lead.userId.toLowerCase().includes(q) || shortId.includes(q)) return true;
    }

    // Message notes / inquiry text
    if (lead.notes && lead.notes.toLowerCase().includes(q)) return true;

    // Preferred time (e.g. "Morning", "Evening", "6-8 PM")
    if (lead.preferredTime && lead.preferredTime.toLowerCase().includes(q)) return true;

    // Room sharing preference (e.g. "Single", "Double", "Triple", "Virtual Tour")
    if (lead.sharing && lead.sharing.toLowerCase().includes(q)) return true;

    // Budget
    if (lead.budget && lead.budget.toLowerCase().includes(q)) return true;
    if (lead.rawBudget && String(lead.rawBudget).includes(q)) return true;

    // Move in date
    if (lead.moveInDate && lead.moveInDate.toLowerCase().includes(q)) return true;

    // Gender
    if (lead.gender && lead.gender.toLowerCase().includes(q)) return true;

    // Property Title (when viewing across all properties)
    if (lead.listingTitle && lead.listingTitle.toLowerCase().includes(q)) return true;

    return false;
  };

  // Deduplicate WhatsApp leads per student user + property
  const uniqueWhatsappLeads = useMemo(() => {
    const seen = new Set();
    const unique = [];
    (whatsappLeads || []).forEach((wa) => {
      const cleanPhone = (wa.user_phone || "").replace(/\D/g, "").slice(-10);
      const key = wa.user_id
        ? `uid_${wa.user_id}_${wa.listing_id || ""}`
        : cleanPhone
          ? `phone_${cleanPhone}_${wa.listing_id || ""}`
          : `id_${wa.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(wa);
      }
    });
    return unique;
  }, [whatsappLeads]);

  // Unified leads list across all loaded listings
  const allUnifiedLeads = useMemo(() => {
    const list = [];
    const listingMap = new Map((listings || []).map((l) => [l.id, l.title]));

    callbacks.forEach((cb) => {
      list.push({
        id: cb.id,
        type: "callback",
        title: "Callback Request",
        userName: cb.user_name || "Student",
        userPhone: cb.user_phone,
        userId: cb.user_id,
        preferredTime: cb.preferred_time,
        status: cb.status || "pending",
        date: cb.created_at,
        notes: cb.notes,
        listingId: cb.listing_id,
        listingTitle: listingMap.get(cb.listing_id) || "",
      });
    });

    uniqueWhatsappLeads.forEach((wa) => {
      list.push({
        id: wa.id,
        type: "whatsapp",
        title:
          wa.sharing_preference === "Virtual Tour"
            ? "Virtual Tour Request"
            : "WhatsApp Inquiry",
        userName: wa.user_name || "Student",
        userPhone: wa.user_phone,
        userId: wa.user_id,
        budget: wa.budget_max ? `₹${wa.budget_max}/mo` : null,
        rawBudget: wa.budget_max,
        sharing: wa.sharing_preference,
        gender: wa.gender,
        duration: wa.duration_months ? `${wa.duration_months} Months` : null,
        moveInDate: wa.move_in_date,
        status: "completed",
        date: wa.created_at,
        notes: wa.prefilled_message,
        listingId: wa.listing_id,
        listingTitle: listingMap.get(wa.listing_id) || "",
      });
    });

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return list;
  }, [callbacks, uniqueWhatsappLeads, listings]);

  // Leads for the active listing (used by overview tab and sidebar badge)
  const activeListingLeads = useMemo(() => {
    if (!activeListing) return allUnifiedLeads;
    return allUnifiedLeads.filter((l) => l.listingId === activeListing.id);
  }, [allUnifiedLeads, activeListing]);

  // Alias for backward compatibility
  const unifiedLeads = activeListingLeads;

  // Base scope leads (current listing vs all listings)
  const scopedLeads = useMemo(() => {
    if (leadsPropertyScope === "all") return allUnifiedLeads;
    return activeListingLeads;
  }, [leadsPropertyScope, allUnifiedLeads, activeListingLeads]);

  // Real-time KPI Stats on scoped leads
  const leadsStats = useMemo(() => {
    const total = scopedLeads.length;
    const today = scopedLeads.filter((l) => isToday(l.date)).length;
    const past7Days = scopedLeads.filter((l) => isDateInRange(l.date, "7days")).length;
    const past30Days = scopedLeads.filter((l) => isDateInRange(l.date, "30days")).length;
    const pendingCallbacks = scopedLeads.filter((l) => l.type === "callback" && l.status === "pending").length;
    const whatsappCount = scopedLeads.filter((l) => l.type === "whatsapp").length;
    const callbacksCount = scopedLeads.filter((l) => l.type === "callback").length;

    return {
      total,
      today,
      past7Days,
      past30Days,
      pendingCallbacks,
      whatsappCount,
      callbacksCount,
    };
  }, [scopedLeads]);

  // Filtered and searched leads
  const filteredLeads = useMemo(() => {
    let list = [...scopedLeads];

    // 1. Type Filter
    if (leadsTypeFilter === "callback") {
      list = list.filter((l) => l.type === "callback");
    } else if (leadsTypeFilter === "whatsapp") {
      list = list.filter((l) => l.type === "whatsapp");
    }

    // 2. Status Filter
    if (leadsStatusFilter !== "all") {
      list = list.filter((l) => l.status === leadsStatusFilter);
    }

    // 3. Date Filter ('all' | 'today' | '7days' | '30days')
    if (leadsDateFilter !== "all") {
      list = list.filter((l) => isDateInRange(l.date, leadsDateFilter));
    }

    // 4. Search Filter
    if (leadsSearchQuery.trim()) {
      list = list.filter((l) => matchesSearch(l, leadsSearchQuery));
    }

    // 5. Sort Order
    list.sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      return leadsSortOrder === "oldest" ? timeA - timeB : timeB - timeA;
    });

    return list;
  }, [
    scopedLeads,
    leadsTypeFilter,
    leadsStatusFilter,
    leadsDateFilter,
    leadsSearchQuery,
    leadsSortOrder,
  ]);

  const hasActiveFilters = Boolean(
    leadsSearchQuery.trim() ||
    leadsDateFilter !== "all" ||
    leadsTypeFilter !== "all" ||
    leadsStatusFilter !== "all" ||
    leadsSortOrder !== "newest" ||
    (listings.length > 1 && leadsPropertyScope === "all")
  );

  const handleResetFilters = () => {
    setLeadsSearchQuery("");
    setLeadsDateFilter("all");
    setLeadsTypeFilter("all");
    setLeadsStatusFilter("all");
    setLeadsSortOrder("newest");
    setLeadsPropertyScope("active");
  };

  // Export filtered leads to CSV
  const handleExportCSV = () => {
    if (filteredLeads.length === 0) return;

    const headers = [
      "Date",
      "Time",
      "Student Name",
      "Phone Number",
      "Inquiry Type",
      "Status",
      "Property",
      "Sharing Preference",
      "Budget",
      "Move-in Date / Preferred Time",
      "Student Message / Notes",
    ];

    const rows = filteredLeads.map((l) => {
      const d = new Date(l.date);
      const dateFormatted = isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN");
      const timeFormatted = isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const cleanPhone = l.userPhone ? l.userPhone.replace(/\D/g, "").slice(-10) : "";
      const cleanNotes = (l.notes || "").replace(/[\r\n]+/g, " ").replace(/"/g, '""');
      const propTitle = l.listingTitle || activeListing?.title || "";

      return [
        `"${dateFormatted}"`,
        `"${timeFormatted}"`,
        `"${(l.userName || "Student").replace(/"/g, '""')}"`,
        `"+91 ${cleanPhone}"`,
        `"${l.title}"`,
        `"${l.status || "N/A"}"`,
        `"${propTitle.replace(/"/g, '""')}"`,
        `"${l.sharing || "N/A"}"`,
        `"${l.budget || "N/A"}"`,
        `"${l.moveInDate || l.preferredTime || "N/A"}"`,
        `"${cleanNotes}"`,
      ].join(",");
    });

    // \uFEFF BOM for clean Excel UTF-8 support (Indian Rupee symbols, etc.)
    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.setAttribute("download", `bachelorbase_inquiries_${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy all filtered contact phone numbers to clipboard
  const handleCopyAllPhones = () => {
    const phones = filteredLeads
      .map((l) => (l.userPhone ? l.userPhone.replace(/\D/g, "").slice(-10) : ""))
      .filter(Boolean);

    if (phones.length === 0) return;
    const uniquePhones = Array.from(new Set(phones));
    const text = uniquePhones.join(", ");

    navigator.clipboard.writeText(text).then(() => {
      setCopiedAllPhones(true);
      setTimeout(() => setCopiedAllPhones(false), 3000);
    });
  };

  // Copy single lead phone number
  const handleCopySinglePhone = (leadId, phone) => {
    const cleanPhone = (phone || "").replace(/\D/g, "").slice(-10);
    if (!cleanPhone) return;
    navigator.clipboard.writeText(cleanPhone).then(() => {
      setCopiedLeadId(leadId);
      setTimeout(() => setCopiedLeadId(null), 2500);
    });
  };

  // 7. Student Search (Privacy Protected - Scoped across owner's PG listings)
  const handleSearchStudent = async (e) => {
    if (e) e.preventDefault();
    const query = studentSearchQuery.trim();
    if (!query) return;

    setSearchingStudent(true);
    setStudentSearchNotFound(false);
    setStudentSearchResult(null);
    setLastSearchedQuery(query);

    const cleanUpper = query.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const cleanDigits = query.replace(/\D/g, "").slice(-10);
    const qLower = query.toLowerCase();

    const allOwnerListingIds = (listings || []).map((l) => l.id).filter(Boolean);
    const targetListingIds = allOwnerListingIds.length > 0
      ? allOwnerListingIds
      : activeListing?.id
        ? [activeListing.id]
        : [];
    const listingMap = new Map((listings || []).map((l) => [l.id, l.title]));

    let found = null;

    // 1. Search in-memory WhatsApp leads
    for (const wa of (whatsappLeads || [])) {
      const shortId = wa.user_id ? wa.user_id.replace(/-/g, "").slice(0, 8).toUpperCase() : "";
      const waPhone = (wa.user_phone || "").replace(/\D/g, "").slice(-10);
      const waName = (wa.user_name || "").toLowerCase();

      const matchesShort = shortId && cleanUpper.length >= 4 && shortId.startsWith(cleanUpper);
      const matchesFull = wa.user_id && wa.user_id.toLowerCase() === qLower;
      const matchesPhone = cleanDigits.length >= 10 && waPhone.includes(cleanDigits);
      const matchesMsg = wa.prefilled_message && cleanUpper.length >= 4 && wa.prefilled_message.toUpperCase().includes(cleanUpper);
      const matchesName = query.length >= 3 && waName.includes(qLower);

      if (matchesShort || matchesFull || matchesPhone || matchesMsg || matchesName) {
        found = {
          type: "whatsapp",
          title: wa.sharing_preference === "Virtual Tour" ? "Virtual Tour Request" : "WhatsApp Inquiry",
          userName: wa.user_name || "Student",
          userPhone: wa.user_phone,
          userId: wa.user_id,
          shortId: shortId || "N/A",
          date: wa.created_at,
          moveInDate: wa.move_in_date,
          budget: wa.budget_max ? `₹${wa.budget_max}/mo` : null,
          sharing: wa.sharing_preference,
          gender: wa.gender,
          duration: wa.duration_months ? `${wa.duration_months} Months` : null,
          listingId: wa.listing_id,
          listingTitle: listingMap.get(wa.listing_id) || activeListing?.title || "",
        };
        break;
      }
    }

    // 2. Search in-memory Callback Requests
    if (!found) {
      for (const cb of (callbacks || [])) {
        const shortId = cb.user_id ? cb.user_id.replace(/-/g, "").slice(0, 8).toUpperCase() : "";
        const cbPhone = (cb.user_phone || "").replace(/\D/g, "").slice(-10);
        const cbName = (cb.user_name || "").toLowerCase();

        const matchesShort = shortId && cleanUpper.length >= 4 && shortId.startsWith(cleanUpper);
        const matchesFull = cb.user_id && cb.user_id.toLowerCase() === qLower;
        const matchesPhone = cleanDigits.length >= 10 && cbPhone.includes(cleanDigits);
        const matchesName = query.length >= 3 && cbName.includes(qLower);

        if (matchesShort || matchesFull || matchesPhone || matchesName) {
          found = {
            type: "callback",
            title: "Callback Request",
            userName: cb.user_name || "Student",
            userPhone: cb.user_phone,
            userId: cb.user_id,
            shortId: shortId || "N/A",
            date: cb.created_at,
            preferredTime: cb.preferred_time,
            notes: cb.notes,
            status: cb.status,
            listingId: cb.listing_id,
            listingTitle: listingMap.get(cb.listing_id) || activeListing?.title || "",
          };
          break;
        }
      }
    }

    // 3. Fallback: Search directly in database for whatsapp_leads and callback_requests
    if (!found && targetListingIds.length > 0) {
      try {
        // Fallback A: whatsapp_leads
        let waQuery = supabase
          .from("whatsapp_leads")
          .select("*")
          .in("listing_id", targetListingIds);

        if (cleanDigits.length >= 10) {
          waQuery = waQuery.ilike("user_phone", `%${cleanDigits}%`);
        } else if (cleanUpper.length >= 4) {
          waQuery = waQuery.or(`prefilled_message.ilike.%${cleanUpper}%,user_id.ilike.%${cleanUpper}%`);
        } else if (query.length >= 3) {
          waQuery = waQuery.ilike("user_name", `%${query}%`);
        }

        const { data: dbLeads } = await waQuery.limit(1);
        if (dbLeads && dbLeads.length > 0) {
          const wa = dbLeads[0];
          const shortId = wa.user_id ? wa.user_id.replace(/-/g, "").slice(0, 8).toUpperCase() : "";
          found = {
            type: "whatsapp",
            title: wa.sharing_preference === "Virtual Tour" ? "Virtual Tour Request" : "WhatsApp Inquiry",
            userName: wa.user_name || "Student",
            userPhone: wa.user_phone,
            userId: wa.user_id,
            shortId: shortId || "N/A",
            date: wa.created_at,
            moveInDate: wa.move_in_date,
            budget: wa.budget_max ? `₹${wa.budget_max}/mo` : null,
            sharing: wa.sharing_preference,
            gender: wa.gender,
            duration: wa.duration_months ? `${wa.duration_months} Months` : null,
            listingId: wa.listing_id,
            listingTitle: listingMap.get(wa.listing_id) || activeListing?.title || "",
          };
        }

        // Fallback B: callback_requests (if not found in whatsapp_leads)
        if (!found) {
          let cbQuery = supabase
            .from("callback_requests")
            .select("*")
            .in("listing_id", targetListingIds);

          if (cleanDigits.length >= 10) {
            cbQuery = cbQuery.ilike("user_phone", `%${cleanDigits}%`);
          } else if (cleanUpper.length >= 4) {
            cbQuery = cbQuery.ilike("user_id", `%${cleanUpper}%`);
          } else if (query.length >= 3) {
            cbQuery = cbQuery.ilike("user_name", `%${query}%`);
          }

          const { data: dbCbLeads } = await cbQuery.limit(1);
          if (dbCbLeads && dbCbLeads.length > 0) {
            const cb = dbCbLeads[0];
            const shortId = cb.user_id ? cb.user_id.replace(/-/g, "").slice(0, 8).toUpperCase() : "";
            found = {
              type: "callback",
              title: "Callback Request",
              userName: cb.user_name || "Student",
              userPhone: cb.user_phone,
              userId: cb.user_id,
              shortId: shortId || "N/A",
              date: cb.created_at,
              preferredTime: cb.preferred_time,
              notes: cb.notes,
              status: cb.status,
              listingId: cb.listing_id,
              listingTitle: listingMap.get(cb.listing_id) || activeListing?.title || "",
            };
          }
        }
      } catch (dbErr) {
        console.warn("DB search fallback error:", dbErr);
      }
    }

    if (found) {
      setStudentSearchResult(found);
      setStudentSearchNotFound(false);
    } else {
      setStudentSearchResult(null);
      setStudentSearchNotFound(true);
    }
    setSearchingStudent(false);
  };

  const handleCopyUid = (uid) => {
    if (!uid) return;
    navigator.clipboard.writeText(uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  // 5 Tabs in Sidebar & Mobile Drawer: Overview, Room Pricing, Inquiries, Search, Property Info
  const sidebarTabs = useMemo(() => [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "pricing",
      label: "Room Pricing",
      icon: IndianRupee,
    },
    {
      id: "leads",
      label: "Inquiries & Leads",
      icon: PhoneCall,
      badge: unifiedLeads.length,
    },
    {
      id: "search",
      label: "Student Search",
      icon: Search,
    },
    {
      id: "details",
      label: "Property Info",
      icon: Building2,
    },
  ], [unifiedLeads.length]);

  if (loadingUser || loadingListings) {
    return <OwnerDashboardSkeleton />;
  }

  if (listings.length === 0) {
    return (
      <OwnerLayout ownerProfile={ownerProfile}>
        <div className="max-w-xl mx-auto py-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#5B4EE4]/10 text-[#5B4EE4] flex items-center justify-center mx-auto shadow-xs">
            <Building2 size={28} />
          </div>
          <h2 className="text-xl font-bold text-primaryText">
            No Properties Assigned
          </h2>
          <p className="text-sm text-secondaryText leading-relaxed">
            No active PG listing was found linked to mobile number{" "}
            <strong>+91 {ownerProfile?.phone_number || "your account"}</strong>.
          </p>
          <div className="p-4 rounded-2xl bg-surface shadow-xs text-sm text-secondaryText inline-block text-left">
            <span className="font-semibold text-primaryText block mb-1">
              Need to link your PG?
            </span>
            Please message BachelorBase support on WhatsApp with your property details and registered mobile number.
          </div>
          <div className="pt-2">
            <a
              href="https://wa.me/919313286974?text=Hi%20BachelorBase,%20please%20link%20my%20PG%20listing%20to%20my%20owner%20portal."
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#5B4EE4] text-white text-sm font-bold shadow-md hover:bg-[#4d40d4] transition-colors"
            >
              <Send size={15} /> Message Admin on WhatsApp
            </a>
          </div>
        </div>
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout
      ownerProfile={ownerProfile}
      listings={listings}
      activeListingId={activeListingId}
      onSelectListing={(newId) => setActiveListingId(newId)}
      sidebarTabs={sidebarTabs}
      activeTab={activeTab}
      onSelectTab={(tabId) => setActiveTab(tabId)}
    >
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* TOAST NOTIFICATION */}
        {pricingToast && (
          <div
            className={`fixed bottom-6 right-6 z-50 p-4 px-5 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-semibold animate-in slide-in-from-bottom-4 duration-200 ${pricingToast.type === "success"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-200"
              : "bg-red-50 text-red-800 dark:bg-red-950/95 dark:text-red-200"
              }`}
          >
            {pricingToast.type === "success" ? (
              <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle size={17} className="text-red-600 shrink-0" />
            )}
            <span>{pricingToast.msg}</span>
          </div>
        )}

        {/* URGENT EXPIRING SOON OR EXPIRED BANNER (Shown as slim 1-line top banner on sub-tabs if urgent) */}
        {(subscriptionStatus.isExpiringSoon || subscriptionStatus.isExpired) && activeTab !== "overview" && (
          <div className="p-3 px-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2 truncate">
              <AlertTriangle size={15} className="text-red-600 shrink-0" />
              <span className="truncate">
                {subscriptionStatus.isExpired
                  ? "Subscription expired."
                  : `Subscription expires in ${subscriptionStatus.daysRemaining} days.`}
              </span>
            </div>
            <a
              href={whatsappRenewUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#5B4EE4] hover:underline font-bold text-xs shrink-0"
            >
              Renew on WhatsApp →
            </a>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: OVERVIEW (Hero Card, Stat Cards & Executive Summary) */}
        {/* ========================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* HERO / PROPERTY IDENTITY BANNER */}
            <div className="bg-surface rounded-3xl p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold ${activeListing.status === "active"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${activeListing.status === "active" ? "bg-emerald-500" : "bg-zinc-400"
                          }`}
                      />
                      <span className="capitalize">{activeListing.status}</span>
                    </span>

                    {activeListing.badges?.map((badge, idx) => {
                      const badgeText = badge.toLowerCase().includes("badge") ? badge : `${badge} badge`;
                      return (
                        <span
                          key={idx}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          {badgeText}
                        </span>
                      );
                    })}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-primaryText tracking-tight">
                    {activeListing.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-secondaryText font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin size={15} className="text-[#5B4EE4]" />
                      {activeListing.locality}, {activeListing.city}
                    </span>
                    <span>•</span>
                    <span>
                      Rent: ₹{activeListing.price_monthly_min?.toLocaleString("en-IN")}
                      {activeListing.price_monthly_max &&
                        activeListing.price_monthly_max > activeListing.price_monthly_min
                        ? ` - ₹${activeListing.price_monthly_max?.toLocaleString("en-IN")}`
                        : ""}
                      /mo
                    </span>
                    <span>•</span>
                    <span className="capitalize">
                      {activeListing.gender_preference?.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 md:pt-0">
                  <a
                    href={getLiveListingUrl(activeListing.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-primaryText bg-mainBg hover:bg-cardBorder/30 transition-colors shadow-xs"
                  >
                    <span>View Live Listing</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>

            {/* EXPIRING SOON OR EXPIRED WARNING BANNER (On Overview) */}
            {(subscriptionStatus.isExpiringSoon || subscriptionStatus.isExpired) && (
              <div className="p-5 sm:p-6 rounded-3xl bg-red-50/90 dark:bg-red-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm shadow-xs">
                <div className="flex items-start sm:items-center gap-3">
                  <AlertTriangle size={20} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5 sm:mt-0" />
                  <div>
                    <span className="font-bold text-red-900 dark:text-red-200 block text-sm sm:text-base">
                      {subscriptionStatus.isExpired
                        ? "Listing subscription expired"
                        : `Listing subscription expires in ${subscriptionStatus.daysRemaining} ${subscriptionStatus.daysRemaining === 1 ? "day" : "days"}`}
                    </span>
                    <span className="text-red-700 dark:text-red-300">
                      {subscriptionStatus.isExpired
                        ? `Your subscription ended on ${subscriptionStatus.expiryDateFormatted}. Renew to keep receiving student inquiries.`
                        : `Renewal is due by ${subscriptionStatus.expiryDateFormatted}. Contact admin to keep your listing visible.`}
                    </span>
                  </div>
                </div>
                <a
                  href={whatsappRenewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold shrink-0 transition-colors text-xs shadow-sm"
                >
                  <Send size={14} />
                  <span>Renew on WhatsApp</span>
                </a>
              </div>
            )}

            {/* 4 PERFORMANCE & SUBSCRIPTION STAT CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Total Views */}
              <div className="bg-surface p-4 sm:p-5 rounded-2xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">
                    Total Views
                  </span>
                  <Eye size={16} className="text-[#5B4EE4]" />
                </div>
                <div className="text-2xl font-black text-primaryText">
                  {activeListing.views_count || 0}
                </div>
                <p className="text-xs text-secondaryText">
                  Student visits
                </p>
              </div>

              {/* WhatsApp Inquiries */}
              <div className="bg-surface p-4 sm:p-5 rounded-2xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">
                    WhatsApp Leads
                  </span>
                  <MessageCircle size={16} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-primaryText">
                  {uniqueWhatsappLeads.length}
                </div>
                <p className="text-xs text-secondaryText">
                  Direct inquiries
                </p>
              </div>

              {/* Callbacks */}
              <div className="bg-surface p-4 sm:p-5 rounded-2xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">
                    Callbacks
                  </span>
                  <PhoneCall size={16} className="text-blue-500" />
                </div>
                <div className="text-2xl font-black text-primaryText">
                  {callbacks.length}
                </div>
                <p className="text-xs text-secondaryText">
                  Call requests
                </p>
              </div>

              {/* Subscription */}
              <div
                className={`p-4 sm:p-5 rounded-2xl shadow-xs space-y-1.5 ${subscriptionStatus.isExpiringSoon || subscriptionStatus.isExpired
                  ? "bg-red-50/70 dark:bg-red-950/30"
                  : "bg-surface"
                  }`}
              >
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">
                    Subscription
                  </span>
                  <CalendarDays
                    size={16}
                    className={
                      subscriptionStatus.isExpiringSoon || subscriptionStatus.isExpired
                        ? "text-red-500"
                        : "text-[#5B4EE4]"
                    }
                  />
                </div>
                <div
                  className={`text-2xl font-black ${subscriptionStatus.isExpired
                    ? "text-red-600 dark:text-red-400"
                    : subscriptionStatus.isExpiringSoon
                      ? "text-red-600 dark:text-red-400"
                      : "text-primaryText"
                    }`}
                >
                  {subscriptionStatus.hasSubscription
                    ? subscriptionStatus.isExpired
                      ? "Expired"
                      : `${subscriptionStatus.daysRemaining}d left`
                    : "Active"}
                </div>
                <p className="text-xs text-secondaryText truncate">
                  {subscriptionStatus.hasSubscription
                    ? subscriptionStatus.expiryDateFormatted
                      ? `Exp: ${subscriptionStatus.expiryDateFormatted}`
                      : "Active plan"
                    : "Standard listing"}
                </p>
              </div>
            </div>

            {/* RATINGS & REVIEWS SUMMARY CARD */}
            <div className="bg-surface rounded-2xl p-5 sm:p-6 shadow-xs border border-cardBorder space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-cardBorder">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                    <Star size={18} className="fill-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-primaryText">
                      Ratings & Reviews Summary
                    </h3>
                    <p className="text-xs text-secondaryText">
                      Current student feedback breakdown for {activeListing.title}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/50">
                    <Star size={13} className="fill-amber-500 text-amber-500" />
                    <span>
                      {reviewMetrics.overall ? `${reviewMetrics.overall} ★ Overall` : "No ratings yet"}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-secondaryText">
                    ({reviewMetrics.count} {reviewMetrics.count === 1 ? "review" : "reviews"})
                  </span>
                </div>
              </div>

              {reviewMetrics.count === 0 ? (
                <div className="py-6 text-center text-xs text-secondaryText">
                  No verified student reviews published for this PG yet. When tenants leave feedback, parameter ratings will appear here.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {/* Cleanliness */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Cleanliness</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.cleanliness || "N/A"} <span className="text-xs font-normal text-amber-500">★</span>
                    </span>
                  </div>

                  {/* Amenities */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Amenities</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.amenities || "N/A"} <span className="text-xs font-normal text-amber-500">★</span>
                    </span>
                  </div>

                  {/* Location */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Location</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.location || "N/A"} <span className="text-xs font-normal text-amber-500">★</span>
                    </span>
                  </div>

                  {/* Owner Behavior */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Owner Behavior</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.ownerBehavior || "N/A"} <span className="text-xs font-normal text-amber-500">★</span>
                    </span>
                  </div>

                  {/* Value for Money */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Value</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.value || "N/A"} <span className="text-xs font-normal text-amber-500">★</span>
                    </span>
                  </div>

                  {/* Food & Mess (if available) */}
                  <div className="p-3 bg-mainBg/60 rounded-xl border border-cardBorder flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-secondaryText uppercase tracking-wider">Food / Mess</span>
                    <span className="text-sm font-black text-primaryText flex items-center gap-1">
                      {reviewMetrics.food ? (
                        <>
                          {reviewMetrics.food} <span className="text-xs font-normal text-amber-500">★</span>
                        </>
                      ) : (
                        <span className="text-xs text-secondaryText">N/A</span>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* QUICK ACTIONS & RECENT ACTIVITY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quick Actions Card */}
              <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-tertiaryText">
                    Quick Actions
                  </span>
                  <h3 className="text-base font-bold text-primaryText">
                    Manage Room Rates & Search Inquiries
                  </h3>
                  <p className="text-xs text-secondaryText leading-relaxed">
                    Update room availability and AC/Non-AC rents, or verify WhatsApp inquiries using student IDs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("pricing")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B4EE4] text-white text-xs font-bold shadow-xs hover:bg-[#4d40d4] transition-colors"
                  >
                    <IndianRupee size={14} />
                    <span>Manage Pricing</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("search")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-mainBg hover:bg-cardBorder/30 text-primaryText text-xs font-bold transition-colors"
                  >
                    <Search size={14} />
                    <span>Student Search</span>
                  </button>
                </div>
              </div>

              {/* Recent Inquiries Preview Card */}
              <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-tertiaryText">
                      Recent Inquiries
                    </span>
                    <span className="text-xs text-secondaryText font-medium">
                      {unifiedLeads.length} total
                    </span>
                  </div>

                  {unifiedLeads.length === 0 ? (
                    <p className="text-xs text-secondaryText py-2">
                      No student inquiries received yet. When students contact via WhatsApp or callback, they appear here.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {unifiedLeads.slice(0, 2).map((l) => (
                        <div
                          key={l.id}
                          className="bg-mainBg p-2.5 rounded-xl flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="truncate">
                            <span className="font-bold text-primaryText block truncate">
                              {l.userName}
                            </span>
                            <span className="text-secondaryText text-[11px]">
                              {l.title} • {new Date(l.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-tertiaryText shrink-0">
                            +91 {l.userPhone ? l.userPhone.replace(/\D/g, "").slice(-10) : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("leads")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B4EE4] hover:underline pt-1 self-start"
                >
                  <span>View All Inquiries & Leads</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: ROOM PRICING (Dedicated View - Zero Scrolling Needed) */}
        {/* ========================================================= */}
        {activeTab === "pricing" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Clean, compact header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-secondaryText block truncate">
                  {activeListing.title}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-primaryText">
                  Room Types & Pricing ({pricingConfigs.length})
                </h2>
                <p className="text-xs text-secondaryText mt-0.5">
                  Update AC/Non-AC rents, security deposit, and room availability.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] font-bold text-tertiaryText uppercase">
                    Add:
                  </span>
                  {PRESET_SHARING_TYPES.slice(0, 3).map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handleAddPricingRow(preset.value)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-surface hover:bg-cardBorder/30 text-secondaryText hover:text-primaryText transition-colors shadow-xs shrink-0"
                    >
                      + {preset.label.split(" ")[0]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleAddPricingRow("")}
                  className="inline-flex items-center gap-1.5 bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 text-[#5B4EE4] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors shadow-xs"
                >
                  <Plus size={15} /> Custom Room
                </button>
              </div>
            </div>

            {pricingConfigs.length === 0 ? (
              <div className="p-8 text-center bg-surface rounded-3xl space-y-3 shadow-xs">
                <p className="text-sm font-bold text-secondaryText">
                  No room types configured yet.
                </p>
                <p className="text-xs text-tertiaryText max-w-md mx-auto">
                  Adding room configurations lets students see exact AC and Non-AC pricing options.
                </p>
                <button
                  type="button"
                  onClick={() => handleAddPricingRow("double")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#5B4EE4] text-white text-xs font-bold shadow-md hover:bg-[#4d40d4] transition-colors"
                >
                  <Plus size={15} /> Add First Room Type
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pricingConfigs.map((config, idx) => (
                  <div
                    key={idx}
                    className="bg-surface rounded-2xl p-5 shadow-xs space-y-3.5 relative"
                  >
                    <button
                      type="button"
                      onClick={() => handleRemovePricingRow(idx)}
                      className="absolute top-4 right-4 p-1.5 rounded-xl text-tertiaryText hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      title="Remove room type"
                    >
                      <Trash2 size={16} />
                    </button>

                    <div className="pr-8">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-tertiaryText block mb-1">
                        Room Sharing / Type
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Double Sharing / Single Room"
                        value={config.room_type}
                        onChange={(e) =>
                          handlePricingFieldChange(idx, "room_type", e.target.value)
                        }
                        className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-sm font-semibold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-secondaryText block mb-1">
                          AC Rent (₹ / Mo)
                        </label>
                        <div className="flex items-center bg-mainBg rounded-xl px-3.5 py-2 focus-within:ring-2 focus-within:ring-[#5B4EE4]/30">
                          <span className="text-xs font-bold text-tertiaryText mr-1">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="0"
                            placeholder="e.g. 8500"
                            value={config.price_ac}
                            onChange={(e) =>
                              handlePricingFieldChange(idx, "price_ac", e.target.value)
                            }
                            className="w-full bg-transparent border-none outline-none text-sm font-bold text-primaryText"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-secondaryText block mb-1">
                          Non-AC Rent (₹ / Mo)
                        </label>
                        <div className="flex items-center bg-mainBg rounded-xl px-3.5 py-2 focus-within:ring-2 focus-within:ring-[#5B4EE4]/30">
                          <span className="text-xs font-bold text-tertiaryText mr-1">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="0"
                            placeholder="e.g. 7000"
                            value={config.price_non_ac}
                            onChange={(e) =>
                              handlePricingFieldChange(
                                idx,
                                "price_non_ac",
                                e.target.value
                              )
                            }
                            className="w-full bg-transparent border-none outline-none text-sm font-bold text-primaryText"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-tertiaryText block mb-1">
                          Security Deposit (₹)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 1 Month Rent"
                          value={config.deposit}
                          onChange={(e) =>
                            handlePricingFieldChange(idx, "deposit", e.target.value)
                          }
                          className="w-full bg-mainBg rounded-xl px-3 py-2 text-xs sm:text-sm text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-tertiaryText block mb-1">
                          Availability
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            handlePricingFieldChange(
                              idx,
                              "is_available",
                              !config.is_available
                            )
                          }
                          className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${config.is_available
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                            }`}
                        >
                          {config.is_available ? (
                            <>
                              <Check size={14} /> Available
                            </>
                          ) : (
                            <>
                              <X size={14} /> Fully Occupied
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={handleSavePricing}
                disabled={savingPricing}
                className="inline-flex items-center gap-2 bg-[#5B4EE4] hover:bg-[#4d40d4] text-white px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-md transition-all disabled:opacity-60"
              >
                {savingPricing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                <span>Save Pricing Changes</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: INQUIRIES & LEADS (Full CRM, Search & Filters)     */}
        {/* ========================================================= */}
        {activeTab === "leads" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header with Title & Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-secondaryText block truncate">
                  {leadsPropertyScope === "all"
                    ? `All Properties (${listings.length})`
                    : activeListing.title}
                </span>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-primaryText">
                    Inquiries & Leads
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B4EE4]/10 text-[#5B4EE4]">
                    {filteredLeads.length}
                    {filteredLeads.length !== scopedLeads.length && ` of ${scopedLeads.length}`}
                  </span>
                </div>
                <p className="text-xs text-secondaryText mt-0.5">
                  Manage student inquiries, filter by timeframe, search by name or contact, and export records.
                </p>
              </div>

              {/* Action Buttons: Export CSV & Copy All Phone Numbers */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAllPhones}
                  disabled={filteredLeads.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface hover:bg-cardBorder/30 text-secondaryText hover:text-primaryText text-xs font-bold transition-colors shadow-xs disabled:opacity-50"
                  title="Copy all filtered phone numbers to clipboard"
                >
                  {copiedAllPhones ? (
                    <>
                      <Check size={14} className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Numbers Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy Numbers</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={filteredLeads.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B4EE4] hover:bg-[#4d40d4] text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50"
                  title="Export filtered leads to Excel / CSV"
                >
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* 4 KPI Summary Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Total Inquiries */}
              <div className="bg-surface p-3.5 sm:p-4 rounded-2xl shadow-xs space-y-1">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">Total Inquiries</span>
                  <PhoneCall size={15} className="text-[#5B4EE4]" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-primaryText">
                  {leadsStats.total}
                </div>
                <p className="text-[11px] text-secondaryText truncate">
                  {leadsStats.callbacksCount} callbacks • {leadsStats.whatsappCount} chats
                </p>
              </div>

              {/* Today's Inquiries */}
              <div className="bg-surface p-3.5 sm:p-4 rounded-2xl shadow-xs space-y-1 border border-emerald-500/20">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Today
                  </span>
                  <Sparkles size={15} className="text-emerald-500" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {leadsStats.today}
                </div>
                <p className="text-[11px] text-secondaryText truncate">
                  Received in last 24h
                </p>
              </div>

              {/* Last 7 Days */}
              <div className="bg-surface p-3.5 sm:p-4 rounded-2xl shadow-xs space-y-1">
                <div className="flex items-center justify-between text-secondaryText">
                  <span className="text-xs font-semibold text-tertiaryText">Last 7 Days</span>
                  <Calendar size={15} className="text-blue-500" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-primaryText">
                  {leadsStats.past7Days}
                </div>
                <p className="text-[11px] text-secondaryText truncate">
                  Weekly momentum
                </p>
              </div>

              {/* Pending Callbacks */}
              <div
                className={`p-3.5 sm:p-4 rounded-2xl shadow-xs space-y-1 ${
                  leadsStats.pendingCallbacks > 0
                    ? "bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/30"
                    : "bg-surface"
                }`}
              >
                <div className="flex items-center justify-between text-secondaryText">
                  <span
                    className={`text-xs font-semibold ${
                      leadsStats.pendingCallbacks > 0
                        ? "text-amber-700 dark:text-amber-300 font-bold"
                        : "text-tertiaryText"
                    }`}
                  >
                    Pending Callbacks
                  </span>
                  <Clock
                    size={15}
                    className={
                      leadsStats.pendingCallbacks > 0 ? "text-amber-500" : "text-tertiaryText"
                    }
                  />
                </div>
                <div
                  className={`text-xl sm:text-2xl font-black ${
                    leadsStats.pendingCallbacks > 0
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-primaryText"
                  }`}
                >
                  {leadsStats.pendingCallbacks}
                </div>
                <p className="text-[11px] text-secondaryText truncate">
                  {leadsStats.pendingCallbacks > 0 ? "Needs callback today" : "All callbacks addressed"}
                </p>
              </div>
            </div>

            {/* SEARCH & FILTERS BAR */}
            <div className="bg-surface rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
              {/* Row 1: Search Input */}
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiaryText pointer-events-none"
                />
                <input
                  type="text"
                  value={leadsSearchQuery}
                  onChange={(e) => setLeadsSearchQuery(e.target.value)}
                  placeholder="Search by student name, phone number, notes, room sharing, budget, ID..."
                  className="w-full bg-mainBg rounded-xl pl-10 pr-10 py-2.5 text-xs sm:text-sm font-semibold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                />
                {leadsSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setLeadsSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-tertiaryText hover:text-primaryText rounded-lg"
                    title="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Row 2: Date Filters & Type / Status Filters */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-cardBorder/15">
                {/* Timeframe Filters (Today, 7 Days, 30 Days, All Time) */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] font-bold text-tertiaryText uppercase tracking-wider mr-1 shrink-0 flex items-center gap-1">
                    <Calendar size={12} />
                    Time:
                  </span>
                  {[
                    { id: "all", label: "All Time" },
                    { id: "today", label: `Today (${leadsStats.today})` },
                    { id: "7days", label: `7 Days (${leadsStats.past7Days})` },
                    { id: "30days", label: `30 Days (${leadsStats.past30Days})` },
                  ].map((df) => (
                    <button
                      key={df.id}
                      type="button"
                      onClick={() => setLeadsDateFilter(df.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        leadsDateFilter === df.id
                          ? "bg-[#5B4EE4] text-white shadow-xs"
                          : "bg-mainBg text-secondaryText hover:text-primaryText hover:bg-cardBorder/30"
                      }`}
                    >
                      {df.label}
                    </button>
                  ))}
                </div>

                {/* Type Filter Pills & Callback Status & Sort */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Lead Type (All, Callbacks, WhatsApp) */}
                  <div className="flex items-center gap-1 bg-mainBg p-1 rounded-xl">
                    {[
                      { id: "all", label: "All" },
                      { id: "callback", label: `Callbacks (${leadsStats.callbacksCount})` },
                      { id: "whatsapp", label: `WhatsApp (${leadsStats.whatsappCount})` },
                    ].map((tf) => (
                      <button
                        key={tf.id}
                        type="button"
                        onClick={() => setLeadsTypeFilter(tf.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          leadsTypeFilter === tf.id
                            ? "bg-surface text-primaryText shadow-xs font-bold"
                            : "text-secondaryText hover:text-primaryText"
                        }`}
                      >
                        {tf.label}
                      </button>
                    ))}
                  </div>

                  {/* Status Dropdown (Active for Callbacks) */}
                  <select
                    value={leadsStatusFilter}
                    onChange={(e) => setLeadsStatusFilter(e.target.value)}
                    className="bg-mainBg rounded-xl px-2.5 py-1.5 text-xs font-semibold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="called">Called</option>
                    <option value="completed">Completed</option>
                  </select>

                  {/* Sort Order Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setLeadsSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-mainBg hover:bg-cardBorder/30 text-xs font-semibold text-secondaryText hover:text-primaryText transition-colors shadow-xs"
                    title={`Sorted by: ${leadsSortOrder === "newest" ? "Newest First" : "Oldest First"}`}
                  >
                    <ArrowUpDown size={12} />
                    <span>{leadsSortOrder === "newest" ? "Newest" : "Oldest"}</span>
                  </button>

                  {/* Multi-Property Scope Toggle (Only if owner has multiple properties) */}
                  {listings.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setLeadsPropertyScope((prev) => (prev === "active" ? "all" : "active"))
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        leadsPropertyScope === "all"
                          ? "bg-[#5B4EE4]/10 text-[#5B4EE4] font-bold"
                          : "bg-mainBg text-secondaryText hover:text-primaryText"
                      }`}
                      title="Toggle viewing inquiries for active PG or all your PGs"
                    >
                      <Building2 size={13} />
                      <span>{leadsPropertyScope === "all" ? "All PGs" : "This PG"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Active Filters Bar with Reset Button */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cardBorder/15 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 text-secondaryText">
                    <span className="font-semibold text-primaryText">
                      Showing {filteredLeads.length} of {scopedLeads.length} inquiries
                    </span>
                    {leadsSearchQuery && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B4EE4]/10 text-[#5B4EE4] text-[11px] font-semibold">
                        Search: "{leadsSearchQuery}"
                        <X
                          size={11}
                          className="cursor-pointer hover:opacity-75"
                          onClick={() => setLeadsSearchQuery("")}
                        />
                      </span>
                    )}
                    {leadsDateFilter !== "all" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-mainBg text-secondaryText text-[11px] font-semibold">
                        Date: {leadsDateFilter === "today" ? "Today" : leadsDateFilter === "7days" ? "7 Days" : "30 Days"}
                        <X
                          size={11}
                          className="cursor-pointer hover:opacity-75"
                          onClick={() => setLeadsDateFilter("all")}
                        />
                      </span>
                    )}
                    {leadsTypeFilter !== "all" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-mainBg text-secondaryText text-[11px] font-semibold capitalize">
                        Type: {leadsTypeFilter}
                        <X
                          size={11}
                          className="cursor-pointer hover:opacity-75"
                          onClick={() => setLeadsTypeFilter("all")}
                        />
                      </span>
                    )}
                    {leadsStatusFilter !== "all" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-mainBg text-secondaryText text-[11px] font-semibold capitalize">
                        Status: {leadsStatusFilter}
                        <X
                          size={11}
                          className="cursor-pointer hover:opacity-75"
                          onClick={() => setLeadsStatusFilter("all")}
                        />
                      </span>
                    )}
                    {leadsPropertyScope === "all" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-mainBg text-secondaryText text-[11px] font-semibold">
                        Scope: All Properties
                        <X
                          size={11}
                          className="cursor-pointer hover:opacity-75"
                          onClick={() => setLeadsPropertyScope("active")}
                        />
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-[#5B4EE4] hover:underline font-bold text-xs"
                  >
                    <RotateCcw size={12} />
                    <span>Reset Filters</span>
                  </button>
                </div>
              )}
            </div>

            {/* LEADS LIST / EMPTY STATES */}
            {loadingLeads ? (
              <div className="p-16 text-center bg-surface rounded-2xl shadow-xs">
                <Loader2 size={26} className="animate-spin text-[#5B4EE4] mx-auto mb-2" />
                <p className="text-xs text-secondaryText">Loading student inquiries...</p>
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="p-12 text-center bg-surface rounded-2xl space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-mainBg text-tertiaryText flex items-center justify-center mx-auto">
                  <PhoneCall size={24} />
                </div>
                <h4 className="text-base font-bold text-primaryText">
                  {hasActiveFilters ? "No matching inquiries found" : "No student inquiries received yet"}
                </h4>
                <p className="text-xs text-secondaryText max-w-sm mx-auto">
                  {hasActiveFilters
                    ? "Try adjusting your search terms, changing the date timeframe, or resetting your filters."
                    : "Student WhatsApp messages and callback requests on this property will automatically appear here."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B4EE4] text-white text-xs font-bold hover:bg-[#4d40d4] transition-colors shadow-xs"
                  >
                    <RotateCcw size={13} />
                    <span>Clear All Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredLeads.map((lead) => {
                  const cleanLeadPhone = (lead.userPhone || "").replace(/\D/g, "").slice(-10);
                  const callHref = `tel:${cleanLeadPhone}`;
                  const leadPropertyTitle = lead.listingTitle || activeListing.title;
                  const waHref = `https://wa.me/91${cleanLeadPhone}?text=${encodeURIComponent(
                    `Hello ${lead.userName}, I am the owner of ${leadPropertyTitle}. Regarding your inquiry on BachelorBase...`
                  )}`;
                  const leadIsToday = isToday(lead.date);
                  const relTime = formatRelativeTime(lead.date);
                  const shortStudentId = lead.userId
                    ? lead.userId.replace(/-/g, "").slice(0, 8).toUpperCase()
                    : null;

                  return (
                    <div
                      key={lead.id}
                      className="bg-surface rounded-2xl p-5 shadow-xs space-y-3.5 flex flex-col justify-between border border-cardBorder/10 hover:border-[#5B4EE4]/30 transition-colors"
                    >
                      <div>
                        {/* Top Badges Row */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                lead.type === "callback"
                                  ? "bg-[#5B4EE4]/10 text-[#5B4EE4]"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              }`}
                            >
                              {lead.title}
                            </span>

                            {/* Today / New Badge */}
                            {leadIsToday && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Today
                              </span>
                            )}

                            {/* Multi-property badge if viewing all properties */}
                            {leadsPropertyScope === "all" && lead.listingTitle && (
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-mainBg text-secondaryText truncate max-w-[150px]">
                                {lead.listingTitle}
                              </span>
                            )}
                          </div>

                          {/* Relative & Formatted Time */}
                          <span
                            className="text-[11px] text-tertiaryText flex items-center gap-1 shrink-0"
                            title={new Date(lead.date).toLocaleString("en-IN")}
                          >
                            <Clock size={12} />
                            {relTime ||
                              new Date(lead.date).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                          </span>
                        </div>

                        {/* Student Name & Student ID */}
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold text-primaryText">
                            {lead.userName}
                          </h4>
                          {shortStudentId && (
                            <span
                              className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-mainBg text-tertiaryText"
                              title="Student Inquiry ID"
                            >
                              #{shortStudentId}
                            </span>
                          )}
                        </div>

                        {/* Phone Number with 1-Click Copy */}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-secondaryText font-medium">Phone:</span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-primaryText">
                            +91 {cleanLeadPhone || "N/A"}
                          </span>
                          {cleanLeadPhone && (
                            <button
                              type="button"
                              onClick={() => handleCopySinglePhone(lead.id, cleanLeadPhone)}
                              className="p-1 rounded-md text-tertiaryText hover:text-primaryText hover:bg-mainBg transition-colors"
                              title="Copy mobile number"
                            >
                              {copiedLeadId === lead.id ? (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  Copied!
                                </span>
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          )}
                        </div>

                        {/* Key Inquiry Attributes Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs text-secondaryText mt-2.5 pt-2.5 border-t border-cardBorder/15">
                          {lead.budget && (
                            <div>
                              <span className="text-[11px] text-tertiaryText block">Budget:</span>
                              <span className="font-bold text-[#5B4EE4]">{lead.budget}</span>
                            </div>
                          )}

                          {lead.sharing && (
                            <div>
                              <span className="text-[11px] text-tertiaryText block">Sharing:</span>
                              <span className="font-semibold text-primaryText capitalize">
                                {lead.sharing}
                              </span>
                            </div>
                          )}

                          {lead.preferredTime && (
                            <div className="col-span-2">
                              <span className="text-[11px] text-tertiaryText block">Preferred Callback Time:</span>
                              <span className="font-semibold text-primaryText">
                                {lead.preferredTime}
                              </span>
                            </div>
                          )}

                          {lead.moveInDate && (
                            <div>
                              <span className="text-[11px] text-tertiaryText block">Move-in:</span>
                              <span className="font-semibold text-primaryText">{lead.moveInDate}</span>
                            </div>
                          )}

                          {lead.gender && (
                            <div>
                              <span className="text-[11px] text-tertiaryText block">Gender:</span>
                              <span className="font-semibold text-primaryText capitalize">
                                {lead.gender}
                              </span>
                            </div>
                          )}

                          {lead.duration && (
                            <div>
                              <span className="text-[11px] text-tertiaryText block">Duration:</span>
                              <span className="font-semibold text-primaryText">{lead.duration}</span>
                            </div>
                          )}
                        </div>

                        {/* Student User Message / Notes */}
                        {lead.notes && (
                          <div className="mt-3 p-3 rounded-xl bg-mainBg text-xs space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-tertiaryText block">
                              {lead.type === "callback" ? "Student Request Note" : "Inquiry Message"}
                            </span>
                            <p className="text-primaryText font-medium leading-relaxed whitespace-pre-wrap">
                              "{lead.notes}"
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Card Action Footer */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-cardBorder/15">
                        {lead.type === "callback" ? (
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-tertiaryText font-medium">Status:</span>
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                handleUpdateCallbackStatus(lead.id, e.target.value)
                              }
                              className={`rounded-xl px-2.5 py-1 text-xs font-bold border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 ${
                                lead.status === "pending"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                  : lead.status === "called"
                                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              }`}
                            >
                              <option value="pending">Pending</option>
                              <option value="called">Called</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        ) : (
                          <span className="text-[11px] text-tertiaryText">
                            WhatsApp Connect
                          </span>
                        )}

                        <div className="flex items-center gap-2 ml-auto">
                          {cleanLeadPhone && (
                            <>
                              <a
                                href={callHref}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 text-xs font-bold transition-colors"
                              >
                                <Phone size={13} /> Call
                              </a>

                              <a
                                href={waHref}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-bold transition-colors"
                              >
                                <Send size={13} /> WhatsApp
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: STUDENT SEARCH (Direct at Top - Zero Scrolling)    */}
        {/* ========================================================= */}
        {activeTab === "search" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Search Box Card */}
            <div className="bg-surface rounded-2xl p-5 sm:p-6 shadow-xs space-y-3.5">
              <div>
                <span className="text-xs font-semibold text-secondaryText block truncate">
                  {activeListing.title}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-primaryText">
                  Student Search
                </h2>
                <p className="text-xs text-secondaryText mt-0.5">
                  Search by 8-character student ID (received in WhatsApp inquiry message) or 10-digit mobile number.
                </p>
              </div>

              <form onSubmit={handleSearchStudent} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiaryText" />
                  <input
                    type="text"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="Enter Student ID (e.g. 58F15009) or phone"
                    className="w-full bg-mainBg rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm font-semibold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searchingStudent || !studentSearchQuery.trim()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#5B4EE4] hover:bg-[#4d40d4] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors disabled:opacity-50"
                >
                  {searchingStudent ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Search size={15} />
                  )}
                  <span>Search</span>
                </button>
              </form>
            </div>

            {/* Results */}
            {searchingStudent ? (
              <div className="p-12 text-center bg-surface rounded-2xl shadow-xs">
                <Loader2 size={24} className="animate-spin text-[#5B4EE4] mx-auto mb-2" />
                <p className="text-xs text-secondaryText">Checking inquiries on this property...</p>
              </div>
            ) : studentSearchResult ? (
              <div className="bg-surface rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold tracking-wider px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        Inquiry Found
                      </span>
                      <span className="text-xs text-secondaryText">
                        {studentSearchResult.title}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-primaryText mt-1">
                      {studentSearchResult.userName}
                    </h4>
                  </div>

                  {studentSearchResult.date && (
                    <span className="text-xs text-secondaryText flex items-center gap-1">
                      <Clock size={13} className="text-tertiaryText" />
                      {new Date(studentSearchResult.date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                    <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                      Student ID
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-primaryText text-sm">
                        {studentSearchResult.shortId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyUid(studentSearchResult.shortId)}
                        className="p-1 rounded-lg text-secondaryText hover:text-primaryText hover:bg-cardBorder/30 transition-colors"
                        title="Copy Student ID"
                      >
                        {copiedUid ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>

                  <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                    <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                      Phone Number
                    </span>
                    <div className="font-bold text-primaryText text-sm">
                      +91 {studentSearchResult.userPhone ? studentSearchResult.userPhone.replace(/\D/g, "").slice(-10) : "Not Provided"}
                    </div>
                  </div>

                  {studentSearchResult.moveInDate && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Target Move-in
                      </span>
                      <div className="font-bold text-primaryText text-sm">
                        {studentSearchResult.moveInDate}
                      </div>
                    </div>
                  )}

                  {studentSearchResult.budget && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Budget
                      </span>
                      <div className="font-bold text-[#5B4EE4] text-sm">
                        {studentSearchResult.budget}
                      </div>
                    </div>
                  )}

                  {studentSearchResult.sharing && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Sharing Preference
                      </span>
                      <div className="font-bold text-primaryText text-sm capitalize">
                        {studentSearchResult.sharing}
                      </div>
                    </div>
                  )}

                  {studentSearchResult.gender && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Gender
                      </span>
                      <div className="font-bold text-primaryText text-sm capitalize">
                        {studentSearchResult.gender}
                      </div>
                    </div>
                  )}

                  {studentSearchResult.duration && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Duration
                      </span>
                      <div className="font-bold text-primaryText text-sm">
                        {studentSearchResult.duration}
                      </div>
                    </div>
                  )}

                  {studentSearchResult.preferredTime && (
                    <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-semibold text-tertiaryText uppercase tracking-wider block">
                        Preferred Call Time
                      </span>
                      <div className="font-bold text-primaryText text-sm">
                        {studentSearchResult.preferredTime}
                      </div>
                    </div>
                  )}
                </div>

                {studentSearchResult.notes && (
                  <div className="p-3 bg-mainBg rounded-xl text-xs space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-tertiaryText block mb-0.5">
                      {studentSearchResult.type === "callback" ? "Student Message" : "Inquiry Note"}
                    </span>
                    <p className="text-primaryText font-medium leading-relaxed whitespace-pre-wrap">
                      "{studentSearchResult.notes}"
                    </p>
                  </div>
                )}

                {studentSearchResult.userPhone && (
                  <div className="flex items-center gap-2 pt-2">
                    <a
                      href={`tel:${studentSearchResult.userPhone.replace(/\D/g, "")}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 text-xs font-bold transition-colors"
                    >
                      <Phone size={13} />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/91${studentSearchResult.userPhone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                        `Hello ${studentSearchResult.userName}, I am the owner of ${studentSearchResult.listingTitle || activeListing?.title || "the PG"}. Regarding your inquiry on BachelorBase...`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-bold transition-colors"
                    >
                      <Send size={13} />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            ) : studentSearchNotFound ? (
              <div className="p-8 text-center bg-surface rounded-2xl space-y-2 shadow-xs">
                <AlertCircle size={24} className="text-amber-500 mx-auto" />
                <h4 className="text-sm font-bold text-primaryText">
                  No inquiry found for &ldquo;{lastSearchedQuery}&rdquo;
                </h4>
                <p className="text-xs text-secondaryText max-w-md mx-auto">
                  No student with this ID or phone number has submitted an inquiry for {activeListing.title}. Only students who have directly contacted this property can be searched.
                </p>
              </div>
            ) : null}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: PROPERTY DETAILS (Read-Only Specs, Photos, Amenities) */}
        {/* ========================================================= */}
        {activeTab === "details" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <span className="text-xs font-semibold text-secondaryText block truncate">
                {activeListing.title}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-primaryText">
                Property Information
              </h2>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/40 flex items-start gap-3 shadow-xs">
              <Info size={17} className="text-secondaryText shrink-0 mt-0.5" />
              <div className="text-xs text-secondaryText leading-relaxed">
                <span className="font-bold text-primaryText block mb-0.5">
                  Property Details (Read-Only)
                </span>
                To update photographs, building address, or included amenities, please contact the BachelorBase support team on WhatsApp at{" "}
                <a
                  href="https://wa.me/919313286974?text=Hi%20BachelorBase,%20I%20would%20like%20to%20update%20my%20PG%20details."
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#5B4EE4] font-bold hover:underline"
                >
                  +91 93132 86974
                </a>
                .
              </div>
            </div>

            {/* Photos Preview */}
            <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                Photo Gallery ({activeListing.listing_media?.length || 0})
              </h3>

              {activeListing.listing_media?.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {activeListing.listing_media.map((media, i) => (
                    <div
                      key={media.id || i}
                      className="aspect-video rounded-xl overflow-hidden bg-mainBg relative group"
                    >
                      <img
                        src={getMediaUrl(media.url)}
                        alt={`PG View ${i + 1}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80";
                        }}
                      />
                      {media.is_primary && (
                        <span className="absolute top-2 left-2 bg-[#5B4EE4] text-white text-[9px] font-bold px-2 py-0.5 rounded-lg shadow-sm">
                          Primary
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-tertiaryText italic">
                  No photos uploaded for this property yet.
                </p>
              )}
            </div>

            {/* Property Specs */}
            <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                Specifications & Address
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Address
                  </span>
                  <span className="font-semibold text-primaryText block">
                    {activeListing.address_line}, {activeListing.locality},{" "}
                    {activeListing.city}
                  </span>
                </div>

                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Gender Preference
                  </span>
                  <span className="font-semibold text-primaryText block capitalize">
                    {activeListing.gender_preference?.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Food Policy
                  </span>
                  <span className="font-semibold text-primaryText block capitalize">
                    {activeListing.food_preference_rule?.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Occupant Type
                  </span>
                  <span className="font-semibold text-primaryText block capitalize">
                    {activeListing.occupant_type}
                  </span>
                </div>

                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Notice Period
                  </span>
                  <span className="font-semibold text-primaryText block">
                    {activeListing.notice_period_days} Days
                  </span>
                </div>

                <div className="bg-mainBg p-3 rounded-xl space-y-0.5">
                  <span className="text-tertiaryText block text-[10px] uppercase font-semibold">
                    Contact On Listing
                  </span>
                  <span className="font-semibold text-primaryText block">
                    {activeListing.owner_name} (+91 {activeListing.owner_phone})
                  </span>
                </div>
              </div>
            </div>

            {/* Amenities Preview */}
            <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                Included Amenities
              </h3>

              <div className="flex flex-wrap gap-2">
                {activeListing.listing_amenities ? (
                  Object.entries(activeListing.listing_amenities)
                    .filter(
                      ([key, val]) =>
                        val === true &&
                        !["listing_id", "id", "created_at"].includes(key)
                    )
                    .map(([key]) => (
                      <span
                        key={key}
                        className="px-3 py-1.5 rounded-xl bg-mainBg text-xs font-semibold text-primaryText capitalize flex items-center gap-1.5"
                      >
                        <Check size={13} className="text-emerald-500" />
                        {key.replace(/_/g, " ")}
                      </span>
                    ))
                ) : (
                  <p className="text-xs text-tertiaryText">
                    Standard basic amenities enabled.
                  </p>
                )}
              </div>
            </div>

            {/* Rules and Regulations */}
            {activeListing.rules_and_regulations?.length > 0 && (
              <div className="bg-surface rounded-2xl p-5 shadow-xs space-y-2.5">
                <h3 className="text-xs font-bold text-primaryText uppercase tracking-wider">
                  House Rules
                </h3>
                <ul className="space-y-1 text-xs text-secondaryText list-disc list-inside">
                  {activeListing.rules_and_regulations.map((rule, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}

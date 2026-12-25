import React, { useState, useMemo, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  Building2,
  Home,
  Users,
  ChefHat,
  Tag,
  GraduationCap,
  Compass,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Send,
  Loader2,
  Sparkles,
  ArrowRight,
  Zap,
  X,
  MessageCircle,
  ChevronDown,
} from "lucide-react";

// --- WHITE WHATSAPP LOGO (SVG - Inline, Safe, Centered) ---
const WhatsAppIconWhite = ({ size = 18, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={`shrink-0 inline-block ${className}`}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
);

const LISTING_TYPES = [
  {
    id: "pg",
    label: "PG / Hostel",
    shortLabel: "PG / Hostel",
    icon: Building2,
  },
  {
    id: "flat",
    label: "Full Flat",
    shortLabel: "Full Flat",
    icon: Home,
  },
  {
    id: "flatmate",
    label: "Flatmate Spot",
    shortLabel: "Flatmate Spot",
    icon: Users,
  },
  {
    id: "tiffin",
    label: "Tiffin Service",
    shortLabel: "Tiffin Service",
    icon: ChefHat,
  },
  {
    id: "offer",
    label: "Offers & Deals",
    shortLabel: "Offers",
    icon: Tag,
  },
  {
    id: "institute",
    label: "Coaching & Institutes",
    shortLabel: "Institutes",
    icon: GraduationCap,
  },
  {
    id: "event",
    label: "Events & Trips",
    shortLabel: "Events & Trips",
    icon: Compass,
  },
];

export default function ListYourProperty() {
  const formRef = useRef(null);

  // Form State
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    ownerName: "",
    phone: "",
    propertyType: "pg",
    propertyName: "",
    location: "",
    expectedRent: "",
    currentOccupants: 1, // Specific for flatmate spots
  });

  // WhatsApp Connect Modal State
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [waData, setWaData] = useState({
    category: "pg",
    name: "",
    location: "",
    notes: "",
    currentOccupants: 1,
  });

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(null);

  // Close WhatsApp modal on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsWhatsAppModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleWaChange = (e) => {
    setWaData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Submit listing to database
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const isSimpleCategory = ["offer", "institute", "event"].includes(
        formData.propertyType
      );
      let finalLocation = formData.location.trim();
      if (formData.expectedRent?.trim()) {
        const prefix =
          formData.propertyType === "offer"
            ? "Deal"
            : formData.propertyType === "institute"
            ? "Fee"
            : formData.propertyType === "event"
            ? "Ticket"
            : formData.propertyType === "tiffin"
            ? "Plan Price"
            : "Rent";
        finalLocation += ` • ${prefix}: ${formData.expectedRent.trim()}`;
      }
      if (formData.propertyType === "flatmate" && formData.currentOccupants) {
        finalLocation += ` • Current Occupants: ${formData.currentOccupants}`;
      }

      const defaultPropertyNames = {
        offer: "Local Offer Partner Lead",
        institute: "Coaching / Institute Partner Lead",
        event: "Event / Trip Organizer Lead",
      };
      const defaultLocations = {
        offer: "City Partner Inquiry",
        institute: "Ahmedabad",
        event: "Ahmedabad / Nearby",
      };

      const payload = {
        owner_name: formData.ownerName.trim(),
        phone_number: formData.phone.trim(),
        property_type: formData.propertyType,
        property_name:
          formData.propertyName.trim() ||
          defaultPropertyNames[formData.propertyType] ||
          "Property Listing",
        location:
          finalLocation ||
          defaultLocations[formData.propertyType] ||
          "Local Area",
        ...(formData.propertyType === "flatmate" && formData.currentOccupants
          ? { current_occupants: parseInt(formData.currentOccupants, 10) }
          : {}),
      };

      let { error: dbError } = await supabase
        .from("property_listing_requests")
        .insert([payload]);

      // Fallback: If column current_occupants hasn't been migrated yet in Supabase, retry without that column
      if (dbError && dbError.message?.toLowerCase().includes("current_occupants")) {
        delete payload.current_occupants;
        const retry = await supabase
          .from("property_listing_requests")
          .insert([payload]);
        dbError = retry.error;
      }

      if (dbError) throw dbError;
      setSuccess(true);
    } catch (err) {
      console.error("Listing request error:", err);
      setError(
        "Failed to submit request. Please try again or message on WhatsApp."
      );
    } finally {
      setLoading(false);
    }
  };

  // Construct structured WhatsApp message and open chat
  const handleOpenWhatsAppInquiry = () => {
    const matchedCategory =
      LISTING_TYPES.find((t) => t.id === waData.category)?.label || "Listing";

    const lines = [
      "Hi BachelorBase Team! I would like to inquire about listing on your platform:",
      `• Type: ${matchedCategory}`,
    ];
    if (waData.name.trim()) lines.push(`• Name: ${waData.name.trim()}`);
    if (waData.location.trim()) lines.push(`• Location: ${waData.location.trim()}`);
    if (waData.category === "flatmate" && waData.currentOccupants) {
      lines.push(
        `• Current Occupants in Flat: ${waData.currentOccupants} ${
          waData.currentOccupants === 1 ? "person" : "people"
        }`
      );
    }
    if (waData.notes.trim()) lines.push(`• Details: ${waData.notes.trim()}`);
    lines.push("\nPlease guide me on the onboarding process.");

    const message = encodeURIComponent(lines.join("\n"));
    window.open(`https://wa.me/919313286974?text=${message}`, "_blank");
    setIsWhatsAppModalOpen(false);
  };

  // Dynamic placeholders based on selected property type
  const formPlaceholders = useMemo(() => {
    switch (formData.propertyType) {
      case "offer":
        return {
          name: "Your Name / Business Contact",
          title: "Brand, Store or Business Name (Optional)",
          rent: "Offer Discount (e.g. 20% Off for Students) (Optional)",
          location: "Store Area & City (Optional)",
        };
      case "institute":
        return {
          name: "Your Name / Center Representative",
          title: "Institute, Coaching or Library Name (Optional)",
          rent: "Course / Coaching Fee Info (Optional)",
          location: "e.g. Navrangpura, Ahmedabad",
        };
      case "event":
        return {
          name: "Your Name / Event Organizer",
          title: "Event, Trek or Trip Name (Optional)",
          rent: "Ticket / Pass Price (Optional)",
          location: "Event Venue / Destination (Optional)",
        };
      case "flatmate":
        return {
          name: "Your Name (Current Tenant / Flatmate)",
          title: "Apartment & BHK (e.g. 2BHK Master Bed in Shivalik)",
          rent: "e.g. ₹40000/mo",
          location: "e.g. Navrangpura",
        };
      case "flat":
        return {
          name: "Owner / Landlord Name",
          title: "Apartment / Society (e.g. Orchid Harmony)",
          rent: "Expected Monthly Rent (e.g. ₹22,000/mo)",
          location: "e.g. Navrangpura, Ahmedabad",
        };
      case "tiffin":
        return {
          name: "Owner / Kitchen Manager Name",
          title: "Tiffin Service Name (e.g. Annapurna Kitchen)",
          rent: "Starting Plan Price (e.g. ₹3,000/mo)",
          location: "e.g. Navrangpura, Ahmedabad",
        };
      default:
        return {
          name: "Owner / Property Manager Name",
          title: "PG / Hostel Name (e.g. Royal Boys PG)",
          rent: "Starting Rent per Bed (e.g. ₹7,500/mo)",
          location: "e.g. Navrangpura, Ahmedabad",
        };
    }
  }, [formData.propertyType]);

  return (
    <div className="w-full min-h-screen bg-mainBg font-sans text-primaryText animate-in fade-in flex flex-col items-center overflow-x-hidden pb-12">
      {/* ========================================================================= */}
      {/* 1. HERO & CALM FORM SECTION */}
      {/* ========================================================================= */}
      <section className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-10 pb-8 sm:pb-12 relative">
        {/* Soft background ambient glow */}
        <div className="absolute top-12 left-1/3 w-[380px] h-[320px] bg-[#5B4EE4]/8 rounded-full blur-[120px] pointer-events-none" />

        {/* MOBILE-ONLY COMPACT INTRO HEADER */}
        <div className="lg:hidden text-center mb-3.5 px-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#5B4EE4]/10 text-[#5B4EE4] mb-1.5">
            <Sparkles size={12} className="text-[#5B4EE4]" />
            <span>List on BachelorBase</span>
          </div>
          <h1 className="text-2xl font-black text-primaryText tracking-tight leading-tight">
            List Your Space, Service, Institute or Event
          </h1>
          <p className="text-xs text-secondaryText mt-1 font-medium">
            Zero brokerage • Direct WhatsApp & phone inquiries
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-start relative z-10">
          {/* RIGHT (order-1 on mobile, lg:order-2 on PC): Primary Form Card */}
          <div
            ref={formRef}
            className="lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none order-1 lg:order-2"
          >
            <div className="bg-surface rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-lg relative overflow-hidden">
              {success ? (
                <div className="flex flex-col items-center justify-center text-center py-8 px-2 min-h-[340px]">
                  <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-3.5 shadow-sm animate-in zoom-in-95">
                    <CheckCircle2 size={28} />
                  </div>
                  <h3 className="text-xl font-black text-primaryText mb-1.5">
                    Request Received!
                  </h3>
                  <p className="text-xs sm:text-sm text-secondaryText max-w-sm mb-6 leading-relaxed">
                    Thank you! Our onboarding team will contact you on WhatsApp /
                    Phone shortly to verify details and publish your listing.
                  </p>

                  <div className="flex flex-col gap-2.5 w-full max-w-xs mx-auto">
                    <button
                      type="button"
                      onClick={() => setIsWhatsAppModalOpen(true)}
                      className="w-full bg-[#25D366] hover:bg-[#20b858] text-white px-5 py-3 rounded-xl text-xs sm:text-sm font-black shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 whitespace-nowrap"
                    >
                      <WhatsAppIconWhite size={18} />
                      <span>Speed Up on WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSuccess(false);
                        setFormData({
                          ownerName: "",
                          phone: "",
                          propertyType: "pg",
                          propertyName: "",
                          location: "",
                          expectedRent: "",
                          currentOccupants: 1,
                        });
                      }}
                      className="w-full bg-mainBg hover:bg-mainBg/80 text-secondaryText hover:text-primaryText px-5 py-2.5 rounded-xl text-xs font-bold transition-all text-center"
                    >
                      Submit Another Listing
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="hidden lg:block mb-5">
                    <h2 className="text-xl font-black text-primaryText tracking-tight">
                      Request a Listing
                    </h2>
                    <p className="text-xs text-secondaryText mt-0.5">
                      Choose what to list and we'll reach out to get you live.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                    {/* 1. Category Switcher Tabs */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5 pl-0.5">
                        <label className="text-[11px] font-bold text-secondaryText">
                          Listing Category
                        </label>
                        <span className="text-[10px] text-tertiaryText font-semibold">
                          Tap to select
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 bg-mainBg/60 p-1 sm:p-1.5 rounded-2xl">
                        {LISTING_TYPES.map((type, idx) => {
                          const Icon = type.icon;
                          const isSelected = formData.propertyType === type.id;
                          return (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  propertyType: type.id,
                                }))
                              }
                              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-center transition-all active:scale-95 ${
                                idx === 6 ? "col-span-2 sm:col-span-2" : ""
                              } ${
                                isSelected
                                  ? "bg-[#5B4EE4] text-white shadow-sm font-black"
                                  : "text-secondaryText hover:text-primaryText hover:bg-surface/50 font-bold"
                              }`}
                            >
                              <Icon size={14} className="shrink-0" />
                              <span className="text-xs leading-none whitespace-nowrap">
                                {type.shortLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* NEW: Specific field for FLATMATE SPOT - How many people currently live in the flat */}
                    {formData.propertyType === "flatmate" && (
                      <div className="bg-mainBg/50 p-3 rounded-2xl animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="flex items-center justify-between mb-2 pl-0.5">
                          <label className="text-[11px] font-bold text-primaryText flex items-center gap-1.5">
                            <Users size={13} className="text-[#5B4EE4]" />
                            <span>People currently living in this flat</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                          {[1, 2, 3, 4].map((num) => {
                            const isSel = formData.currentOccupants === num;
                            const label =
                              num === 4
                                ? "4+ People"
                                : num === 1
                                ? "1 Person"
                                : `${num} People`;
                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    currentOccupants: num,
                                  }))
                                }
                                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all text-center ${
                                  isSel
                                    ? "bg-[#5B4EE4] text-white shadow-sm font-black"
                                    : "bg-surface text-secondaryText hover:text-primaryText"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Contact Name */}
                    <div>
                      <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                        Your Full Name
                      </label>
                      <div className="relative flex items-center">
                        <User
                          size={15}
                          className="absolute left-3.5 text-tertiaryText pointer-events-none"
                        />
                        <input
                          type="text"
                          name="ownerName"
                          required
                          value={formData.ownerName}
                          onChange={handleChange}
                          placeholder={formPlaceholders.name}
                          className="w-full bg-mainBg rounded-xl sm:rounded-2xl pl-10 pr-3.5 py-3 text-xs sm:text-sm font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                        />
                      </div>
                    </div>

                    {/* 3. Phone / WhatsApp */}
                    <div>
                      <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                        WhatsApp / Phone Number
                      </label>
                      <div className="relative flex items-center">
                        <Phone
                          size={15}
                          className="absolute left-3.5 text-tertiaryText pointer-events-none"
                        />
                        <input
                          type="tel"
                          name="phone"
                          required
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="Phone number (e.g. 98765 43210)"
                          className="w-full bg-mainBg rounded-xl sm:rounded-2xl pl-10 pr-3.5 py-3 text-xs sm:text-sm font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                        />
                      </div>
                    </div>

                    {/* 4. Property / Service / Business Name */}
                    <div>
                      <div className="flex items-center justify-between mb-1 pl-0.5">
                        <label className="text-[11px] font-bold text-secondaryText">
                          {formData.propertyType === "offer"
                            ? "Business / Brand / Store Name"
                            : formData.propertyType === "institute"
                            ? "Institute / Coaching / Library Name"
                            : formData.propertyType === "event"
                            ? "Event / Trek / Trip Title"
                            : "Property or Service Name"}
                        </label>
                        {["offer", "institute", "event"].includes(
                          formData.propertyType
                        ) && (
                          <span className="text-[10px] text-tertiaryText font-semibold">
                            Optional
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        {formData.propertyType === "offer" ? (
                          <Tag
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : formData.propertyType === "institute" ? (
                          <GraduationCap
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : formData.propertyType === "event" ? (
                          <Compass
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : formData.propertyType === "flatmate" ? (
                          <Users
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : formData.propertyType === "tiffin" ? (
                          <ChefHat
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : formData.propertyType === "flat" ? (
                          <Home
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        ) : (
                          <Building2
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                        )}
                        <input
                          type="text"
                          name="propertyName"
                          required={
                            !["offer", "institute", "event"].includes(
                              formData.propertyType
                            )
                          }
                          value={formData.propertyName}
                          onChange={handleChange}
                          placeholder={formPlaceholders.title}
                          className="w-full bg-mainBg rounded-xl sm:rounded-2xl pl-10 pr-3.5 py-3 text-xs sm:text-sm font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                        />
                      </div>
                    </div>

                    {/* 5. Locality & Expected Rent (2 Columns) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex items-center justify-between mb-1 pl-0.5">
                          <label className="text-[11px] font-bold text-secondaryText">
                            {formData.propertyType === "offer"
                              ? "Store / City Location"
                              : formData.propertyType === "institute"
                              ? "Locality & City"
                              : formData.propertyType === "event"
                              ? "Venue / Destination"
                              : "Locality & City"}
                          </label>
                          {["offer", "institute", "event"].includes(
                            formData.propertyType
                          ) && (
                            <span className="text-[10px] text-tertiaryText font-semibold">
                              Optional
                            </span>
                          )}
                        </div>
                        <div className="relative flex items-center">
                          <MapPin
                            size={15}
                            className="absolute left-3.5 text-tertiaryText pointer-events-none"
                          />
                          <input
                            type="text"
                            name="location"
                            required={
                              !["offer", "institute", "event"].includes(
                                formData.propertyType
                              )
                            }
                            value={formData.location}
                            onChange={handleChange}
                            placeholder={formPlaceholders.location || "e.g. Navrangpura, Ahmedabad"}
                            className="w-full bg-mainBg rounded-xl sm:rounded-2xl pl-10 pr-3.5 py-3 text-xs sm:text-sm font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                          {formData.propertyType === "offer"
                            ? "Offer / Deal Discount (Optional)"
                            : formData.propertyType === "institute"
                            ? "Course / Coaching Fee (Optional)"
                            : formData.propertyType === "event"
                            ? "Ticket / Pass Price (Optional)"
                            : formData.propertyType === "tiffin"
                            ? "Starting Plan Price (Optional)"
                            : "Total Rent (Optional)"}
                        </label>
                        <input
                          type="text"
                          name="expectedRent"
                          value={formData.expectedRent}
                          onChange={handleChange}
                          placeholder={formPlaceholders.rent}
                          className="w-full bg-mainBg rounded-xl sm:rounded-2xl px-3.5 py-3 text-xs sm:text-sm font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#5B4EE4]/30 transition-all placeholder:text-tertiaryText"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="p-2.5 bg-red-500/10 text-red-500 rounded-xl text-xs font-semibold text-center">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-2 w-full bg-[#5B4EE4] hover:bg-[#4b40ce] text-white py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#5B4EE4]/25 active:scale-[0.98] disabled:opacity-70"
                    >
                      {loading ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>
                          <span>Submit Listing Request</span>
                          <Send size={15} />
                        </>
                      )}
                    </button>

                    <p className="text-[10px] text-center text-tertiaryText">
                      By submitting, you agree to BachelorBase's{" "}
                      <Link
                        to="/terms"
                        className="text-[#5B4EE4] hover:underline"
                      >
                        Terms of Service
                      </Link>
                      .
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* LEFT (order-2 on mobile, lg:order-1 on PC): Hero Content & WhatsApp card */}
          <div className="lg:col-span-6 flex flex-col justify-center order-2 lg:order-1 lg:pt-2">
            {/* Desktop Hero Heading (Hidden on mobile to avoid duplication) */}
            <div className="hidden lg:block">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-[#5B4EE4]/10 text-[#5B4EE4] w-fit mb-4">
                <Sparkles size={13} className="text-[#5B4EE4]" />
                <span>For Owners, Flatmates, Kitchens, Institutes & Organizers</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-primaryText tracking-tight leading-[1.18] mb-4">
                List on BachelorBase. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#5B4EE4] to-indigo-400">
                  Direct Leads. Zero Brokerage.
                </span>
              </h1>

              <p className="text-sm sm:text-base font-normal text-secondaryText leading-relaxed mb-6 max-w-lg">
                Connect directly with verified students and young professionals
                across Ahmedabad. Whether you run a PG, lease an apartment, have an
                open flatmate spot, deliver daily tiffins, run coaching classes, or host trips & events.
              </p>
            </div>

            {/* SOFT WHATSAPP BANNER */}
            <div className="bg-surface rounded-2xl p-4 sm:p-5 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0">
                  <WhatsAppIconWhite size={20} />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-primaryText leading-snug">
                    Quick WhatsApp Listing
                  </h3>
                  <p className="text-[11px] text-secondaryText mt-0.5">
                    No sign-up needed. Connect with our team in seconds.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsWhatsAppModalOpen(true)}
                className="bg-[#25D366] hover:bg-[#20b858] text-white px-4 py-2.5 rounded-xl text-xs font-black shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 shrink-0 whitespace-nowrap w-full sm:w-auto"
              >
                <WhatsAppIconWhite size={16} />
                <span>Chat on WhatsApp</span>
              </button>
            </div>

            {/* 3 Calm, Clean Bullets */}
            <div className="flex flex-col gap-3 pl-1">
              {[
                "Direct contact: Inquiries reach your phone and WhatsApp directly.",
                "Zero middleman: No broker cuts or hidden commissions.",
                "Genuine bachelor community: Students & working professionals.",
              ].map((text, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0 text-[10px] font-bold">
                    ✓
                  </div>
                  <span className="text-xs text-secondaryText font-medium">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. SOFT, BORDERLESS BENEFIT CARDS */}
      {/* ========================================================================= */}
      <section className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="text-center max-w-lg mx-auto mb-6">
          <h2 className="text-lg sm:text-2xl font-black text-primaryText tracking-tight">
            Why Partner With BachelorBase?
          </h2>
          <p className="text-xs text-secondaryText mt-1">
            Designed specifically for student and bachelor housing with zero friction.
          </p>
        </div>

        {/* 4 Soft Cards with Generous Breathing Room */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              icon: MessageCircle,
              accentBg: "bg-[#25D366]/10 text-[#25D366]",
              title: "Direct WhatsApp Leads",
              desc: "Inquiries arrive straight to your WhatsApp. Talk, share videos, and negotiate directly.",
            },
            {
              icon: ShieldCheck,
              accentBg: "bg-emerald-500/10 text-emerald-500",
              title: "Zero Brokerage",
              desc: "Deal directly with tenants. No brokerage cuts, no agent fees taken from your rent.",
            },
            {
              icon: Users,
              accentBg: "bg-purple-500/10 text-purple-500",
              title: "Flatmate Spot Matching",
              desc: "Looking for a roommate for your current rental flat? Post your room spot and match effortlessly.",
            },
            {
              icon: Zap,
              accentBg: "bg-amber-500/10 text-amber-500",
              title: "Fast Onboarding",
              desc: "Simple onboarding with dedicated WhatsApp support to review and activate your listing quickly.",
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-surface rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${item.accentBg}`}
                  >
                    <Icon size={18} />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-primaryText mb-1 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-secondaryText leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. 3-STEP ONBOARDING PROGRESSION */}
      {/* ========================================================================= */}
      <section className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 py-6">
        <div className="bg-surface rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm">
          <div className="text-center max-w-md mx-auto mb-6">
            <h2 className="text-lg sm:text-2xl font-black text-primaryText tracking-tight">
              Get Listed in 3 Simple Steps
            </h2>
            <p className="text-xs text-secondaryText mt-0.5">
              From request to receiving verified inquiries in a few hours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                num: "01",
                title: "Submit Details",
                desc: "Fill the form above or message us on WhatsApp with basic property or room details.",
              },
              {
                num: "02",
                title: "Quick Verification",
                desc: "Our team verifies rent, basic photos, and location to award verified badges to your listing.",
              },
              {
                num: "03",
                title: "Receive Direct Inquiries",
                desc: "Your listing goes live. Interested bachelors contact you directly on phone and WhatsApp.",
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="bg-mainBg rounded-xl sm:rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
              >
                <span className="text-xl font-black text-[#5B4EE4] mb-2">
                  {step.num}
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-primaryText mb-1">
                    {step.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-secondaryText leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. SOFT FAQ ACCORDION */}
      {/* ========================================================================= */}
      <section className="w-full max-w-[800px] mx-auto px-3 sm:px-6 py-6 sm:py-8">
        <div className="text-center mb-5">
          <h2 className="text-lg sm:text-2xl font-black text-primaryText tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-secondaryText mt-0.5">
            Common questions about listing on BachelorBase.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {[
            {
              q: "Can I list if I am an existing tenant looking for a flatmate?",
              a: "Yes! Simply choose 'Flatmate Spot' in the category options. You can specify how many people currently live in the flat, the rent split, and which locality your flat is in.",
            },
            {
              q: "Do I have to pay brokerage or commission?",
              a: "Never. BachelorBase is 100% zero brokerage. Interested tenants call or message you directly, and you negotiate all agreements without any middleman cuts.",
            },
            {
              q: "How soon will my property be live on the platform?",
              a: "Once you submit your details or message our WhatsApp team, we typically review photos and publish your listing within 2 to 4 hours on working days.",
            },
            {
              q: "What details do I need to prepare?",
              a: "A few clear photos or video of the space, expected rent, location/landmark, and house rules (food preferences, bachelor-friendly, etc.).",
            },
          ].map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div
                key={i}
                className="bg-surface rounded-xl sm:rounded-2xl overflow-hidden shadow-xs transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-primaryText"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={15}
                    className={`text-secondaryText shrink-0 transition-transform duration-200 ${
                      isOpen ? "transform rotate-180 text-[#5B4EE4]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-secondaryText leading-relaxed pt-1">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. INTERACTIVE WHATSAPP MODAL (Soft, Borderless, No Login) */}
      {/* ========================================================================= */}
      {isWhatsAppModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface rounded-2xl sm:rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsWhatsAppModalOpen(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-mainBg text-secondaryText hover:text-primaryText flex items-center justify-center transition-colors"
            >
              <X size={15} />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0">
                <WhatsAppIconWhite size={20} />
              </div>
              <div>
                <h3 className="text-base font-black text-primaryText leading-tight">
                  Direct WhatsApp Inquiry
                </h3>
                <p className="text-[11px] text-secondaryText mt-0.5">
                  No login required. Chat with our onboarding team.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {/* Category Picker */}
              <div>
                <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                  What do you want to list?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {LISTING_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() =>
                        setWaData((prev) => ({ ...prev, category: type.id }))
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all text-left flex items-center gap-1.5 ${
                        waData.category === type.id
                          ? "bg-[#25D366]/15 text-[#25D366] font-black"
                          : "bg-mainBg text-secondaryText hover:text-primaryText"
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                      <span className="truncate">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* If Flatmate Spot selected in WhatsApp modal: ask current occupants */}
              {waData.category === "flatmate" && (
                <div className="bg-mainBg/60 p-2.5 rounded-xl">
                  <label className="text-[10px] font-bold text-secondaryText block mb-1">
                    People currently living in this flat
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() =>
                          setWaData((prev) => ({ ...prev, currentOccupants: num }))
                        }
                        className={`py-1.5 text-xs font-bold rounded-lg text-center ${
                          waData.currentOccupants === num
                            ? "bg-[#25D366] text-white font-black"
                            : "bg-surface text-secondaryText"
                        }`}
                      >
                        {num === 4 ? "4+" : num}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                  Your Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={waData.name}
                  onChange={handleWaChange}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-xs font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#25D366]/30 transition-all placeholder:text-tertiaryText"
                />
              </div>

              {/* Location */}
              <div>
                <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                  Area & City
                </label>
                <input
                  type="text"
                  name="location"
                  value={waData.location}
                  onChange={handleWaChange}
                  placeholder="e.g. Navrangpura, Ahmedabad"
                  className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-xs font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#25D366]/30 transition-all placeholder:text-tertiaryText"
                />
              </div>

              {/* Quick Note */}
              <div>
                <label className="text-[11px] font-bold text-secondaryText block mb-1 pl-0.5">
                  Quick Details (Optional)
                </label>
                <input
                  type="text"
                  name="notes"
                  value={waData.notes}
                  onChange={handleWaChange}
                  placeholder={
                    waData.category === "offer"
                      ? "e.g. 20% discount on food or membership for students"
                      : waData.category === "institute"
                      ? "e.g. NEET/JEE coaching, AC library, IELTS center"
                      : waData.category === "event"
                      ? "e.g. Weekend camping trip, music festival pass"
                      : "e.g. 1 Room in 3BHK for male student"
                  }
                  className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-xs font-medium text-primaryText outline-none focus:ring-2 focus:ring-[#25D366]/30 transition-all placeholder:text-tertiaryText"
                />
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={handleOpenWhatsAppInquiry}
                className="mt-1 w-full bg-[#25D366] hover:bg-[#20b858] text-white px-5 py-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/25 active:scale-95 whitespace-nowrap"
              >
                <WhatsAppIconWhite size={18} />
                <span>Open WhatsApp Chat</span>
                <ArrowRight size={15} />
              </button>

              <p className="text-[10px] text-center text-tertiaryText">
                Prepares a WhatsApp message. No data is stored in any database.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

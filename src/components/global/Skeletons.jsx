import React from "react";

// --- BASE SHIMMER UTILITY WRAPPER ---
export function SkeletonBox({ className = "" }) {
  return (
    <div
      className={`bg-slate-200/80 dark:bg-slate-800/80 animate-pulse rounded-md ${className}`}
    />
  );
}

// ============================================================================
// 1. PROPERTY CARD SKELETON (Horizontal Carousel & Responsive Vertical Grid)
// ============================================================================
export function PropertyCardSkeleton({ viewType = "grid" }) {
  if (viewType === "horizontal") {
    return (
      <div className="w-[42vw] min-w-[150px] sm:min-w-0 sm:w-[210px] md:w-[235px] shrink-0 h-full snap-start bg-surface rounded-2xl border border-cardBorder shadow-xs flex flex-col overflow-hidden">
        {/* Thumbnail */}
        <div className="w-full h-24 sm:h-32 bg-slate-200/80 dark:bg-slate-800/80 relative animate-pulse shrink-0 p-1.5 flex items-end">
          <SkeletonBox className="h-4 w-16 rounded-md bg-white/40 dark:bg-black/40 ml-1.5 mb-1" />
        </div>
        {/* Card Body */}
        <div className="p-2.5 sm:p-3 flex flex-col flex-grow gap-2">
          <div className="flex justify-between items-start gap-1.5">
            <SkeletonBox className="h-4 w-3/4 rounded" />
            <SkeletonBox className="h-4 w-8 rounded-md shrink-0" />
          </div>
          <SkeletonBox className="h-3 w-1/2 rounded" />
          <div className="mt-auto pt-2 flex items-center justify-between border-t border-cardBorder/60">
            <SkeletonBox className="h-3.5 w-16 rounded" />
            <SkeletonBox className="h-3.5 w-10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  // Vertical Grid Card Skeleton (Default for Accommodations, Home Tab Grids)
  return (
    <div className="bg-surface rounded-2xl border border-cardBorder shadow-xs flex flex-col overflow-hidden w-full h-[370px]">
      {/* Cover Image Area */}
      <div className="h-48 sm:h-52 w-full bg-slate-200/80 dark:bg-slate-800/80 relative animate-pulse shrink-0 p-3 flex justify-between items-start">
        <SkeletonBox className="h-5 w-20 rounded-lg bg-white/40 dark:bg-black/40" />
        <SkeletonBox className="w-8 h-8 rounded-full bg-white/40 dark:bg-black/40" />
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow gap-2.5">
        <div className="flex justify-between items-start gap-2">
          <SkeletonBox className="h-5 w-2/3 rounded-md" />
          <SkeletonBox className="h-5 w-12 rounded-md shrink-0" />
        </div>

        <SkeletonBox className="h-3.5 w-1/2 rounded" />

        {/* Feature Badges Row */}
        <div className="flex items-center gap-2 mt-1">
          <SkeletonBox className="h-5 w-16 rounded-md" />
          <SkeletonBox className="h-5 w-14 rounded-md" />
          <SkeletonBox className="h-5 w-16 rounded-md" />
        </div>

        {/* Price & Views Bottom Bar */}
        <div className="mt-auto pt-3 border-t border-cardBorder flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <SkeletonBox className="h-2.5 w-12 rounded" />
            <SkeletonBox className="h-5 w-24 rounded-md" />
          </div>
          <SkeletonBox className="h-4 w-16 rounded-md" />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. HOME MIXED FEED SKELETON (Accurately mirrors loaded Home.jsx structure)
// ============================================================================
export function HomeMixedFeedSkeleton() {
  return (
    <div className="flex flex-col gap-5 sm:gap-7 mt-1 mb-8 w-full animate-in fade-in duration-300">
      {/* Section 1: Exclusive Deals */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2 sm:mb-3 px-1">
          <SkeletonBox className="w-5 h-5 rounded-md" />
          <SkeletonBox className="h-5 w-48 rounded-md" />
          <SkeletonBox className="h-4 w-16 rounded ml-auto" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-x-hidden pb-2 pt-0.5">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} viewType="horizontal" />
          ))}
        </div>
      </div>

      {/* Section 2: Experiences & Trips */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2 sm:mb-3 px-1">
          <SkeletonBox className="w-5 h-5 rounded-md" />
          <SkeletonBox className="h-5 w-56 rounded-md" />
          <SkeletonBox className="h-4 w-16 rounded ml-auto" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-x-hidden pb-2 pt-0.5">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} viewType="horizontal" />
          ))}
        </div>
      </div>

      {/* Section 3: Institutes */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2 sm:mb-3 px-1">
          <SkeletonBox className="w-5 h-5 rounded-md" />
          <SkeletonBox className="h-5 w-40 rounded-md" />
          <SkeletonBox className="h-4 w-16 rounded ml-auto" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-x-hidden pb-2 pt-0.5">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} viewType="horizontal" />
          ))}
        </div>
      </div>

      {/* Section 4: Home-style Food (Tiffins) */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2 sm:mb-3 px-1">
          <SkeletonBox className="w-5 h-5 rounded-md" />
          <SkeletonBox className="h-5 w-44 rounded-md" />
          <SkeletonBox className="h-4 w-16 rounded ml-auto" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-x-hidden pb-2 pt-0.5">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} viewType="horizontal" />
          ))}
        </div>
      </div>

      {/* Section 5: Handpicked Stays */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2 sm:mb-3 px-1">
          <SkeletonBox className="w-5 h-5 rounded-md" />
          <SkeletonBox className="h-5 w-48 rounded-md" />
          <SkeletonBox className="h-4 w-16 rounded ml-auto" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-x-hidden pb-2 pt-0.5">
          {[...Array(6)].map((_, i) => (
            <PropertyCardSkeleton key={i} viewType="horizontal" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. ACCOMMODATION DETAIL SKELETON (Accurately mirrors PublicAccommodationView)
// ============================================================================
export function AccommodationDetailSkeleton() {
  return (
    <div className="min-h-screen bg-mainBg flex flex-col w-full pb-24 animate-in fade-in">
      {/* Top Header Placeholder */}
      <div className="w-full bg-surface border-b border-cardBorder py-3 px-4 sm:px-8">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SkeletonBox className="w-9 h-9 rounded-xl" />
            <SkeletonBox className="h-5 w-48 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBox className="w-8 h-8 rounded-lg" />
            <SkeletonBox className="w-8 h-8 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-8 py-5 sm:py-7 flex flex-col gap-6">
        {/* Gallery Area */}
        <div className="w-full">
          {/* Desktop Mosaic Gallery */}
          <div className="hidden sm:grid grid-cols-4 gap-3 h-[420px] rounded-3xl overflow-hidden border border-cardBorder bg-surface p-2 shadow-xs">
            <SkeletonBox className="col-span-2 h-full rounded-2xl" />
            <div className="col-span-1 flex flex-col gap-3 h-full">
              <SkeletonBox className="flex-1 rounded-2xl" />
              <SkeletonBox className="flex-1 rounded-2xl" />
            </div>
            <div className="col-span-1 flex flex-col gap-3 h-full">
              <SkeletonBox className="flex-1 rounded-2xl" />
              <SkeletonBox className="flex-1 rounded-2xl" />
            </div>
          </div>

          {/* Mobile Swipe Gallery */}
          <div className="sm:hidden aspect-[4/3] w-full rounded-2xl border border-cardBorder overflow-hidden">
            <SkeletonBox className="w-full h-full rounded-2xl" />
          </div>
        </div>

        {/* 2-Column Responsive Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Main Info (Left 8 Cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Title & Badges */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <SkeletonBox className="h-5 w-20 rounded-md" />
                <SkeletonBox className="h-5 w-28 rounded-md" />
                <SkeletonBox className="h-5 w-16 rounded-md" />
              </div>
              <SkeletonBox className="h-8 w-3/4 rounded-lg mt-1" />
              <div className="flex items-center gap-2 mt-1">
                <SkeletonBox className="w-4 h-4 rounded-full" />
                <SkeletonBox className="h-4 w-1/3 rounded" />
              </div>
            </div>

            {/* Room Pricing Configurations */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <SkeletonBox className="h-5 w-40 rounded-md" />
              <div className="flex flex-col gap-2">
                <SkeletonBox className="h-10 w-full rounded-xl" />
                <SkeletonBox className="h-10 w-full rounded-xl" />
                <SkeletonBox className="h-10 w-full rounded-xl" />
              </div>
            </div>

            {/* Amenities Grid */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <SkeletonBox className="h-5 w-36 rounded-md" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-mainBg border border-cardBorder">
                    <SkeletonBox className="w-5 h-5 rounded-md shrink-0" />
                    <SkeletonBox className="h-4 w-20 rounded" />
                  </div>
                ))}
              </div>
            </div>

            {/* Overview / Description */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <SkeletonBox className="h-5 w-32 rounded-md" />
              <SkeletonBox className="h-4 w-full rounded mt-1" />
              <SkeletonBox className="h-4 w-11/12 rounded" />
              <SkeletonBox className="h-4 w-4/5 rounded" />
            </div>

            {/* Reviews Section */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <SkeletonBox className="h-5 w-44 rounded-md" />
                <SkeletonBox className="h-5 w-20 rounded-md" />
              </div>
              <div className="flex flex-col gap-3">
                <div className="p-4 rounded-xl bg-mainBg border border-cardBorder flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <SkeletonBox className="w-8 h-8 rounded-full" />
                    <div className="flex flex-col gap-1">
                      <SkeletonBox className="h-4 w-28 rounded" />
                      <SkeletonBox className="h-3 w-16 rounded" />
                    </div>
                  </div>
                  <SkeletonBox className="h-4 w-full rounded mt-1" />
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Booking Sidebar (Right 4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4 sticky top-20">
            <div className="bg-surface border border-cardBorder rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-baseline justify-between border-b border-cardBorder pb-4">
                <div className="flex flex-col gap-1">
                  <SkeletonBox className="h-3 w-20 rounded" />
                  <SkeletonBox className="h-8 w-32 rounded-lg" />
                </div>
                <SkeletonBox className="h-5 w-20 rounded-md" />
              </div>

              {/* Deposit / Period Badges */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-mainBg border border-cardBorder flex flex-col gap-1">
                  <SkeletonBox className="h-3 w-12 rounded" />
                  <SkeletonBox className="h-4 w-16 rounded" />
                </div>
                <div className="p-2.5 rounded-xl bg-mainBg border border-cardBorder flex flex-col gap-1">
                  <SkeletonBox className="h-3 w-12 rounded" />
                  <SkeletonBox className="h-4 w-16 rounded" />
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col gap-2.5 pt-2">
                <SkeletonBox className="h-12 w-full rounded-2xl" />
                <SkeletonBox className="h-11 w-full rounded-2xl" />
              </div>

              {/* Owner Info Snippet */}
              <div className="pt-3 border-t border-cardBorder flex items-center gap-3">
                <SkeletonBox className="w-10 h-10 rounded-full" />
                <div className="flex flex-col gap-1 flex-1">
                  <SkeletonBox className="h-4 w-28 rounded" />
                  <SkeletonBox className="h-3 w-20 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. TIFFIN CARD & DETAIL SKELETON
// ============================================================================
export function TiffinCardSkeleton() {
  return (
    <div className="bg-surface rounded-2xl border border-cardBorder shadow-xs flex flex-col overflow-hidden w-full h-[360px]">
      <div className="h-44 w-full bg-slate-200/80 dark:bg-slate-800/80 relative animate-pulse shrink-0 p-3 flex justify-between items-start">
        <SkeletonBox className="h-5 w-16 rounded-md bg-white/40 dark:bg-black/40" />
      </div>
      <div className="p-4 flex flex-col flex-grow gap-2.5">
        <div className="flex justify-between items-start gap-2">
          <SkeletonBox className="h-5 w-3/4 rounded-md" />
          <SkeletonBox className="h-5 w-10 rounded-md shrink-0" />
        </div>
        <SkeletonBox className="h-3.5 w-1/2 rounded" />
        <div className="flex items-center gap-2 mt-2">
          <SkeletonBox className="h-5 w-20 rounded-md" />
          <SkeletonBox className="h-5 w-16 rounded-md" />
        </div>
        <div className="mt-auto pt-3 border-t border-cardBorder flex items-center justify-between">
          <SkeletonBox className="h-5 w-20 rounded-md" />
          <SkeletonBox className="h-4 w-14 rounded" />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. FLATMATE CARD SKELETON
// ============================================================================
export function FlatmateCardSkeleton() {
  return (
    <div className="bg-surface rounded-2xl border border-cardBorder shadow-xs p-5 flex flex-col justify-between gap-4 h-[320px]">
      <div className="flex items-center gap-3">
        <SkeletonBox className="w-14 h-14 rounded-full shrink-0" />
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <SkeletonBox className="h-5 w-32 rounded" />
          <SkeletonBox className="h-3.5 w-20 rounded" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <SkeletonBox className="h-3.5 w-full rounded" />
        <SkeletonBox className="h-3.5 w-4/5 rounded" />
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <SkeletonBox className="h-5 w-16 rounded-full" />
        <SkeletonBox className="h-5 w-20 rounded-full" />
        <SkeletonBox className="h-5 w-14 rounded-full" />
      </div>
      <div className="border-t border-cardBorder pt-3 flex items-center justify-between">
        <SkeletonBox className="h-5 w-24 rounded" />
        <SkeletonBox className="h-8 w-24 rounded-xl" />
      </div>
    </div>
  );
}

// ============================================================================
// 6. OWNER DASHBOARD SKELETON (Accurately mirrors loaded OwnerDashboard.jsx)
// ============================================================================
export function OwnerDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-mainBg flex flex-col font-sans pb-16 animate-in fade-in">
      {/* Top Bar */}
      <header className="bg-surface border-b border-cardBorder sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SkeletonBox className="w-9 h-9 rounded-xl" />
          <SkeletonBox className="h-6 w-44 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBox className="h-8 w-28 rounded-xl" />
          <SkeletonBox className="w-9 h-9 rounded-full" />
        </div>
      </header>

      {/* Main Content Area */}
      <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-8 py-6 flex flex-col gap-6">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-surface border border-cardBorder rounded-2xl p-4 sm:p-5 flex flex-col gap-2 shadow-xs">
              <div className="flex items-center justify-between">
                <SkeletonBox className="h-3.5 w-20 rounded" />
                <SkeletonBox className="w-7 h-7 rounded-lg" />
              </div>
              <SkeletonBox className="h-7 w-28 rounded-lg mt-1" />
            </div>
          ))}
        </div>

        {/* Subscription Status Banner */}
        <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <SkeletonBox className="w-12 h-12 rounded-2xl shrink-0" />
            <div className="flex flex-col gap-1.5">
              <SkeletonBox className="h-5 w-48 rounded" />
              <SkeletonBox className="h-3.5 w-36 rounded" />
            </div>
          </div>
          <SkeletonBox className="h-10 w-32 rounded-xl" />
        </div>

        {/* Inquiries & Activity Section */}
        <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
          <div className="flex justify-between items-center pb-3 border-b border-cardBorder">
            <SkeletonBox className="h-5 w-40 rounded-md" />
            <SkeletonBox className="h-7 w-24 rounded-lg" />
          </div>
          <div className="flex flex-col divide-y divide-cardBorder">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SkeletonBox className="w-9 h-9 rounded-xl shrink-0" />
                  <div className="flex flex-col gap-1 min-w-0">
                    <SkeletonBox className="h-4 w-32 rounded" />
                    <SkeletonBox className="h-3 w-20 rounded" />
                  </div>
                </div>
                <SkeletonBox className="h-7 w-20 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. TIFFIN DETAIL SKELETON (Accurately mirrors ViewTiffin.jsx)
// ============================================================================
export function TiffinDetailSkeleton() {
  return (
    <div className="w-full min-h-screen bg-mainBg font-sans pb-28 lg:pb-12 animate-in fade-in">
      {/* Top Mobile Nav / Breadcrumbs */}
      <div className="w-full bg-surface border-b border-cardBorder py-3 px-4 sm:px-8">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SkeletonBox className="h-9 w-28 rounded-full" />
            <SkeletonBox className="hidden sm:block h-4 w-48 rounded" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBox className="w-9 h-9 rounded-full" />
            <SkeletonBox className="w-9 h-9 rounded-full" />
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] w-full mx-auto px-4 lg:px-8 mt-5 flex flex-col gap-6">
        {/* Hero Gallery Area */}
        <div className="w-full h-[280px] sm:h-[400px] lg:h-[440px] rounded-3xl overflow-hidden border border-cardBorder bg-surface relative">
          <SkeletonBox className="w-full h-full rounded-3xl" />
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Main Info (Left 8 Cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Header info card */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <SkeletonBox className="h-5 w-24 rounded-full" />
                <SkeletonBox className="h-5 w-28 rounded-full" />
                <SkeletonBox className="h-5 w-16 rounded-full" />
              </div>
              <SkeletonBox className="h-8 w-3/4 rounded-lg mt-1" />
              <div className="flex items-center gap-2">
                <SkeletonBox className="w-4 h-4 rounded-full" />
                <SkeletonBox className="h-4 w-1/3 rounded" />
              </div>
            </div>

            {/* Menu & Meal Plans */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <SkeletonBox className="h-6 w-36 rounded-md" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 bg-mainBg border border-cardBorder rounded-2xl flex flex-col gap-2">
                  <SkeletonBox className="h-4 w-28 rounded" />
                  <SkeletonBox className="h-6 w-20 rounded-md" />
                  <SkeletonBox className="h-3 w-36 rounded" />
                </div>
                <div className="p-4 bg-mainBg border border-cardBorder rounded-2xl flex flex-col gap-2">
                  <SkeletonBox className="h-4 w-28 rounded" />
                  <SkeletonBox className="h-6 w-20 rounded-md" />
                  <SkeletonBox className="h-3 w-36 rounded" />
                </div>
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <SkeletonBox className="h-5 w-32 rounded-md" />
              <SkeletonBox className="h-4 w-full rounded" />
              <SkeletonBox className="h-4 w-5/6 rounded" />
              <SkeletonBox className="h-4 w-2/3 rounded" />
            </div>

            {/* Service & Operational Details */}
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <SkeletonBox className="h-5 w-40 rounded-md" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="p-3 bg-mainBg border border-cardBorder rounded-xl flex flex-col gap-1">
                    <SkeletonBox className="h-3 w-16 rounded" />
                    <SkeletonBox className="h-4 w-24 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Sidebar (Right 4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4 sticky top-20">
            <div className="bg-surface border border-cardBorder rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-baseline justify-between border-b border-cardBorder pb-4">
                <div className="flex flex-col gap-1">
                  <SkeletonBox className="h-3 w-20 rounded" />
                  <SkeletonBox className="h-8 w-28 rounded-lg" />
                </div>
                <SkeletonBox className="h-5 w-20 rounded-md" />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3">
                <SkeletonBox className="h-12 w-full rounded-2xl" />
                <SkeletonBox className="h-11 w-full rounded-2xl" />
              </div>

              {/* Kitchen Provider snippet */}
              <div className="pt-3 border-t border-cardBorder flex items-center gap-3">
                <SkeletonBox className="w-11 h-11 rounded-full shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  <SkeletonBox className="h-4 w-32 rounded" />
                  <SkeletonBox className="h-3 w-24 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. USER PROFILE SKELETON (Accurately mirrors Profile.jsx)
// ============================================================================
export function UserProfileSkeleton() {
  return (
    <div className="w-full min-h-screen bg-mainBg flex flex-col items-center py-6 sm:py-8 px-4 font-sans pb-28 animate-in fade-in">
      <div className="w-full max-w-4xl flex flex-col gap-6">
        {/* Top Profile Card */}
        <div className="bg-surface border border-cardBorder rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <SkeletonBox className="w-24 h-24 sm:w-28 sm:h-28 rounded-full shrink-0" />
          <div className="flex flex-col items-center sm:items-start flex-1 min-w-0 gap-2">
            <div className="flex items-center gap-2.5">
              <SkeletonBox className="h-7 w-44 rounded-lg" />
              <SkeletonBox className="h-5 w-20 rounded-full" />
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <SkeletonBox className="h-8 w-48 rounded-xl" />
              <SkeletonBox className="h-8 w-36 rounded-xl" />
            </div>
          </div>
        </div>

        {/* 3 Metric Pills / Counters */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-surface border border-cardBorder rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 shadow-xs">
              <SkeletonBox className="h-3 w-20 rounded" />
              <SkeletonBox className="h-7 w-12 rounded-md" />
            </div>
          ))}
        </div>

        {/* Form / Preference Section Cards */}
        <div className="bg-surface border border-cardBorder rounded-3xl p-6 shadow-xs flex flex-col gap-5">
          <div className="flex items-center justify-between border-b border-cardBorder pb-4">
            <SkeletonBox className="h-6 w-44 rounded-md" />
            <SkeletonBox className="h-8 w-20 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <SkeletonBox className="h-3 w-24 rounded" />
                <SkeletonBox className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. GENERIC DETAIL VIEW SKELETON (Institutes, Events & Trips, Offers)
// ============================================================================
export function GenericDetailViewSkeleton() {
  return (
    <div className="min-h-screen bg-mainBg flex flex-col w-full pb-24 font-sans animate-in fade-in">
      {/* Top Bar */}
      <div className="w-full bg-surface border-b border-cardBorder py-3 px-4 sm:px-8">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between">
          <SkeletonBox className="h-9 w-28 rounded-full" />
          <SkeletonBox className="w-9 h-9 rounded-full" />
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-8 py-6 flex flex-col gap-6">
        {/* Banner Area */}
        <div className="w-full h-[260px] sm:h-[380px] rounded-3xl overflow-hidden border border-cardBorder bg-surface">
          <SkeletonBox className="w-full h-full rounded-3xl" />
        </div>

        {/* 2-Column Responsive Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <SkeletonBox className="h-5 w-24 rounded-full" />
              <SkeletonBox className="h-8 w-3/4 rounded-lg mt-1" />
              <SkeletonBox className="h-4 w-1/3 rounded" />
            </div>

            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <SkeletonBox className="h-5 w-36 rounded-md" />
              <SkeletonBox className="h-4 w-full rounded" />
              <SkeletonBox className="h-4 w-11/12 rounded" />
              <SkeletonBox className="h-4 w-4/5 rounded" />
            </div>

            <div className="bg-surface border border-cardBorder rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <SkeletonBox className="h-5 w-40 rounded-md" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="p-3 bg-mainBg border border-cardBorder rounded-xl flex flex-col gap-1">
                    <SkeletonBox className="h-3 w-16 rounded" />
                    <SkeletonBox className="h-4 w-24 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4 sticky top-20">
            <div className="bg-surface border border-cardBorder rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
              <SkeletonBox className="h-8 w-32 rounded-lg" />
              <SkeletonBox className="h-12 w-full rounded-2xl" />
              <SkeletonBox className="h-11 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


import { supabase } from "./supabase";

let hasRunCheckThisSession = false;

/**
 * Checks for expired subscriptions with auto_delist_on_expiry enabled and updates their status to 'delisted'.
 * First tries the Supabase RPC, falls back to direct client updates.
 */
export const runAutoDelistCheck = async (force = false) => {
  if (hasRunCheckThisSession && !force) return;
  hasRunCheckThisSession = true;

  try {
    const { data, error } = await supabase.rpc("check_and_auto_delist_expired_listings");
    if (!error) {
      return data || 0;
    }

    // Fallback: direct client-side update if RPC is not yet registered in Supabase
    const todayStr = new Date().toISOString().split("T")[0];

    const { data: expiredSubs, error: subsErr } = await supabase
      .from("listing_subscriptions")
      .select("id, module_type, listing_id, event_trip_id, institute_id, offer_id, tiffin_id, expiry_date, auto_delist_on_expiry")
      .eq("auto_delist_on_expiry", true)
      .lt("expiry_date", todayStr);

    if (subsErr || !expiredSubs || expiredSubs.length === 0) return 0;

    // Check non-expired active subscriptions to prevent delisting renewed listings
    const { data: activeSubs } = await supabase
      .from("listing_subscriptions")
      .select("listing_id, event_trip_id, institute_id, offer_id, tiffin_id")
      .eq("is_active", true)
      .gte("expiry_date", todayStr);

    const activeEntityIds = new Set();
    (activeSubs || []).forEach((s) => {
      const eid = s.listing_id || s.event_trip_id || s.institute_id || s.offer_id || s.tiffin_id;
      if (eid) activeEntityIds.add(eid);
    });

    const pgsToDelist = [];
    const eventsToDelist = [];
    const institutesToDelist = [];
    const offersToDelist = [];
    const tiffinsToDelist = [];
    const subsToDeactivate = [];

    expiredSubs.forEach((s) => {
      subsToDeactivate.push(s.id);
      const mod = s.module_type || "accommodation";
      const entityId = s.listing_id || s.event_trip_id || s.institute_id || s.offer_id || s.tiffin_id;

      if (entityId && !activeEntityIds.has(entityId)) {
        if (mod === "accommodation" && s.listing_id) pgsToDelist.push(s.listing_id);
        else if (mod === "event_trip" && s.event_trip_id) eventsToDelist.push(s.event_trip_id);
        else if (mod === "institute" && s.institute_id) institutesToDelist.push(s.institute_id);
        else if (mod === "offer" && s.offer_id) offersToDelist.push(s.offer_id);
        else if (mod === "tiffin" && s.tiffin_id) tiffinsToDelist.push(s.tiffin_id);
      }
    });

    const updates = [];
    if (pgsToDelist.length > 0) {
      updates.push(supabase.from("pg_flat_listings").update({ status: "delisted" }).in("id", pgsToDelist).eq("status", "active"));
    }
    if (eventsToDelist.length > 0) {
      updates.push(supabase.from("events_and_trips").update({ status: "delisted" }).in("id", eventsToDelist).eq("status", "active"));
    }
    if (institutesToDelist.length > 0) {
      updates.push(supabase.from("institutes_directory").update({ status: "delisted" }).in("id", institutesToDelist).eq("status", "active"));
    }
    if (offersToDelist.length > 0) {
      updates.push(supabase.from("local_offers").update({ status: "delisted" }).in("id", offersToDelist).eq("status", "active"));
    }
    if (tiffinsToDelist.length > 0) {
      updates.push(supabase.from("tiffin_services").update({ status: "delisted" }).in("id", tiffinsToDelist).eq("status", "active"));
    }
    if (subsToDeactivate.length > 0) {
      updates.push(supabase.from("listing_subscriptions").update({ is_active: false }).in("id", subsToDeactivate));
    }

    if (updates.length > 0) {
      await Promise.allSettled(updates);
    }

    return pgsToDelist.length + eventsToDelist.length + institutesToDelist.length + offersToDelist.length + tiffinsToDelist.length;
  } catch (err) {
    console.warn("[runAutoDelistCheck] Error running auto-delist check:", err);
    return 0;
  }
};

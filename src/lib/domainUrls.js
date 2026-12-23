export const getLiveListingUrl = (listingId) => {
  if (!listingId) return "#";
  if (typeof window === "undefined") return `/accommodations/view/${listingId}`;

  const { hostname, port, protocol } = window.location;

  // Local development / LAN environments: PG portal runs on 5175, student app runs on 5173
  if (port === "5175") {
    return `${protocol}//${hostname}:5173/accommodations/view/${listingId}`;
  }
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return `${protocol}//${hostname}:5173/accommodations/view/${listingId}`;
  }

  // Production PG Subdomain -> Main Domain
  if (hostname === "pg.bachelorbase.com") {
    return `https://bachelorbase.com/accommodations/view/${listingId}`;
  }

  // Any other bachelorbase domain (e.g. pg.staging.bachelorbase.com or bachelorbase.com)
  if (hostname.includes("bachelorbase.com")) {
    if (hostname.startsWith("pg.")) {
      return `https://${hostname.replace(/^pg\./, "")}/accommodations/view/${listingId}`;
    }
    return `https://bachelorbase.com/accommodations/view/${listingId}`;
  }

  // Fallback for custom domains starting with 'pg.'
  if (hostname.startsWith("pg.")) {
    const mainHost = hostname.replace(/^pg\./, "");
    return `${protocol}//${mainHost}${port ? `:${port}` : ""}/accommodations/view/${listingId}`;
  }

  // Default relative link for single-domain setups
  return `/accommodations/view/${listingId}`;
};

/**
 * scrollRestorationEngine.js
 * 
 * Production-grade Scroll & Tab State Restoration Engine.
 * Provides millimeter-accurate scroll restoration across route transitions,
 * in-app back navigation, and multi-stack mobile bottom tab switching.
 * 
 * Key guarantees:
 * 1. Hard page reload (F5 / browser refresh) starts 100% fresh (top 0, 0, clean caches).
 * 2. Route transitions freeze scroll updates, preventing DOM unmount resets from wiping saved positions.
 * 3. Exact scroll positions are locked BEFORE navigation occurs.
 * 4. Height-aware restoration loop tracks asynchronous DOM expansion, images, and reflows.
 */

const SCROLL_REGISTRY_KEY = "bb_scroll_registry";
const TAB_STATE_KEY = "bb_tab_state";
const REGISTRY_EXPIRY_MS = 6 * 60 * 60 * 1000; // 6 hours

// In-memory scroll registry cache: { [fullPath]: { y: number, time: number } }
let scrollRegistry = {};
let isRestoringScroll = false;
let isTransitioning = false;
let navigationRestoreAllowed = true;
let transitionTimeout = null;
let scrollListenerAttached = false;
let currentActivePath = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";

/**
 * Controls whether scroll restoration is permitted for the current navigation.
 * True for back navigation (POP), in-app back (fromDetail), and mobile tab switches;
 * False for fresh forward navigation (PUSH) so clicking a listing always opens at the top.
 */
export const setNavigationRestoreAllowed = (allowed) => {
  navigationRestoreAllowed = Boolean(allowed);
};

export const isNavigationRestoreAllowed = () => navigationRestoreAllowed;

// Bottom navigation tabs configuration
const TAB_ROOTS = {
  home: "/",
  explore: "/explore",
  list: "/list-property",
  saved: "/favorites",
  profile: "/profile",
};

let lastTabPaths = { ...TAB_ROOTS };

/**
 * Detect whether the current page load is a browser reload/refresh (F5, reload button).
 */
export const isPageReload = () => {
  if (typeof window === "undefined") return false;
  try {
    const navEntries = performance.getEntriesByType("navigation");
    if (navEntries && navEntries.length > 0) {
      return navEntries[0].type === "reload";
    }
    return Boolean(
      window.performance &&
      window.performance.navigation &&
      window.performance.navigation.type === 1
    );
  } catch (e) {
    return false;
  }
};

/**
 * Check if the engine is currently busy restoring scroll or transitioning routes.
 * When true, pages should not capture scroll resets or record 0.
 */
export const isEngineBusy = () => isRestoringScroll || isTransitioning;

/**
 * Start a route transition freeze.
 * Captures the current scroll position of the outgoing route before any unmounting occurs,
 * and ignores programmatic scroll events during DOM swap.
 */
export const startRouteTransition = (fromPath = null) => {
  if (typeof window === "undefined") return;

  const sourcePath = fromPath || currentActivePath;
  const currentY = window.scrollY || document.documentElement.scrollTop || 0;

  if (sourcePath && currentY > 0) {
    scrollRegistry[sourcePath] = {
      y: currentY,
      time: Date.now(),
    };
    persistRegistry();
  }

  isTransitioning = true;
  if (transitionTimeout) clearTimeout(transitionTimeout);
  transitionTimeout = setTimeout(() => {
    isTransitioning = false;
  }, 1000);
};

/**
 * End a route transition freeze once the target page has mounted.
 */
export const endRouteTransition = () => {
  isTransitioning = false;
  if (transitionTimeout) {
    clearTimeout(transitionTimeout);
    transitionTimeout = null;
  }
};

// Load persisted registry from sessionStorage
const initEngine = () => {
  if (typeof window === "undefined") return;

  // On page reload, the user explicitly wants a fresh state. Wipe old state immediately.
  if (isPageReload()) {
    try {
      sessionStorage.removeItem(SCROLL_REGISTRY_KEY);
      sessionStorage.removeItem(TAB_STATE_KEY);
      sessionStorage.removeItem("bb_home_browse_context");
      sessionStorage.removeItem("bb_explore_browse_context");
    } catch (e) {}
    scrollRegistry = {};
    lastTabPaths = { ...TAB_ROOTS };
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (e) {}
    attachScrollListener();
    return;
  }

  try {
    const raw = sessionStorage.getItem(SCROLL_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const now = Date.now();
      const valid = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v.y === "number" && now - (v.time || 0) < REGISTRY_EXPIRY_MS) {
          valid[k] = v;
        }
      }
      scrollRegistry = valid;
    }
  } catch (e) {
    scrollRegistry = {};
  }

  try {
    const rawTab = sessionStorage.getItem(TAB_STATE_KEY);
    if (rawTab) {
      const parsedTab = JSON.parse(rawTab);
      if (parsedTab && typeof parsedTab === "object") {
        lastTabPaths = { ...TAB_ROOTS, ...parsedTab };
      }
    }
  } catch (e) {
    lastTabPaths = { ...TAB_ROOTS };
  }

  attachScrollListener();
};

let saveDebounceTimer = null;
const persistRegistry = () => {
  if (typeof window === "undefined") return;
  if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    try {
      sessionStorage.setItem(SCROLL_REGISTRY_KEY, JSON.stringify(scrollRegistry));
    } catch (e) {}
  }, 100);
};

const persistTabState = () => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(TAB_STATE_KEY, JSON.stringify(lastTabPaths));
  } catch (e) {}
};

// Continuous passive scroll listener with requestAnimationFrame throttling
const attachScrollListener = () => {
  if (scrollListenerAttached || typeof window === "undefined") return;
  scrollListenerAttached = true;

  let rafScheduled = false;

  window.addEventListener(
    "scroll",
    () => {
      // Do not capture scroll when engine is actively applying scroll restoration or transitioning
      if (isRestoringScroll || isTransitioning) return;

      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(() => {
          rafScheduled = false;
          if (isRestoringScroll || isTransitioning) return;

          const y = window.scrollY || document.documentElement.scrollTop || 0;
          const fullPath = window.location.pathname + window.location.search;
          currentActivePath = fullPath;

          // Never overwrite an existing positive scroll with 0 while busy or immediately after navigation
          if (y === 0 && scrollRegistry[fullPath]?.y > 0 && isEngineBusy()) {
            return;
          }

          scrollRegistry[fullPath] = {
            y: Math.max(0, y),
            time: Date.now(),
          };
          persistRegistry();
        });
      }
    },
    { passive: true }
  );

  // When browser back/forward or history navigation is triggered
  window.addEventListener("popstate", () => {
    startRouteTransition();
  });
};

// Determine which bottom tab stack a pathname belongs to
export const getTabForPath = (pathname = "") => {
  if (
    !pathname ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
  ) {
    return null;
  }
  if (pathname.startsWith("/explore") || pathname.startsWith("/things-to-do")) {
    return "explore";
  }
  if (pathname.startsWith("/list-property")) {
    return "list";
  }
  if (pathname.startsWith("/favorites")) {
    return "saved";
  }
  if (
    pathname.startsWith("/profile") ||
    pathname.startsWith("/owner-dashboard") ||
    pathname.startsWith("/settings")
  ) {
    return "profile";
  }
  if (
    pathname === "/" ||
    pathname.startsWith("/accommodations") ||
    pathname.startsWith("/tiffins") ||
    pathname.startsWith("/flatmates") ||
    pathname.startsWith("/institutes") ||
    pathname.startsWith("/location")
  ) {
    return "home";
  }
  return null;
};

// Record active path for route transitions and tab memory
export const recordActivePath = (pathname, search = "") => {
  const fullPath = pathname + (search || "");
  currentActivePath = fullPath;
  const tab = getTabForPath(pathname);
  if (tab && TAB_ROOTS[tab]) {
    lastTabPaths[tab] = fullPath;
    persistTabState();
  }
};

// Get the last known path for a tab stack
export const getTabRoute = (tabKey) => {
  if (tabKey === "home") return "/";
  const saved = lastTabPaths[tabKey];
  if (
    saved &&
    (saved.startsWith("/login") ||
      saved.startsWith("/register") ||
      saved.startsWith("/forgot-password") ||
      saved.startsWith("/reset-password") ||
      saved.startsWith("/events") ||
      saved.startsWith("/trips"))
  ) {
    return TAB_ROOTS[tabKey] || "/";
  }
  return saved || TAB_ROOTS[tabKey] || "/";
};

// Reset a tab stack to its root
export const resetTabToRoot = (tabKey) => {
  if (TAB_ROOTS[tabKey]) {
    lastTabPaths[tabKey] = TAB_ROOTS[tabKey];
    persistTabState();
  }
};

/**
 * Lock scroll for a path with absolute guarantee before a navigation begins.
 */
export const lockScrollForPath = (path, y = null) => {
  if (!path) return;
  const scrollY = typeof y === "number" ? y : (typeof window !== "undefined" ? window.scrollY : 0);
  if (scrollY > 0) {
    scrollRegistry[path] = {
      y: scrollY,
      time: Date.now(),
    };
    persistRegistry();
  }
};

// Record scroll manually
export const recordScroll = (path, y) => {
  if (typeof window === "undefined") return;
  const fullPath = path || (window.location.pathname + window.location.search);
  const scrollY = typeof y === "number" ? y : window.scrollY;

  // Rule: Do not overwrite an existing positive scroll with 0 while engine is busy
  if (scrollY === 0 && (isRestoringScroll || isTransitioning)) {
    return;
  }

  // If path already has a positive scroll position and incoming y is 0 during transition or unmount, protect it
  if (scrollY === 0 && scrollRegistry[fullPath] && scrollRegistry[fullPath].y > 0 && isEngineBusy()) {
    return;
  }

  scrollRegistry[fullPath] = {
    y: Math.max(0, scrollY),
    time: Date.now(),
  };
  persistRegistry();
};

// Get saved scroll for a route
export const getSavedScroll = (path) => {
  const fullPath = path || (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/");
  const entry = scrollRegistry[fullPath];
  if (entry && typeof entry.y === "number") {
    return entry.y;
  }
  return null;
};

// Clear saved scroll for a route
export const clearSavedScroll = (path) => {
  const fullPath = path || (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/");
  delete scrollRegistry[fullPath];
  persistRegistry();
};

/**
 * Height-aware, Millimeter-Accurate Scroll Restorer Loop
 * Continuously applies target scroll position across layout reflows,
 * dynamic image loads, and asynchronous DOM expansion.
 */
let activeRestoreCleanup = null;

export const cancelActiveScrollRestore = () => {
  if (activeRestoreCleanup) {
    activeRestoreCleanup();
    activeRestoreCleanup = null;
  }
};

export const restoreScrollForRoute = (path, preferredY = null) => {
  if (typeof window === "undefined") return;

  // Never restore scroll on forward PUSH navigations (e.g. clicking a listing again)
  if (!navigationRestoreAllowed) {
    cancelActiveScrollRestore();
    return;
  }

  cancelActiveScrollRestore();

  const fullPath = path || (window.location.pathname + window.location.search);
  const targetY = typeof preferredY === "number" ? preferredY : getSavedScroll(fullPath);

  if (typeof targetY !== "number" || targetY <= 0) {
    return;
  }

  isRestoringScroll = true;
  let userInterrupted = false;
  let rafId = null;
  let observer = null;
  let consecutiveMatches = 0;

  // Only cancel if user performs explicit scrolling gestures (not navigation clicks!)
  const onWheel = (e) => {
    if (Math.abs(e.deltaY) > 5) {
      userInterrupted = true;
      cleanup();
    }
  };

  const onTouchMove = () => {
    userInterrupted = true;
    cleanup();
  };

  const onKeyDown = (e) => {
    const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
    if (scrollKeys.includes(e.key)) {
      userInterrupted = true;
      cleanup();
    }
  };

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (observer) observer.disconnect();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKeyDown);
    activeRestoreCleanup = null;
    isRestoringScroll = false;
    endRouteTransition();
  };

  activeRestoreCleanup = cleanup;

  // Add interaction listeners after a short grace period (120ms) so navigation click/touch doesn't abort
  setTimeout(() => {
    if (!userInterrupted && isRestoringScroll) {
      window.addEventListener("wheel", onWheel, { passive: true, once: true });
      window.addEventListener("touchmove", onTouchMove, { passive: true, once: true });
      window.addEventListener("keydown", onKeyDown, { passive: true, once: true });
    }
  }, 120);

  const startTime = performance.now();
  const MAX_RESTORE_DURATION = 2000; // 2.0 seconds maximum layout tracking

  const attemptScroll = () => {
    if (userInterrupted) return;

    const docHeight = Math.max(
      document.documentElement ? document.documentElement.scrollHeight : 0,
      document.body ? document.body.scrollHeight : 0,
      0
    );
    const maxScroll = Math.max(0, docHeight - window.innerHeight);

    // Apply scroll clamped to currently available height
    const currentY = window.scrollY || document.documentElement.scrollTop || 0;
    const applyY = Math.min(targetY, maxScroll);

    if (Math.abs(currentY - targetY) > 0.5 && applyY > 0) {
      window.scrollTo({
        top: applyY,
        left: 0,
        behavior: "instant",
      });
      if (document.documentElement) document.documentElement.scrollTop = applyY;
      if (document.body) document.body.scrollTop = applyY;
    }

    // Check if we've successfully reached the target position (millimeter precision)
    const afterY = window.scrollY || document.documentElement.scrollTop || 0;
    if (Math.abs(afterY - targetY) <= 1 && docHeight >= targetY + 20) {
      consecutiveMatches++;
      // Hold target scroll across 3 consecutive animation frames to prevent image pops from shifting it
      if (consecutiveMatches >= 3) {
        cleanup();
        return;
      }
    } else {
      consecutiveMatches = 0;
    }

    // If within time limit, schedule next frame to handle newly rendering content
    if (performance.now() - startTime < MAX_RESTORE_DURATION) {
      rafId = requestAnimationFrame(attemptScroll);
    } else {
      cleanup();
    }
  };

  // ResizeObserver to react immediately to cards/images popping into DOM
  if (typeof ResizeObserver !== "undefined" && document.body) {
    observer = new ResizeObserver(() => {
      if (!userInterrupted && isRestoringScroll) {
        attemptScroll();
      }
    });
    observer.observe(document.body);
    if (document.documentElement && document.documentElement !== document.body) {
      observer.observe(document.documentElement);
    }
  }

  // Immediate attempt
  attemptScroll();

  // Next frame attempt
  rafId = requestAnimationFrame(attemptScroll);
};

// Initialize on module load
initEngine();

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import {
  recordActivePath,
  getSavedScroll,
  clearSavedScroll,
  restoreScrollForRoute,
  cancelActiveScrollRestore,
  setNavigationRestoreAllowed,
  startRouteTransition,
  endRouteTransition,
  isPageReload,
} from "../../lib/scrollRestorationEngine";

/**
 * ScrollToTop
 * Coordinates route transitions with the central scroll restoration engine:
 * - On full page reload (F5 / refresh): ensures a completely fresh start at top (0, 0).
 * - On backward navigation (POP / in-app Back fromDetail) or mobile tab switch: restores exact scroll position.
 * - On forward navigation (PUSH, e.g. clicking any listing again): clears stale scroll for that route and opens at top (0, 0).
 * - Keeps mobile bottom tab stack memory synchronized.
 */
export default function ScrollToTop() {
  const location = useLocation();
  const navType = useNavigationType();
  const prevPathRef = useRef(location.pathname + location.search);
  const isInitialMount = useRef(true);

  useEffect(() => {
    // Disable browser default scroll restoration to avoid erratic fighting
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    const currentFullPath = location.pathname + location.search;
    const prevFullPath = prevPathRef.current;

    const scrollToTopInstant = () => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    };

    // 1. If this is a page reload, enforce fresh state at the top
    if (isInitialMount.current && isPageReload()) {
      isInitialMount.current = false;
      prevPathRef.current = currentFullPath;
      setNavigationRestoreAllowed(false);
      cancelActiveScrollRestore();
      scrollToTopInstant();
      return;
    }
    isInitialMount.current = false;

    // 2. Start transition freeze so outgoing route's scroll is safely locked before DOM swap
    if (prevFullPath && prevFullPath !== currentFullPath) {
      startRouteTransition(prevFullPath);
    }
    prevPathRef.current = currentFullPath;

    // 3. Keep mobile bottom tab stack memory synchronized
    recordActivePath(location.pathname, location.search);

    // 3b. In-page tab switch on Home (e.g. switching PG / Flats / Offers / Tiffins):
    // Keep the exact current scroll position completely stable — do not jump up or down.
    if (location.state?.preserveHomeScroll) {
      setNavigationRestoreAllowed(false);
      cancelActiveScrollRestore();
      endRouteTransition();
      return;
    }

    // 4. Only restore scroll on backward navigation (POP / in-app Back) or bottom tab switches.
    //    Forward PUSH navigations (e.g. clicking a listing again) always open fresh at the top.
    const shouldRestore =
      navType === "POP" ||
      Boolean(location.state?.fromDetail) ||
      Boolean(location.state?.fromTabSwitch);

    setNavigationRestoreAllowed(shouldRestore);

    if (!shouldRestore) {
      cancelActiveScrollRestore();
      clearSavedScroll(currentFullPath);
      scrollToTopInstant();
      endRouteTransition();
      return;
    }

    const savedY = getSavedScroll(currentFullPath);

    if (typeof savedY === "number" && savedY > 0) {
      // Returning to a page that was previously scrolled -> restore millimeter accuracy
      restoreScrollForRoute(currentFullPath, savedY);
    } else {
      scrollToTopInstant();
      endRouteTransition();
    }
  }, [location.pathname, location.search, navType, location.state]);

  return null;
}

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import {
  recordActivePath,
  getSavedScroll,
  restoreScrollForRoute,
  startRouteTransition,
  isPageReload,
} from "../../lib/scrollRestorationEngine";

/**
 * ScrollToTop
 * Coordinates route transitions with the central scroll restoration engine:
 * - On full page reload (F5 / refresh): ensures a completely fresh start at top (0, 0).
 * - On route transition (POP or tab switch): restores millimeter-accurate scroll for returning routes.
 * - On new route navigation: scrolls cleanly to top.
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

    // 1. If this is a page reload, enforce fresh state at the top
    if (isInitialMount.current && isPageReload()) {
      isInitialMount.current = false;
      prevPathRef.current = currentFullPath;
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      return;
    }
    isInitialMount.current = false;

    // 2. Start transition freeze so outgoing route is safely locked and DOM swapping doesn't zero it
    if (prevFullPath && prevFullPath !== currentFullPath) {
      startRouteTransition(prevFullPath);
    }
    prevPathRef.current = currentFullPath;

    // 3. Keep mobile bottom tab stack memory synchronized
    recordActivePath(location.pathname, location.search);

    // 4. Check if we have a saved scroll position for the incoming route
    const savedY = getSavedScroll(currentFullPath);

    if (typeof savedY === "number" && savedY > 0) {
      // Returning to a page that was previously scrolled -> restore millimeter accuracy
      restoreScrollForRoute(currentFullPath, savedY);
    } else {
      // Brand new route navigation -> clean top
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }
    }
  }, [location.pathname, location.search, navType, location.state]);

  return null;
}

import React from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/global/Navbar";
import Footer from "../components/global/Footer";
import { Home, Compass, Heart, User, Plus } from "lucide-react";
import {
  getTabForPath,
  getTabRoute,
  resetTabToRoot,
  clearSavedScroll,
  lockScrollForPath,
  startRouteTransition,
} from "../lib/scrollRestorationEngine";

const MobileBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const navItems = [
    { key: "home", label: "Home", path: "/", rootPath: "/", icon: Home },
    { key: "explore", label: "Explore", path: "/explore", rootPath: "/explore", icon: Compass },
    { key: "list", label: "List", path: "/list-property", rootPath: "/list-property", icon: Plus, isFab: true },
    { key: "saved", label: "Saved", path: "/favorites", rootPath: "/favorites", icon: Heart },
    { key: "profile", label: "Profile", path: "/profile", rootPath: "/profile", icon: User },
  ];

  // Auth pages must NEVER highlight any bottom navigation tab (Home, Explore, Saved, Profile remain unselected)
  const isAuthRoute =
    path === "/login" ||
    path === "/register" ||
    path === "/forgot-password" ||
    path === "/reset-password";

  // Strict check: location.pathname === tab.path without inspecting searchParams or ?redirect=
  const activeIndex = isAuthRoute
    ? -1
    : navItems.findIndex((item) => {
        if (item.key === "explore") {
          return path === "/explore" || path === "/things-to-do";
        }
        return path === item.path;
      });

  const currentTab = activeIndex !== -1 ? navItems[activeIndex]?.key : null;

  const handleTabClick = (e, item) => {
    e.preventDefault();
    if (item.isFab) {
      navigate(item.rootPath);
      return;
    }

    const currentY = window.scrollY || document.documentElement.scrollTop || 0;
    const currentFullPath = location.pathname + location.search;
    lockScrollForPath(currentFullPath, currentY);
    startRouteTransition(currentFullPath);

    if (currentTab && item.key === currentTab) {
      // User tapped the already-active tab
      const isAtRoot = path === item.rootPath;
      if (!isAtRoot) {
        // Pop back to root of this tab stack
        resetTabToRoot(item.key);
        navigate(item.rootPath, { replace: true });
      } else {
        // Already at root of this tab stack -> smooth scroll to top
        clearSavedScroll(location.pathname + location.search);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      // Switching to a different tab stack -> restore its last active route with replace to avoid history pollution.
      // Home tab always navigates cleanly directly to "/" to prevent flashing intermediate routes.
      const targetRoute = item.key === "home" ? "/" : getTabRoute(item.key);
      navigate(targetRoute, { replace: true, state: { fromTabSwitch: true } });
    }
  };

  return (
    <div className="lg:hidden fixed bottom-0 left-0 w-full z-[100] pb-[max(0rem,env(safe-area-inset-bottom))] bg-mainBg">
      <div className="relative flex items-center w-full h-[72px] z-10 bg-surface/90 backdrop-blur-2xl border-t border-cardBorder shadow-[0_-10px_40px_rgba(0,0,0,0.08)]">
        
        {/* --- WHATSAPP-STYLE FLAT PILL INDICATOR --- */}
        <div
          className="absolute top-[10px] left-0 h-[32px] w-1/5 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] z-0"
          style={{
            transform: `translateX(${activeIndex === -1 ? 0 : activeIndex * 100}%)`,
            opacity: activeIndex === -1 || navItems[activeIndex]?.isFab ? 0 : 1,
          }}
        >
          {/* Exactly 64x32 capsule that strictly wraps the icon, explicitly detaching from the text below */}
          <div className="w-[64px] h-[32px] bg-[#5B4EE4]/15 dark:bg-[#5B4EE4]/25 rounded-full transition-colors" />
        </div>

        {navItems.map((item, index) => {
          const isActive = index === activeIndex;
          const Icon = item.icon;

          // --- ORGASMIC PERFECT CUTOUT FAB ---
          if (item.isFab) {
            return (
              <div key="fab" className="flex-1 flex justify-center items-center relative h-full z-20">
                {/* The Cutout Notch (bg-mainBg creates the illusion of a bite taken out of the nav) */}
                <div className="absolute -top-[26px] w-[70px] h-[70px] bg-mainBg rounded-full flex items-center justify-center border-t border-cardBorder shadow-[0_-8px_16px_rgba(0,0,0,0.05)]">
                  <Link
                    to={item.rootPath}
                    className="relative z-10 w-[54px] h-[54px] bg-gradient-to-tr from-[#5B4EE4] to-[#8B5CF6] rounded-full flex items-center justify-center shadow-[0_8px_24px_rgba(91,78,228,0.4)] text-white transform transition-all active:scale-90 hover:scale-105"
                  >
                    <Plus size={28} strokeWidth={3} />
                  </Link>
                </div>
              </div>
            );
          }

          return (
            <button
              key={item.label}
              onClick={(e) => handleTabClick(e, item)}
              // pt-[10px] perfectly aligns the 32px icon container directly over the 32px pill
              className="flex-1 flex flex-col items-center justify-start relative z-10 transition-transform active:scale-95 h-full pt-[10px] bg-transparent border-0 cursor-pointer"
            >
              <div className="flex items-center justify-center h-[32px] w-full relative">
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={`transition-colors duration-300 relative z-10 ${
                    isActive ? "text-[#5B4EE4] dark:text-[#7E73ED]" : "text-secondaryText"
                  }`}
                  // Fills the Heart dynamically for a premium touch
                  fill={isActive ? (item.label === "Saved" ? "currentColor" : "none") : "none"}
                />
              </div>
              
              {/* Text explicitly separated from the pill by margin */}
              <span
                className={`text-[10px] mt-1 leading-none tracking-wide transition-colors duration-300 ${
                  isActive
                    ? "font-black text-[#5B4EE4] dark:text-[#7E73ED]"
                    : "font-bold text-secondaryText"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default function MainLayout() {
  const location = useLocation();
  const isAuthPage =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password" ||
    location.pathname === "/reset-password";

  return (
    <div className="min-h-screen flex flex-col bg-mainBg text-primaryText transition-colors duration-200 relative">
      <Navbar />
      <main className={`grow w-full ${isAuthPage ? "pb-20 lg:pb-0" : "pb-28 lg:pb-12"}`}>
        <Outlet />
      </main>
      {!isAuthPage && <Footer />}
      <MobileBottomNav />
    </div>
  );
}
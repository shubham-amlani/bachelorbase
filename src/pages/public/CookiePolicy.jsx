import React from "react";
import { Link } from "react-router-dom";

export default function CookiePolicy() {
  return (
    <div className="w-full min-h-screen bg-mainBg text-primaryText font-sans py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Navigation link */}
        <div className="mb-8">
          <Link
            to="/"
            className="text-xs font-semibold text-[#5B4EE4] hover:underline inline-flex items-center gap-1"
          >
            &larr; Back to Home
          </Link>
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-primaryText mb-2">
          Cookie Policy
        </h1>
        <p className="text-xs sm:text-sm text-secondaryText mb-10 pb-6 border-b border-cardBorder">
          Last updated: November 13, 2026
        </p>

        {/* Content body */}
        <div className="space-y-8 text-sm sm:text-base leading-relaxed text-secondaryText">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">1. What Are Cookies and Local Storage?</h2>
            <p>
              Cookies are small text files placed on your computer or mobile device when you visit a website. Modern web applications also make use of local storage (localStorage and sessionStorage) to store essential data directly in your browser.
            </p>
            <p>
              These technologies allow the website to remember your actions, preferences, and login status over a period of time, so you don't have to re-enter them whenever you come back or navigate from one page to another.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">2. How BachelorBase Uses Cookies and Browser Storage</h2>
            <p>
              BachelorBase uses cookies and browser local storage strictly for basic functionality and user convenience. Specifically, we use them for:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>User Authentication:</strong> We store session tokens provided by our authentication system (Supabase) to keep you securely signed in to your account while browsing.
              </li>
              <li>
                <strong>Display Theme:</strong> We save your selected theme preference (light mode or dark mode) in your browser's local storage so the website displays in your preferred style on subsequent visits.
              </li>
              <li>
                <strong>Navigation and Search State:</strong> When browsing listings and viewing a specific PG, flat, or tiffin detail page, we temporarily remember your active category tab and scroll position. When you click back, you return to the exact spot in the list where you left off.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">3. Third-Party Cookies and Tracking</h2>
            <p>
              We do not use third-party advertising cookies, behavioural cross-site tracking pixels, or data broker scripts. We do not track you across other websites or sell your browsing activity to third-party ad networks.
            </p>
            <p>
              We integrate Google Maps to display property and institute locations. Google may set cookies related to maps functionality in accordance with Google's own privacy policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">4. Managing and Disabling Cookies</h2>
            <p>
              Most web browsers allow you to control cookies through their settings. You can choose to block cookies or delete existing cookies from your browser history.
            </p>
            <p>
              Please note that if you disable cookies and local storage entirely, you may not be able to log in to your account, save favorite listings, or retain your dark/light theme preference.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-cardBorder">
            <h2 className="text-xl font-bold text-primaryText">5. Contact Information</h2>
            <p>
              If you have any questions regarding our use of cookies or browser storage, please reach out:
            </p>
            <ul className="space-y-1 text-sm">
              <li><strong>Email:</strong> <a href="mailto:support@bachelorbase.in" className="text-[#5B4EE4] hover:underline">support@bachelorbase.in</a></li>
              <li><strong>Phone / WhatsApp:</strong> <a href="tel:+919313286974" className="text-[#5B4EE4] hover:underline">+91 93132 86974</a></li>
              <li><strong>Location:</strong> Jetpur, Gujarat, India</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

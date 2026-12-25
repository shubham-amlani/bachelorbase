import React from "react";
import { Link } from "react-router-dom";

export default function Sitemap() {
  const sections = [
    {
      title: "Marketplace & Listings",
      links: [
        { name: "Home Feed (All Listings)", path: "/", description: "Explore the main feed of accommodations, meals, and student offers" },
        { name: "Paying Guest Accommodations (PGs)", path: "/?tab=pg", description: "Search verified student PGs and hostels" },
        { name: "Flats & Flatmates", path: "/?tab=flat", description: "Find pre-occupied flats and shared rooms" },
        { name: "Daily Tiffin Services", path: "/?tab=tiffin", description: "Local daily meal and lunchbox services" },
        { name: "Fun & Events", path: "/?tab=fun", description: "Student events, weekend gatherings, and trips" },
        { name: "Student Offers", path: "/?tab=offers", description: "Discounts and deals for students from local businesses" },
        { name: "Institutes & Coaching", path: "/?tab=institutes", description: "Colleges and educational coaching institutes" },
      ],
    },
    {
      title: "Discovery & Tools",
      links: [
        { name: "Near Campus Map", path: "/location-search", description: "View properties and tiffins on Google Maps" },
        { name: "Things to Do", path: "/things-to-do", description: "Things to do, student hangout spots, and local events" },
        { name: "Saved Favorites", path: "/favorites", description: "View your saved listings and services" },
      ],
    },
    {
      title: "For Property Owners & Partners",
      links: [
        { name: "List a Property or Business", path: "/list-property", description: "Submit your PG, flat, tiffin service, institute, event, or local offer directly to BachelorBase" },
        { name: "PG Partner Portal", path: "/owner", description: "Owner login and property management dashboard (pg.bachelorbase.com)" },
      ],
    },
    {
      title: "Company & Support",
      links: [
        { name: "About Us", path: "/about", description: "Learn about BachelorBase and our mission" },
        { name: "Contact Support", path: "/contact", description: "Reach out via email or direct WhatsApp support" },
        { name: "WhatsApp Support (+91 93132 86974)", path: "https://wa.me/919313286974?text=Hi%20BachelorBase%20Team", description: "Chat directly with our support team on WhatsApp", isExternal: true },
        { name: "Instagram (@bachelorbase)", path: "https://instagram.com/bachelorbase", description: "Follow BachelorBase on Instagram", isExternal: true },
      ],
    },
    {
      title: "Account",
      links: [
        { name: "Sign In", path: "/login", description: "Sign in with email and password or Google" },
        { name: "Sign Up", path: "/register", description: "Create a new BachelorBase account" },
        { name: "Forgot Password", path: "/forgot-password", description: "Reset your account password" },
        { name: "User Profile", path: "/profile", description: "Manage your contact info and submitted inquiries" },
      ],
    },
    {
      title: "Legal Policies",
      links: [
        { name: "Terms of Service", path: "/terms", description: "Platform terms, zero brokerage policy, and user rules" },
        { name: "Privacy Policy", path: "/privacy", description: "How we collect, use, and protect your information" },
        { name: "Cookie Policy", path: "/cookies", description: "How we use cookies and browser storage" },
      ],
    },
  ];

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
          Sitemap
        </h1>
        <p className="text-xs sm:text-sm text-secondaryText mb-10 pb-6 border-b border-cardBorder">
          An overview of all pages, categories, and services available on BachelorBase.
        </p>

        {/* Content body */}
        <div className="space-y-10 text-sm sm:text-base leading-relaxed text-secondaryText">
          {sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="text-xl font-bold text-primaryText">{section.title}</h2>
              <ul className="divide-y divide-cardBorder border-t border-b border-cardBorder">
                {section.links.map((link) => (
                  <li key={link.name} className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    {link.isExternal || link.path.startsWith("http") ? (
                      <a
                        href={link.path}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-primaryText hover:text-[#5B4EE4] transition-colors"
                      >
                        {link.name} &rarr;
                      </a>
                    ) : (
                      <Link
                        to={link.path}
                        className="font-semibold text-primaryText hover:text-[#5B4EE4] transition-colors"
                      >
                        {link.name}
                      </Link>
                    )}
                    <span className="text-xs text-secondaryText sm:text-right">
                      {link.description}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

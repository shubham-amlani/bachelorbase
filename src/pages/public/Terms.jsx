import React from "react";
import { Link } from "react-router-dom";

export default function Terms() {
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
          Terms of Service
        </h1>
        <p className="text-xs sm:text-sm text-secondaryText mb-10 pb-6 border-b border-cardBorder">
          Last updated: November 13, 2026
        </p>

        {/* Content body */}
        <div className="space-y-8 text-sm sm:text-base leading-relaxed text-secondaryText">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">1. Introduction</h2>
            <p>
              Welcome to BachelorBase. These Terms of Service ("Terms") govern your access to and use of the BachelorBase website (bachelorbase.com), the PG Owner Portal (pg.bachelorbase.com), and any related services provided by BachelorBase ("we", "us", or "our"), operated from Jetpur, Gujarat, India.
            </p>
            <p>
              By accessing our website, creating an account, browsing listings, or submitting a property or service listing, you agree to comply with and be bound by these Terms. If you do not agree to these Terms, please do not use the website.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">2. Nature of the Service</h2>
            <p>
              BachelorBase is an online discovery and listing platform. We help students, bachelors, and working professionals discover accommodations (such as Paying Guest accommodations, hostels, and shared flats), tiffin and meal providers, student offers, and educational institutes in their area.
            </p>
            <p>
              BachelorBase is an informational directory and communication intermediary only:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Not a Broker or Landlord:</strong> BachelorBase is not a real estate agency, broker, landlord, property manager, tiffin caterer, or travel agent.
              </li>
              <li>
                <strong>Zero Brokerage:</strong> We do not charge brokerage commissions on rental agreements or bookings arranged between seekers and property owners.
              </li>
              <li>
                <strong>Direct Arrangements:</strong> All agreements regarding rent, security deposits, rules, meal plans, moving-in dates, and notice periods are entered into directly between the seeker and the respective property owner or service provider. BachelorBase is not a party to any agreement or transaction between users.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">3. User Accounts and Information</h2>
            <p>
              You may browse public listings without an account. To access specific features—such as viewing host contact information, saving favorites, submitting connection requests, or listing a property—you must register an account using email and password or Google authentication.
            </p>
            <p>
              When using BachelorBase, you agree to:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Provide accurate, current, and complete information, including your full name, email address, and active 10-digit mobile number.</li>
              <li>Maintain the confidentiality of your account credentials. You are responsible for all activities that take place under your account.</li>
              <li>Notify us immediately if you suspect any unauthorized access to your account.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">4. Listing Guidelines for Property Owners and Providers</h2>
            <p>
              If you list a PG, flat, flatmate vacancy, or tiffin service on BachelorBase:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>You represent that you are the legal owner, authorized representative, or legitimate current tenant with permission to offer the space or service.</li>
              <li>All information provided—including pricing, address, room sharing types, photographs, security deposit, and included amenities—must be truthful and accurate.</li>
              <li>You agree to update your listing promptly if rooms become occupied or pricing changes.</li>
              <li>We reserve the right to review, edit, unpublish, or permanently delist any listing that contains false information, duplicate entries, inappropriate photos, or that fails to maintain an active subscription where applicable.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">5. Prohibited Activities</h2>
            <p>
              When using BachelorBase, you agree not to:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Post fraudulent, misleading, or abusive listings or reviews.</li>
              <li>Harass, threaten, or discriminate against other users based on religion, gender, dietary preferences, caste, or state of origin.</li>
              <li>Scrape, collect, or harvest listing data, contact details, or user content using automated tools, scripts, or spiders without our written consent.</li>
              <li>Interfere with or compromise the security, integrity, or normal operation of our servers or networks.</li>
              <li>Use contact numbers obtained through the site for unsolicited commercial spam or telemarketing.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">6. Content and Intellectual Property</h2>
            <p>
              The BachelorBase name, logo, branding, website design, and code are the property of BachelorBase. You may not copy, reproduce, or distribute any part of our site without prior written approval.
            </p>
            <p>
              By uploading photographs, descriptions, or reviews to BachelorBase, you grant us a non-exclusive, royalty-free license to display, resize, and publish that content on the platform solely for the purpose of operating the directory and promoting your listing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">7. Disclaimer of Warranties and Limitation of Liability</h2>
            <p>
              BachelorBase is provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied.
            </p>
            <p>
              While we make reasonable efforts to keep listings clean and spam-free:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>We do not guarantee the condition, safety, hygiene, legality, or quality of any accommodation, room, or meal service listed on the site.</li>
              <li>We strongly advise all seekers to physically visit the property, inspect rooms, verify identity, and read any rental agreement before paying any advance rent or security deposit.</li>
              <li>BachelorBase will not be liable for any disputes, monetary loss, property damage, personal injury, or breach of contract between tenants, flatmates, and property owners.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">8. Changes to These Terms</h2>
            <p>
              We may revise these Terms occasionally to reflect changes in our platform or applicable laws. Any updates will be posted on this page with an updated revision date. Your continued use of BachelorBase after changes are posted constitutes your acceptance of the revised Terms.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-cardBorder">
            <h2 className="text-xl font-bold text-primaryText">9. Contact Information</h2>
            <p>
              For questions, complaints, or reports regarding these Terms or any listing on the website, please contact us:
            </p>
            <ul className="space-y-1 text-sm">
              <li><strong>Email:</strong> <a href="mailto:support@bachelorbase.in" className="text-[#5B4EE4] hover:underline">support@bachelorbase.in</a></li>
              <li><strong>Phone / WhatsApp:</strong> <a href="tel:+919313286974" className="text-[#5B4EE4] hover:underline">+91 93132 86974</a></li>
              <li><strong>Location:</strong> Jetpur, Gujarat, India</li>
              <li><strong>Operating Hours:</strong> Monday – Friday, 9:00 AM – 6:00 PM IST</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

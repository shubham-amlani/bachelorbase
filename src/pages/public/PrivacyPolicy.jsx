import React from "react";
import { Link } from "react-router-dom";

export default function PrivacyPolicy() {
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
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-secondaryText mb-10 pb-6 border-b border-cardBorder">
          Last updated: November 13, 2026
        </p>

        {/* Content body */}
        <div className="space-y-8 text-sm sm:text-base leading-relaxed text-secondaryText">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">1. Introduction</h2>
            <p>
              BachelorBase ("we", "our", or "us"), operated from Jetpur, Gujarat, India, respects your privacy and is committed to protecting your personal information. This Privacy Policy explains what information we collect when you use our website (bachelorbase.com), our PG Owner Portal (pg.bachelorbase.com), and related services, and how we handle and protect that information.
            </p>
            <p>
              By using BachelorBase, you consent to the data practices described in this policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">2. Information We Collect</h2>
            <p>
              We collect information directly from you when you register on our website, fill out forms, submit listings, or reach out to us:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Account Information:</strong> When you register an account, we collect your name, email address, password, and 10-digit mobile phone number. If you sign in using Google, we receive your name, email address, and profile picture from Google.
              </li>
              <li>
                <strong>Profile & Search Details:</strong> Information you voluntarily add to your user profile, such as your college or workplace, city, gender, dietary preferences, and room sharing preferences.
              </li>
              <li>
                <strong>Listing Information:</strong> If you submit a property or tiffin listing, we collect property title, address, monthly rent, security deposit, room photos, amenities, notice period, and owner/manager contact details (phone and WhatsApp number).
              </li>
              <li>
                <strong>Communications & Activity:</strong> Inquiries you send to hosts, connection requests with prospective flatmates, listings saved to your Favorites, and feedback or support messages you send us.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">3. How We Use Your Information</h2>
            <p>
              We use your information only for practical platform operations:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>To create and manage your account and keep you logged in.</li>
              <li>To display accommodation and tiffin listings to users.</li>
              <li>
                To enable direct communication between seekers and hosts. When you choose to contact a host or submit a connection request, your name, contact phone number, and message are shared with that host so they can respond via phone or WhatsApp.
              </li>
              <li>To allow property owners to review leads and manage their property details.</li>
              <li>To send you important account updates, such as password reset instructions or connection status notices.</li>
              <li>To maintain website security and prevent spam or abusive listings.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">4. Information Sharing and Disclosure</h2>
            <p>
              We do not sell, rent, or trade your personal contact details to third-party telemarketers or advertising networks.
            </p>
            <p>
              We only share information in the following limited circumstances:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Between Users:</strong> When you initiate contact with a property owner, flatmate, or tiffin provider, your provided contact details are shared directly with that party so you can communicate.
              </li>
              <li>
                <strong>Service Infrastructure Providers:</strong> We use reputable cloud database and hosting providers (such as Supabase for authentication and database management, and Google Maps API for location display) to securely store and process platform data.
              </li>
              <li>
                <strong>Legal Compliance:</strong> We may disclose information if required to do so by applicable Indian law or in response to valid legal requests by public authorities.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">5. Data Storage and Security</h2>
            <p>
              We store user data in secure cloud databases configured with Row-Level Security (RLS) policies to ensure that private account data is only accessible by authorized users. All data transmitted between your browser and BachelorBase is encrypted using standard HTTPS/TLS protocols.
            </p>
            <p>
              While we implement reasonable safeguards, no Internet transmission or electronic storage method is completely infallible. Please keep your account password secure.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">6. Your Rights and Account Deletion</h2>
            <p>
              You have the right to access and update your personal details at any time by visiting your Profile page.
            </p>
            <p>
              If you wish to delete your account, remove your listing, or request the deletion of your personal contact information from our active database, you can email us at <a href="mailto:support@bachelorbase.in" className="text-[#5B4EE4] hover:underline">support@bachelorbase.in</a>. We will process your request promptly.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-primaryText">7. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Any changes will be posted on this page with the updated revision date.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-cardBorder">
            <h2 className="text-xl font-bold text-primaryText">8. Contact Us</h2>
            <p>
              If you have any questions or concerns regarding this Privacy Policy, please get in touch with us:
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

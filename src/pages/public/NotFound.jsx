import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8 text-center bg-white">
      <div className="max-w-lg w-full">
        {/* Simple Bold 404 */}
        <div className="text-8xl sm:text-9xl font-black text-[#5B4EE4] tracking-tight leading-none mb-3 select-none">
          404
        </div>

        {/* Clean Title */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
          Page not found
        </h1>

        {/* Simple Subtitle */}
        <p className="text-base text-slate-500 leading-relaxed mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist, has been removed, or was moved to another URL.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#5B4EE4] hover:bg-[#4b3ecf] text-white font-bold text-sm transition-all cursor-pointer shadow-sm hover:shadow"
          >
            <Home size={18} />
            <span>Back to Home</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate("/");
              }
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm border border-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft size={18} />
            <span>Go Back</span>
          </button>
        </div>

        {/* Clean Link List */}
        <div className="flex flex-wrap justify-center items-center gap-4 text-xs font-semibold text-slate-400">
          <Link to="/?tab=pg" className="text-slate-600 hover:text-[#5B4EE4] transition-colors">
            PGs & Accommodations
          </Link>
          <span>•</span>
          <Link to="/?tab=flat" className="text-slate-600 hover:text-[#5B4EE4] transition-colors">
            Flats & Flatmates
          </Link>
          <span>•</span>
          <Link to="/?tab=tiffin" className="text-slate-600 hover:text-[#5B4EE4] transition-colors">
            Tiffins
          </Link>
          <span>•</span>
          <Link to="/?tab=fun" className="text-slate-600 hover:text-[#5B4EE4] transition-colors">
            Fun & Events
          </Link>
          <span>•</span>
          <Link to="/contact" className="text-slate-600 hover:text-[#5B4EE4] transition-colors">
            Help & Contact
          </Link>
        </div>
      </div>
    </div>
  );
}

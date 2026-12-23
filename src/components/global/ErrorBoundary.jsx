import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-mainBg flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-surface border border-cardBorder rounded-2xl p-6 md:p-8 shadow-xl text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-primaryText mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-secondaryText mb-6 leading-relaxed">
              We encountered an unexpected glitch while loading this page. Your data and account remain completely safe.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
              <button
                onClick={this.handleReload}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-accentBlue text-white font-semibold text-sm hover:opacity-90 transition active:scale-[0.98]"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Page
              </button>
              <button
                onClick={this.handleGoHome}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-cardBorder bg-surface hover:bg-cardBorder/30 text-primaryText font-semibold text-sm transition active:scale-[0.98]"
              >
                <Home className="w-4 h-4" />
                Go to Homepage
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { NavLink } from "react-router-dom";
import { Terminal } from "lucide-react";

interface NavbarProps {
  backendHealthy: boolean;
  jenkinsConnected: boolean;
}

export function Navbar({ backendHealthy, jenkinsConnected }: NavbarProps) {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-slate-800 text-slate-100"
        : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b0f17]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2.5 text-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
              <Terminal className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">Jenkins CI</span>
          </NavLink>

          <nav className="flex items-center gap-1" aria-label="Primary Navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              !backendHealthy
                ? "bg-rose-500"
                : jenkinsConnected
                  ? "bg-emerald-400"
                  : "bg-amber-400"
            }`}
          />
          <span className="hidden sm:inline">
            {!backendHealthy
              ? "API Offline"
              : jenkinsConnected
                ? "Jenkins Online"
                : "Jenkins Disconnected"}
          </span>
        </div>
      </div>
    </header>
  );
}

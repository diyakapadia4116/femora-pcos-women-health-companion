import React from 'react';
import { Activity, Menu, X } from 'lucide-react';

export default function Navbar({ currentRoute, setCurrentRoute, user, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navigate = (route) => {
    setCurrentRoute(route);
    setMobileMenuOpen(false);
  };

  return (
    <nav
      aria-label="Public site navigation"
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 sm:h-20 items-center">
          {/* Logo & Brand */}
          <button
            type="button"
            onClick={() => navigate(user ? 'dashboard' : 'landing')}
            className="flex items-center gap-3 cursor-pointer group text-left min-h-[44px]"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden shadow-xs border border-slate-200 group-hover:scale-105 transition-transform shrink-0">
              <img src="/logo.jpg" alt="femora logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="text-xl sm:text-2xl font-extrabold text-teal-800 tracking-tight flex items-center gap-1.5">
                femora.
              </span>
              <p className="text-[11px] font-semibold text-slate-500 lowercase tracking-wide">
                your cycle, your rhythm
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'landing' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'about' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              About Platform
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'contact' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              Contact Us
            </button>
          </div>

          {/* Action CTA Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            {user ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-all shadow-sm flex items-center gap-2"
                >
                  <Activity className="w-4 h-4" aria-hidden="true" />
                  <span>Go to Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[44px] px-3 text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors"
                >
                  Log out
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="min-h-[44px] text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors px-4 py-2"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('signup')}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-all shadow-md hover:shadow-teal-700/20 active:scale-95"
                >
                  Join Now
                </button>
              </>
            )}
          </div>

          {/* Mobile hamburger menu */}
          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-2 shadow-lg animate-fadeIn">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
              currentRoute === 'landing' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
            }`}
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => navigate('about')}
            className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
              currentRoute === 'about' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
            }`}
          >
            About Platform
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
              currentRoute === 'contact' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
            }`}
          >
            Contact Us
          </button>
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-teal-700 text-white font-semibold text-center text-sm"
                >
                  Go to Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); onLogout(); }}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-rose-50 text-rose-700 font-semibold text-center text-sm"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="w-full min-h-[44px] py-2.5 rounded-xl border border-slate-200 text-center text-slate-700 font-semibold text-sm"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('signup')}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-teal-700 text-white font-semibold text-center text-sm"
                >
                  Join Now
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

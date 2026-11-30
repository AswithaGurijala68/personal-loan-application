import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const getDisplayName = () => {
    if (user?.name?.trim()) return user.name.trim();
    if (user?.email && user.email.includes('@')) {
      const username = user.email.split('@')[0];
      const cleaned = username
        .replace(/[0-9]/g, '')
        .split(/[._-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ');
      if (cleaned.trim()) return cleaned;
    }
    return user?.phone || 'User';
  };

  const displayName = getDisplayName();
  const initials = displayName.slice(0, 1).toUpperCase();
  const isHomePage = location.pathname === '/';

  return (
    <div className="min-h-screen app-shell flex flex-col justify-between">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <span className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center font-display font-black text-lg shadow-sm border border-slate-800 group-hover:bg-blue-600 transition-colors">
              E
            </span>
            <div>
              <p className="font-display font-bold tracking-tight text-slate-950 leading-none">EZFINANZ</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1">Personal Finance</p>
            </div>
          </Link>

          {/* Center Nav Links (Visible on desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link to="/" className="hover:text-blue-600 transition-colors">Home</Link>
            {isHomePage && (
              <>
                <a href="#how-it-works" className="hover:text-blue-600 transition-colors">How It Works</a>
                <a href="#calculator" className="hover:text-blue-600 transition-colors">EMI Calculator</a>
                <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
                <a href="#faq" className="hover:text-blue-600 transition-colors">FAQ</a>
              </>
            )}
            {user?.role === 'admin' ? (
              <Link to="/admin" className="text-blue-600 font-semibold hover:underline">Admin Dashboard</Link>
            ) : (
              <Link to="/apply" className="hover:text-blue-600 transition-colors">Loan Application</Link>
            )}
          </nav>

          {/* Right Action buttons */}
          <div className="flex items-center gap-3 sm:gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden md:block text-right">
                  <p className="text-sm font-semibold text-slate-800 truncate max-w-[180px]">{displayName}</p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">{user.role}</p>
                </div>
                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-sm font-bold text-slate-700">
                  {initials}
                </div>
                <button
                  onClick={handleLogout}
                  className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-950 transition-colors ml-1 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
                >
                  Log out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-600 hover:text-slate-950 px-3.5 py-2 rounded-xl transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/apply"
                  className="text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl shadow-sm transition-all"
                >
                  Apply Now
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow">{children}</main>
    </div>
  );
}

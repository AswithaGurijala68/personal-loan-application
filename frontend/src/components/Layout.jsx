import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { StageBadge } from './ui';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = (user?.email || user?.phone || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen app-shell">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <span className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-display font-black text-lg shadow-sm group-hover:scale-105 transition-transform">E</span>
            <div>
              <p className="font-display font-bold tracking-tight text-slate-950 leading-none">EZFINANZ</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1">Personal Finance</p>
            </div>
          </Link>

          {user && (
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Secure session
              </div>
              <div className="h-8 w-px bg-slate-200 hidden sm:block" />
              <div className="flex items-center gap-3">
                <div className="hidden md:block text-right">
                  <p className="text-sm font-semibold text-slate-800 truncate max-w-[220px]">{user.email || user.phone}</p>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">{user.role}</p>
                </div>
                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-sm font-bold text-slate-700">{initials}</div>
                <button onClick={handleLogout} className="text-sm font-semibold text-slate-500 hover:text-slate-950 transition-colors">Log out</button>
              </div>
            </div>
          )}
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

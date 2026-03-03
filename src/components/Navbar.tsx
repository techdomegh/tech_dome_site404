import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { auth } from '../lib/firebase';
import { LogOut, LayoutDashboard, BookOpen, Trophy, User, ShieldCheck, Menu, X, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  const navItems = [
    { name: 'Courses', path: '/courses', icon: BookOpen },
  ];

  if (user) {
    navItems.unshift({ name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard });
    navItems.push({ name: 'Leaderboard', path: '/leaderboard', icon: Trophy });
    navItems.push({ name: 'Profile', path: '/profile', icon: User });
    if (user.role === 'admin') {
      navItems.push({ name: 'Admin', path: '/admin', icon: ShieldCheck });
    }
  }

  return (
    <>
      {/* Desktop Navbar */}
      <nav className="sticky top-0 z-50 bg-[var(--nav-bg)] backdrop-blur-xl border-b border-[var(--card-border)]">
        <div className="container mx-auto px-4 py-5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-12 h-12 bg-linear-to-br from-primary to-secondary rounded-2xl flex items-center justify-center font-bold text-dark shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">TD</div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tighter leading-none">TECH DOME</span>
              <span className="text-[10px] font-bold tracking-[0.2em] text-primary uppercase">Academy</span>
            </div>
          </Link>

          <div className="flex items-center gap-8">
            <div className="hidden lg:flex items-center gap-8">
              {navItems.map((item) => (
                <Link 
                  key={item.path} 
                  to={item.path}
                  className={`relative flex items-center gap-2 text-sm font-bold uppercase tracking-widest transition-all group ${location.pathname.startsWith(item.path) ? 'text-primary' : 'text-muted hover:text-foreground'}`}
                >
                  <item.icon size={16} className="group-hover:scale-110 transition-transform" />
                  <span>{item.name}</span>
                  {location.pathname.startsWith(item.path) && (
                    <motion.div 
                      layoutId="nav-underline"
                      className="absolute -bottom-8 left-0 right-0 h-1 bg-primary rounded-full"
                    />
                  )}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={toggleTheme}
                className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-foreground hover:bg-white/10 transition-all"
                aria-label="Toggle theme"
              >
                {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
              </button>

              {user ? (
                <div className="flex items-center gap-4">
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-xs font-bold text-foreground">{user.fullName}</span>
                    <span className="text-[10px] text-primary font-bold uppercase tracking-tighter">{user.role}</span>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="w-10 h-10 flex items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all"
                    title="Logout"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <Link to="/login" className="text-sm font-bold uppercase tracking-widest text-muted hover:text-foreground transition-colors">Login</Link>
                  <Link to="/register" className="btn-primary py-2.5 px-6 text-xs uppercase tracking-widest">Join Now</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--nav-bg)] backdrop-blur-lg border-t border-[var(--card-border)] px-4 py-2">
          <div className="flex justify-between items-center">
            {navItems.slice(0, 4).map((item) => (
              <Link 
                key={item.path} 
                to={item.path}
                className={`flex flex-col items-center gap-1 p-2 transition-colors ${location.pathname.startsWith(item.path) ? 'text-primary' : 'text-muted'}`}
              >
                <item.icon size={24} />
                <span className="text-[10px] uppercase font-bold tracking-wider">{item.name}</span>
              </Link>
            ))}
            <button 
              onClick={() => setIsOpen(!isOpen)}
              className="flex flex-col items-center gap-1 p-2 text-muted"
            >
              <Menu size={24} />
              <span className="text-[10px] uppercase font-bold tracking-wider">More</span>
            </button>
          </div>
        </nav>
      )}

      {/* Mobile More Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="md:hidden fixed inset-0 z-[60] bg-[var(--background)] flex flex-col p-8"
          >
            <div className="flex justify-between items-center mb-12">
              <span className="text-2xl font-bold gradient-text">Menu</span>
              <button onClick={() => setIsOpen(false)} className="p-2 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-full text-foreground">
                <X size={24} />
              </button>
            </div>

            <div className="flex flex-col gap-6">
              {user?.role === 'admin' && (
                <Link 
                  to="/admin" 
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-4 text-xl font-medium text-primary"
                >
                  <ShieldCheck size={28} />
                  <span>Admin Panel</span>
                </Link>
              )}
              <button 
                onClick={handleLogout}
                className="flex items-center gap-4 text-xl font-medium text-red-400"
              >
                <LogOut size={28} />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

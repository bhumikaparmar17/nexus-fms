import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff, AlertCircle, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { staggerContainer, staggerItem } from '../../utils/motionVariants';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handlePostLoginRedirect = (user) => {
    const fromLocation = location.state?.from;
    const fromPath = fromLocation?.pathname ? `${fromLocation.pathname}${fromLocation.search || ''}` : null;

    if (fromPath && !fromPath.startsWith('/login')) {
      navigate(fromPath, { replace: true });
      return;
    }

    if (user.roleKey === 'maintenance-staff') {
      navigate('/maintenance/my-tasks', { replace: true });
    } else if (user.roleKey === 'office-team') {
      navigate('/office/dashboard', { replace: true });
    } else {
      navigate('/admin/dashboard', { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim().toLowerCase(), password);
      handlePostLoginRedirect(user);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex select-none overflow-hidden font-sans bg-[#001026] relative">
      
      {/* BACKGROUND IMAGE FOR MOBILE (Full screen) / DESKTOP (Left half) */}
      <div className="absolute inset-0 z-0 lg:w-1/2 lg:relative flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center transition-transform duration-10000 hover:scale-105"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop")' }}
        />
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#001026] via-[#001026]/80 lg:via-[#001026]/40 to-[#001026]/80 lg:to-transparent" />
        
        {/* Animated Brand Content */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
          className="relative z-20 w-full max-w-xl px-8 lg:px-12 pb-12 mt-auto hidden sm:block"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mb-6 shadow-2xl">
            <span className="text-white font-black text-xl tracking-tighter">NX</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight mb-4">
            Next-Gen<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-300">
              Facility Management
            </span>
          </h1>
          <p className="text-base lg:text-lg text-slate-300 font-medium leading-relaxed max-w-md">
            Streamline your property operations with intelligent workflows, automated reporting, and real-time maintenance tracking.
          </p>
        </motion.div>
      </div>

      {/* RIGHT SIDE: Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12 relative z-10 lg:bg-white overflow-y-auto">
        
        {/* Close button to return to Landing Page */}
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back to landing page"
          title="Back to landing page"
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 p-2.5 rounded-full text-slate-400 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 transition-all duration-200 cursor-pointer shadow-xs group"
        >
          <X className="w-5 h-5 transition-transform group-hover:scale-110" />
        </button>
        
        {/* Subtle decorative background blur on the right side for desktop */}
        <div className="hidden lg:block absolute top-0 right-0 -mr-32 -mt-32 w-96 h-96 rounded-full bg-blue-50 blur-3xl opacity-50 pointer-events-none" />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="w-full max-w-md z-10 bg-white/95 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none rounded-3xl lg:rounded-none p-6 sm:p-10 lg:p-0 shadow-2xl lg:shadow-none border border-white/20 lg:border-none"
        >
          {/* Mobile Logo */}
          <div className="flex justify-center mb-6 sm:hidden">
            <div className="w-14 h-14 rounded-2xl bg-[#00204a] flex items-center justify-center shadow-xl">
              <span className="text-white font-black text-xs tracking-tighter">NEXUS</span>
            </div>
          </div>

          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#00204a] tracking-tight">
              Welcome back
            </h2>
            <p className="text-slate-500 mt-2 font-medium text-xs sm:text-sm lg:text-base">
              Please enter your details to sign in to Nexus FMS.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-5" noValidate>
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, margin: 0 }}
                  className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
                >
                  <AlertCircle size={18} className="text-red-500 mt-0.5 shrink-0" />
                  <p className="text-xs lg:text-sm font-semibold text-red-700 leading-relaxed">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-[10px] lg:text-xs font-bold text-slate-700 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#00204a] transition-colors" size={18} />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="dummy@example.com"
                  autoComplete="email"
                  disabled={loading}
                  className="w-full bg-slate-50/80 lg:bg-slate-50/50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 lg:py-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white focus:ring-4 focus:ring-[#00204a]/10 transition-all duration-200 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-[10px] lg:text-xs font-bold text-slate-700 uppercase tracking-wider">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#00204a] transition-colors" size={18} />
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={loading}
                  className="w-full bg-slate-50/80 lg:bg-slate-50/50 border border-slate-200 rounded-xl pl-11 pr-11 py-3 lg:py-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white focus:ring-4 focus:ring-[#00204a]/10 transition-all duration-200 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer p-1"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <motion.button
                whileHover={!loading ? { scale: 1.02 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
                type="submit"
                disabled={loading}
                className="w-full py-3 lg:py-4 px-6 rounded-xl font-bold text-white text-sm bg-gradient-to-r from-[#00204a] to-[#003566] hover:from-[#001533] hover:to-[#00204a] shadow-lg lg:shadow-xl shadow-[#00204a]/20 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed border border-white/10"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
        
        {/* Footer */}
        <div className="absolute bottom-4 lg:bottom-6 w-full text-center lg:text-left lg:left-12 lg:w-auto z-10">
          <p className="text-[9px] sm:text-[10px] lg:text-xs font-semibold text-white/50 lg:text-slate-400 mix-blend-difference lg:mix-blend-normal">
            © {new Date().getFullYear()} Nexus FMS · All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}


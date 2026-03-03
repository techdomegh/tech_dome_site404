import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { UserPlus, Chrome, Eye, EyeOff } from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;
      const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const referredBy = searchParams.get('ref') || undefined;

      await setDoc(doc(db, 'users', uid), {
        fullName,
        email,
        role: 'student',
        referralCode,
        referredBy,
        totalPoints: 0,
        createdAt: serverTimestamp(),
      });

      navigate('/courses');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const referredBy = searchParams.get('ref') || undefined;
        
        await setDoc(doc(db, 'users', user.uid), {
          fullName: user.displayName || 'Tech Dome Student',
          email: user.email,
          role: 'student',
          avatarUrl: user.photoURL,
          referralCode,
          referredBy,
          totalPoints: 0,
          createdAt: serverTimestamp(),
        });
      }
      
      navigate('/courses');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto mt-10"
    >
      <div className="card bg-navy/50 border-primary/20">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold gradient-text">Join the Academy</h1>
          <p className="text-gray-400 mt-2">Start your tech journey today</p>
        </div>

        <div className="space-y-4 mb-8">
          <button 
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 flex items-center justify-center gap-3 hover:bg-white/10 transition-all font-medium"
          >
            <Chrome size={20} className="text-primary" />
            Continue with Google
          </button>
          
          <div className="flex items-center gap-4 text-gray-600 text-xs uppercase font-bold">
            <div className="h-px bg-white/10 flex-1"></div>
            <span>Or Email</span>
            <div className="h-px bg-white/10 flex-1"></div>
          </div>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
            <input 
              type="text" 
              required 
              className="w-full bg-navy/50 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none transition-all"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
            <input 
              type="email" 
              required 
              className="w-full bg-navy/50 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                required 
                className="w-full bg-navy/50 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none transition-all pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full btn-primary flex items-center justify-center gap-2"
          >
            {loading ? 'Creating Account...' : <><UserPlus size={20} /> Register</>}
          </button>
        </form>

        <p className="text-center mt-6 text-gray-400">
          Already have an account? <Link to="/login" className="text-primary hover:underline">Login here</Link>
        </p>
      </div>
    </motion.div>
  );
}

import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { auth, db, storage } from '../lib/firebase';
import { updateDoc, doc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { motion } from 'motion/react';
import { User, Mail, Calendar, Shield, Camera, Copy, Check } from 'lucide-react';

export default function Profile() {
  const { user, firebaseUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { fullName });
      if (firebaseUser) {
        await updateProfile(firebaseUser, { displayName: fullName });
      }
      alert('Profile updated successfully!');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    setLoading(true);
    try {
      const storageRef = ref(storage, `avatars/${user.uid}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'users', user.uid), { avatarUrl: url });
      alert('Avatar updated!');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyReferral = () => {
    const link = `${window.location.origin}/register?ref=${user?.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Your Profile</h1>
        <p className="text-gray-400">Manage your account and learning preferences</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Avatar & Quick Info */}
        <div className="space-y-6">
          <div className="card text-center space-y-4">
            <div className="relative w-32 h-32 mx-auto">
              <div className="w-full h-full rounded-full overflow-hidden border-4 border-primary/20 bg-navy">
                <img 
                  src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`} 
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <label className="absolute bottom-0 right-0 p-2 bg-primary text-navy rounded-full cursor-pointer hover:scale-110 transition-all shadow-lg">
                <Camera size={18} />
                <input type="file" className="hidden" onChange={handleAvatarUpload} accept="image/*" />
              </label>
            </div>
            <div>
              <h2 className="text-xl font-bold">{user.fullName}</h2>
              <p className="text-primary font-bold">{user.totalPoints} Points</p>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 uppercase tracking-widest font-bold">
              <Shield size={14} className="text-secondary" />
              {user.role} Account
            </div>
          </div>

          <div className="card space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <User size={18} className="text-primary" />
              Referral Program
            </h3>
            <p className="text-xs text-gray-400">Invite friends and earn 500 points for each successful enrollment.</p>
            <div className="space-y-2">
              <p className="text-[10px] text-gray-500 uppercase font-bold">Your Code</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 font-mono text-primary text-sm">
                  {user.referralCode}
                </div>
                <button 
                  onClick={copyReferral}
                  className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-all"
                >
                  {copied ? <Check size={18} className="text-secondary" /> : <Copy size={18} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="card">
            <h3 className="text-xl font-bold mb-6">Account Settings</h3>
            <form onSubmit={handleUpdate} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="text" 
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:border-primary outline-none transition-all"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="email" 
                      disabled
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 opacity-50 cursor-not-allowed"
                      value={user.email}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <h3 className="text-xl font-bold mb-6">Security</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                <div className="flex items-center gap-4">
                  <Shield className="text-primary" size={24} />
                  <div>
                    <p className="font-bold">Password</p>
                    <p className="text-xs text-gray-500">Last updated 3 months ago</p>
                  </div>
                </div>
                <button className="text-primary text-sm font-bold hover:underline">Change</button>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                <div className="flex items-center gap-4">
                  <Calendar className="text-secondary" size={24} />
                  <div>
                    <p className="font-bold">Joined Tech Dome</p>
                    <p className="text-xs text-gray-500">Member since {new Date(user.createdAt?.seconds * 1000).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

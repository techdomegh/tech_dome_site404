import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { User } from '../types';
import { motion } from 'motion/react';
import { Trophy, Medal, Star, TrendingUp } from 'lucide-react';

export default function Leaderboard() {
  const [topUsers, setTopUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const q = query(collection(db, 'users'), orderBy('totalPoints', 'desc'), limit(10));
        const querySnapshot = await getDocs(q);
        const users = querySnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));
        setTopUsers(users);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="text-center">
        <h1 className="text-4xl font-bold gradient-text flex items-center justify-center gap-3">
          <Trophy size={40} className="text-primary" />
          Hall of Fame
        </h1>
        <p className="text-gray-400 mt-2">Top performers at Tech Dome Academy</p>
      </header>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-3 gap-4 items-end pt-12">
        {topUsers.slice(0, 3).map((user, i) => {
          const order = i === 0 ? 2 : i === 1 ? 1 : 3;
          const height = i === 0 ? 'h-48' : i === 1 ? 'h-36' : 'h-28';
          const color = i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : 'text-orange-400';
          
          return (
            <motion.div 
              key={user.uid}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`flex flex-col items-center gap-4 order-${order}`}
            >
              <div className="relative">
                <div className={`w-20 h-20 rounded-full border-4 ${i === 0 ? 'border-yellow-400' : 'border-white/10'} overflow-hidden bg-navy`}>
                  <img 
                    src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`} 
                    alt={user.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-navy border-2 border-white/10 flex items-center justify-center font-bold ${color}`}>
                  {i + 1}
                </div>
              </div>
              <div className="text-center">
                <p className="font-bold text-sm truncate w-24">{user.fullName}</p>
                <p className="text-primary font-bold text-xs">{user.totalPoints} pts</p>
              </div>
              <div className={`w-full ${height} bg-white/5 rounded-t-2xl border-x border-t border-white/10 flex items-center justify-center`}>
                <Medal size={32} className={color} />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* List */}
      <div className="card p-0 overflow-hidden border-white/10">
        <div className="bg-white/5 px-6 py-4 grid grid-cols-12 text-xs font-bold text-gray-500 uppercase tracking-wider">
          <div className="col-span-1">Rank</div>
          <div className="col-span-7">Student</div>
          <div className="col-span-4 text-right">Points</div>
        </div>
        <div className="divide-y divide-white/5">
          {loading ? (
            [1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 animate-pulse bg-white/5" />)
          ) : topUsers.map((user, i) => (
            <motion.div 
              key={user.uid}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="px-6 py-4 grid grid-cols-12 items-center hover:bg-white/5 transition-colors"
            >
              <div className="col-span-1 font-mono text-gray-500">#{i + 1}</div>
              <div className="col-span-7 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-white/5 border border-white/10">
                  <img 
                    src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`} 
                    alt={user.fullName}
                  />
                </div>
                <div>
                  <p className="font-bold">{user.fullName}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest">{user.role}</p>
                </div>
              </div>
              <div className="col-span-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  <span className="font-bold text-primary">{user.totalPoints.toLocaleString()}</span>
                  <TrendingUp size={14} className="text-secondary" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

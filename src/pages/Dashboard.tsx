import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, getDocs, orderBy, limit, getDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Course, Enrollment } from '../types';
import { motion } from 'motion/react';
import { BookOpen, Trophy, Star, ArrowRight, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<(Course & Enrollment)[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;
      try {
        const enrollmentsQuery = query(collection(db, 'enrollments'), where('userId', '==', user.uid));
        const enrollmentsSnap = await getDocs(enrollmentsQuery);
        
        const coursesData: (Course & Enrollment)[] = [];
        for (const docSnap of enrollmentsSnap.docs) {
          const enrollment = { id: docSnap.id, ...docSnap.data() } as Enrollment;
          try {
            const courseDoc = await getDoc(doc(db, 'courses', enrollment.courseId));
            if (courseDoc.exists()) {
              const course = { id: courseDoc.id, ...courseDoc.data() } as Course;
              coursesData.push({ ...course, ...enrollment });
            }
          } catch (err) {
            console.error(`Error fetching course ${enrollment.courseId}:`, err);
          }
        }
        setEnrolledCourses(coursesData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Hello, <span className="gradient-text">{user?.fullName}</span>!</h1>
          <p className="text-gray-400 mt-1">Ready to master some new skills today?</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="card py-2 px-4 flex items-center gap-2 bg-primary/10 border-primary/20">
            <Trophy size={20} className="text-primary" />
            <span className="font-bold text-primary">{user?.totalPoints} Points</span>
          </div>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
            <BookOpen size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400">Enrolled Courses</p>
            <p className="text-2xl font-bold">{enrolledCourses.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center text-green-400">
            <Star size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400">Completed</p>
            <p className="text-2xl font-bold">{enrolledCourses.filter(c => c.completed).length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400">Avg. Progress</p>
            <p className="text-2xl font-bold">
              {enrolledCourses.length > 0 
                ? Math.round(enrolledCourses.reduce((acc, curr) => acc + curr.progressPercentage, 0) / enrolledCourses.length)
                : 0}%
            </p>
          </div>
        </div>
      </div>

      {/* Enrolled Courses */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Your Learning</h2>
          <Link to="/courses" className="text-primary hover:underline flex items-center gap-1 text-sm">
            Browse All <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map(i => <div key={i} className="h-48 card animate-pulse bg-white/5"></div>)}
          </div>
        ) : enrolledCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrolledCourses.map((course) => (
              <motion.div 
                key={course.id}
                whileHover={{ y: -5 }}
                className="card group cursor-pointer overflow-hidden relative"
              >
                <div className="flex gap-4">
                  <img 
                    src={course.thumbnailUrl || `https://picsum.photos/seed/${course.id}/200/200`} 
                    alt={course.title}
                    className="w-24 h-24 rounded-xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1">
                    <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{course.title}</h3>
                    <p className="text-sm text-gray-400 line-clamp-1">{course.instructor}</p>
                    
                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400">Progress</span>
                        <span className="text-primary font-bold">{course.progressPercentage}%</span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${course.progressPercentage}%` }}
                          className="h-full bg-linear-to-r from-primary to-secondary"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <Link to={`/courses/${course.id}`} className="absolute inset-0" />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-12 bg-white/5 border-dashed border-white/10">
            <BookOpen size={48} className="mx-auto text-gray-600 mb-4" />
            <h3 className="text-xl font-bold text-gray-300">No courses yet</h3>
            <p className="text-gray-500 mt-2 mb-6">Start your learning journey by enrolling in a course.</p>
            <Link to="/courses" className="btn-primary">Explore Courses</Link>
          </div>
        )}
      </section>

      {/* Referral Card */}
      <section className="card bg-linear-to-br from-navy to-navy/50 border-primary/20 overflow-hidden relative">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-2">Invite Friends, Earn Points!</h2>
          <p className="text-gray-400 mb-6 max-w-md">Share your referral link with friends. When they enroll in their first course, you both get 500 bonus points!</p>
          
          <div className="flex items-center gap-2">
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 font-mono text-primary">
              {window.location.origin}/register?ref={user?.referralCode}
            </div>
            <button 
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/register?ref=${user?.referralCode}`);
                alert('Referral link copied!');
              }}
              className="btn-primary py-2"
            >
              Copy Link
            </button>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-3xl rounded-full -mr-32 -mt-32" />
      </section>
    </div>
  );
}

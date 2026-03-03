import { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Course } from '../types';
import { motion } from 'motion/react';
import { Search, Filter, BookOpen, Clock, Users, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'physical' | 'virtual' | 'hybrid'>('all');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const q = query(collection(db, 'courses'), where('isPublished', '==', true));
        const querySnapshot = await getDocs(q);
        const coursesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
        setCourses(coursesData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         course.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || course.mode === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
        <div className="max-w-2xl">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-4">OUR <span className="gradient-text">COURSES</span></h1>
          <p className="text-muted text-lg font-light">Choose from our wide range of professional IT courses designed to take your career to the next level.</p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10">
          <div className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-primary">Total: {filteredCourses.length}</div>
        </div>
      </header>

      {/* Search and Filter */}
      <div className="flex flex-col lg:flex-row gap-6 mb-16">
        <div className="relative flex-1 group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-primary transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Search courses..."
            className="w-full bg-white/5 border border-white/10 rounded-3xl pl-16 pr-6 py-5 focus:border-primary/50 outline-none transition-all text-lg font-light"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex p-2 bg-white/5 border border-white/10 rounded-3xl gap-2 overflow-x-auto no-scrollbar">
          {(['all', 'physical', 'virtual', 'hybrid'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-8 py-3 rounded-2xl transition-all capitalize font-bold text-sm whitespace-nowrap ${filter === f ? 'bg-primary text-dark shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-[450px] card animate-pulse bg-white/5"></div>)}
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredCourses.map((course) => (
            <motion.div 
              key={course.id}
              whileHover={{ y: -10 }}
              className="card group flex flex-col h-full overflow-hidden p-0 border-white/5 hover:border-primary/30"
            >
              <div className="relative h-64 overflow-hidden">
                <img 
                  src={course.thumbnailUrl || `https://picsum.photos/seed/${course.id}/800/600`} 
                  alt={course.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-linear-to-t from-navy/90 via-navy/20 to-transparent opacity-60" />
                
                <div className="absolute top-6 right-6 bg-navy/80 backdrop-blur-xl px-4 py-2 rounded-2xl text-primary font-bold border border-primary/20 shadow-2xl">
                  GHS {course.price.toLocaleString()}
                </div>
                
                <div className="absolute bottom-6 left-6 flex gap-2">
                  <div className="bg-white/10 backdrop-blur-xl px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-white/10 flex items-center gap-2">
                    {course.mode === 'physical' ? <Users size={12} /> : course.mode === 'virtual' ? <Globe size={12} /> : <BookOpen size={12} />}
                    <span>{course.mode}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-8 flex flex-col flex-1">
                <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors leading-tight">{course.title}</h3>
                <p className="text-muted text-sm line-clamp-3 mb-8 flex-1 font-light leading-relaxed">{course.description}</p>
                
                <div className="flex items-center justify-between mt-auto pt-6 border-t border-white/5">
                  <div className="flex items-center gap-3 text-gray-500">
                    <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                      <Clock size={14} />
                    </div>
                    <span className="text-xs font-medium">{course.duration}</span>
                  </div>
                  <Link to={`/courses/${course.id}`} className="btn-primary py-3 px-6 text-sm rounded-xl">
                    Enroll Now
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <BookOpen size={64} className="mx-auto text-gray-700 mb-4" />
          <h3 className="text-2xl font-bold text-gray-400">No courses found</h3>
          <p className="text-gray-500 mt-2">Try adjusting your search or filter.</p>
        </div>
      )}
    </div>
  );
}

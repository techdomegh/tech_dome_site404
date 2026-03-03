import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Course } from '../../types';
import { Plus, Edit, Trash, Eye, Check, X, BookOpen, Users, DollarSign, ListOrdered, ShieldCheck, Database } from 'lucide-react';
import { motion } from 'motion/react';
import CourseContentEditor from './CourseContentEditor';

function AdminHome() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);

  const fetchCourses = async () => {
    const snap = await getDocs(collection(db, 'courses'));
    setCourses(snap.docs.map(d => ({ id: d.id, ...d.data() } as Course)));
    setLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const seedDemoData = async () => {
    if (!window.confirm('This will create 3 demo courses. Continue?')) return;
    setIsSeeding(true);
    try {
      const demoCourses = [
        {
          title: 'Fullstack Web Development with React & Node.js',
          description: 'Master modern web development from scratch. Learn React, Node.js, Express, and MongoDB in this comprehensive bootcamp.',
          price: 1500,
          duration: '12 Weeks',
          mode: 'virtual',
          instructor: 'Kwame Mensah',
          thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
          isPublished: true,
          createdAt: serverTimestamp(),
        },
        {
          title: 'Data Science & Machine Learning with Python',
          description: 'Unlock the power of data. Learn Python, Pandas, Scikit-Learn, and TensorFlow to build predictive models and analyze complex datasets.',
          price: 1200,
          duration: '10 Weeks',
          mode: 'hybrid',
          instructor: 'Ama Serwaa',
          thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
          isPublished: true,
          createdAt: serverTimestamp(),
        },
        {
          title: 'UI/UX Design Masterclass',
          description: 'Learn to design beautiful, user-centric interfaces. Master Figma, user research, wireframing, and prototyping.',
          price: 800,
          duration: '6 Weeks',
          mode: 'virtual',
          instructor: 'Kojo Antwi',
          thumbnailUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&auto=format&fit=crop&q=60',
          isPublished: true,
          createdAt: serverTimestamp(),
        }
      ];

      for (const course of demoCourses) {
        await addDoc(collection(db, 'courses'), course);
      }
      
      alert('Demo courses created successfully!');
      fetchCourses();
    } catch (err) {
      console.error(err);
      alert('Failed to seed data.');
    } finally {
      setIsSeeding(false);
    }
  };

  const togglePublish = async (course: Course) => {
    await updateDoc(doc(db, 'courses', course.id), { isPublished: !course.isPublished });
    setCourses(prev => prev.map(c => c.id === course.id ? { ...c, isPublished: !c.isPublished } : c));
  };

  const deleteCourse = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      await deleteDoc(doc(db, 'courses', id));
      setCourses(prev => prev.filter(c => c.id !== id));
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Course Management</h2>
        <div className="flex gap-3">
          <button 
            onClick={seedDemoData}
            disabled={isSeeding}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-bold flex items-center gap-2"
          >
            <Database size={18} className={isSeeding ? 'animate-pulse' : ''} />
            {isSeeding ? 'Seeding...' : 'Seed Demo Data'}
          </button>
          <Link to="new" className="btn-primary flex items-center gap-2">
            <Plus size={20} /> New Course
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="card bg-blue-500/5 border-blue-500/10 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 mb-4">
              <BookOpen size={24} />
            </div>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">Total Courses</p>
            <p className="text-4xl font-bold">{courses.length}</p>
          </div>
          <div className="absolute -right-4 -bottom-4 text-blue-500/5 group-hover:scale-110 transition-transform">
            <BookOpen size={120} />
          </div>
        </div>
        
        <div className="card bg-green-500/5 border-green-500/10 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-400 mb-4">
              <Check size={24} />
            </div>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">Published</p>
            <p className="text-4xl font-bold">{courses.filter(c => c.isPublished).length}</p>
          </div>
          <div className="absolute -right-4 -bottom-4 text-green-500/5 group-hover:scale-110 transition-transform">
            <Check size={120} />
          </div>
        </div>

        <div className="card bg-purple-500/5 border-purple-500/10 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400 mb-4">
              <DollarSign size={24} />
            </div>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">Revenue</p>
            <p className="text-4xl font-bold">GHS 0</p>
          </div>
          <div className="absolute -right-4 -bottom-4 text-purple-500/5 group-hover:scale-110 transition-transform">
            <DollarSign size={120} />
          </div>
        </div>
      </div>

      <div className="card p-0 overflow-hidden border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white/5 text-[10px] uppercase text-gray-500 font-bold tracking-widest">
              <tr>
                <th className="px-8 py-6">Course</th>
                <th className="px-8 py-6">Price</th>
                <th className="px-8 py-6">Mode</th>
                <th className="px-8 py-6">Status</th>
                <th className="px-8 py-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {courses.map(course => (
                <tr key={course.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <img src={course.thumbnailUrl || `https://picsum.photos/seed/${course.id}/100/100`} className="w-12 h-12 rounded-xl object-cover shadow-lg shadow-black/20" />
                      <div>
                        <p className="font-bold text-lg group-hover:text-primary transition-colors">{course.title}</p>
                        <p className="text-xs text-gray-500 font-medium">{course.instructor}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 font-mono text-sm">GHS {course.price.toLocaleString()}</td>
                  <td className="px-8 py-6">
                    <span className="text-[10px] font-bold uppercase tracking-widest bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                      {course.mode}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <button 
                      onClick={() => togglePublish(course)}
                      className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all ${course.isPublished ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-gray-500/10 text-gray-500 border-gray-500/20'}`}
                    >
                      {course.isPublished ? <Check size={12} /> : <X size={12} />}
                      {course.isPublished ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-3">
                      <Link to={`/admin/content/${course.id}`} className="w-10 h-10 flex items-center justify-center bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-all" title="Manage Content"><ListOrdered size={18} /></Link>
                      <Link to={`/courses/${course.id}`} className="w-10 h-10 flex items-center justify-center bg-white/5 text-gray-400 rounded-xl hover:bg-white/10 transition-all"><Eye size={18} /></Link>
                      <button className="w-10 h-10 flex items-center justify-center bg-blue-500/10 text-blue-400 rounded-xl hover:bg-blue-500/20 transition-all"><Edit size={18} /></button>
                      <button onClick={() => deleteCourse(course.id)} className="w-10 h-10 flex items-center justify-center bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 transition-all"><Trash size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function NewCourse() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0,
    duration: '',
    mode: 'virtual',
    instructor: '',
    thumbnailUrl: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'courses'), {
        ...formData,
        price: Number(formData.price),
        isPublished: false,
        createdAt: serverTimestamp(),
      });
      navigate('/admin');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-8">Create New Course</h2>
      <form onSubmit={handleSubmit} className="card space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-400 mb-2">Course Title</label>
            <input 
              type="text" required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-400 mb-2">Description</label>
            <textarea 
              required rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Price (GHS)</label>
            <input 
              type="number" required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.price}
              onChange={e => setFormData({...formData, price: Number(e.target.value)})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Duration</label>
            <input 
              type="text" required placeholder="e.g. 8 Weeks"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.duration}
              onChange={e => setFormData({...formData, duration: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Mode</label>
            <select 
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.mode}
              onChange={e => setFormData({...formData, mode: e.target.value as any})}
            >
              <option value="virtual">Virtual</option>
              <option value="physical">Physical</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Instructor</label>
            <input 
              type="text" required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.instructor}
              onChange={e => setFormData({...formData, instructor: e.target.value})}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-400 mb-2">Thumbnail URL</label>
            <input 
              type="url" placeholder="https://example.com/image.jpg"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
              value={formData.thumbnailUrl}
              onChange={e => setFormData({...formData, thumbnailUrl: e.target.value})}
            />
          </div>
        </div>
        <button type="submit" className="w-full btn-primary py-4">Create Course</button>
      </form>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        <div className="p-3 bg-primary/20 text-primary rounded-2xl">
          <ShieldCheck size={32} />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-gray-400">Manage your academy's content and students</p>
        </div>
      </header>

      <nav className="flex gap-4 border-b border-white/10">
        <Link to="/admin" className="px-4 py-2 border-b-2 border-primary text-primary font-bold">Courses</Link>
        <Link to="/admin/enrollments" className="px-4 py-2 text-gray-400 hover:text-white">Enrollments</Link>
        <Link to="/admin/payments" className="px-4 py-2 text-gray-400 hover:text-white">Payments</Link>
      </nav>

      <Routes>
        <Route index element={<AdminHome />} />
        <Route path="new" element={<NewCourse />} />
        <Route path="content/:id" element={<CourseContentEditor />} />
      </Routes>
    </div>
  );
}

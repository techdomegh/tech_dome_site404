import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, addDoc, serverTimestamp, updateDoc, increment, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { Course, Enrollment, Module, Lesson } from '../types';
import { motion } from 'motion/react';
import { Clock, Users, Globe, CheckCircle, Lock, Play, Download, ChevronRight, Award, FileText, BookOpen } from 'lucide-react';
import { usePaystackPayment } from 'react-paystack';
import Markdown from 'react-markdown';

import axios from 'axios';

const getEmbedUrl = (url: string) => {
  if (!url) return '';
  
  // YouTube
  const ytMatch = url.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  
  // Vimeo
  const vimeoMatch = url.match(/(?:https?:\/\/)?(?:www\.)?(?:vimeo\.com\/)(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }
  
  return url;
};

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Record<string, Lesson[]>>({});
  const [loading, setLoading] = useState(true);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchCourseData = async () => {
      if (!id) return;
      try {
        // Fetch Course
        const courseDoc = await getDoc(doc(db, 'courses', id));
        if (courseDoc.exists()) {
          setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
        }

        // Fetch Enrollment and Completed Lessons (only if user is logged in)
        if (user) {
          const enrollQuery = query(collection(db, 'enrollments'), where('userId', '==', user.uid), where('courseId', '==', id));
          const enrollSnap = await getDocs(enrollQuery);
          if (!enrollSnap.empty) {
            setEnrollment({ id: enrollSnap.docs[0].id, ...enrollSnap.docs[0].data() } as Enrollment);
          }

          const completedQuery = query(collection(db, 'completedLessons'), where('userId', '==', user.uid), where('courseId', '==', id));
          const completedSnap = await getDocs(completedQuery);
          const completedIds = new Set(completedSnap.docs.map(d => d.data().lessonId as string));
          setCompletedLessonIds(completedIds);
        }

        // Fetch Modules
        const modulesQuery = query(collection(db, 'modules'), where('courseId', '==', id), orderBy('orderIndex'));
        const modulesSnap = await getDocs(modulesQuery);
        const modulesData = modulesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Module));
        setModules(modulesData);

        // Fetch Lessons for each module
        const lessonsData: Record<string, Lesson[]> = {};
        for (const mod of modulesData) {
          const lessonsQuery = query(collection(db, 'lessons'), where('moduleId', '==', mod.id), orderBy('orderIndex'));
          const lessonsSnap = await getDocs(lessonsQuery);
          lessonsData[mod.id] = lessonsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lesson));
        }
        setLessons(lessonsData);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [id, user]);

  const toggleLessonComplete = async (lessonId: string) => {
    if (!user || !course || !enrollment) return;

    const isCompleted = completedLessonIds.has(lessonId);
    try {
      if (isCompleted) {
        // Remove completion
        const q = query(collection(db, 'completedLessons'), 
          where('userId', '==', user.uid), 
          where('lessonId', '==', lessonId)
        );
        const snap = await getDocs(q);
        for (const d of snap.docs) {
          await deleteDoc(doc(db, 'completedLessons', d.id));
        }
        completedLessonIds.delete(lessonId);
      } else {
        // Add completion
        await addDoc(collection(db, 'completedLessons'), {
          userId: user.uid,
          courseId: course.id,
          lessonId,
          completedAt: serverTimestamp()
        });
        completedLessonIds.add(lessonId);
      }

      setCompletedLessonIds(new Set(completedLessonIds));

      // Recalculate progress
      const totalLessons = Object.values(lessons).flat().length;
      const completedCount = completedLessonIds.size;
      const progressPercentage = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

      await updateDoc(doc(db, 'enrollments', enrollment.id), {
        progressPercentage,
        completed: progressPercentage === 100
      });

      setEnrollment(prev => prev ? { ...prev, progressPercentage, completed: progressPercentage === 100 } : null);

    } catch (err) {
      console.error('Error toggling lesson completion:', err);
    }
  };

  const config = {
    reference: (new Date()).getTime().toString(),
    email: user?.email || '',
    amount: (course?.price || 0) * 100, // Paystack amount is in kobo
    publicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
  };

  const initializePayment = usePaystackPayment(config);

  const onSuccess = async (reference: any) => {
    if (!user || !course) return;
    setVerifying(true);
    try {
      // 1. Verify payment on server
      const verifyRes = await axios.post('/api/verify-payment', {
        reference: reference.reference
      });

      if (verifyRes.data.status === 'success') {
        // 2. Create Enrollment
        const enrollRef = await addDoc(collection(db, 'enrollments'), {
          userId: user.uid,
          courseId: course.id,
          progressPercentage: 0,
          completed: false,
          enrolledAt: serverTimestamp()
        });
        
        // 3. Save Payment
        await addDoc(collection(db, 'payments'), {
          userId: user.uid,
          courseId: course.id,
          amount: course.price,
          provider: 'paystack',
          status: 'completed',
          transactionReference: reference.reference,
          createdAt: serverTimestamp()
        });

        // 4. Update state
        setEnrollment({ id: enrollRef.id, userId: user.uid, courseId: course.id, progressPercentage: 0, completed: false, enrolledAt: new Date() });
        
        alert('Enrollment successful! Welcome to the course.');
      } else {
        alert('Payment verification failed. Please contact support.');
      }
    } catch (err) {
      console.error(err);
      alert('Error verifying payment. Please contact support.');
    } finally {
      setVerifying(false);
    }
  };

  const onClose = () => {
    console.log('Payment closed');
  };

  const handleEnroll = () => {
    if (course?.price === 0) {
      onSuccess({ reference: 'FREE-' + Date.now() });
    } else {
      initializePayment({ onSuccess, onClose });
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center text-primary">Loading Course...</div>;
  if (!course) return <div className="text-center py-20">Course not found.</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-12">
        {activeLesson ? (
          <div className="space-y-8">
            <div className="aspect-video bg-black rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl relative group">
              {activeLesson.videoUrl ? (
                <iframe 
                  src={getEmbedUrl(activeLesson.videoUrl)} 
                  className="w-full h-full"
                  allowFullScreen
                  title={activeLesson.title}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-navy/40 backdrop-blur-3xl">
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-6">
                    <Play size={48} className="fill-primary" />
                  </div>
                  <p className="text-xl font-bold tracking-tight">No video for this lesson</p>
                  <p className="text-muted text-sm mt-2">Read the content below to continue</p>
                </div>
              )}
            </div>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">{activeLesson.title}</h1>
                {activeLesson.videoTitle && (
                  <p className="text-gray-400 text-sm mt-1 font-medium">{activeLesson.videoTitle}</p>
                )}
                <p className="text-primary text-xs font-bold uppercase tracking-widest mt-2">Currently Viewing</p>
              </div>
              <div className="flex items-center gap-4">
                {activeLesson.isDownloadable && activeLesson.downloadableFileUrl && (
                  <a 
                    href={activeLesson.downloadableFileUrl} 
                    download 
                    className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all"
                  >
                    <Download size={18} />
                    <span>Resources</span>
                  </a>
                )}
                <button 
                  onClick={() => toggleLessonComplete(activeLesson.id)}
                  className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all shadow-xl ${completedLessonIds.has(activeLesson.id) ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-primary text-dark hover:scale-105 shadow-primary/20'}`}
                >
                  <CheckCircle size={20} />
                  <span>{completedLessonIds.has(activeLesson.id) ? 'Completed' : 'Mark as Complete'}</span>
                </button>
              </div>
            </div>
            
            <div className="card bg-white/5 border-white/5 p-10">
              <div className="flex items-center gap-3 mb-8 pb-8 border-b border-white/5">
                <FileText className="text-primary" size={24} />
                <h3 className="text-xl font-bold">Lesson Content</h3>
              </div>
              <div className="markdown-body prose prose-invert max-w-none">
                <Markdown>{activeLesson.contentText || ''}</Markdown>
              </div>
            </div>

            {activeLesson.projectUrl && (
              <div className="card bg-white/5 border-white/5 p-10">
                <div className="flex items-center gap-3 mb-8 pb-8 border-b border-white/5">
                  <BookOpen className="text-primary" size={24} />
                  <h3 className="text-xl font-bold">Hands-on Project</h3>
                </div>
                <div className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black">
                  <iframe 
                    src={activeLesson.projectUrl} 
                    className="w-full h-full"
                    title="Hands-on Project"
                    allow="accelerometer; ambient-light-sensor; camera; encrypted-media; geolocation; gyroscope; hid; microphone; midi; payment; usb; vr; xr-spatial-tracking"
                    sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
                  />
                </div>
                <div className="mt-6 p-4 rounded-xl bg-primary/10 border border-primary/20">
                  <p className="text-sm text-primary font-medium">
                    This is an interactive coding environment. You can write and test your code directly in the browser.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-10">
            <div className="relative h-[400px] md:h-[500px] rounded-[3rem] overflow-hidden group">
              <img 
                src={course.thumbnailUrl || `https://picsum.photos/seed/${course.id}/1200/800`} 
                alt={course.title}
                className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/20 to-transparent" />
              <div className="absolute bottom-12 left-12 right-12">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20 border border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest mb-6 backdrop-blur-xl">
                  Course Overview
                </div>
                <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-white mb-6 leading-none">{course.title}</h1>
                <div className="flex flex-wrap gap-6 text-sm font-medium text-white/70">
                  <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md"><Clock size={16} /> {course.duration}</div>
                  <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md"><Users size={16} className="capitalize" /> {course.mode}</div>
                  <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md"><Award size={16} /> Certificate Included</div>
                </div>
              </div>
            </div>
            
            <div className="card bg-white/5 border-white/5 p-12">
              <h2 className="text-3xl font-bold mb-8 tracking-tight">About this Course</h2>
              <p className="text-muted text-xl leading-relaxed font-light">{course.description}</p>
            </div>
          </div>
        )}

        {/* Curriculum */}
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold tracking-tight">Course Curriculum</h2>
            <div className="text-xs font-bold uppercase tracking-widest text-muted">{modules.length} Modules</div>
          </div>
          
          <div className="space-y-6">
            {modules.map((mod, i) => (
              <div key={mod.id} className="card p-0 overflow-hidden border-white/5 group">
                <div className="bg-white/5 px-8 py-6 flex items-center justify-between group-hover:bg-white/10 transition-colors">
                  <h3 className="font-bold text-xl flex items-center gap-4">
                    <span className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-sm font-display">{i + 1}</span>
                    {mod.title}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted bg-white/5 px-3 py-1 rounded-lg">{lessons[mod.id]?.length || 0} Lessons</span>
                </div>
                <div className="divide-y divide-white/5">
                  {lessons[mod.id]?.map((lesson) => (
                    <button 
                      key={lesson.id}
                      disabled={!enrollment}
                      onClick={() => setActiveLesson(lesson)}
                      className={`w-full px-8 py-5 flex items-center justify-between group/item transition-all ${!enrollment ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary/5'}`}
                    >
                      <div className="flex items-center gap-5">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {enrollment ? (
                            completedLessonIds.has(lesson.id) ? (
                              <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-dark shadow-lg shadow-green-500/20">
                                <CheckCircle size={14} />
                              </div>
                            ) : (
                              <Play size={18} className={`transition-colors ${activeLesson?.id === lesson.id ? 'text-primary' : 'text-gray-600 group-hover/item:text-primary'}`} />
                            )
                          ) : (
                            <Lock size={18} className="text-gray-700" />
                          )}
                        </div>
                        <span className={`text-base transition-all ${activeLesson?.id === lesson.id ? 'text-primary font-bold translate-x-1' : 'text-gray-300 group-hover/item:text-white group-hover/item:translate-x-1'}`}>{lesson.title}</span>
                      </div>
                      <ChevronRight size={18} className={`transition-all ${activeLesson?.id === lesson.id ? 'text-primary' : 'text-gray-700 group-hover/item:text-primary'}`} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        <div className="card sticky top-24 border-primary/20 bg-navy/50 backdrop-blur-xl">
          {!user ? (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-1">Course Price</p>
                <h3 className="text-4xl font-bold text-primary">GHS {course.price.toLocaleString()}</h3>
              </div>
              <p className="text-sm text-gray-400 text-center">Create an account to enroll in this course and start learning.</p>
              <Link to="/register" className="w-full btn-primary py-4 text-lg block text-center">
                Register to Enroll
              </Link>
              <p className="text-center text-xs text-gray-500">
                Already have an account? <Link to="/login" className="text-primary hover:underline">Login</Link>
              </p>
            </div>
          ) : !enrollment ? (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-1">Course Price</p>
                <h3 className="text-4xl font-bold text-primary">GHS {course.price.toLocaleString()}</h3>
              </div>
              
              <ul className="space-y-3 text-sm text-gray-300">
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-secondary" /> Lifetime Access</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-secondary" /> Downloadable Resources</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-secondary" /> Professional Certificate</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-secondary" /> AI Tutor Support</li>
              </ul>

              <button 
                onClick={handleEnroll}
                disabled={verifying}
                className="w-full btn-primary py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {verifying ? 'Verifying Payment...' : 'Enroll Now'}
              </button>
              <p className="text-[10px] text-center text-gray-500">Secure payment via Paystack</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-3 text-secondary">
                <CheckCircle size={24} />
                <span className="font-bold">You are enrolled!</span>
              </div>
              
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-gray-400">Your Progress</span>
                  <span className="text-primary font-bold">{enrollment.progressPercentage}%</span>
                </div>
                <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-linear-to-r from-primary to-secondary transition-all duration-500"
                    style={{ width: `${enrollment.progressPercentage}%` }}
                  />
                </div>
              </div>

              {enrollment.completed ? (
                <button className="w-full btn-primary flex items-center justify-center gap-2">
                  <Award size={20} /> Download Certificate
                </button>
              ) : (
                <p className="text-sm text-gray-400 text-center italic">Complete all lessons to earn your certificate</p>
              )}
            </div>
          )}
        </div>

        <div className="card bg-white/5 border-white/10">
          <h4 className="font-bold mb-4">Instructor</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {course.instructor.charAt(0)}
            </div>
            <div>
              <p className="font-bold">{course.instructor}</p>
              <p className="text-xs text-gray-500">Senior IT Instructor</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

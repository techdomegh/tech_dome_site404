import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy, serverTimestamp, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { Module, Lesson, Course } from '../../types';
import { Plus, Trash, Edit, ChevronDown, ChevronUp, Video, FileText, Download, GripVertical, Save, X, Play, Upload, Loader2, Eye, EyeOff, Globe, Bold, Italic, List, Link, Heading, Code } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';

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

export default function CourseContentEditor() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Record<string, Lesson[]>>({});
  const [loading, setLoading] = useState(true);

  // Form states
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [isAddingLesson, setIsAddingLesson] = useState<string | null>(null); // moduleId
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyFormatting = (prefix: string, suffix: string = '') => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    const newText = 
      text.substring(0, start) + 
      prefix + 
      (selectedText || 'text') + 
      suffix + 
      text.substring(end);

    setLessonForm({ ...lessonForm, contentText: newText });

    // Focus back and set selection
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + prefix.length + (selectedText.length || 4);
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const [lessonForm, setLessonForm] = useState({
    title: '',
    videoUrl: '',
    videoTitle: '',
    contentText: '',
    downloadableFileUrl: '',
    projectUrl: '',
    orderIndex: 0,
  });

  useEffect(() => {
    if (courseId) {
      fetchCourseData();
    }
  }, [courseId]);

  const fetchCourseData = async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      // Fetch Course
      const courseDoc = await getDoc(doc(db, 'courses', courseId));
      if (courseDoc.exists()) {
        setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
      }

      // Fetch Modules
      const modulesQuery = query(collection(db, 'modules'), where('courseId', '==', courseId), orderBy('orderIndex', 'asc'));
      const modulesSnap = await getDocs(modulesQuery);
      const modulesData = modulesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Module));
      setModules(modulesData);

      // Fetch Lessons
      const lessonsQuery = query(collection(db, 'lessons'), where('courseId', '==', courseId), orderBy('orderIndex', 'asc'));
      const lessonsSnap = await getDocs(lessonsQuery);
      const lessonsData = lessonsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Lesson));
      
      const lessonsByModule: Record<string, Lesson[]> = {};
      lessonsData.forEach(lesson => {
        if (!lessonsByModule[lesson.moduleId]) {
          lessonsByModule[lesson.moduleId] = [];
        }
        lessonsByModule[lesson.moduleId].push(lesson);
      });
      setLessons(lessonsByModule);
    } catch (err) {
      console.error('Error fetching course data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddModule = async () => {
    if (!newModuleTitle.trim() || !courseId) return;
    try {
      const orderIndex = modules.length;
      await addDoc(collection(db, 'modules'), {
        courseId,
        title: newModuleTitle,
        orderIndex,
        createdAt: serverTimestamp(),
      });
      setNewModuleTitle('');
      setIsAddingModule(false);
      fetchCourseData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddLesson = async (moduleId: string) => {
    if (!lessonForm.title.trim() || !courseId) return;
    try {
      if (editingLesson) {
        await updateDoc(doc(db, 'lessons', editingLesson.id), {
          ...lessonForm,
          isDownloadable: !!lessonForm.downloadableFileUrl,
          updatedAt: serverTimestamp(),
        });
        setEditingLesson(null);
      } else {
        const orderIndex = (lessons[moduleId]?.length || 0);
        await addDoc(collection(db, 'lessons'), {
          ...lessonForm,
          moduleId,
          courseId,
          orderIndex,
          isDownloadable: !!lessonForm.downloadableFileUrl,
          createdAt: serverTimestamp(),
        });
      }
      setLessonForm({ title: '', videoUrl: '', videoTitle: '', contentText: '', downloadableFileUrl: '', projectUrl: '', orderIndex: 0 });
      setIsAddingLesson(null);
      fetchCourseData();
    } catch (err) {
      console.error(err);
    }
  };

  const startEditingLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      videoUrl: lesson.videoUrl || '',
      videoTitle: lesson.videoTitle || '',
      contentText: lesson.contentText || '',
      downloadableFileUrl: lesson.downloadableFileUrl || '',
      projectUrl: lesson.projectUrl || '',
      orderIndex: lesson.orderIndex,
    });
    setIsAddingLesson(lesson.moduleId);
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (window.confirm('Are you sure? This will NOT delete lessons automatically in this implementation (you should delete them first).')) {
      await deleteDoc(doc(db, 'modules', moduleId));
      fetchCourseData();
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (window.confirm('Delete this lesson?')) {
      await deleteDoc(doc(db, 'lessons', lessonId));
      fetchCourseData();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !courseId) return;

    setIsUploadingFile(true);
    try {
      const storageRef = ref(storage, `courses/${courseId}/lessons/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setLessonForm(prev => ({ ...prev, downloadableFileUrl: downloadURL }));
    } catch (err) {
      console.error('Error uploading file:', err);
      alert('Failed to upload file. Please try again.');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    if (result.type === 'module') {
      const items = Array.from(modules);
      const [reorderedItem] = items.splice(result.source.index, 1);
      items.splice(result.destination.index, 0, reorderedItem);

      // Update local state
      setModules(items);

      // Update Firestore
      try {
        const batch = items.map((item, index) => {
          const moduleRef = doc(db, 'modules', item.id);
          return updateDoc(moduleRef, { orderIndex: index });
        });
        await Promise.all(batch);
      } catch (err) {
        console.error('Error updating module order:', err);
        fetchCourseData(); // Revert on error
      }
    } else {
      const moduleId = result.source.droppableId;
      const items = Array.from(lessons[moduleId] || []);
      const [reorderedItem] = items.splice(result.source.index, 1);
      items.splice(result.destination.index, 0, reorderedItem);

      // Update local state
      const newLessons = { ...lessons, [moduleId]: items };
      setLessons(newLessons);

      // Update Firestore
      try {
        const batch = items.map((item, index) => {
          const lessonRef = doc(db, 'lessons', item.id);
          return updateDoc(lessonRef, { orderIndex: index });
        });
        await Promise.all(batch);
      } catch (err) {
        console.error('Error updating lesson order:', err);
        fetchCourseData(); // Revert on error
      }
    }
  };

  if (loading) return <div className="p-8 text-center text-primary">Loading Content Editor...</div>;
  if (!course) return <div className="p-8 text-center text-red-500">Course not found.</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => navigate('/admin')} className="text-primary hover:underline text-sm mb-2 flex items-center gap-1">
            &larr; Back to Courses
          </button>
          <h2 className="text-3xl font-bold">Content Editor: {course.title}</h2>
        </div>
        <button 
          onClick={() => setIsAddingModule(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Add Module
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="modules" type="module">
          {(provided) => (
            <div 
              {...provided.droppableProps} 
              ref={provided.innerRef}
              className="space-y-6"
            >
              {modules.map((module, moduleIndex) => (
                <Draggable key={module.id} draggableId={module.id} index={moduleIndex}>
                  {(provided, snapshot) => (
                    <div 
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={`card border-white/10 overflow-hidden p-0 transition-all ${snapshot.isDragging ? 'border-primary shadow-2xl bg-white/5' : ''}`}
                    >
                      <div className="bg-white/5 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 hover:bg-white/5 rounded">
                            <GripVertical className="text-gray-600" size={20} />
                          </div>
                          <h3 className="font-bold text-lg">{module.title}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setIsAddingLesson(module.id)}
                            className="p-2 hover:bg-white/10 rounded-lg text-primary flex items-center gap-1 text-sm font-medium"
                          >
                            <Plus size={16} /> Add Lesson
                          </button>
                          <button onClick={() => handleDeleteModule(module.id)} className="p-2 hover:bg-white/10 rounded-lg text-red-400">
                            <Trash size={18} />
                          </button>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <Droppable droppableId={module.id} type="lesson">
                          {(provided) => (
                            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                              {lessons[module.id]?.map((lesson, index) => (
                                <Draggable key={lesson.id} draggableId={lesson.id} index={index}>
                                  {(provided, snapshot) => (
                                    <div 
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className={`flex items-center justify-between p-3 bg-white/5 rounded-xl border transition-all ${snapshot.isDragging ? 'border-primary shadow-2xl bg-white/10' : 'border-white/5 hover:border-white/10'}`}
                                    >
                                      <div className="flex items-center gap-4">
                                        <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 hover:bg-white/5 rounded">
                                          <GripVertical className="text-gray-600" size={18} />
                                        </div>
                                        <div className="w-8 h-8 rounded-lg bg-navy/50 flex items-center justify-center text-gray-400">
                                          {lesson.videoUrl ? <Video size={16} /> : <FileText size={16} />}
                                        </div>
                                        <div>
                                          <p className="font-medium">{lesson.title}</p>
                                          <div className="flex items-center gap-3 mt-1">
                                            {lesson.videoUrl && <span className="text-[10px] uppercase bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">Video</span>}
                                            {lesson.contentText && <span className="text-[10px] uppercase bg-green-500/10 text-green-400 px-1.5 py-0.5 rounded">Text</span>}
                                            {lesson.downloadableFileUrl && <span className="text-[10px] uppercase bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded">File</span>}
                                            {lesson.projectUrl && <span className="text-[10px] uppercase bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded">Project</span>}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button 
                                          onClick={() => startEditingLesson(lesson)}
                                          className="p-2 hover:bg-white/10 rounded-lg text-gray-400"
                                        >
                                          <Edit size={16} />
                                        </button>
                                        <button onClick={() => handleDeleteLesson(lesson.id)} className="p-2 hover:bg-white/10 rounded-lg text-red-400"><Trash size={16} /></button>
                                      </div>
                                    </div>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>
                        
                        {(!lessons[module.id] || lessons[module.id].length === 0) && !isAddingLesson && (
                          <p className="text-center py-4 text-gray-500 text-sm italic">No lessons in this module yet.</p>
                        )}

                        {isAddingLesson === module.id && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-navy/50 p-6 rounded-2xl border border-primary/20 space-y-4"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-bold text-primary">{editingLesson ? 'Edit Lesson' : 'New Lesson'}</h4>
                              <button 
                                onClick={() => {
                                  setIsAddingLesson(null);
                                  setEditingLesson(null);
                                  setLessonForm({ title: '', videoUrl: '', videoTitle: '', contentText: '', downloadableFileUrl: '', projectUrl: '', orderIndex: 0 });
                                }} 
                                className="text-gray-500 hover:text-white"
                              >
                                <X size={20} />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="md:col-span-2">
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Lesson Title</label>
                                <input 
                                  type="text"
                                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:border-primary outline-none"
                                  value={lessonForm.title}
                                  onChange={e => setLessonForm({...lessonForm, title: e.target.value})}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Video URL (YouTube/Vimeo)</label>
                                <input 
                                  type="url"
                                  placeholder="https://www.youtube.com/watch?v=..."
                                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:border-primary outline-none"
                                  value={lessonForm.videoUrl}
                                  onChange={e => setLessonForm({...lessonForm, videoUrl: e.target.value})}
                                />
                                {lessonForm.videoUrl && (
                                  <div className="mt-3">
                                    <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Video Title</label>
                                    <input 
                                      type="text"
                                      placeholder="e.g. Introduction to React"
                                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 focus:border-primary outline-none text-sm"
                                      value={lessonForm.videoTitle}
                                      onChange={e => setLessonForm({...lessonForm, videoTitle: e.target.value})}
                                    />
                                  </div>
                                )}
                                {lessonForm.videoUrl && getEmbedUrl(lessonForm.videoUrl) && (
                                  <div className="mt-3 aspect-video rounded-lg overflow-hidden border border-white/10 bg-black relative group">
                                    <iframe 
                                      src={getEmbedUrl(lessonForm.videoUrl)} 
                                      className="w-full h-full"
                                      allowFullScreen
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                      <Play size={32} className="text-white fill-white" />
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Downloadable Resource</label>
                                <div className="space-y-2">
                                  {lessonForm.downloadableFileUrl ? (
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-sm text-gray-300 truncate">
                                          <FileText size={16} className="text-primary shrink-0" />
                                          <span className="truncate max-w-[150px]">{lessonForm.downloadableFileUrl.split('/').pop()?.split('?')[0].split('_').pop()}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <button 
                                            type="button"
                                            onClick={() => window.open(lessonForm.downloadableFileUrl, '_blank')}
                                            className="p-1.5 hover:bg-white/10 rounded-lg text-primary"
                                            title="View File"
                                          >
                                            <Eye size={16} />
                                          </button>
                                          <button 
                                            type="button"
                                            onClick={() => setLessonForm({...lessonForm, downloadableFileUrl: ''})}
                                            className="p-1.5 hover:bg-white/10 rounded-lg text-red-400"
                                            title="Remove File"
                                          >
                                            <Trash size={16} />
                                          </button>
                                        </div>
                                      </div>
                                      <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-all cursor-pointer text-xs font-bold text-primary">
                                        <Upload size={14} />
                                        Replace File
                                        <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploadingFile} />
                                      </label>
                                    </div>
                                  ) : (
                                    <label className={`flex flex-col items-center justify-center gap-2 w-full py-8 px-4 rounded-xl border-2 border-dashed transition-all cursor-pointer ${isUploadingFile ? 'border-primary/50 bg-primary/5 cursor-wait' : 'border-white/10 hover:border-primary/50 hover:bg-white/5'}`}>
                                      {isUploadingFile ? (
                                        <>
                                          <Loader2 size={24} className="animate-spin text-primary" />
                                          <span className="text-sm font-bold text-primary">Uploading...</span>
                                        </>
                                      ) : (
                                        <>
                                          <Upload size={24} className="text-gray-500" />
                                          <span className="text-sm font-bold text-gray-500">Upload Resource File</span>
                                          <span className="text-[10px] text-gray-600">PDF, ZIP, or Docs</span>
                                        </>
                                      )}
                                      <input 
                                        type="file" 
                                        className="hidden" 
                                        onChange={handleFileUpload}
                                        disabled={isUploadingFile}
                                      />
                                    </label>
                                  )}
                                </div>
                              </div>
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold uppercase text-gray-500">Lesson Content</label>
                        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                          <button 
                            type="button"
                            onClick={() => setShowPreview(false)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${!showPreview ? 'bg-primary text-dark shadow-lg' : 'text-gray-400 hover:text-white'}`}
                          >
                            <Edit size={14} /> Editor
                          </button>
                          <button 
                            type="button"
                            onClick={() => setShowPreview(true)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${showPreview ? 'bg-primary text-dark shadow-lg' : 'text-gray-400 hover:text-white'}`}
                          >
                            <Eye size={14} /> Preview
                          </button>
                        </div>
                      </div>

                      <div className="relative group">
                        {!showPreview && (
                          <div className="absolute top-3 right-3 flex items-center gap-1 bg-navy/80 backdrop-blur-sm rounded-lg p-1 border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('**', '**')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Bold"
                            >
                              <Bold size={14} />
                            </button>
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('*', '*')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Italic"
                            >
                              <Italic size={14} />
                            </button>
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('### ')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Heading"
                            >
                              <Heading size={14} />
                            </button>
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('- ')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Bullet List"
                            >
                              <List size={14} />
                            </button>
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('[', '](url)')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Link"
                            >
                              <Link size={14} />
                            </button>
                            <button 
                              type="button" 
                              onClick={() => applyFormatting('`', '`')}
                              className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-primary transition-colors"
                              title="Inline Code"
                            >
                              <Code size={14} />
                            </button>
                          </div>
                        )}

                        {showPreview ? (
                          <div className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 min-h-[250px] markdown-body prose prose-invert max-w-none shadow-inner">
                            <Markdown>{lessonForm.contentText || '*No content yet. Switch to Editor mode to add some!*'}</Markdown>
                          </div>
                        ) : (
                          <textarea 
                            ref={textareaRef}
                            rows={10}
                            placeholder="Enter lesson details, instructions, or notes here using Markdown..."
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 focus:border-primary outline-none font-mono text-sm transition-all shadow-inner resize-y"
                            value={lessonForm.contentText}
                            onChange={e => setLessonForm({...lessonForm, contentText: e.target.value})}
                          />
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Hands-on Project URL (CodeSandbox/StackBlitz Embed URL)</label>
                      <div className="flex gap-2">
                        <input 
                          type="url"
                          placeholder="https://codesandbox.io/embed/..."
                          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 focus:border-primary outline-none"
                          value={lessonForm.projectUrl}
                          onChange={e => setLessonForm({...lessonForm, projectUrl: e.target.value})}
                        />
                        {lessonForm.projectUrl && (
                          <button 
                            type="button"
                            onClick={() => window.open(lessonForm.projectUrl, '_blank')}
                            className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary/20"
                            title="Open in new tab"
                          >
                            <Globe size={18} />
                          </button>
                        )}
                      </div>
                      {lessonForm.projectUrl && (
                        <div className="mt-4 aspect-video rounded-xl overflow-hidden border border-white/10 bg-black">
                          <iframe 
                            src={lessonForm.projectUrl} 
                            className="w-full h-full"
                            title="Project Preview"
                            sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleAddLesson(module.id)}
                    className="w-full btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    <Save size={18} /> Save Lesson
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        )}
      </Draggable>
    ))}
    {provided.placeholder}
  </div>
)}
</Droppable>
</DragDropContext>

      {/* Add Module Modal/Form */}
      <AnimatePresence>
        {isAddingModule && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="card w-full max-w-md bg-navy border-primary/20"
            >
              <h3 className="text-xl font-bold mb-6">Add New Module</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Module Title</label>
                  <input 
                    type="text"
                    autoFocus
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-primary outline-none"
                    value={newModuleTitle}
                    onChange={e => setNewModuleTitle(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleAddModule()}
                  />
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setIsAddingModule(false)} className="flex-1 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold">Cancel</button>
                  <button onClick={handleAddModule} className="flex-1 btn-primary py-3">Create Module</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Bot, User as UserIcon, Loader2 } from 'lucide-react';
import { getGeminiResponse } from '../services/aiService';
import { useAuth } from '../hooks/useAuth';
import { collection, addDoc, query, where, orderBy, limit, getDocs, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export default function ChatBot() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{ role: 'assistant', text: `Hi ${user?.fullName}! I'm your Tech Dome Academy assistant. How can I help you with your learning today?` }]);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const response = await getGeminiResponse(userMessage, history);
      setMessages(prev => [...prev, { role: 'assistant', text: response || '' }]);

      // Save to Firestore
      if (user) {
        await addDoc(collection(db, 'aiChats'), {
          userId: user.uid,
          message: userMessage,
          response: response,
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-24 md:bottom-8 right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="absolute bottom-20 right-0 w-[350px] md:w-[400px] h-[500px] bg-[var(--background)] border border-[var(--card-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-linear-to-r from-primary to-secondary flex items-center justify-between">
              <div className="flex items-center gap-2 text-dark">
                <Bot size={24} />
                <span className="font-bold">AI Learning Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-dark hover:bg-black/10 p-1 rounded-lg">
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl flex gap-2 ${msg.role === 'user' ? 'bg-primary text-dark rounded-tr-none' : 'bg-[var(--card-bg)] text-foreground rounded-tl-none border border-[var(--card-border)]'}`}>
                    {msg.role === 'assistant' && <Bot size={16} className="shrink-0 mt-1" />}
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    {msg.role === 'user' && <UserIcon size={16} className="shrink-0 mt-1" />}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-[var(--card-bg)] text-muted p-3 rounded-2xl rounded-tl-none border border-[var(--card-border)] flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="text-xs">Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-[var(--card-border)] bg-[var(--nav-bg)]">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask me anything..."
                  className="flex-1 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl px-4 py-2 text-sm focus:border-primary outline-none text-foreground"
                />
                <button 
                  onClick={handleSend}
                  disabled={loading}
                  className="p-2 bg-primary text-dark rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-linear-to-br from-primary to-secondary rounded-full flex items-center justify-center text-dark shadow-lg hover:scale-110 active:scale-90 transition-all"
      >
        {isOpen ? <X size={28} /> : <MessageSquare size={28} />}
      </button>
    </div>
  );
}

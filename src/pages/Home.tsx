import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, Users, Award, Zap, ArrowRight, CheckCircle } from 'lucide-react';

export default function Home() {
  return (
    <div className="space-y-32 pb-32 mesh-bg min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-20 lg:pt-32 flex flex-col items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 relative z-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest mb-4">
              <Zap size={14} className="fill-primary" />
              The Future of IT Education
            </div>
            
            <h1 className="text-6xl md:text-8xl lg:text-9xl font-bold leading-[0.9] tracking-tighter text-foreground">
              MASTER THE <br />
              <span className="gradient-text">DIGITAL</span> <br />
              DOME
            </h1>
            
            <p className="text-lg md:text-xl text-muted max-w-2xl mx-auto mt-8 leading-relaxed font-light">
              Professional IT training, digital skills, and computing excellence. 
              Join thousands of students mastering the tools of tomorrow in a world-class environment.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-8">
              <Link to="/courses" className="btn-primary text-lg px-12 py-5 flex items-center gap-3 group">
                Explore Courses 
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/register" className="px-12 py-5 rounded-2xl font-bold border border-foreground/10 hover:bg-foreground/5 transition-all">
                Join for Free
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-1/4 -left-24 w-96 h-96 bg-primary/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-secondary/10 blur-[120px] rounded-full animate-pulse delay-1000" />
      </section>

      {/* Features Bento Grid */}
      <section className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <h2 className="text-4xl md:text-6xl font-bold mb-4">Why Choose <span className="text-primary">Tech Dome</span>?</h2>
            <p className="text-muted text-lg">We provide a premium environment designed for rapid digital growth and professional mastery.</p>
          </div>
          <div className="flex gap-2">
            <div className="w-12 h-1 bg-primary rounded-full" />
            <div className="w-4 h-1 bg-primary/30 rounded-full" />
            <div className="w-4 h-1 bg-primary/30 rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 auto-rows-[240px]">
          {/* Large Feature */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="md:col-span-8 md:row-span-2 card bg-linear-to-br from-primary/5 to-transparent relative overflow-hidden group"
          >
            <div className="relative z-10 h-full flex flex-col justify-between">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                <BookOpen size={32} />
              </div>
              <div>
                <h3 className="text-3xl font-bold mb-4">Expert-Led Curriculum</h3>
                <p className="text-muted text-lg max-w-md">Learn from industry professionals with years of practical experience. Our courses are designed to meet current market demands.</p>
              </div>
            </div>
            <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
          </motion.div>

          {/* Small Feature */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="md:col-span-4 card bg-secondary/5 border-secondary/10"
          >
            <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center text-secondary mb-6">
              <Users size={24} />
            </div>
            <h3 className="text-xl font-bold mb-2">Flexible Learning</h3>
            <p className="text-muted text-sm">Virtual, physical, or hybrid modes to fit your schedule.</p>
          </motion.div>

          {/* Small Feature */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="md:col-span-4 card bg-accent/5 border-accent/10"
          >
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center text-accent mb-6">
              <Award size={24} />
            </div>
            <h3 className="text-xl font-bold mb-2">Certified Excellence</h3>
            <p className="text-muted text-sm">Earn industry-recognized professional certificates.</p>
          </motion.div>

          {/* Medium Feature */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="md:col-span-4 md:row-span-2 card bg-navy/20 border-white/5 flex flex-col justify-end relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-linear-to-t from-navy to-transparent opacity-60" />
            <div className="relative z-10">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center text-primary mb-6">
                <Zap size={24} />
              </div>
              <h3 className="text-2xl font-bold mb-3">AI-Powered Support</h3>
              <p className="text-muted text-sm">24/7 assistance from our advanced AI learning tutor to help you overcome any challenge.</p>
            </div>
          </motion.div>

          {/* Wide Feature */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="md:col-span-8 card bg-white/5 flex items-center gap-8"
          >
            <div className="hidden sm:flex w-24 h-24 bg-primary/10 rounded-3xl items-center justify-center text-primary shrink-0">
              <CheckCircle size={40} />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-2">Hands-on Projects</h3>
              <p className="text-muted">Build real-world projects to add to your professional portfolio and gain practical skills.</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4">
        <div className="card bg-linear-to-br from-primary/10 via-background to-secondary/10 border-primary/20 p-16 md:p-24 text-center rounded-[4rem] relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-5xl md:text-7xl font-bold mb-8 tracking-tighter">READY TO START <br />YOUR JOURNEY?</h2>
            <p className="text-xl text-muted mb-12 max-w-2xl mx-auto font-light">
              Enroll in your first course today and get a 20% discount on all physical training sessions.
            </p>
            <Link to="/register" className="btn-primary text-xl px-16 py-6 rounded-3xl">
              Create Your Account
            </Link>
          </div>
          
          {/* Decorative blurs */}
          <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 blur-[120px] rounded-full -ml-48 -mt-48" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/10 blur-[120px] rounded-full -mr-48 -mb-48" />
        </div>
      </section>
    </div>
  );
}

import { Trophy } from 'lucide-react';

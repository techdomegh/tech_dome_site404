export interface User {
  uid: string;
  fullName: string;
  email: string;
  role: 'student' | 'admin';
  avatarUrl?: string;
  referralCode: string;
  referredBy?: string;
  totalPoints: number;
  createdAt: any;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: string;
  mode: 'physical' | 'virtual' | 'hybrid';
  instructor: string;
  thumbnailUrl: string;
  isPublished: boolean;
  createdAt: any;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  videoUrl?: string;
  videoTitle?: string;
  contentText?: string;
  downloadableFileUrl?: string;
  projectUrl?: string;
  orderIndex: number;
  isDownloadable: boolean;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  progressPercentage: number;
  completed: boolean;
  enrolledAt: any;
}

export interface Payment {
  id: string;
  userId: string;
  courseId: string;
  amount: number;
  provider: 'paystack';
  status: 'pending' | 'completed' | 'failed';
  transactionReference: string;
  paidAt?: any;
  createdAt: any;
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  certificateCode: string;
  issuedAt: any;
  pdfUrl: string;
}

export interface AIChat {
  id: string;
  userId: string;
  message: string;
  response: string;
  createdAt: any;
}

export interface CompletedLesson {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completedAt: any;
}

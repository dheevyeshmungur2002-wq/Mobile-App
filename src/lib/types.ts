export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  department: string | null;
  studentId: string | null;
  phone: string | null;
  notifyEmail: boolean;
};

export type ComplaintRow = {
  id: number;
  userId: number;
  title: string;
  description: string;
  category: string;
  location: string;
  priority: string;
  status: string;
  imageUrl: string | null;
  assignedTo: string | null;
  rating: number | null;
  ratingNote: string | null;
  createdAt: string;
  updatedAt: string;
  studentName: string | null;
  studentDept: string | null;
};

export type TimelineRow = {
  id: number;
  complaintId: number;
  status: string;
  note: string | null;
  authorName: string;
  createdAt: string;
};

export type NotificationRow = {
  id: number;
  complaintId: number;
  title: string;
  body: string | null;
  status: string;
  createdAt: string;
};

export type Stats = {
  total: number;
  pending: number;
  in_progress: number;
  resolved: number;
  rejected: number;
  overdue: number;
  avgRating: number;
};

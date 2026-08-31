import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("student"),
  department: text("department"),
  studentId: text("student_id"),
  phone: text("phone"),
  resetCode: text("reset_code"),
  resetExpiresAt: timestamp("reset_expires_at"),
  notifyEmail: boolean("notify_email").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const complaints = pgTable("complaints", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("pending"),
  imageUrl: text("image_url"),
  assignedTo: text("assigned_to"),
  rating: integer("rating"),
  ratingNote: text("rating_note"),
  ratedAt: timestamp("rated_at"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const complaintUpdates = pgTable("complaint_updates", {
  id: serial("id").primaryKey(),
  complaintId: integer("complaint_id").notNull(),
  status: text("status").notNull(),
  note: text("note"),
  authorName: text("author_name").notNull(),
  read: boolean("read").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Complaint = typeof complaints.$inferSelect;
export type ComplaintUpdate = typeof complaintUpdates.$inferSelect;

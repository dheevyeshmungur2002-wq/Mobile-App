import { db } from "@/db";
import { users, complaints, complaintUpdates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";

const DEMO_STUDENT_PASSWORD = "Student@123";
const DEMO_ADMIN_PASSWORD = "Admin@123";

export async function ensureReady() {
  const studentHash = await hashPassword(DEMO_STUDENT_PASSWORD);
  const adminHash = await hashPassword(DEMO_ADMIN_PASSWORD);

  const demos = [
    {
      name: "Ayesha Khan",
      email: "student@campus.edu",
      role: "student",
      department: "Computer Science",
      studentId: "CS-24018",
      phone: "+92 300 1112233",
      passwordHash: studentHash,
    },
    {
      name: "Bilal Ahmed",
      email: "bilal@campus.edu",
      role: "student",
      department: "Electrical Engineering",
      studentId: "EE-23104",
      phone: "+92 321 4455667",
      passwordHash: studentHash,
    },
    {
      name: "Sara Malik",
      email: "sara@campus.edu",
      role: "student",
      department: "Business Administration",
      studentId: "BA-25009",
      phone: "+92 333 7788990",
      passwordHash: studentHash,
    },
    {
      name: "Facility Admin",
      email: "admin@campus.edu",
      role: "admin",
      department: "Facilities Management",
      studentId: null as string | null,
      phone: "+92 42 1110000",
      passwordHash: adminHash,
    },
  ];

  const existing = await db.select().from(users);
  const byEmail = new Map(existing.map((u) => [u.email, u]));

  for (const demo of demos) {
    const found = byEmail.get(demo.email);
    if (!found) {
      const created = await db.insert(users).values(demo).returning();
      byEmail.set(demo.email, created[0]);
    } else if (!found.passwordHash) {
      await db
        .update(users)
        .set({
          passwordHash: demo.passwordHash,
          studentId: found.studentId ?? demo.studentId,
          phone: found.phone ?? demo.phone,
          department: found.department ?? demo.department,
        })
        .where(eq(users.id, found.id));
    }
  }

  const countRows = await db.select({ id: complaints.id }).from(complaints).limit(1);
  if (countRows.length > 0) return;

  const refreshed = await db.select().from(users);
  const s1 = refreshed.find((u) => u.email === "student@campus.edu")?.id;
  const s2 = refreshed.find((u) => u.email === "bilal@campus.edu")?.id;
  const s3 = refreshed.find((u) => u.email === "sara@campus.edu")?.id;
  if (!s1 || !s2 || !s3) return;

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

  const created = await db
    .insert(complaints)
    .values([
      {
        userId: s1,
        title: "Water leakage in Hostel B washroom",
        description:
          "The washroom tap on the 2nd floor has been leaking for three days and is flooding the corridor tiles.",
        category: "plumbing",
        location: "Hostel B – Floor 2",
        priority: "high",
        status: "in_progress",
        assignedTo: "Plumbing Unit · T. Raza",
        createdAt: hoursAgo(28),
        updatedAt: hoursAgo(6),
      },
      {
        userId: s1,
        title: "Wi-Fi keeps disconnecting in Library",
        description:
          "Connection drops every 10 minutes near the reading hall, making it hard to attend online classes.",
        category: "internet",
        location: "Central Library",
        priority: "medium",
        status: "pending",
        createdAt: hoursAgo(52),
      },
      {
        userId: s2,
        title: "Projector not working in Lab 4",
        description: "The HDMI port is damaged so lectures cannot be projected for the afternoon lab sessions.",
        category: "classroom",
        location: "Engineering Block – Lab 4",
        priority: "urgent",
        status: "resolved",
        assignedTo: "IT Support · Unit 3",
        rating: 5,
        ratingNote: "Fixed within the hour, technician was very courteous.",
        createdAt: hoursAgo(76),
        updatedAt: hoursAgo(60),
        closedAt: hoursAgo(60),
        ratedAt: hoursAgo(58),
      },
      {
        userId: s2,
        title: "Broken street light near Gate 2",
        description: "The path is completely dark after 8pm and feels unsafe for students returning late.",
        category: "electrical",
        location: "Gate 2 walkway",
        priority: "high",
        status: "pending",
        createdAt: hoursAgo(15),
      },
      {
        userId: s3,
        title: "Cafeteria tables left uncleaned",
        description: "Lunch tables stay messy through the afternoon rush and there are no extra bins nearby.",
        category: "cleanliness",
        location: "Main Cafeteria",
        priority: "medium",
        status: "in_progress",
        assignedTo: "Housekeeping · Shift B",
        createdAt: hoursAgo(9),
        updatedAt: hoursAgo(2),
      },
      {
        userId: s3,
        title: "Geyser not heating in Hostel C",
        description: "No hot water since Monday morning in the ground floor bathrooms of Hostel C.",
        category: "hostel",
        location: "Hostel C – Ground Floor",
        priority: "low",
        status: "rejected",
        createdAt: hoursAgo(120),
        updatedAt: hoursAgo(96),
        closedAt: hoursAgo(96),
      },
    ])
    .returning();

  await db.insert(complaintUpdates).values([
    { complaintId: created[0].id, status: "pending", note: "Complaint submitted.", authorName: "Ayesha Khan" },
    {
      complaintId: created[0].id,
      status: "in_progress",
      note: "Plumbing team assigned. Visit scheduled today.",
      authorName: "Facility Admin",
    },
    { complaintId: created[1].id, status: "pending", note: "Complaint submitted.", authorName: "Ayesha Khan" },
    { complaintId: created[2].id, status: "pending", note: "Complaint submitted.", authorName: "Bilal Ahmed" },
    {
      complaintId: created[2].id,
      status: "in_progress",
      note: "IT team inspecting the projector.",
      authorName: "Facility Admin",
    },
    {
      complaintId: created[2].id,
      status: "resolved",
      note: "HDMI port replaced and tested successfully.",
      authorName: "Facility Admin",
    },
    { complaintId: created[3].id, status: "pending", note: "Complaint submitted.", authorName: "Bilal Ahmed" },
    { complaintId: created[4].id, status: "pending", note: "Complaint submitted.", authorName: "Sara Malik" },
    {
      complaintId: created[4].id,
      status: "in_progress",
      note: "Housekeeping shift briefed, extra bins ordered.",
      authorName: "Facility Admin",
    },
    {
      complaintId: created[5].id,
      status: "pending",
      note: "Complaint submitted.",
      authorName: "Sara Malik",
    },
    {
      complaintId: created[5].id,
      status: "rejected",
      note: "Geyser is under AMC; vendor visit already booked for Friday.",
      authorName: "Facility Admin",
    },
  ]);
}

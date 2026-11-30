import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const adminPassword = await bcrypt.hash("admin123", 12);
  const studentPassword = await bcrypt.hash("student123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@exam.com" },
    update: {},
    create: {
      email: "admin@exam.com",
      password: adminPassword,
      name: "Admin Proctor",
      role: "ADMIN",
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@exam.com" },
    update: {},
    create: {
      email: "student@exam.com",
      password: studentPassword,
      name: "Alex Doe",
      role: "STUDENT",
    },
  });

  const questions = [
    {
      id: "q1",
      text: "What does HTTP stand for in web communication?",
      options: [
        "HyperText Transfer Protocol",
        "High Technology Transmission Path",
        "HyperText Tracking Program",
        "Host Terminal Transmission Protocol",
      ],
      correctAnswer: 0,
      points: 20,
    },
    {
      id: "q2",
      text: "Which data structure operates on a Last-In, First-Out (LIFO) principle?",
      options: ["Queue", "Stack", "Binary Tree", "Linked List"],
      correctAnswer: 1,
      points: 20,
    },
    {
      id: "q3",
      text: "What is the primary role of an Operating System Kernel?",
      options: [
        "Manage hardware resources and system execution",
        "Render user interface graphics",
        "Format hard drives",
        "Compile source code to binary",
      ],
      correctAnswer: 0,
      points: 20,
    },
    {
      id: "q4",
      text: "In cryptography, what does AES stand for?",
      options: [
        "Advanced Encryption Standard",
        "Asymmetric Encryption System",
        "Automated Electronic Security",
        "Applied Encryption Schema",
      ],
      correctAnswer: 0,
      points: 20,
    },
    {
      id: "q5",
      text: "Which protocol is typically used to securely transfer files over SSH?",
      options: ["FTP", "SMTP", "SFTP", "SNMP"],
      correctAnswer: 2,
      points: 20,
    },
  ];

  const existingExam = await prisma.exam.findFirst({
    where: { title: "Computer Science & Cybersecurity Fundamentals" },
  });

  if (!existingExam) {
    await prisma.exam.create({
      data: {
        title: "Computer Science & Cybersecurity Fundamentals",
        description: "Comprehensive assessment covering web protocols, data structures, and security fundamentals.",
        duration: 15,
        questions: JSON.stringify(questions),
        isActive: true,
        createdById: admin.id,
      },
    });
  }

  console.log("Seeding finished successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

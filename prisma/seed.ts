import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function ref(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${out}`;
}

async function main() {
  const password = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.create({
    data: {
      fullName: "Chileshe Mwape",
      phone: "+260971000001",
      email: "admin@ntangiversity.com",
      passwordHash: password,
      role: "admin",
      status: "active",
      referralCode: ref("REF"),
      cityRegion: "Lusaka",
    },
  });

  const mwansa = await prisma.user.create({
    data: {
      fullName: "Mwansa Banda",
      phone: "+260971000002",
      email: "mwansa@ntangiversity.com",
      passwordHash: password,
      role: "instructor",
      status: "active",
      referralCode: ref("REF"),
      cityRegion: "Lusaka",
    },
  });

  const natasha = await prisma.user.create({
    data: {
      fullName: "Natasha Phiri",
      phone: "+260971000004",
      email: "natasha@ntangiversity.com",
      passwordHash: password,
      role: "instructor",
      status: "active",
      referralCode: ref("REF"),
      cityRegion: "Kitwe",
    },
  });

  const chanda = await prisma.user.create({
    data: {
      fullName: "Chanda Zulu",
      phone: "+260971000003",
      email: "chanda@example.com",
      passwordHash: password,
      role: "student",
      status: "active",
      interests: JSON.stringify(["ai_skills", "entrepreneurship"]),
      referralCode: ref("REF"),
      cityRegion: "Ndola",
    },
  });

  // ---- Course 1: AI for Small Business ----
  const course1 = await prisma.course.create({
    data: {
      instructorId: mwansa.id,
      title: "AI for Small Business: ChatGPT & Canva Mastery",
      slug: "ai-for-small-business",
      category: "ai_skills",
      level: "beginner",
      description:
        "Learn to use ChatGPT and Canva to write product descriptions, plan marketing posts, and design flyers for your small business — no prior AI experience needed.",
      shortPitch: "Write product descriptions with ChatGPT in under 2 minutes.",
      learningOutcomes: JSON.stringify([
        "Write product descriptions with ChatGPT in under 2 minutes",
        "Plan a week of social media posts using an AI prompt template",
        "Design a flyer in Canva using free templates",
        "Avoid the 3 most common AI prompt mistakes beginners make",
      ]),
      requirements: "A smartphone and a WhatsApp account. No prior AI experience needed.",
      thumbnailUrl: "/thumbnails/ai-small-business.svg",
      priceZmw: 149,
      priceUsd: 9,
      isFree: false,
      status: "published",
      dataSaverAvailable: true,
      totalDurationMinutes: 220,
      isFeatured: true,
    },
  });

  const c1m1 = await prisma.module.create({
    data: { courseId: course1.id, title: "Getting started with ChatGPT", orderIndex: 0 },
  });
  const c1m2 = await prisma.module.create({
    data: { courseId: course1.id, title: "Prompting for Marketing", orderIndex: 1 },
  });
  const c1m3 = await prisma.module.create({
    data: { courseId: course1.id, title: "Designing with Canva", orderIndex: 2 },
  });

  const c1m1l1 = await prisma.lesson.create({
    data: {
      moduleId: c1m1.id,
      title: "What is ChatGPT, really?",
      lessonType: "video",
      contentUrl: "/videos/placeholder.mp4",
      lowBandwidthAudioUrl: "/audio/placeholder.mp3",
      videoDurationSeconds: 420,
      isPreviewable: true,
      orderIndex: 0,
    },
  });
  await prisma.lesson.create({
    data: {
      moduleId: c1m1.id,
      title: "Creating your first account",
      lessonType: "text",
      contentBody:
        "## Creating your account\n\n1. Go to chat.openai.com on your phone browser.\n2. Sign up with your phone number.\n3. Verify the code sent to you.\n\nYou now have a free ChatGPT account — no card required for the free tier.",
      isPreviewable: true,
      orderIndex: 1,
    },
  });
  const c1m1quiz = await prisma.lesson.create({
    data: {
      moduleId: c1m1.id,
      title: "Quick check: ChatGPT basics",
      lessonType: "quiz",
      orderIndex: 2,
    },
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        lessonId: c1m1quiz.id,
        questionText: "What do you need to sign up for ChatGPT's free tier?",
        questionType: "multiple_choice",
        options: JSON.stringify(["A credit card", "A phone number", "A business license", "Nothing at all"]),
        correctAnswer: "A phone number",
        orderIndex: 0,
      },
      {
        lessonId: c1m1quiz.id,
        questionText: "ChatGPT can help write product descriptions.",
        questionType: "true_false",
        options: JSON.stringify(["True", "False"]),
        correctAnswer: "True",
        orderIndex: 1,
      },
    ],
  });

  await prisma.lesson.create({
    data: {
      moduleId: c1m2.id,
      title: "The 3-part prompt formula",
      lessonType: "video",
      contentUrl: "/videos/placeholder.mp4",
      lowBandwidthAudioUrl: "/audio/placeholder.mp3",
      videoDurationSeconds: 540,
      orderIndex: 0,
    },
  });
  await prisma.lesson.create({
    data: {
      moduleId: c1m2.id,
      title: "Write a week of social posts in 10 minutes",
      lessonType: "assignment",
      contentBody: "Use the 3-part prompt formula to draft 5 social posts for your business. Paste them below.",
      orderIndex: 1,
    },
  });

  await prisma.lesson.create({
    data: {
      moduleId: c1m3.id,
      title: "Canva basics on your phone",
      lessonType: "video",
      contentUrl: "/videos/placeholder.mp4",
      videoDurationSeconds: 360,
      orderIndex: 0,
    },
  });
  const c1final = await prisma.lesson.create({
    data: {
      moduleId: c1m3.id,
      title: "Final assessment",
      lessonType: "quiz",
      orderIndex: 1,
    },
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        lessonId: c1final.id,
        questionText: "Canva's free plan includes templates you can use for a business flyer.",
        questionType: "true_false",
        options: JSON.stringify(["True", "False"]),
        correctAnswer: "True",
        orderIndex: 0,
      },
    ],
  });

  await prisma.courseReview.create({
    data: {
      courseId: course1.id,
      studentId: chanda.id,
      rating: 5,
      comment: "I started taking design orders on WhatsApp after this course. Clear and to the point.",
    },
  });

  // ---- Course 2: Freelance Graphic Design Starter Kit ----
  const course2 = await prisma.course.create({
    data: {
      instructorId: natasha.id,
      title: "Freelance Graphic Design Starter Kit",
      slug: "freelance-graphic-design-starter-kit",
      category: "digital_skills",
      level: "beginner",
      description: "Turn a phone and free design tools into your first paid freelance gigs.",
      shortPitch: "Land your first paid design gig within 30 days.",
      learningOutcomes: JSON.stringify([
        "Build a 5-piece portfolio using free tools",
        "Price your first freelance design gig",
        "Find your first 3 clients on WhatsApp and Facebook groups",
      ]),
      requirements: "A smartphone. Canva app installed (free).",
      thumbnailUrl: "/thumbnails/freelance-design.svg",
      priceZmw: 99,
      priceUsd: 6,
      status: "published",
      dataSaverAvailable: true,
      totalDurationMinutes: 150,
    },
  });
  const c2m1 = await prisma.module.create({
    data: { courseId: course2.id, title: "Building your portfolio", orderIndex: 0 },
  });
  await prisma.lesson.create({
    data: {
      moduleId: c2m1.id,
      title: "5 portfolio pieces that win clients",
      lessonType: "text",
      contentBody: "## The 5 pieces every starter portfolio needs\n\n1. A logo concept\n2. A social media post\n3. A flyer\n4. A business card\n5. A simple brand color palette",
      isPreviewable: true,
      orderIndex: 0,
    },
  });

  // ---- Course 3: Register Your Business in Zambia (free) ----
  const course3 = await prisma.course.create({
    data: {
      instructorId: mwansa.id,
      title: "Register Your Business in Zambia: PACRA & ZRA Basics",
      slug: "register-your-business-zambia",
      category: "entrepreneurship",
      level: "beginner",
      description: "A plain-language walkthrough of registering a business name with PACRA and getting a TPIN from ZRA.",
      shortPitch: "Get your business legally registered in one afternoon.",
      learningOutcomes: JSON.stringify([
        "Register a business name with PACRA online",
        "Apply for a TPIN with ZRA",
        "Understand which licenses your business actually needs",
      ]),
      requirements: "A National Registration Card (NRC).",
      thumbnailUrl: "/thumbnails/register-business.svg",
      priceZmw: 0,
      isFree: true,
      status: "published",
      totalDurationMinutes: 45,
    },
  });
  const c3m1 = await prisma.module.create({
    data: { courseId: course3.id, title: "PACRA registration", orderIndex: 0 },
  });
  await prisma.lesson.create({
    data: {
      moduleId: c3m1.id,
      title: "Step-by-step: registering on the PACRA portal",
      lessonType: "text",
      contentBody: "## Registering with PACRA\n\n1. Visit the PACRA online portal.\n2. Search your desired business name for availability.\n3. Submit your NRC details and pay the registration fee.\n4. Download your certificate once approved.",
      isPreviewable: true,
      orderIndex: 0,
    },
  });
  const c3final = await prisma.lesson.create({
    data: {
      moduleId: c3m1.id,
      title: "Final check",
      lessonType: "quiz",
      orderIndex: 1,
    },
  });
  await prisma.quizQuestion.create({
    data: {
      lessonId: c3final.id,
      questionText: "Which document do you need to register a business name with PACRA?",
      questionType: "multiple_choice",
      options: JSON.stringify(["A National Registration Card (NRC)", "A passport only", "A bank statement", "Nothing"]),
      correctAnswer: "A National Registration Card (NRC)",
      orderIndex: 0,
    },
  });

  // ---- Course 4: pending review, to populate the admin queue ----
  await prisma.course.create({
    data: {
      instructorId: natasha.id,
      title: "Excel for Small Business Bookkeeping",
      slug: "excel-small-business-bookkeeping",
      category: "digital_skills",
      level: "beginner",
      description: "Track income, expenses, and stock using a simple Excel template built for small shops.",
      shortPitch: "Know your daily profit without hiring an accountant.",
      learningOutcomes: JSON.stringify(["Set up a daily sales tracker", "Calculate monthly profit and loss"]),
      requirements: "A phone or laptop with Excel or Google Sheets.",
      thumbnailUrl: "/thumbnails/excel-bookkeeping.svg",
      priceZmw: 79,
      status: "pending_review",
      totalDurationMinutes: 90,
    },
  });

  // ---- Coupon ----
  await prisma.coupon.create({
    data: {
      code: "LAUNCH20",
      discountType: "percentage",
      discountValue: 20,
      usageLimit: 500,
      active: true,
    },
  });

  // ---- Bundle ----
  const bundle = await prisma.bundle.create({
    data: {
      title: "Freelance Starter Track",
      slug: "freelance-starter-track",
      description: "AI for Small Business + Freelance Graphic Design Starter Kit, bundled at a discount.",
      priceZmw: 199,
    },
  });
  await prisma.bundleCourse.createMany({
    data: [
      { bundleId: bundle.id, courseId: course1.id },
      { bundleId: bundle.id, courseId: course2.id },
    ],
  });

  await prisma.subscriptionCourse.create({ data: { courseId: course3.id } });

  // ---- Chanda's in-progress enrollment in course 1 ----
  const enrollment1 = await prisma.enrollment.create({
    data: {
      studentId: chanda.id,
      courseId: course1.id,
      source: "purchase",
      status: "active",
    },
  });
  await prisma.payment.create({
    data: {
      userId: chanda.id,
      enrollmentId: enrollment1.id,
      amount: 149,
      currency: "ZMW",
      paymentMethod: "mtn_momo",
      providerReference: ref("MOMO"),
      status: "successful",
    },
  });
  await prisma.lessonProgress.create({
    data: {
      enrollmentId: enrollment1.id,
      lessonId: c1m1l1.id,
      status: "completed",
      lastPositionSeconds: 420,
      completedAt: new Date(),
    },
  });

  // ---- Chanda's completed enrollment in course 3, with certificate ----
  const enrollment3 = await prisma.enrollment.create({
    data: {
      studentId: chanda.id,
      courseId: course3.id,
      source: "free",
      status: "completed",
      completedAt: new Date(),
    },
  });
  const c3lessons = await prisma.lesson.findMany({ where: { moduleId: c3m1.id } });
  for (const lesson of c3lessons) {
    await prisma.lessonProgress.create({
      data: {
        enrollmentId: enrollment3.id,
        lessonId: lesson.id,
        status: "completed",
        completedAt: new Date(),
      },
    });
  }
  await prisma.quizResponse.create({
    data: {
      lessonId: c3final.id,
      studentId: chanda.id,
      enrollmentId: enrollment3.id,
      selectedAnswers: JSON.stringify({ q1: "A National Registration Card (NRC)" }),
      score: 100,
      passed: true,
    },
  });
  await prisma.certificate.create({
    data: {
      studentId: chanda.id,
      courseId: course3.id,
      enrollmentId: enrollment3.id,
      certificateNumber: `NTV-${new Date().getFullYear()}-${ref("").slice(1)}`,
      gradeOrScore: 100,
    },
  });

  console.log("Seed complete.");
  console.log("Admin login:      +260971000001 / password123");
  console.log("Instructor login: +260971000002 / password123 (Mwansa Banda)");
  console.log("Instructor login: +260971000004 / password123 (Natasha Phiri)");
  console.log("Student login:    +260971000003 / password123 (Chanda Zulu)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

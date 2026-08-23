"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser, getSessionUserId } from "@/lib/auth";

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function applyInstructorAction(formData: FormData) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/signup");

  const areaOfExpertise = String(formData.get("areaOfExpertise") ?? "");
  const bio = String(formData.get("bio") ?? "");
  const sampleLessonIdea = String(formData.get("sampleLessonIdea") ?? "");

  await prisma.instructorApplication.upsert({
    where: { userId: userId! },
    create: { userId: userId!, areaOfExpertise, bio, sampleLessonIdea },
    update: { areaOfExpertise, bio, sampleLessonIdea, status: "pending" },
  });

  redirect("/instructor/apply?submitted=1");
}

async function requireInstructor() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) redirect("/login");
  return user!;
}

export async function createCourseAction(formData: FormData) {
  const user = await requireInstructor();
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "ai_skills");
  const level = String(formData.get("level") ?? "beginner");
  const priceZmw = Number(formData.get("priceZmw") ?? 0);
  const isFree = priceZmw === 0;

  const course = await prisma.course.create({
    data: {
      instructorId: user.id,
      title,
      slug: slugify(title),
      category,
      level,
      description: "",
      priceZmw,
      isFree,
      status: "draft",
    },
  });
  redirect(`/instructor/courses/${course.id}`);
}

export async function requireOwnCourse(courseId: string) {
  const user = await requireInstructor();
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || (course.instructorId !== user.id && user.role !== "admin")) redirect("/instructor");
  return { user, course: course! };
}

export async function updateCourseAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  await requireOwnCourse(courseId);

  const priceZmw = Number(formData.get("priceZmw") ?? 0);
  await prisma.course.update({
    where: { id: courseId },
    data: {
      title: String(formData.get("title") ?? ""),
      category: String(formData.get("category") ?? "ai_skills"),
      level: String(formData.get("level") ?? "beginner"),
      description: String(formData.get("description") ?? ""),
      shortPitch: String(formData.get("shortPitch") ?? ""),
      requirements: String(formData.get("requirements") ?? ""),
      learningOutcomes: JSON.stringify(
        String(formData.get("learningOutcomes") ?? "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
      ),
      priceZmw,
      isFree: priceZmw === 0,
      dataSaverAvailable: formData.get("dataSaverAvailable") === "on",
      thumbnailUrl: String(formData.get("thumbnailUrl") ?? ""),
    },
  });
  revalidatePath(`/instructor/courses/${courseId}`);
  redirect(`/instructor/courses/${courseId}?saved=1`);
}

export async function submitCourseForReviewAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  await requireOwnCourse(courseId);
  await prisma.course.update({ where: { id: courseId }, data: { status: "pending_review" } });
  redirect(`/instructor/courses/${courseId}?submitted=1`);
}

export async function createModuleAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  await requireOwnCourse(courseId);
  const title = String(formData.get("title") ?? "");
  const count = await prisma.module.count({ where: { courseId } });
  await prisma.module.create({ data: { courseId, title, orderIndex: count } });
  redirect(`/instructor/courses/${courseId}?moduleAdded=1`);
}

export async function deleteModuleAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const moduleId = String(formData.get("moduleId") ?? "");
  await requireOwnCourse(courseId);
  await prisma.module.delete({ where: { id: moduleId } });
  redirect(`/instructor/courses/${courseId}`);
}

export async function updateModuleAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const moduleId = String(formData.get("moduleId") ?? "");
  await requireOwnCourse(courseId);
  const title = String(formData.get("title") ?? "").trim();
  if (title) await prisma.module.update({ where: { id: moduleId }, data: { title } });
  redirect(`/instructor/courses/${courseId}?moduleSaved=1`);
}

export async function createLessonAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const moduleId = String(formData.get("moduleId") ?? "");
  await requireOwnCourse(courseId);

  const lessonType = String(formData.get("lessonType") ?? "text");
  const title = String(formData.get("title") ?? "");
  const contentBody = String(formData.get("contentBody") ?? "") || null;
  const contentUrl = String(formData.get("contentUrl") ?? "") || null;
  const lowBandwidthAudioUrl = String(formData.get("lowBandwidthAudioUrl") ?? "") || null;
  const videoDurationSeconds = formData.get("videoDurationSeconds")
    ? Number(formData.get("videoDurationSeconds"))
    : null;
  const isPreviewable = formData.get("isPreviewable") === "on";

  const count = await prisma.lesson.count({ where: { moduleId } });
  const lesson = await prisma.lesson.create({
    data: {
      moduleId,
      title,
      lessonType,
      contentBody,
      contentUrl,
      lowBandwidthAudioUrl,
      videoDurationSeconds,
      isPreviewable,
      orderIndex: count,
    },
  });

  if (lessonType === "quiz") redirect(`/instructor/courses/${courseId}/lessons/${lesson.id}/quiz`);
  redirect(`/instructor/courses/${courseId}?lessonAdded=1`);
}

export async function deleteLessonAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  await requireOwnCourse(courseId);
  await prisma.lesson.delete({ where: { id: lessonId } });
  redirect(`/instructor/courses/${courseId}`);
}

export async function updateLessonAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  await requireOwnCourse(courseId);

  const lessonType = String(formData.get("lessonType") ?? "text");
  const title = String(formData.get("title") ?? "");
  const contentBody = String(formData.get("contentBody") ?? "") || null;
  const contentUrl = String(formData.get("contentUrl") ?? "") || null;
  const lowBandwidthAudioUrl = String(formData.get("lowBandwidthAudioUrl") ?? "") || null;
  const videoDurationSeconds = formData.get("videoDurationSeconds")
    ? Number(formData.get("videoDurationSeconds"))
    : null;
  const isPreviewable = formData.get("isPreviewable") === "on";

  await prisma.lesson.update({
    where: { id: lessonId },
    data: { title, lessonType, contentBody, contentUrl, lowBandwidthAudioUrl, videoDurationSeconds, isPreviewable },
  });
  redirect(`/instructor/courses/${courseId}?lessonSaved=1`);
}

export async function addQuizQuestionAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  await requireOwnCourse(courseId);

  const questionText = String(formData.get("questionText") ?? "");
  const questionType = String(formData.get("questionType") ?? "multiple_choice");
  const correctAnswer = String(formData.get("correctAnswer") ?? "");
  const optionsRaw = String(formData.get("options") ?? "");
  const options =
    questionType === "true_false"
      ? ["True", "False"]
      : optionsRaw
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);

  const count = await prisma.quizQuestion.count({ where: { lessonId } });
  await prisma.quizQuestion.create({
    data: { lessonId, questionText, questionType, correctAnswer, options: JSON.stringify(options), orderIndex: count },
  });
  redirect(`/instructor/courses/${courseId}/lessons/${lessonId}/quiz?added=1`);
}

export async function reviewSubmissionAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const submissionId = String(formData.get("submissionId") ?? "");
  await requireOwnCourse(courseId);
  const feedback = String(formData.get("feedback") ?? "");
  await prisma.assignmentSubmission.update({
    where: { id: submissionId },
    data: { status: "reviewed", feedback },
  });
  redirect(`/instructor/courses/${courseId}/submissions?reviewed=1`);
}

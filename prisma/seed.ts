import {
  PrismaClient,
  CourseStatus,
  MaterialType,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

async function upsertUser(email: string | undefined, role: UserRole) {
  if (!email) return null;

  return prisma.user.upsert({
    where: { email },
    update: { role },
    create: {
      email,
      role,
      name: email.split("@")[0],
    },
  });
}

async function main() {
  await prisma.appConfig.upsert({
    where: { id: "default" },
    update: {
      platformName: process.env.SEED_PLATFORM_NAME || "Drive LMS",
      supportEmail: process.env.SEED_SUPPORT_EMAIL || null,
    },
    create: {
      id: "default",
      platformName: process.env.SEED_PLATFORM_NAME || "Drive LMS",
      supportEmail: process.env.SEED_SUPPORT_EMAIL || null,
    },
  });

  const admin = await upsertUser(process.env.SEED_ADMIN_EMAIL, UserRole.ADMIN);
  const instructor = await upsertUser(
    process.env.SEED_INSTRUCTOR_EMAIL,
    UserRole.INSTRUCTOR,
  );
  const student = await upsertUser(
    process.env.SEED_STUDENT_EMAIL,
    UserRole.STUDENT,
  );

  const owner = instructor ?? admin;
  if (!owner) {
    console.log(
      "Skipping course seed because SEED_ADMIN_EMAIL or SEED_INSTRUCTOR_EMAIL is not set.",
    );
    return;
  }

  const slug = process.env.SEED_COURSE_SLUG || "intro-to-startups";
  const driveFileId = process.env.SEED_DEMO_DRIVE_FILE_ID;
  const mimeType = process.env.SEED_DEMO_MIME_TYPE || "application/pdf";

  const course = await prisma.course.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      title: "Intro to Startup Execution",
      shortDescription: "A demo course seeded for the Drive-backed LMS MVP.",
      description:
        "This course shows how Google-authenticated students can access protected learning materials stored in Google Drive exclusively through the LMS.",
      status: CourseStatus.PUBLISHED,
      publishedAt: new Date(),
      createdById: owner.id,
      modules: {
        create: [
          {
            title: "Week 1 · Foundations",
            description: "How to move from idea to operational execution.",
            position: 1,
            lessons: {
              create: [
                {
                  title: "Welcome and product framing",
                  description:
                    "Overview of the LMS architecture and learning flow.",
                  isPreview: true,
                  position: 1,
                  materials: driveFileId
                    ? {
                        create: [
                          {
                            title: "Founders handbook",
                            description: "Demo Drive-backed course material.",
                            materialType: mimeType.startsWith("video/")
                              ? MaterialType.VIDEO
                              : mimeType === "application/pdf"
                                ? MaterialType.PDF
                                : MaterialType.DOCUMENT,
                            driveFileId,
                            mimeType,
                            position: 1,
                          },
                        ],
                      }
                    : undefined,
                },
              ],
            },
          },
        ],
      },
    },
  });

  if (student) {
    await prisma.enrollment.upsert({
      where: {
        courseId_userId: {
          courseId: course.id,
          userId: student.id,
        },
      },
      update: {},
      create: {
        courseId: course.id,
        userId: student.id,
      },
    });
  }

  console.log(`Seed complete for course ${course.slug}`);
  if (admin) {
    console.log(`Seeded admin user: ${admin.email}`);
  }
}

main()
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

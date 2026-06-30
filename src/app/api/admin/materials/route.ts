import { MaterialType, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const createMaterialSchema = z.object({
  lessonId: z.string().min(1),
  title: z.string().min(2).max(140),
  description: z.string().max(3000).optional().or(z.literal("")),
  materialType: z.nativeEnum(MaterialType),
  driveFileId: z.string().min(3),
  mimeType: z.string().min(3),
  sizeBytes: z.union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)]).optional(),
  position: z.number().int().nonnegative().optional(),
});

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = createMaterialSchema.parse(await request.json());
  const lesson = await db.lesson.findUnique({
    where: { id: payload.lessonId },
    include: {
      module: {
        include: {
          course: true,
        },
      },
    },
  });
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  if (
    !canManageCourse({
      role: auth.session.user.role,
      courseCreatedById: lesson.module.course.createdById,
      currentUserId: auth.session.user.id,
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const currentMax = await db.material.aggregate({
    where: { lessonId: payload.lessonId },
    _max: { position: true },
  });

  try {
    const material = await db.material.create({
      data: {
        lessonId: payload.lessonId,
        title: payload.title,
        description: payload.description || null,
        materialType: payload.materialType,
        driveFileId: payload.driveFileId,
        mimeType: payload.mimeType,
        sizeBytes:
          payload.sizeBytes === undefined ? null : BigInt(payload.sizeBytes),
        position: payload.position ?? (currentMax._max.position ?? 0) + 1,
      },
    });

    return NextResponse.json(toJSONSafe(material), { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This Google Drive file is already linked to another material." },
        { status: 409 },
      );
    }

    throw error;
  }
}

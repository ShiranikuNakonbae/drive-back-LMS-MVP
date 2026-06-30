import { MaterialType, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const updateMaterialSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  description: z.string().max(3000).nullable().optional(),
  materialType: z.nativeEnum(MaterialType).optional(),
  driveFileId: z.string().min(3).optional(),
  mimeType: z.string().min(3).optional(),
  sizeBytes: z.union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)]).nullable().optional(),
  position: z.number().int().nonnegative().optional(),
});

async function getManagedMaterial(materialId: string, userId: string, role: Parameters<typeof canManageCourse>[0]["role"]) {
  const material = await db.material.findUnique({
    where: { id: materialId },
    include: {
      lesson: {
        include: {
          module: {
            include: {
              course: true,
            },
          },
        },
      },
    },
  });

  if (!material) {
    return null;
  }

  if (
    !canManageCourse({
      role,
      courseCreatedById: material.lesson.module.course.createdById,
      currentUserId: userId,
    })
  ) {
    return false as const;
  }

  return material;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ materialId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { materialId } = await params;
  const material = await getManagedMaterial(
    materialId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (material === null) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }
  if (material === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = updateMaterialSchema.parse(await request.json());

  try {
    const updated = await db.material.update({
      where: { id: materialId },
      data: {
        title: payload.title,
        description: payload.description,
        materialType: payload.materialType,
        driveFileId: payload.driveFileId,
        mimeType: payload.mimeType,
        sizeBytes:
          payload.sizeBytes === undefined
            ? undefined
            : payload.sizeBytes === null
              ? null
              : BigInt(payload.sizeBytes),
        position: payload.position,
      },
    });

    return NextResponse.json(toJSONSafe(updated));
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

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ materialId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { materialId } = await params;
  const material = await getManagedMaterial(
    materialId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (material === null) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }
  if (material === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.material.delete({ where: { id: materialId } });
  return NextResponse.json({ success: true });
}

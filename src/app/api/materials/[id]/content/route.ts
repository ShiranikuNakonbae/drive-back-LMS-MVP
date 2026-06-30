import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getDriveFileStream, toWebStream } from "@/lib/google-drive";
import { sanitizeFileName } from "@/lib/utils";
import { getMaterialByIdForUser } from "@/server/queries/materials";
import { verifyMaterialAccessToken } from "@/server/services/material-access";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json(
      { error: "Missing access token" },
      { status: 401 },
    );
  }

  let verifiedToken: Awaited<ReturnType<typeof verifyMaterialAccessToken>>;

  try {
    verifiedToken = await verifyMaterialAccessToken(token);
  } catch {
    return NextResponse.json(
      { error: "Invalid or expired access token" },
      { status: 401 },
    );
  }

  const { id } = await params;

  if (
    verifiedToken.userId !== session.user.id ||
    verifiedToken.materialId !== id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const material = await getMaterialByIdForUser(
    id,
    session.user.id,
    session.user.role,
  );

  if (!material || !material.authorized) {
    await db.materialAccessLog.create({
      data: {
        materialId: id,
        userId: session.user.id,
        granted: false,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    });

    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  const range = request.headers.get("range");
  const driveResponse = await getDriveFileStream(
    material.driveFileId,
    material.mimeType,
    range,
  );

  await db.materialAccessLog.create({
    data: {
      materialId: material.id,
      userId: session.user.id,
      granted: true,
      ipAddress: request.headers.get("x-forwarded-for"),
      userAgent: request.headers.get("user-agent"),
    },
  });

  const headers = new Headers();
  headers.set(
    "Content-Type",
    driveResponse.headers["content-type"] ||
      material.mimeType ||
      "application/octet-stream",
  );
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Content-Disposition",
    `inline; filename="${sanitizeFileName(material.title)}"`,
  );

  if (driveResponse.headers["content-length"]) {
    headers.set("Content-Length", driveResponse.headers["content-length"]);
  }

  if (driveResponse.headers["content-range"]) {
    headers.set("Content-Range", driveResponse.headers["content-range"]);
  }

  if (driveResponse.headers["accept-ranges"]) {
    headers.set("Accept-Ranges", driveResponse.headers["accept-ranges"]);
  }

  return new Response(toWebStream(driveResponse.stream), {
    status: driveResponse.status,
    headers,
  });
}

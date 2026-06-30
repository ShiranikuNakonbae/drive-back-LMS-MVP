import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { getMaterialByIdForUser } from "@/server/queries/materials";
import { createMaterialAccessToken } from "@/server/services/material-access";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const material = await getMaterialByIdForUser(
    id,
    session.user.id,
    session.user.role,
  );

  if (!material || !material.authorized) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  const { token, expiresAt } = await createMaterialAccessToken(
    session.user.id,
    material.id,
  );
  const origin = new URL(request.url).origin;

  return NextResponse.json({
    token,
    expiresAt,
    contentUrl: `${origin}/api/materials/${material.id}/content?token=${encodeURIComponent(token)}`,
  });
}

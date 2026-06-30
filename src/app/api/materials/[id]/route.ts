import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { toJSONSafe } from "@/lib/utils";
import { getMaterialByIdForUser } from "@/server/queries/materials";

export async function GET(
  _: Request,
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

  return NextResponse.json(toJSONSafe(material));
}

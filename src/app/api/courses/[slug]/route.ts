import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { toJSONSafe } from "@/lib/utils";
import { getCourseBySlugForUser } from "@/server/queries/courses";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await params;

  const course = await getCourseBySlugForUser(
    slug,
    session.user.id,
    session.user.role,
  );

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json(toJSONSafe(course));
}

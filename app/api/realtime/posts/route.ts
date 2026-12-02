import { rawSql } from "@neon/realtime/server";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

type PostRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  published_at: string | null;
};

/**
 * Mints a short-lived sealed query for the admin dashboard. A sealed query is
 * a bearer capability, so it is only issued to a signed-in user.
 */
export async function GET() {
  const { data: session } = await auth.getSession();

  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const sealed = await realtime.seal({
    query: rawSql<PostRow>(
      "SELECT id, slug, title, status, published_at::text AS published_at FROM posts ORDER BY created_at DESC LIMIT 20",
      [],
    ),
  });

  return NextResponse.json(sealed, {
    headers: { "Cache-Control": "no-store" },
  });
}

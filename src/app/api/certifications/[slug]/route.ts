import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCertificationBySlug } from "@/lib/queries";

const slugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const parsed = slugSchema.safeParse((await params).slug);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const db = await getDb();
  const certification = await getCertificationBySlug(db, parsed.data);
  if (!certification) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(certification);
}

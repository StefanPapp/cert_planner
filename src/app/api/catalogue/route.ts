import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCatalogue } from "@/lib/queries";

export async function GET() {
  const db = await getDb();
  return NextResponse.json(await getCatalogue(db));
}

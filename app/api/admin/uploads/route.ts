import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createId } from "@paralleldrive/cuid2";
import { requireAdmin } from "@/lib/auth/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/**
 * Admin-only image upload. Stores under public/uploads/<tenant>/<cuid>.<ext>
 * and returns the public URL the admin form can paste into avatarUrl/photoUrl.
 *
 * Multi-tenant isolation: paths include the tenant id so two tenants on the
 * same host cannot guess each other's filenames.
 */
export async function POST(req: NextRequest) {
  const { tenant } = await requireAdmin();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Field 'file' is required" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${MAX_BYTES / 1024 / 1024} MB)` },
      { status: 413 },
    );
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: `Unsupported type "${file.type}". Allowed: ${Object.keys(ALLOWED_TYPES).join(", ")}` },
      { status: 415 },
    );
  }

  const filename = `${createId()}.${ext}`;
  const tenantDir = path.join(process.cwd(), "public", "uploads", tenant.id);
  const fullPath = path.join(tenantDir, filename);

  try {
    await mkdir(tenantDir, { recursive: true });
    const buf = Buffer.from(await file.arrayBuffer());
    await writeFile(fullPath, buf);
  } catch (err) {
    console.error("[uploads] write failed", err);
    return NextResponse.json({ error: "Failed to save file" }, { status: 500 });
  }

  const url = `/uploads/${tenant.id}/${filename}`;
  return NextResponse.json({ url, size: file.size, type: file.type });
}

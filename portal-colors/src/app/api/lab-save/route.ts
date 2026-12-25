import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Dev-only: saves images rendered by /lab/art.html into public/art. Never active in production. */
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const { name, data } = (await req.json()) as { name?: string; data?: string };
  if (!name || !/^[a-z0-9-]+\.webp$/.test(name) || !data?.startsWith("data:image/webp;base64,")) {
    return new Response("Bad request", { status: 400 });
  }
  const dir = path.join(process.cwd(), "public", "art");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(data.split(",")[1], "base64"));
  return Response.json({ ok: true });
}

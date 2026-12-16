import { NextResponse } from "next/server";

import { limitVisitor } from "@/lib/http/rateLimit";

export const runtime = "nodejs";

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 3;

const allowed = (u: URL) =>
  u.protocol === "https:" &&
  (u.hostname === "pixabay.com" || u.hostname.endsWith(".pixabay.com"));

/* Downloads one Pixabay image and returns it as a data URL. Every hop,
   including redirects, must be a Pixabay host, so this can't be used to
   fetch arbitrary addresses. */
export async function POST(request: Request) {
  const stopped = limitVisitor(request, "pixabay-import", 20);
  if (stopped) return stopped;

  const { url } = (await request.json().catch(() => ({}))) as { url?: string };

  let target: URL;
  try {
    target = new URL(String(url));
  } catch {
    return NextResponse.json({ error: "Bad image address." }, { status: 400 });
  }

  let res: Response | null = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!allowed(target)) {
      return NextResponse.json({ error: "Image not allowed." }, { status: 400 });
    }

    res = await fetch(target, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);

    if (!res) break;

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) break;
      try {
        target = new URL(location, target);
      } catch {
        return NextResponse.json({ error: "Bad redirect." }, { status: 502 });
      }
      continue;
    }
    break;
  }

  if (!res || !res.ok) {
    return NextResponse.json(
      { error: "Couldn’t download the image." },
      { status: 502 },
    );
  }

  const type = res.headers.get("content-type") || "";
  if (!type.startsWith("image/")) {
    return NextResponse.json({ error: "Not an image." }, { status: 400 });
  }

  // Refuse by the announced size first, so a huge file is never downloaded.
  const announced = Number(res.headers.get("content-length")) || 0;
  const body = announced > MAX_BYTES ? null : await res.arrayBuffer().catch(() => undefined);
  if (body === undefined) {
    return NextResponse.json(
      { error: "Couldn’t download the image." },
      { status: 502 },
    );
  }
  if (!body || body.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: "Image is too large." }, { status: 413 });
  }

  return NextResponse.json({
    dataUrl: `data:${type};base64,${Buffer.from(body).toString("base64")}`,
  });
}
// Approximate location of the visitor's connection, as worked out by Vercel (no outside service).
// Used only to note the town a member signed in from, for the admin "Signed-in devices" page.
// Mobile data often routes through Nairobi, so treat it as a rough guide.
export const config = { runtime: "edge" };

function decode(v: string | null): string | null {
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

export default function handler(request: Request): Response {
  const h = request.headers;
  return new Response(
    JSON.stringify({
      city: decode(h.get("x-vercel-ip-city")),
      country: h.get("x-vercel-ip-country"),
    }),
    { headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );
}

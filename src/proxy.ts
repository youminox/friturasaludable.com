import { NextResponse, type NextRequest } from "next/server";
import goneList from "../data/gone-410.json";
import wpIdMapRaw from "../data/wp-id-map.json";
import wpUploadMapRaw from "../data/wp-upload-map.json";

const GONE_SET = new Set<string>(goneList as string[]);
const ID_MAP = wpIdMapRaw as Record<string, { status: number; target: string | null }>;
const UPLOAD_MAP = wpUploadMapRaw as Record<string, string>;

const GONE_PREFIXES = [
  "/wp-admin",
  "/wp-login.php",
  "/xmlrpc.php",
  "/wp-json",
  "/wp-includes",
  "/comments/feed",
  "/author/",
  "/tag/",
  "/category/sin-categoria",
];

function goneResponse() {
  return new NextResponse("410 Gone", {
    status: 410,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. WordPress query-string legacy URLs (?p=, ?page_id=, ?attachment_id=, ?s=, ?feed=)
  if (pathname === "/") {
    const wpId =
      searchParams.get("p") ||
      searchParams.get("page_id") ||
      searchParams.get("attachment_id");
    if (wpId !== null) {
      const entry = ID_MAP[wpId];
      if (!entry || entry.status === 410 || !entry.target) {
        return goneResponse();
      }
      return NextResponse.redirect(new URL(entry.target, request.url), 301);
    }
    if (searchParams.has("feed") || searchParams.has("s")) {
      return goneResponse();
    }
  }

  // 2. Deep legacy WordPress category pagination (/category/*/page/N/) -> 410 Gone
  if (/^\/category\/[^/]+\/page\/\d+\/?$/i.test(pathname) || /^\/page\/\d+\/?$/i.test(pathname)) {
    return goneResponse();
  }

  // 3. Normalize trailing slash for lookup
  const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;

  // 4. Explicit 410 Gone pruned URLs from WordPress audit (382 Cartesian spam clones)
  if (GONE_SET.has(withSlash) || GONE_SET.has(pathname)) {
    return goneResponse();
  }

  // 5. Legacy WordPress technical junk & feeds -> 410 Gone
  if (
    pathname === "/feed" ||
    pathname === "/feed/" ||
    pathname.endsWith("/feed/") ||
    pathname.endsWith("/feed") ||
    GONE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))
  ) {
    return goneResponse();
  }

  // 6. Legacy /wp-content/uploads/* -> 301 to local WebP if surviving, else 410 Gone
  if (pathname.startsWith("/wp-content/uploads/")) {
    const mapped = UPLOAD_MAP[pathname] || UPLOAD_MAP[decodeURIComponent(pathname)];
    if (mapped) {
      return NextResponse.redirect(new URL(mapped, request.url), 301);
    }
    return goneResponse();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|img/|favicon\\.ico|ads\\.txt|robots\\.txt|sitemap-index\\.xml|sitemaps/).*)",
  ],
};

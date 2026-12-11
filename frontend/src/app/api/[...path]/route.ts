import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/server/backend-proxy";

// Never cached: every answer depends on the user's session
export const dynamic = "force-dynamic";

/**
 * Every /api/* path that isn't a route of this app (/api/auth/*) is forwarded
 * to the Symfony API, under the same path.
 */
async function handler(request: NextRequest, context: RouteContext<"/api/[...path]">) {
  const { path } = await context.params;

  return proxyToBackend(request, path);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;

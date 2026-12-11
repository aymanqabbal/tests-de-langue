import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/server/backend-proxy";

// Never cached: every answer depends on the user's session
export const dynamic = "force-dynamic";

async function handler(request: NextRequest, context: RouteContext<"/api/backend/[...path]">) {
  const { path } = await context.params;

  return proxyToBackend(request, path);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;

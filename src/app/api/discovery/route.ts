import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { discoveryRegistry } from "@/lib/discovery/registry";
import type { DiscoveryQuery } from "@/lib/discovery/types";

const discoveryQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  style: z.string().trim().max(50).optional(),
  platform: z
    .enum(["youtube", "instagram", "pinterest", "community", "all"])
    .optional(),
  contentType: z
    .enum(["tutorial", "pose_reference", "creator_showcase", "behind_the_scenes", "all"])
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParams = {
      q: searchParams.get("q") || undefined,
      category: searchParams.get("category") || undefined,
      style: searchParams.get("style") || undefined,
      platform: searchParams.get("platform") || undefined,
      contentType: searchParams.get("contentType") || undefined,
      limit: searchParams.get("limit") || undefined,
      page: searchParams.get("page") || undefined,
    };

    const parsed = discoveryQuerySchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const query: DiscoveryQuery = parsed.data;
    const result = await discoveryRegistry.search(query);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      {
        success: false,
        error: "Discovery search failed",
        message,
      },
      { status: 500 }
    );
  }
}

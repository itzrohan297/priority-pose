import { NextRequest, NextResponse } from "next/server";
import { creatorStore, creatorSubmissionSchema } from "@/lib/discovery/creatorSubmissions";
import { submissionRateLimiter } from "@/lib/discovery/cache";

export async function POST(req: NextRequest) {
  try {
    // 1. IP / Client identification for rate limiting
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
    const clientId = `submit_${ip}`;

    const rateCheck = submissionRateLimiter.isAllowed(clientId, 5, 600); // 5 submissions per 10 mins
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Rate limit exceeded. Please wait before submitting more content.",
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateCheck.retryAfterSeconds || 60),
          },
        }
      );
    }

    // 2. Parse and validate JSON body
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, error: "Request body must be valid JSON" },
        { status: 400 }
      );
    }

    const validation = creatorSubmissionSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0]?.message || "Validation failed",
          details: validation.error.format(),
        },
        { status: 400 }
      );
    }

    // 3. Submit to moderated store
    const result = creatorStore.submit(validation.data);
    if (!result.success || !result.submission) {
      return NextResponse.json(
        { success: false, error: result.error || "Submission failed" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Your submission has been received and queued for community moderation.",
        submissionId: result.submission.id,
        moderationStatus: result.submission.moderationStatus,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error processing submission",
        message,
      },
      { status: 500 }
    );
  }
}

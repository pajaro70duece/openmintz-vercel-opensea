import { NextRequest, NextResponse } from "next/server";
import { getLatestMints, type SupportedChain } from "@/lib/opensea";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const validChains = new Set(["all", "ethereum", "robinhood"]);

export async function GET(request: NextRequest) {
  const apiKey = process.env.OPENSEA_API_KEY;
  const requestedChain = request.nextUrl.searchParams.get("chain")?.toLowerCase() || "all";
  const chain = validChains.has(requestedChain) ? requestedChain : "all";

  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        source: "opensea",
        error: "OPENSEA_API_KEY is missing in Vercel Environment Variables.",
        mints: [],
        fetchedAt: Date.now(),
      },
      { status: 503 },
    );
  }

  try {
    const allMints = await getLatestMints(apiKey);
    const mints = chain === "all"
      ? allMints
      : allMints.filter((mint) => mint.chain === (chain as SupportedChain));

    return NextResponse.json(
      {
        configured: true,
        source: "opensea",
        mints,
        fetchedAt: Date.now(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=10, stale-while-revalidate=20",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "OpenSea request failed.";
    return NextResponse.json(
      {
        configured: true,
        source: "opensea",
        error: message,
        mints: [],
        fetchedAt: Date.now(),
      },
      { status: 502 },
    );
  }
}

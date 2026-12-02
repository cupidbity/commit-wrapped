import { NextResponse } from "next/server";
import { Octokit } from "@octokit/rest";
import { USER_QUERY, computeStats, yearRange } from "@/lib/github";
import { getPublicStats } from "@/lib/publicStats";

export const runtime = "edge";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const octokit = new Octokit({
  auth: GITHUB_TOKEN,
});

export default async function GET(request: Request): Promise<NextResponse> {
  try {
    if (!GITHUB_TOKEN) {
      return NextResponse.json(
        { error: "Missing GITHUB_TOKEN environment variable" },
        { status: 500 }
      );
    }
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");

    if (!username) {
      return NextResponse.json(
        { error: "Username parameter is required" },
        { status: 400 }
      );
    }

    const currentYear = new Date().getUTCFullYear();
    const year = parseInt(searchParams.get("year") || String(currentYear), 10);
    if (!Number.isInteger(year) || year < 2008 || year > currentYear) {
      return NextResponse.json(
        { error: `Year must be between 2008 and ${currentYear}` },
        { status: 400 }
      );
    }

    if (year === currentYear) {
      const saved = await getPublicStats(username);
      if (!saved) return NextResponse.json({ error: "User not found" }, { status: 404 });
      return NextResponse.json(saved);
    }

    const { from, to } = yearRange(year);

    const graphqlResponse = (await octokit.graphql(USER_QUERY, {
      username,
      from: from.toISOString(),
      to: to.toISOString(),
    })) as any;
    const userData = graphqlResponse.user;
    if (!userData) {
      return NextResponse.json({ error: `No GitHub user called ${username}` }, { status: 404 });
    }

    const stats = computeStats(userData, year, to);

    return NextResponse.json(stats);
  } catch (error: any) {
    console.error("Error fetching GitHub stats:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch GitHub statistics" },
      { status: 500 }
    );
  }
}

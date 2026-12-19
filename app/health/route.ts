import { NextResponse } from "next/server.js";

export async function GET() {
  return NextResponse.json(
    {
      roll_no: "2500320101234",
      problem: "CloudWise",
      commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    },
    { status: 200 },
  );
}

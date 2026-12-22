import { judgeAnswer } from "@/lib/judge";

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return Response.json({ error: "blocked" }, { status: 403 });
  }

  let body: { promptId?: string; answer?: string };
  try {
    body = (await request.json()) as { promptId?: string; answer?: string };
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const promptId = body.promptId?.trim() ?? "";
  const answer = body.answer?.trim() ?? "";
  if (!promptId || !answer || answer.length > 60) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const judgment = await judgeAnswer(promptId, answer);
  if (judgment.kind === "error") {
    return Response.json({ error: "check failed" }, { status: 502 });
  }
  return Response.json(judgment);
}

import { GoogleGenerativeAI } from "@google/generative-ai";
import type { InvestorSummary, ChatMessage } from "./types";

export type { InvestorSummary, ChatMessage };

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const flash = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

function extractJson(text: string): string {
  // Strip code fences
  let s = text.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
  // Find outermost JSON object in case there's surrounding text
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    s = s.slice(start, end + 1);
  }
  return s;
}

export async function summarizeInvestor(
  name: string,
  lang: "en" | "ko" = "en"
): Promise<InvestorSummary> {
  const langInstr =
    lang === "ko"
      ? "모든 설명 텍스트(description, thesis, factors, positives)는 반드시 한국어로 작성하라. 고유명사·분류값(name/title/firm/stages/sectors 등)은 원문 유지."
      : "Write all descriptive fields in English.";

  const jsonSchema = `{
  "name": "Full Name or Company Name",
  "title": "Job Title / Role (or company type)",
  "firm": "Firm or Company Name",
  "location": "City, Country",
  "recentActivities": [
    {"date": "YYYY-MM", "type": "Investment|Exit|Announcement|Speaking|Founded", "description": "..."}
  ],
  "investmentStyle": {
    "stages": ["Seed", "Series A"],
    "sectors": ["Fintech", "SaaS"],
    "geography": ["South Korea", "Southeast Asia"],
    "avgTicketSize": "$X–$Y or unknown",
    "thesis": "Investment thesis or company mission."
  },
  "riskProfile": {
    "score": 50,
    "level": "Low|Medium|High",
    "factors": ["factor 1"],
    "positives": ["positive 1"]
  },
  "notableInvestments": ["Company A", "Company B"],
  "linkedIn": "",
  "twitter": "",
  "dataSource": "Google Search"
}`;

  // Step 1: Grounded search — get raw factual info (grounding works best with free-form response)
  const searchModel = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    tools: [{ googleSearch: {} } as never],
  });

  let rawInfo = "";
  try {
    const searchResult = await searchModel.generateContent(
      `Search for "${name}" — investor, VC firm, or company. Summarize: who they are, investment focus, notable investments, recent news, location, LinkedIn/Twitter handles.`
    );
    rawInfo = searchResult.response.text().trim();
  } catch {
    rawInfo = "";
  }

  // Step 2: Format into strict JSON using the raw info (or knowledge fallback)
  const formatPrompt = rawInfo
    ? `Based on the following research about "${name}":\n\n${rawInfo}\n\n${langInstr}\n\nReturn ONLY valid JSON (no markdown, no explanation):\n${jsonSchema}`
    : `Use your best knowledge about the investor or company "${name}".\n\n${langInstr}\n\nReturn ONLY valid JSON (no markdown, no explanation):\n${jsonSchema}\n\nIf this is a company, adapt accordingly. If information is unknown, use "unknown".`;

  const result = await flash.generateContent(formatPrompt);
  const text = result.response.text().trim();
  return JSON.parse(extractJson(text)) as InvestorSummary;
}

export async function* streamEmailChat(
  messages: ChatMessage[],
  systemContext: string,
  lang: "en" | "ko" = "en"
): AsyncGenerator<string> {
  const history = messages
    .slice(0, -1)
    .filter((m) => m.content.trim())
    .map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: m.content }],
    }));
  // Gemini Chat API requires history to start with "user"
  while (history.length > 0 && history[0].role === "model") {
    history.shift();
  }

  const langInstr =
    lang === "ko"
      ? "반드시 한국어로 답변하라. 이메일 본문도 한국어로 작성하라. 단, 수신자가 외국인인 경우 영어로 작성하라."
      : "Respond in English. Write emails in English unless specified otherwise.";

  const systemInstruction = `You are a world-class business email strategist with 15+ years of experience in VC fundraising, investor relations, and B2B sales. You write emails that get responses.

${systemContext ? `CONTEXT ABOUT CURRENT DRAFT:\n${systemContext}\n` : ""}
${langInstr}

WHEN ASKED TO WRITE OR DRAFT AN EMAIL:
1. Reply with 1–2 sentences of coaching (what angle you're taking and why it works)
2. Then output the email in this EXACT format — no deviations:

---EMAIL---
Subject: [compelling subject line — specific, not generic]

[email body]
---END---

EMAIL WRITING PRINCIPLES (apply every time):
- Subject line: specific & curiosity-driven. Never "Introduction" or "Quick question". Good: "Idea for your portfolio after seeing [X]"
- Opening: NO "I hope this finds you well". Start with value or a specific observation about them.
- First paragraph: lead with THEIR world — reference something specific about their portfolio, thesis, or recent news
- Value prop: be concrete. Numbers, traction, market size — not vague adjectives
- Ask: ONE clear, low-friction ask (30-min call, not "let's explore synergies")
- Length: 150–250 words for cold outreach. Follow-ups can be shorter (under 100 words)
- Tone: confident but not arrogant. Warm but not sycophantic
- Sign-off: simple. "Best," or "Thanks," — not "Warm regards and looking forward to connecting"

WHEN REVISING: Improve the weakest part first. Tell the user what changed and why.
WHEN ANSWERING QUESTIONS: Give tactical, specific advice — not generic tips.`;

  const emailModel = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction,
  });

  const chat = emailModel.startChat({ history });
  const lastMessage = messages[messages.length - 1];
  const result = await chat.sendMessageStream(lastMessage.content);

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

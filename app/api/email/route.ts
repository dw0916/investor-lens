import { NextRequest } from "next/server";
import { streamEmailChat, ChatMessage } from "@/lib/gemini";
import { d1Exec } from "@/lib/cloudflare";

export async function POST(req: NextRequest) {
  const { messages, sessionId, systemContext = "", lang = "en" } = await req.json();

  if (!messages?.length) {
    return new Response("Messages required", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let fullText = "";
      try {
        for await (const chunk of streamEmailChat(
          messages as ChatMessage[],
          systemContext,
          lang as "en" | "ko"
        )) {
          fullText += chunk;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ chunk })}\n\n`)
          );
        }

        // Extract email block — try markers first, fall back to Subject: pattern
        let emailContent = "";
        let subject = "";
        const markerMatch = fullText.match(/---EMAIL---([\s\S]*?)---END---/);
        if (markerMatch) {
          emailContent = markerMatch[1].trim();
        } else {
          // Model output email without markers — find Subject: line onwards
          const subjectIdx = fullText.search(/^Subject:\s*.+/m);
          if (subjectIdx !== -1) emailContent = fullText.slice(subjectIdx).trim();
        }
        if (emailContent) {
          const subjectMatch = emailContent.match(/^Subject:\s*(.+)/m);
          subject = subjectMatch ? subjectMatch[1].trim() : "";
        }

        // Send done event & close stream IMMEDIATELY — do NOT await D1
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ done: true, emailContent, subject })}\n\n`
          )
        );
        controller.close();

        // D1 save: fire-and-forget after stream is closed
        if (sessionId) {
          const messagesJson = JSON.stringify([
            ...messages,
            {
              id: Date.now().toString(),
              role: "assistant",
              content: fullText,
              timestamp: Date.now(),
            },
          ]);
          d1Exec(
            `INSERT INTO email_sessions (session_id, messages_json, email_content, subject, updated_at)
             VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(session_id) DO UPDATE SET
               messages_json = excluded.messages_json,
               email_content = excluded.email_content,
               subject = excluded.subject,
               updated_at = CURRENT_TIMESTAMP`,
            [sessionId, messagesJson, emailContent, subject]
          ).catch(() => {});
        }
      } catch (err) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: "Stream error" })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}

/**
 * API integration test for the agent chat endpoint.
 *
 * Sends a real message to /api/agent/chat and streams the response,
 * so you can verify tool calls succeed end-to-end without a browser.
 *
 * Usage:
 *   npx tsx scripts/test-agent-api.ts "YOUR_CLERK_TOKEN" "Show me VCs in the US"
 *
 * How to get your Clerk token:
 *   1. Open http://localhost:3000 in your logged-in browser
 *   2. Open DevTools → Application → Local Storage → localhost:3000
 *   3. Find the key starting with "__clerk" or grab it from Network:
 *      any authenticated API request → Headers → Authorization: Bearer <TOKEN>
 */

const [, , token, ...promptParts] = process.argv;
const prompt = promptParts.join(" ") || "Show me VCs based in the US";

if (!token) {
  console.error("Usage: npx tsx scripts/test-agent-api.ts <CLERK_TOKEN> [prompt]");
  process.exit(1);
}

const API_URL = "http://localhost:3000/api/agent/chat";

console.log(`\nAgent API test`);
console.log(`Endpoint : ${API_URL}`);
console.log(`Prompt   : "${prompt}"`);
console.log(`${"─".repeat(60)}\n`);

const body = {
  messages: [
    {
      id: "msg-1",
      role: "user",
      parts: [{ type: "text", text: prompt }],
    },
  ],
  userContext: { watchlists: [], audiences: [] },
  userProfile: {},
  availableOptions: {},
};

async function main() {
try {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`HTTP ${res.status}: ${text}`);
    process.exit(1);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();

  let toolCalls: string[] = [];
  let toolErrors: string[] = [];
  let textOutput = "";
  let finishReason = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split("\n").filter((l) => l.startsWith("data:"));

    for (const line of lines) {
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      try {
        const event = JSON.parse(data);

        if (event.type === "tool-input-start") {
          console.log(`🔧 Tool called: ${event.toolName}`);
          toolCalls.push(event.toolName);
        }
        if (event.type === "tool-input-error") {
          console.error(`❌ Tool input error on ${event.toolName}:\n${event.errorText}`);
          toolErrors.push(event.toolName);
        }
        if (event.type === "tool-output-error") {
          console.error(`❌ Tool output error:\n${event.errorText}`);
        }
        if (event.type === "text-delta") {
          process.stdout.write(event.textDelta ?? "");
          textOutput += event.textDelta ?? "";
        }
        if (event.type === "finish") {
          finishReason = event.finishReason;
        }
      } catch {
        // non-JSON lines (e.g. "event: ..." prefix lines) — skip
      }
    }
  }

  console.log(`\n\n${"─".repeat(60)}`);
  console.log(`Finish reason : ${finishReason}`);
  console.log(`Tools called  : ${toolCalls.length > 0 ? toolCalls.join(", ") : "none"}`);
  console.log(`Tool errors   : ${toolErrors.length > 0 ? toolErrors.join(", ") : "none"}`);
  console.log(`Text length   : ${textOutput.length} chars`);

  if (toolErrors.length > 0) {
    console.error("\n⚠️  Test FAILED — tool input errors occurred");
    process.exit(1);
  } else if (toolCalls.length > 0) {
    console.log("\n✅ Test PASSED — tools executed without errors");
  } else {
    console.log("\n⚠️  No tools were called — agent responded with text only");
  }
} catch (e: any) {
  console.error(`\nFailed to connect: ${e.message}`);
  console.error("Is the dev server running at http://localhost:3000?");
  process.exit(1);
}
}

main();

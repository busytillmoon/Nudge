/**
 * Streaming utilities for AI Copilot
 * 
 * This file provides examples and utilities for integrating Vercel AI SDK
 * for real streaming responses from language models.
 */

// Example: Using Vercel AI SDK with OpenAI
// 
// import { useChat } from '@ai-sdk/react';
// import { openai } from '@ai-sdk/openai';
//
// export function useCopilotChat() {
//   const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
//     api: '/api/copilot/chat',
//     initialMessages: [
//       {
//         id: '1',
//         role: 'assistant',
//         content: 'Hello! I\'m your AI copilot. How can I help you analyze your competitors?'
//       }
//     ]
//   });
//
//   return {
//     messages,
//     input,
//     handleInputChange,
//     handleSubmit,
//     isLoading
//   };
// }

// Example API Route: app/api/copilot/chat/route.ts
//
// import { openai } from '@ai-sdk/openai';
// import { streamText } from 'ai';
//
// export async function POST(req: Request) {
//   const { messages } = await req.json();
//
//   const result = streamText({
//     model: openai('gpt-4-turbo'),
//     messages,
//     system: `You are a helpful AI assistant specialized in competitor analysis. 
//              You help users understand their competitive landscape, analyze trends, 
//              and make data-driven decisions.`,
//   });
//
//   return result.toDataStreamResponse();
// }

/**
 * Simulates streaming messages for testing/demo purposes
 * Remove this and use real AI SDK when ready
 */
export async function* simulateStreaming(messages: string[]) {
  for (const message of messages) {
    yield message;
    await new Promise(resolve => setTimeout(resolve, 800));
  }
}

/**
 * Message templates for different contexts
 */
export const messageTemplates = {
  newUser: [
    "Analyzing your profile...",
    "Searching for potential competitors...",
    "Evaluating audience overlap...",
    "Ranking suggestions...",
    "I've found some potential competitors for you. Select them above or ask me questions!"
  ],
  returningUser: [
    "Checking your watchlist...",
    "Loading competitor profiles...",
    "Analyzing follower metrics...",
    "Gathering engagement data...",
    "Your competitor data is ready! You can select or add competitors above, or ask me anything."
  ],
  analyzing: [
    "Let me analyze that for you...",
    "Crunching the numbers...",
    "Looking at the data patterns...",
    "Here's what I found:"
  ]
};

/**
 * Character-by-character streaming utility
 */
export function createCharacterStream(
  text: string,
  onChar: (char: string, fullText: string) => void,
  speed: number = 20
): () => void {
  let index = 0;
  let accumulated = "";
  
  const interval = setInterval(() => {
    if (index < text.length) {
      const char = text[index];
      accumulated += char;
      onChar(char, accumulated);
      index++;
    } else {
      clearInterval(interval);
    }
  }, speed);
  
  // Return cleanup function
  return () => clearInterval(interval);
}

/**
 * Type definitions for chat messages
 */
export interface ChatMessage {
  id?: string;
  role: "assistant" | "user" | "system";
  content: string;
  isStreaming?: boolean;
  timestamp?: Date;
}

/**
 * Context builder for AI prompts
 * Builds context from competitor data to make AI responses more relevant
 */
export function buildCompetitorContext(competitors: any[]): string {
  if (!competitors || competitors.length === 0) {
    return "No competitor data available yet.";
  }
  
  return `Current competitor data:
${competitors.map((c, i) => 
  `${i + 1}. ${c.name} (@${c.handle?.replace('@', '')}): ${c.followers} followers`
).join('\n')}`;
}

/**
 * Example of how to integrate with the CopilotChatInterface component:
 * 
 * 1. Replace the simulated streaming with useChat hook from Vercel AI SDK
 * 2. Update handleSendMessage to use the hook's handleSubmit
 * 3. Map the SDK's messages to the component's message format
 * 4. Handle isLoading state from the SDK
 * 
 * const { messages, input, handleInputChange, handleSubmit, isLoading } = useCopilotChat();
 * 
 * In handleSendMessage:
 * handleSubmit(e);
 * 
 * In the input:
 * <Input value={input} onChange={handleInputChange} ... />
 */

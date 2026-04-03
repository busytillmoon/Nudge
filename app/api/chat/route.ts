import { streamText, tool, UIMessage, convertToModelMessages } from 'ai';
import { z } from 'zod';

// Vercel AI Gateway uses the default gateway provider
// It will use AI_GATEWAY_API_KEY from environment variables
export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const modelEnv = process.env.AI_MODEL;
    if (!modelEnv) {
      return new Response(
        JSON.stringify({ error: 'AI_MODEL environment variable is not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // TypeScript type narrowing - modelEnv is guaranteed to be string here
    // For Vercel AI Gateway, model accepts a string
    const model = modelEnv as string;

    const result = streamText({
      // Using Vercel AI Gateway - model string format
      // You can use any model supported by AI Gateway
      // Default to a fast model, can be changed via env or user preference
      model: model as any,
      messages: await convertToModelMessages(messages),
      tools: {
        showCompetitorsTable: tool({
          description: 'Display a table of competitors with their metrics and information. Use this when the user wants to see competitor analysis results.',
          inputSchema: z.object({
            competitors: z.array(
              z.object({
                id: z.string(),
                handle: z.string(),
                name: z.string(),
                followers: z.number(),
                mindshare: z.number().optional(),
                followerGrowth: z.number().optional(),
                narratives: z.array(z.string()).optional(),
                profileImage: z.string().optional(),
                accountAge: z.string().optional(),
                quality: z.enum(['Poor', 'Normal', 'Good']).optional(),
              })
            ),
          }),
          execute: async ({ competitors }) => {
            // Return the data - the frontend will render it
            return {
              type: 'competitors-table',
              data: competitors,
            };
          },
        }),
        showStreamOfMentions: tool({
          description: 'Display a stream of mentions showing competitor activity and mentions over time.',
          inputSchema: z.object({
            items: z.array(
              z.object({
                id: z.string(),
                author: z.string(),
                content: z.string(),
                timestamp: z.string(),
                engagement: z.number().optional(),
                sentiment: z.enum(['positive', 'neutral', 'negative']).optional(),
              })
            ),
          }),
          execute: async ({ items }) => {
            return {
              type: 'stream-mentions',
              data: items,
            };
          },
        }),
        showCommonFollowers: tool({
          description: 'Display common followers between your account and competitor accounts.',
          inputSchema: z.object({
            followers: z.array(
              z.object({
                id: z.string(),
                handle: z.string(),
                name: z.string(),
                followers: z.number(),
                following: z.array(z.string()).optional(),
                profileImage: z.string().optional(),
              })
            ),
          }),
          execute: async ({ followers }) => {
            return {
              type: 'common-followers',
              data: followers,
            };
          },
        }),
        showPreTGEAccounts: tool({
          description: 'Display accounts that followed competitors before their Token Generation Event (TGE).',
          inputSchema: z.object({
            accounts: z.array(
              z.object({
                id: z.string(),
                handle: z.string(),
                name: z.string(),
                followedAt: z.string(),
                followers: z.number(),
                profileImage: z.string().optional(),
              })
            ),
          }),
          execute: async ({ accounts }) => {
            return {
              type: 'pre-tge-accounts',
              data: accounts,
            };
          },
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}


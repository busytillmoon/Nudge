import { generateText } from 'ai';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    const streamParam = searchParams.get('stream');
    const shouldStream = streamParam === 'true' || streamParam === '1';

    if (!prompt) {
      return Response.json(
        { error: 'Prompt parameter is required' },
        { status: 400 }
      );
    }

    const modelEnv = process.env.AI_MODEL;
    const apiKey = process.env.AI_GATEWAY_API_KEY;

    if (!modelEnv) {
      return Response.json(
        { error: 'AI_MODEL environment variable is not configured' },
        { status: 500 }
      );
    }

    // Handle streaming response
    if (shouldStream && apiKey) {
      return handleStreamingResponse(prompt, modelEnv, apiKey);
    }

    // Handle non-streaming response
    if (shouldStream && !apiKey) {
      // Fallback to non-streaming if API key not available
      console.warn('AI_GATEWAY_API_KEY not configured, falling back to non-streaming');
    }

    const result = await generateText({
      model: modelEnv,
      prompt: prompt,
    });

    // Extract text from the result
    // generateText returns { text: string, content: Array<{type: string, text: string}>, ... }
    let text = '';

    if (result.text) {
      // Direct text property (standard case)
      text = result.text;
    } else if (result.content && Array.isArray(result.content)) {
      // Extract text from content array, filtering for type "text"
      const textParts = result.content
        .filter((item: any) => item.type === 'text' && item.text)
        .map((item: any) => item.text);
      text = textParts.join('\n\n');
    }

    // Return the full result along with extracted text for easier access
    return Response.json({
      ...result,
      text: text || result.text || '',
      // Also include the raw result for debugging/advanced use cases
      raw: result
    });
  } catch (error) {
    console.error('Generate text API error:', error);
    return Response.json(
      {
        error: 'Failed to generate text',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

async function handleStreamingResponse(prompt: string, model: string, apiKey: string) {
  try {
    const response = await fetch('https://ai-gateway.vercel.sh/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
        input: [
          {
            type: 'message',
            role: 'user',
            content: prompt,
          },
        ],
        stream: true,
      }),
    });
    console.log("response", response)
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI Gateway error: ${response.status} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body reader available');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    // Create a readable stream for the client
    const clientStream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              // Send final content
              if (fullText.trim()) {
                controller.enqueue(
                  new TextEncoder().encode(
                    JSON.stringify({
                      text: fullText.trim(),
                      done: true
                    }) + '\n'
                  )
                );
              }
              controller.close();
              break;
            }

            // Decode the chunk
            const chunk = decoder.decode(value, { stream: true });
            buffer += chunk;

            // Parse Server-Sent Events format
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // Keep incomplete line in buffer

            for (const line of lines) {
              if (line.startsWith('data:')) {
                const data = line.substring(6).trim();
                if (data && data !== '[DONE]') {
                  try {
                    const event = JSON.parse(data);

                    // Handle different event types
                    if (event.type === 'response.output_text.delta') {
                      // Stream delta text
                      if (event.delta) {
                        fullText += event.delta;
                        controller.enqueue(
                          new TextEncoder().encode(
                            JSON.stringify({
                              text: fullText,
                              delta: event.delta,
                              done: false
                            }) + '\n'
                          )
                        );
                      }
                    } else if (event.type === 'response.output_text.done') {
                      // Final text chunk
                      if (event.text) {
                        fullText = event.text;
                        controller.enqueue(
                          new TextEncoder().encode(
                            JSON.stringify({
                              text: fullText,
                              done: true
                            }) + '\n'
                          )
                        );
                      }
                    } else if (event.content && Array.isArray(event.content)) {
                      // Handle content array format
                      const textParts = event.content
                        .filter((item: any) => item.type === 'text' && item.text)
                        .map((item: any) => item.text);
                      if (textParts.length > 0) {
                        fullText = textParts.join('\n\n');
                        controller.enqueue(
                          new TextEncoder().encode(
                            JSON.stringify({
                              text: fullText,
                              done: false
                            }) + '\n'
                          )
                        );
                      }
                    }
                  } catch (parseError) {
                    console.warn('Failed to parse SSE event:', data.substring(0, 100), parseError);
                  }
                }
              }
            }
          }
        } catch (streamError) {
          console.error('Stream error:', streamError);
          controller.error(streamError);
        }
      }
    });

    return new Response(clientStream, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Streaming error:', error);
    return Response.json(
      {
        error: 'Failed to stream response',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}


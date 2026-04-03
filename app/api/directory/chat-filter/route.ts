import { gateway } from "@ai-sdk/gateway";
import { generateObject } from "ai";
import { NextResponse } from "next/server";
import type {
  DirectoryAssistantRequest,
  DirectoryAssistantResponse,
} from "@/features/directory/assistant/shared";
import {
  buildCurrentSearchText,
  buildFallbackSearchObject,
  buildFieldCatalogText,
  buildOptionsCatalogText,
  describeGenerationError,
  directorySearchSchema,
  recoverSearchObjectFromMalformedOutput,
  runDirectoryPipeline,
} from "@/features/agent/directory-pipeline";

const DIRECTORY_AGENT_MODEL =
  process.env.DIRECTORY_AGENT_MODEL?.trim() ||
  process.env.AI_MODEL?.trim() ||
  "openai/gpt-oss-20b";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DirectoryAssistantRequest;
    const query = body.query?.trim();

    if (!query) {
      return NextResponse.json(
        {
          message: "Ask for the accounts you want to see.",
          search: null,
          debug: {
            source: "error",
            reason: "Missing query text.",
            model: DIRECTORY_AGENT_MODEL,
          },
        } satisfies DirectoryAssistantResponse,
        { status: 400 }
      );
    }

    const availableOptions = body.availableOptions ?? {};
    const prompt = [
      "You translate Dopamyn directory requests into a flat AND-based search query.",
      "Return only filters that exist in the supported field catalog.",
      "Always prefer the provided option values when they match the user's intent.",
      "Output schema is strict.",
      "Each filter must use keys: kind, fieldId, operator.",
      "Categorical filters must use values: string[] (never field/value).",
      "Numeric filters must use value (and valueMax only for between).",
      "Text filters must use value: string.",
      "If the latest message refines the current search, output the full final search after applying the refinement.",
      "Heuristics:",
      "- potential customers / buyers => favor entity_type organization unless the user clearly asks for people.",
      "- people / creators / KOLs / founders => entity_type person.",
      "- companies / projects / protocols / teams => entity_type organization.",
      "- VCs / investors => tags vc.",
      "- traders => tags traders.",
      "- service providers / agencies => tags project_member.",
      "- based in a country / city => location.",
      "- going to or attending an event => event or mega_event.",
      "- Use numeric operators for follower, quality, score, and smart follower thresholds.",
      "",
      `Current search context:\n${buildCurrentSearchText(body.currentSearch)}`,
      "",
      `Supported fields:\n${buildFieldCatalogText()}`,
      "",
      `Available categorical options:\n${buildOptionsCatalogText(availableOptions)}`,
      "",
      `User request: ${query}`,
    ].join("\n");

    let generatedObject = null;
    let generationError: unknown = null;
    let recoveredFromMalformedOutput = false;

    try {
      const { object } = await generateObject({
        model: gateway(DIRECTORY_AGENT_MODEL),
        schema: directorySearchSchema,
        temperature: 0.2,
        prompt,
      });
      generatedObject = object;
    } catch (error) {
      generationError = error;
      console.error("Directory assistant generation error:", error);
      const recoveredSearchObject = recoverSearchObjectFromMalformedOutput(error);
      if (recoveredSearchObject) {
        recoveredFromMalformedOutput = true;
        generatedObject = recoveredSearchObject;
      } else {
        generatedObject = buildFallbackSearchObject(query, availableOptions);
      }
    }

    const result = await runDirectoryPipeline({
      generatedObject,
      generationError,
      recoveredFromMalformedOutput,
      availableOptions,
      authHeader: request.headers.get("authorization"),
      modelName: DIRECTORY_AGENT_MODEL,
    });

    return NextResponse.json(result satisfies DirectoryAssistantResponse);
  } catch (error) {
    console.error("Directory assistant error:", error);
    return NextResponse.json(
      {
        message: "Failed to generate a directory search.",
        search: null,
        debug: {
          source: "error",
          reason:
            error instanceof Error
              ? error.message
              : describeGenerationError(error, DIRECTORY_AGENT_MODEL),
          model: DIRECTORY_AGENT_MODEL,
        },
      } satisfies DirectoryAssistantResponse,
      { status: 500 }
    );
  }
}

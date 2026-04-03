import {
  HARD_CODED_UI_ELEMENTS_PROMPTS,
  buildHardcodedUiElementsTranscript,
  isHardcodedUiElementsEnvironment,
  isHardcodedUiElementsPrompt,
} from "@/features/agent/hardcoded-ui-elements";

describe("hardcoded ai elements helpers", () => {
  it("[hardcoded-ui-elements-prompts-match-aliases] accepts every configured hardcoded prompt alias for the local AI-elements replay", () => {
    HARD_CODED_UI_ELEMENTS_PROMPTS.forEach((prompt) => {
      expect(isHardcodedUiElementsPrompt(prompt)).toEqual(true);
      expect(isHardcodedUiElementsPrompt(prompt.toUpperCase())).toEqual(true);
    });
  });

  it("[hardcoded-ui-elements-staging-host-allowed-in-production-builds] keeps the hardcoded replay enabled on the staging host even when the app runs a production build", () => {
    const mutableEnv = process.env as Record<string, string | undefined>;
    const previousNodeEnv = mutableEnv.NODE_ENV;
    const previousPublicEnv = mutableEnv.NEXT_PUBLIC_ENVIRONMENT;

    mutableEnv.NODE_ENV = "production";
    mutableEnv.NEXT_PUBLIC_ENVIRONMENT = "production";

    try {
      expect(isHardcodedUiElementsEnvironment("staging.dopamyn.fun")).toEqual(true);
    } finally {
      mutableEnv.NODE_ENV = previousNodeEnv;
      mutableEnv.NEXT_PUBLIC_ENVIRONMENT = previousPublicEnv;
    }
  });

  it("[hardcoded-ui-elements-normalizes-typed-prompt-variants] accepts punctuation-free prompt variants such as gonzo rocks", () => {
    expect(isHardcodedUiElementsPrompt("gonzo rocks")).toEqual(true);
    expect(isHardcodedUiElementsPrompt("gonzo rocks!!!")).toEqual(true);
  });

  it("[hardcoded-ui-elements-transcript-builds-staged-assistant-parts] builds a deterministic user-plus-assistant transcript with staged tool outputs and markdown text", () => {
    const transcript = buildHardcodedUiElementsTranscript(
      HARD_CODED_UI_ELEMENTS_PROMPTS[0]
    );

    expect(transcript.length).toEqual(2);
    expect(transcript[0]?.role).toEqual("user");
    expect(transcript[1]?.role).toEqual("assistant");
    expect(transcript[1]?.parts.map((part) => part.type)).toEqual([
      "step-start",
      "tool-searchDirectory",
      "step-start",
      "tool-updateUserProfile",
      "text",
    ]);
  });
});

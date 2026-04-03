import { buildAgentSystemPrompt } from "@/lib/agent/system-prompt";

describe("agent system prompt", () => {
  it("[agent-system-prompt-smart-follower-dm-routing] routes filtered-audience DM requests into the reviewable draft tool instead of plain content generation", () => {
    const prompt = buildAgentSystemPrompt(
      { watchlists: [], audiences: [] },
      {},
      {},
      {}
    );

    expect(prompt).toContain(
      "Prepare a reviewable DM batch for up to 500 accounts that match the user's targeting request."
    );
    expect(prompt).toContain(
      "Always ask the user how many DMs to prepare before calling this tool unless they already gave an explicit DM count. There is no default recipient count."
    );
    expect(prompt).toContain(
      "Cap any requested DM count above 500 at 500."
    );
    expect(prompt).toContain(
      "If the user chooses more than 100 DMs at a single time, warn them that sending that many DMs at once is not recommended."
    );
    expect(prompt).toContain(
      "Use this for follower outreach, smart-follower outreach, saved-list outreach, exact @handle outreach, and audience-targeted outreach like KOLs, VCs, traders, creators, or accounts filtered by tags, profession, and follower thresholds."
    );
    expect(prompt).toContain(
      "If the user wants new recipients instead of people they already messaged recently, pass excludeRecentlyMessagedWithinDays."
    );
    expect(prompt).toContain(
      "Generate one strong draft by default. Only generate multiple variations when the user explicitly asks for alternatives."
    );
    expect(prompt).toContain(
      "When the user wants to reply inside an existing synced DM conversation, analyze the thread first, then use generateContent to write the next reply."
    );
    expect(prompt).toContain(
      "Use recipientSource: smart_followers when the user wants to DM their smart followers. Use recipientSource: audience with audienceName or audienceShortId when the user wants to DM a saved list by name."
    );
    expect(prompt).toContain(
      "analyzeDmHistory: DM intelligence"
    );
    expect(prompt).toContain(
      "analyzeTweets: Tweet intelligence"
    );
    expect(prompt).toContain(
      "do not imply you can fetch private DMs publicly"
    );
    expect(prompt).toContain(
      "'Analyze their tweets' / 'analyze their latest tweets' / 'what does @handle talk about?' / 'how should I reply to them?' / 'give me DM context on this account' → analyzeTweets"
    );
    expect(prompt).toContain(
      "'What DMs are scheduled?' / 'who replied?' / 'summarize my DM responses' / 'show the thread with @handle' → analyzeDmHistory"
    );
    expect(prompt).toContain(
      "'send 50 VCs again but not the people I messaged yesterday' / 'same audience but fresh recipients' → prepareSmartFollowerDmDrafts with exclusion fields"
    );
    expect(prompt).toContain(
      "If the user gives the exact DM copy they want to send, pass it as messageTemplate. If they give rough notes, talking points, or CTA guidance, pass that as messageHints so the tool can generate the template from those hints."
    );
    expect(prompt).toContain(
      "prefer a first-name placeholder over an X handle"
    );
    expect(prompt).toContain(
      "For replying to an existing synced DM conversation, it is valid to analyze the thread first, generate one reply draft, and then pass that exact draft into this tool when the user explicitly wants a reviewable DM draft in the UI."
    );
    expect(prompt).toContain(
      "Never prepare a DM draft to the same X handle as the sending account."
    );
    expect(prompt).toContain(
      'Numeric filter    (followers, smart_followers, etc.):         { "kind": "numeric",     "fieldId": "followers",    "operator": "gte",          "value": 10000 }'
    );
    expect(prompt).toContain(
      "The user must review the draft and click Send or Reject in the UI."
    );
    expect(prompt).toContain(
      "NEVER infer a quality_score filter from vague phrases like 'high-intent', 'good', 'strong', 'best', or 'top'."
    );
    expect(prompt).toContain(
      "Do not translate vague intent words like 'high-intent' into a quality_score filter unless the user explicitly requested quality score."
    );
    expect(prompt).toContain(
      "Never ask the user which exact filter value or spelling the directory uses."
    );
    expect(prompt).toContain(
      "Map common-language wording, abbreviations, plural/singular forms, and punctuation variants to the closest listed option yourself whenever there is a clear match."
    );
    expect(prompt).toContain(
      "Do not ask the user which exact stored filter value, label, country name, abbreviation, or enum spelling the directory uses."
    );
    expect(prompt).toContain(
      "Do not ask clarification questions just to learn internal filter spellings."
    );
    expect(prompt).toContain(
      "'Analyze my conversation and tell me what I should reply with' -> analyzeDmHistory first, then generateContent if the user wants the reply written"
    );
    expect(prompt).toContain(
      "'Analyze this conversation, write the reply, and prepare the DM draft' -> analyzeDmHistory -> generateContent -> prepareSmartFollowerDmDrafts"
    );
    expect(prompt).toContain(
      "If they need context on the target account first, use analyzeTweets"
    );
    expect(prompt).toContain(
      "one strong reply by default. Only generate multiple angles when the user explicitly asks for alternatives."
    );
  });
});

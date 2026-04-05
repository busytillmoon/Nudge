import { POST } from "@/app/api/quests/[questId]/addons/action/route";

describe("quest add-ons action route", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("[quest-addons-action-route-null-parent-proxies-standalone-xdm] uses the existing dynamic add-on route to proxy a standalone x_dm create request when the parent quest id is null", async () => {
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { id: "addon-quest-1" } }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      })
    );

    const response = await POST(
      new Request("http://localhost/api/quests/null/addons/action", {
        method: "POST",
        headers: {
          Authorization: "Bearer token-123",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          creator_x_handle: "dopamynhq",
          action_config: {
            action_kind: "x_dm",
            config_json: {
              default_message: "Hello from onboarding",
            },
          },
        }),
      }) as any,
      {
        params: Promise.resolve({ questId: "null" }),
      }
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: { id: "addon-quest-1" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.dopamyn.fun/quests/addons/action");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: expect.objectContaining({
        Authorization: "Bearer token-123",
      }),
    });

    const proxiedBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(proxiedBody.parent_id).toBeNull();
    expect(proxiedBody.tasks).toEqual([
      expect.objectContaining({
        task_type: "x_dm",
        task_description: "Hello from onboarding",
      }),
    ]);
  });
});

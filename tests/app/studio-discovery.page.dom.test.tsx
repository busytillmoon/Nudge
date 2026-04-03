// @vitest-environment jsdom

import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreatorsClient } from "@/features/studio/components/CreatorsClient";
import { BrandsClient } from "@/features/studio/components/BrandsClient";

const mocks = vi.hoisted(() => ({
  useCreatorsInfiniteQuery: vi.fn(),
  useBrandsInfiniteQuery: vi.fn(),
  useDirectoryProfilesByHandles: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/features/studio/api", () => ({
  useCreatorsInfiniteQuery: mocks.useCreatorsInfiniteQuery,
  useBrandsInfiniteQuery: mocks.useBrandsInfiniteQuery,
}));

vi.mock("@/features/directory/api", () => ({
  useDirectoryProfilesByHandles: mocks.useDirectoryProfilesByHandles,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/components/account-table", async () => {
  const actual = await vi.importActual<typeof import("@/components/account-table")>(
    "@/components/account-table"
  );

  return {
    ...actual,
    AccountTable: ({
      data,
      columns,
      emptyMessage,
    }: {
      data: Array<Record<string, unknown>>;
      columns: Array<Record<string, unknown>>;
      emptyMessage?: string;
    }) => {
      if (data.length === 0) {
        return <div>{emptyMessage}</div>;
      }

      return (
        <div data-testid="mock-account-table">
          <div role="row">
            {columns.map((column) => {
              const header = column.header;
              const label =
                typeof header === "function"
                  ? header({} as never)
                  : (header ?? column.label ?? column.id);

              return (
                <div key={String(column.id)} role="columnheader">
                  {label as React.ReactNode}
                </div>
              );
            })}
          </div>
          {data.map((row) => (
            <div key={String(row.handle)} role="row">
              {columns.map((column) => {
                const accessorFn =
                  typeof column.accessorFn === "function"
                    ? (column.accessorFn as (row: Record<string, unknown>) => unknown)
                    : undefined;
                const value = accessorFn ? accessorFn(row) : undefined;
                const cell = column.cell;
                const content =
                  typeof cell === "function"
                    ? cell({
                        row: { original: row },
                        getValue: () => value,
                      } as never)
                    : value;

                return (
                  <div key={`${String(row.handle)}-${String(column.id)}`} role="cell">
                    {content as React.ReactNode}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      );
    },
  };
});

vi.mock("@/features/audiences/components", () => ({
  SaveToAudienceModal: ({ profile }: { profile: { author_handle: string } }) => (
    <button type="button" aria-label={`Save ${profile.author_handle}`}>
      Save
    </button>
  ),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    user: {
      tg_username: "dopamyn",
    },
  }),
}));

describe("Studio discovery pages", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.useDirectoryProfilesByHandles.mockReset().mockImplementation((handles: string[]) => {
      const normalizedHandles = handles.map((handle) => handle.replace(/^@+/, "").toLowerCase());
      const directoryProfiles = [];

      if (normalizedHandles.includes("alice")) {
        directoryProfiles.push({
          author_handle: "alice",
          author_id: 101,
          entity_type: "person",
          followers_count: 15000,
          smart_followers_count: 1500,
          tags: [],
          sector_focus: [],
          ecosystems: [],
          project: [],
          associated_projects: [],
          contributor_to: [],
          narrative: [],
          past_companies: [],
          secondary_professions: [],
          technical_skills: [],
        });
      }

      if (normalizedHandles.includes("dopamynhq")) {
        directoryProfiles.push({
          author_handle: "dopamynhq",
          author_id: 201,
          entity_type: "organization",
          followers_count: 8200,
          smart_followers_count: 650,
          tags: [],
          sector_focus: [],
          ecosystems: [],
          project: [],
          associated_projects: [],
          contributor_to: [],
          narrative: [],
          past_companies: [],
          secondary_professions: [],
          technical_skills: [],
        });
      }

      return {
        data: {
          profiles: directoryProfiles,
          is_more_data: false,
          start: 0,
          limit: directoryProfiles.length,
        },
        isLoading: false,
        error: null,
      };
    });
    mocks.useCreatorsInfiniteQuery.mockReset().mockReturnValue({
      data: {
        pages: [
          {
            creators: [
              {
                creator_x_handle: "alice",
                total_campaigns_participated: 12,
                total_tasks_finished: 42,
                total_rewards_won: 1800,
                profile: {
                  name: "Alice",
                  profile_image_url: "",
                },
              },
              {
                creator_x_handle: "bob",
                total_campaigns_participated: 8,
                total_tasks_finished: 30,
                total_rewards_won: 1200,
                profile: {
                  name: "Bob",
                  profile_image_url: "",
                },
              },
            ],
            has_next: false,
            total_count: 2,
          },
        ],
      },
      isLoading: false,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });
    mocks.useBrandsInfiniteQuery.mockReset().mockReturnValue({
      data: {
        pages: [
          {
            projects: [
              {
                project_handle: "dopamynhq",
                total_campaigns: 6,
                total_participants: 240,
                total_rewards_distributed_usd: 4200,
                profile: {
                  name: "Dopamyn",
                  profile_image_url: "",
                },
              },
              {
                project_handle: "builderdao",
                total_campaigns: 4,
                total_participants: 180,
                total_rewards_distributed_usd: 2800,
                profile: {
                  name: "Builder DAO",
                  profile_image_url: "",
                },
              },
            ],
            has_next: false,
            total_count: 2,
          },
        ],
      },
      isLoading: false,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });
  });

  it("[studio-participants-toolbar-row] renders the directory-style toolbar row on the participants page", async () => {
    const user = userEvent.setup();

    render(<CreatorsClient />);

    expect(
      screen.getByText((_, element) => element?.textContent === "2 accounts"),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, element) => element?.textContent === "0 filters applied"),
    ).toBeInTheDocument();
    expect(screen.getByText("Most campaigns")).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open account search" }));

    const searchInput = screen.getByRole("textbox", { name: "Search accounts" });
    await user.type(searchInput, "alice");
    expect(searchInput).toHaveValue("alice");
  });

  it("[studio-participants-account-kpis] shows followers and smarts beside the account column and places the X action before expand", () => {
    render(<CreatorsClient />);

    expect(screen.getByText("Followers")).toBeInTheDocument();
    expect(screen.getByText("Smarts")).toBeInTheDocument();
    expect(screen.getByText("15.0K")).toBeInTheDocument();
    expect(screen.getByText("1.5K")).toBeInTheDocument();

    const aliceRow = screen.getByText("Alice").closest('[role="row"]');
    expect(aliceRow).not.toBeNull();

    const xAction = within(aliceRow as HTMLElement).getByLabelText("Open @alice on X");
    const expandAction = within(aliceRow as HTMLElement).getByRole("button", {
      name: "Expand Alice",
    });

    expect(
      xAction.compareDocumentPosition(expandAction) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("[studio-hosts-toolbar-row] renders the directory-style toolbar row on the hosts page", async () => {
    const user = userEvent.setup();

    render(<BrandsClient />);

    expect(
      screen.getByText((_, element) => element?.textContent === "2 accounts"),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, element) => element?.textContent === "0 filters applied"),
    ).toBeInTheDocument();
    expect(screen.getByText("Most campaigns")).toBeInTheDocument();
    expect(screen.getByText("Dopamyn")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open account search" }));

    const searchInput = screen.getByRole("textbox", { name: "Search accounts" });
    await user.type(searchInput, "dopamyn");
    expect(searchInput).toHaveValue("dopamyn");
  });

  it("[studio-hosts-account-kpis] shows followers and smarts beside the account column and places the X action before expand", () => {
    render(<BrandsClient />);

    expect(screen.getByText("Followers")).toBeInTheDocument();
    expect(screen.getByText("Smarts")).toBeInTheDocument();
    expect(screen.getByText("8.2K")).toBeInTheDocument();
    expect(screen.getByText("650.0")).toBeInTheDocument();

    const dopamynRow = screen.getByText("Dopamyn").closest('[role="row"]');
    expect(dopamynRow).not.toBeNull();

    const xAction = within(dopamynRow as HTMLElement).getByLabelText("Open @dopamynhq on X");
    const expandAction = within(dopamynRow as HTMLElement).getByRole("button", {
      name: "Expand Dopamyn",
    });

    expect(
      xAction.compareDocumentPosition(expandAction) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});

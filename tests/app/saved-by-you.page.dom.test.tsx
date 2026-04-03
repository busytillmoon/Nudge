// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SavedByYouClient } from "@/app/saved-by-you/SavedByYouClient";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
  setBreadcrumbOverride: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mocks.searchParams,
  useRouter: () => ({
    push: mocks.push,
    replace: mocks.replace,
  }),
}));

vi.mock("@/contexts/HeaderContext", () => ({
  useHeader: () => ({
    setBreadcrumbOverride: mocks.setBreadcrumbOverride,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: () => ({
    data: { audiences: [] },
    isLoading: false,
    error: null,
  }),
  useDeleteAudience: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useUpdateAudienceName: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useAudience: () => ({
    data: null,
    isLoading: false,
    error: null,
  }),
  getAudienceMembersLite: vi.fn(async () => []),
}));

vi.mock("@/features/directory/api", () => ({
  useEventsFilterOptions: () => ({ data: [] }),
}));

vi.mock("@/components/ui/page-header", () => ({
  PageHeader: ({ action }: { action?: React.ReactNode }) => (
    <div>
      <h1>Saved by You</h1>
      {action}
    </div>
  ),
  PageHeaderIconChip: () => null,
}));

vi.mock("@/features/table/utils", () => ({
  createColumnHelper: () => ({
    accessorFn: vi.fn((_accessor: unknown, config: unknown) => config),
    build: (columns: unknown[]) => ({ columns }),
  }),
}));

vi.mock("@/features/table/hook", () => ({
  useReactTable: () => ({}),
}));

vi.mock("@/features/table/table", () => ({
  Container: () => <div data-testid="audiences-table" />,
}));

vi.mock("@/features/audiences/components", () => ({
  CampaignPreparingModal: () => null,
  NewDynamicListDialog: () => null,
  NewStaticListDialog: () => null,
  NewListTypeDialog: ({
    open,
    onOpenChange,
    onSelectStatic,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectStatic: () => void;
  }) =>
    open ? (
      <div>
        <button type="button" onClick={() => onOpenChange(false)}>
          Dialog cancel
        </button>
        <button type="button" onClick={onSelectStatic}>
          Dialog static
        </button>
      </div>
    ) : null,
}));

describe("SavedByYouClient", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.setBreadcrumbOverride.mockReset();
    mocks.toast.mockReset();
  });

  it("[saved-by-you-create-overlay-cancel-returns-origin] returns users to the launch origin when the create-list overlay is canceled", async () => {
    mocks.searchParams = new URLSearchParams(
      "create=1&origin=/directory/all?sort=quality_score_desc"
    );

    render(React.createElement(SavedByYouClient));

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith("/saved-by-you");
    });

    await userEvent.click(screen.getByRole("button", { name: "Dialog cancel" }));

    expect(mocks.push).toHaveBeenCalledWith("/directory/all?sort=quality_score_desc");
  });

  it("[saved-by-you-create-overlay-static-selection-stays-in-create-flow] keeps users in list creation flow when a list type is selected", async () => {
    mocks.searchParams = new URLSearchParams(
      "create=1&origin=/directory/all?sort=quality_score_desc"
    );

    render(React.createElement(SavedByYouClient));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Dialog static" })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: "Dialog static" }));

    expect(mocks.push).not.toHaveBeenCalled();
  });
});


// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BulkDmDialog } from "@/features/xdm/components/BulkDmDialog";

const mocks = vi.hoisted(() => ({
  sendBulkMutate: vi.fn(),
  fetchAudienceMutate: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@radix-ui/react-dialog", () => {
  const Root = ({ open, children }: { open?: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null;
  const Portal = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  const Content = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    ({ children, ...props }, ref) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )
  );
  const Close = ({
    asChild,
    children,
    ...props
  }: {
    asChild?: boolean;
    children: React.ReactNode;
  } & React.ButtonHTMLAttributes<HTMLButtonElement>) => {
    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children, props);
    }
    return (
      <button type="button" {...props}>
        {children}
      </button>
    );
  };

  return { Root, Portal, Content, Close };
});

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open?: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
  DialogContent: ({
    children,
    ...props
  }: { children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

vi.mock("@/components/ui/select", async () => {
  const ReactModule = await import("react");
  const SelectContext = ReactModule.createContext<{
    value?: string;
    disabled?: boolean;
    onValueChange?: (value: string) => void;
  } | null>(null);

  const Select = ({
    value,
    onValueChange,
    disabled,
    children,
  }: {
    value?: string;
    onValueChange?: (value: string) => void;
    disabled?: boolean;
    children: React.ReactNode;
  }) => (
    <SelectContext.Provider value={{ value, disabled, onValueChange }}>
      <div>{children}</div>
    </SelectContext.Provider>
  );

  const SelectTrigger = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;

  const SelectValue = ({ placeholder }: { placeholder?: string }) => {
    const context = ReactModule.useContext(SelectContext);
    return <span>{context?.value || placeholder || ""}</span>;
  };

  const SelectContent = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;

  const SelectItem = ({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) => {
    const context = ReactModule.useContext(SelectContext);
    return (
      <button
        type="button"
        onClick={() => context?.onValueChange?.(value)}
        disabled={context?.disabled}
      >
        {children}
      </button>
    );
  };

  return { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };
});

vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({
    asChild,
    children,
  }: {
    asChild?: boolean;
    children: React.ReactNode;
  }) => {
    if (asChild && React.isValidElement(children)) {
      return children;
    }
    return <div>{children}</div>;
  },
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div>Calendar</div>,
}));

vi.mock("@/components/ui/variable-input", () => {
  const VariableInput = React.forwardRef<
    { insertVariable: (id: string, token: string) => void },
    {
      value: string;
      onChange: (value: string) => void;
      placeholder?: string;
      disabled?: boolean;
    }
  >(({ value, onChange, placeholder, disabled }, ref) => {
    React.useImperativeHandle(
      ref,
      () => ({
        insertVariable: (_id: string, token: string) => onChange(`${value}${token}`),
      }),
      [onChange, value]
    );

    return (
      <textarea
        aria-label="Message"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
      />
    );
  });

  return { VariableInput };
});

vi.mock("@/features/xdm/components/AccountSelector", () => ({
  AccountSelector: () => <div>Account selector</div>,
}));

vi.mock("@/features/xdm/components/BulkDmProgress", () => ({
  BulkDmProgress: () => <div>Bulk DM Progress</div>,
}));

vi.mock("@/features/xdm/components/DraftPickerDialog", () => ({
  DraftPickerDialog: () => null,
}));

vi.mock("@/features/xdm/api", () => ({
  useXdmStatus: () => ({
    data: {
      dm_connected: true,
      accounts: [
        {
          x_id: "acct-1",
          x_handle: "anu_patel84",
          dm_connected: true,
          scopes: "dm.read dm.write",
          daily_sent: 0,
          daily_limit: 500,
          daily_remaining: 500,
          token_expires_at: null,
          needs_reconnect: false,
          status_message: null,
        },
      ],
      total_daily_sent: 0,
      total_daily_limit: 500,
      total_daily_remaining: 500,
      needs_reconnect: false,
      reconnect_required_accounts: 0,
    },
  }),
  useSendBulkDm: () => ({
    mutate: mocks.sendBulkMutate,
    isPending: false,
  }),
  useFetchAudienceRecipients: () => ({
    mutate: mocks.fetchAudienceMutate,
    isPending: false,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

describe("BulkDmDialog", () => {
  beforeEach(() => {
    mocks.toast.mockReset();
    mocks.sendBulkMutate.mockReset();
    mocks.fetchAudienceMutate.mockReset();

    mocks.fetchAudienceMutate.mockImplementation((_variables, options) => {
      options?.onSuccess?.({
        data: {
          recipients: [
            { author_handle: "founder_one", twitter_name: "Anu Patel" },
            { author_handle: "founder_two", twitter_name: "Late Buddha" },
          ],
        },
      });
    });

    mocks.sendBulkMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({
        data: {
          job_id: "job-1",
          total_recipients: 2,
        },
      });
    });
  });

  it("[xdm-bulk-dm-audience-defaults-hide-personalization] auto-fetches the selected audience, seeds Legend defaults, and hides the personalization drawer", async () => {
    const user = userEvent.setup();

    render(
      <BulkDmDialog
        open
        onOpenChange={vi.fn()}
        audiences={[{ short_id: "aud-1", audience_name: "Legend List" }]}
      />
    );

    await user.click(screen.getByRole("button", { name: "From Audience List" }));

    expect(
      screen.queryByRole("button", { name: /Open personalization|Hide personalization/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Personalization")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Fetch Audience Members" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Legend List" }));

    await waitFor(() =>
      expect(mocks.fetchAudienceMutate).toHaveBeenCalledWith(
        { audience_short_id: "aud-1" },
        expect.any(Object)
      )
    );

    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Hello {{author_handle}} from {{twitter_name}}"
    );
    await user.click(screen.getByRole("button", { name: "Send Bulk DMs" }));

    await waitFor(() => expect(mocks.sendBulkMutate).toHaveBeenCalledTimes(1));

    expect(mocks.sendBulkMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        handles: ["founder_one", "founder_two"],
        defaults: {
          first_name: "there",
          author_handle: "Legend",
          twitter_name: "Legend",
        },
        personalization_data: [
          {
            author_handle: "founder_one",
            first_name: "Anu",
            twitter_name: "Anu Patel",
          },
          {
            author_handle: "founder_two",
            first_name: "Late",
            twitter_name: "Late Buddha",
          },
        ],
      }),
      expect.any(Object)
    );
  });
});

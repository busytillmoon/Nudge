import z from "zod";
import {
  TStatusDescription,
  TStatusDescriptionVariant,
} from "../components/task";
import { baseSchema, RenderFC } from "./base";
import { exhaustive } from "@/lib/utils";

// Schema/Validation
export const followTaskSchema = baseSchema.extend({
  task_type: z.literal("follow"),
  task_follow_handle: z.string().min(1),
});

export type TFollowXAcc = z.infer<typeof followTaskSchema>;
type FollowTaskLike = { task_follow_handle?: string | null };

function normalizeHandle(value?: string | null) {
  const clean = (value || "").trim().replace(/^@+/, "");
  return clean ? `@${clean}` : "@unknown";
}

export function renderTitle({
  task,
  variant = "long",
}: {
  task: FollowTaskLike;
  variant?: "short" | "long";
}) {
  const handle = normalizeHandle(task.task_follow_handle);
  switch (variant) {
    case "short":
      return handle;
    case "long":
      return `Follow ${handle}`;
    default:
      exhaustive(variant);
  }
}

export const renderStatus = ({
  task,
  variant,
}: {
  task: FollowTaskLike;
  variant: TStatusDescriptionVariant;
}) => {
  const handle = normalizeHandle(task.task_follow_handle);
  switch (variant) {
    case "todo":
      return `Follow: ${handle}`;

    case "completed":
      return `Followed: ${handle}`;

    case "failure":
      return `We couldn't verify you following ${handle}`;
    default:
      return exhaustive(variant);
  }
};

// TODO: doc
type TitleRenderProp = {
  handle: string;
};
type TitleProps = {
  task: FollowTaskLike;
};
export const Title: RenderFC<TitleProps, TitleRenderProp> = ({
  task,
  render,
}) => {
  const handle = normalizeHandle(task.task_follow_handle);

  return render ? (
    <>Follow: {render({ handle })}</>
  ) : (
    renderTitle({ task, variant: "long" })
  );
};

// description
export function renderDesc({
  task,
  variant = "short",
}: {
  task: FollowTaskLike;
  variant?: "short" | "long";
}) {
  const handle = normalizeHandle(task.task_follow_handle);
  switch (variant) {
    case "short":
      return `Follow ${handle}`;
    case "long":
      return `Follow the account listed below`;
    default:
      exhaustive(variant);
  }
}

type DescRenderProps = {
  handle: string;
};
type DescProps = {
  task: FollowTaskLike;
  variant?: "short" | "long";
};
export const Desc: RenderFC<DescProps, DescRenderProps> = ({
  task,
  variant = "short",
  render,
}) => {
  const handle = normalizeHandle(task.task_follow_handle);

  if (render) {
    return <>{render({ handle })}</>;
  }

  return renderDesc({ task, variant });
};

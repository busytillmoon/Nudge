import z from "zod";

// Re-export schemas from domain files
export { followTaskSchema, type TFollowXAcc } from "./domain/follow-task";
export {
  engagementTaskSchema,
  type TEngagementTask,
} from "./domain/engagement-task";
export {
  tweetTaskSchema,
  imageTweetTaskSchema,
  otherTweetTaskSchema,
  type TTweetTask,
  type TImageTweetTask,
  type TOtherTweetTask,
  isImageTweetTask,
} from "./domain/tweet-task";
export {
  telegramJoinTaskSchema,
  type TTelegramJoinTask,
} from "./domain/telegram-task";
export { xdmTaskSchema, type TXdmTask } from "./domain/xdm-task";
export {
  customTaskSchema,
  type TCustomTask,
} from "./domain/custom-task";

// Import for union
import { followTaskSchema } from "./domain/follow-task";
import { engagementTaskSchema } from "./domain/engagement-task";
import { tweetTaskSchema } from "./domain/tweet-task";
import { telegramJoinTaskSchema } from "./domain/telegram-task";
import { xdmTaskSchema } from "./domain/xdm-task";
import { customTaskSchema } from "./domain/custom-task";

// Union schema combining all task types
export const taskSchema = z.union([
  followTaskSchema,
  engagementTaskSchema,
  tweetTaskSchema,
  telegramJoinTaskSchema,
  xdmTaskSchema,
  customTaskSchema,
]);

export type TTask = z.infer<typeof taskSchema>;

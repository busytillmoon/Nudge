import { cn } from "@/lib/utils";
import { TTask } from "../domain";
import { ResultData } from "@/app/studio/campaigns/[questId]/-components/tabs/CampaignResultsTab";

export type TStatusDescriptionVariant = "completed" | "todo" | "failure";

export type TStatusDescription<
  Keys extends ResultData["tasks"][number]["task_status"] | "failure",
> = {
  [k in Keys]: string;
};

export function Task({ className, task }: { task: TTask; className?: string }) {
  return null
  // return (
  //   <div className={cn("text-base text-primary-text", className)}>
  //     {task.task_type === "follow" ? (
  //       <p>Follow @{task.task_follow_handle}</p>
  //     ) : task.task_type === "tweet" ? (
  //       <div>
  //         {task.task_tweet_hashtag && (
  //           <span className="mr-2">
  //             #{task.task_tweet_hashtag.replace(/^#/, "")}
  //           </span>
  //         )}
  //         {task.task_tweet_cashtag && (
  //           <span className="mr-2">
  //             ${task.task_tweet_cashtag.replace(/^\$/, "")}
  //           </span>
  //         )}
  //         {task.task_tweet_handle && (
  //           <span className="mr-2">@{task.task_tweet_handle}</span>
  //         )}
  //         {task.task_tweet_website && (
  //           <span className="mr-2">{task.task_tweet_website}</span>
  //         )}
  //         {task.task_count && task.task_count > 1 && (
  //           <span className="mr-2">({task.task_count} times)</span>
  //         )}
  //         {task.task_description && (
  //           <p className="mt-1 text-xs text-secondary-text">
  //             {task.task_description}
  //           </p>
  //         )}
  //       </div>
  //     ) : (task.task_type === "retweet" ||
  //         task.task_type === "reply" ||
  //         task.task_type === "quote_tweet" ||
  //         task.task_type === "reply_or_quote") &&
  //       task.task_tweet_id ? (
  //       <p>
  //         <span>
  //           {task.task_type === "retweet"
  //             ? "Retweet"
  //             : task.task_type === "reply"
  //               ? "Reply to"
  //               : task.task_type === "quote_tweet"
  //                 ? "Quote"
  //                 : task.task_type === "reply_or_quote" && "Reply or Quote"}
  //         </span>{" "}
  //         <span>tweet {task.task_tweet_id}</span>
  //       </p>
  //     ) : task.task_type === "join_telegram_group" ? (
  //       telegramJoinGroup.render(task)
  //     ) : null}
  //   </div>
  // );
}

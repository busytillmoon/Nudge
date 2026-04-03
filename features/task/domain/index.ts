// Re-export unified facade as default API
export * from "./generic-task";

// Also export individual modules for advanced use
export * as FollowTask from "./follow-task";
export * as EngagementTask from "./engagement-task";
export * as TweetTask from "./tweet-task";
export * as TelegramTask from "./telegram-task";
export * as XdmTask from "./xdm-task";

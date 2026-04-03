// see later
- QuestDetailsTab:958
  `
  {!isMobile && (
    <span>
      {effectiveStatus === "rejected"
  `
- QuestTabsContainer:97
`
  switch (task_type) {
    case "follow":
      if (!cleanHandle) return "https://x.com";
      return `https://x.com/intent/follow?screen_name=${cleanHandle}`;
    case "tweet":
`
isQuestEligibleForTasks(QuestDetail | Quest)
taskVerificationQuery(TaskId) // handleTaskVerification
taskEarningQuery(quest | user_tx_hash: string)
taskStatusQuery // handleTaskStatusUpdate 
taskTweetCtxQuery // fetchTweetContext
taskVerificationMutation // checkQuality

getTaskDisabledReason(Task)
getTaskActionButton(Task)
createTaskMutation(TaskId) // createTaskOnly(TaskId)

renderTaskType // formatTaskType

** AI **
generateContextualPrompts
generateContext

getTwitterIntentUrl(TaskId) + createTaskMutation(TaskId) // handleTaskStart 
hasTelegramTasks(Task)
hasUnderReviewTask
isTaskDisabled(Task)

** NEW **
createTwitterLink(Task)
hasCampaignCompleted(Campaign)

Query:

* <QuestContentLab /> ?
* getTwitterIntentUrl(Task) ??

---

{task.task_type === "follow" &&
  task.task_follow_handle && (
    <span>
      Follow{" "}
      <ProfileHoverLink
        handle={task.task_follow_handle}
        className={`${
          taskDisabled
            ? "text-disabled-text"
            : "text-primary-text hover:underline"
        }`}
      >
        @{task.task_follow_handle}
      </ProfileHoverLink>{" "}
      on X
    </span>
  )}

---

task.verification_result && (
  <div className="mt-3 pt-3 border-t border-neutral-border">
    <div className="text-sm">
      <div className="text-primary-text mb-2 font-medium">
        Verification Details
      </div>
      {task.verification_result?.message && (
        <div className="text-secondary-text mb-2">
          {task.verification_result.message}
        </div>
      )}
      // ...
    </div>
  </div>
)}

--- createTwitterLink

if (task.task_type === "tweet") {
                    // Build tweet URL with the user's content
                    twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
                      content
                    )}`;
                  } else if (task.task_type === "reply") {
                    ...

---
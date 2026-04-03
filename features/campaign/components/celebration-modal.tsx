import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { questsOpts } from "../api";
import { useUser } from "@/lib/auth/context/user-context";
import confetti from "canvas-confetti";
import { Quest } from "@/lib/types";
import { CelebrationModal } from "./modal/celebration-modal";

function triggerConfetti() {
  var end = Date.now() + 3 * 1000; // 10 seconds

  // Example colors, feel free to adjust
  var colors = ["#00D992", "#1E8B5F", "#DFFCF6"];
  (function frame() {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 65,
      origin: { x: 0 },
      colors: colors,
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 65,
      origin: { x: 1 },
      colors: colors,
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}

function loadCelebratedQuestIds() {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("celebratedQuestIds");
    return stored ? new Set<string>(JSON.parse(stored)) : new Set<string>();
  }

  return new Set<string>();
}

function saveCelebratedQuestIds(id: string) {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("celebratedQuestIds");
    const parsed = stored
      ? new Set<string>(JSON.parse(stored))
      : new Set<string>();
    const newState = parsed.add(id);
    localStorage.setItem(
      "celebratedQuestIds",
      JSON.stringify(Array.from(newState)),
    );
  }

  return new Set<string>();
}

export function CelebrationModalRoot() {
  const { user } = useUser();

  const { data } = useSuspenseInfiniteQuery(questsOpts({}));
  const quests = useMemo(() => data.pages.flatMap((value) => value), [data]);

  const [celebratedIds, setCelebratedIds] = useState(() =>
    loadCelebratedQuestIds(),
  );
  const [questToCelebrate, setQuestToCelebrate] = useState<Quest | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!quests || !user || !user.x_handle) return;

    quests.forEach((quest) => {
      const tasks = quest.tasks || [];
      const userTasks = tasks.filter((task) => task.user_status);
      const completedTasks = userTasks.filter(
        (task) => task.user_status === "completed",
      );
      const totalTasks = tasks.length;

      // Check if campaign is completed and hasn't been celebrated yet
      const isCompleted =
        completedTasks.length === totalTasks &&
        completedTasks.length > 0 &&
        (Boolean((quest as any)?.user_tx_hash) ||
          completedTasks.some((task) => (task as any).user_tx_hash));

      // Use both quest.celebrated and our localStorage tracking
      const notCelebrated = !quest.celebrated && !celebratedIds.has(quest.id);

      if (isCompleted && notCelebrated) {
        triggerConfetti();
        setQuestToCelebrate(quest);
        setOpen(true);
        // Mark this campaign as celebrated
        setCelebratedIds(saveCelebratedQuestIds(quest.id));
      }
    });
  }, [quests, user, triggerConfetti, celebratedIds]);

  if (!questToCelebrate) {
    return null;
  }

  return (
    <CelebrationModal
      quest={questToCelebrate}
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) {
          setQuestToCelebrate(null);
        }
      }}
    />
  );
}

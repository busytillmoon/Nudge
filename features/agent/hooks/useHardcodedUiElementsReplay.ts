"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";
import {
  HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID,
  HARD_CODED_UI_ELEMENTS_USER_MESSAGE_ID,
  buildHardcodedUiElementsTranscript,
} from "../hardcoded-ui-elements";

type UseHardcodedUiElementsReplayParams = {
  messages: DopamynAgentUIMessage[];
  setMessages: (messages: DopamynAgentUIMessage[]) => void;
  ensureActiveSession: () => string;
  setRejectedDraftBatchIds: Dispatch<SetStateAction<string[]>>;
};

export function useHardcodedUiElementsReplay({
  messages,
  setMessages,
  ensureActiveSession,
  setRejectedDraftBatchIds,
}: UseHardcodedUiElementsReplayParams) {
  const [isHardcodedStreaming, setIsHardcodedStreaming] = useState(false);
  const timersRef = useRef<number[]>([]);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const clearHardcodedReplay = useCallback(() => {
    for (const timer of timersRef.current) {
      window.clearTimeout(timer);
    }
    timersRef.current = [];
    setIsHardcodedStreaming(false);
  }, []);

  const replayHardcodedUiElementsDemo = useCallback(
    (prompt: string) => {
      clearHardcodedReplay();
      ensureActiveSession();
      setRejectedDraftBatchIds([]);
      setIsHardcodedStreaming(true);

      const [userMessage, assistantMessage] =
        buildHardcodedUiElementsTranscript(prompt);
      const assistantParts = assistantMessage.parts;
      const assistantStages = [2, 4, assistantParts.length];
      const baseMessages = messagesRef.current.filter(
        (message) =>
          message.id !== HARD_CODED_UI_ELEMENTS_USER_MESSAGE_ID &&
          message.id !== HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID
      );
      const stagedUserMessage = {
        ...userMessage,
        id: HARD_CODED_UI_ELEMENTS_USER_MESSAGE_ID,
        createdAt: new Date(),
      };

      setMessages([...baseMessages, stagedUserMessage]);

      const stageDelays = [350, 1050, 1850];

      assistantStages.forEach((partCount, index) => {
        const timer = window.setTimeout(() => {
          setMessages([
            ...baseMessages,
            stagedUserMessage,
            {
              ...assistantMessage,
              id: HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID,
              createdAt: new Date(),
              parts: assistantParts.slice(0, partCount),
            },
          ]);

          if (index === assistantStages.length - 1) {
            setIsHardcodedStreaming(false);
            timersRef.current = [];
          }
        }, stageDelays[index]);

        timersRef.current.push(timer);
      });
    },
    [clearHardcodedReplay, ensureActiveSession, setMessages, setRejectedDraftBatchIds]
  );

  useEffect(() => clearHardcodedReplay, [clearHardcodedReplay]);

  return {
    clearHardcodedReplay,
    isHardcodedStreaming,
    replayHardcodedUiElementsDemo,
  };
}

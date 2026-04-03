"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { OnboardingHeader, OnboardingGreeting } from "../OnboardingHeader";
import { OnboardingStep } from "../../types";

interface AIChatStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  value?: string;
  onChange: (value: string) => void;
  onContinue: () => void;
  disabled?: boolean;
  showGreeting?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function AIChatStep({
  title,
  subtitle,
  description,
  value = "",
  onChange,
  onContinue,
  disabled,
  showGreeting = true,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: AIChatStepProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm here to help you get started. What would you like to know?",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim() || disabled) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsTyping(true);
    onChange(inputValue);

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "That's great! I understand. Is there anything else you'd like to share?",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const isValid = value.trim().length > 0;

  return (
    <div className="w-full flex-1 p-4 md:p-6 flex flex-col">
      {/* Header - shown on all steps */}
      {showGreeting && (
        <>
          <OnboardingHeader
            steps={steps}
            currentStepId={currentStepId}
            completedSteps={completedSteps}
            onStepClick={onStepClick}
          />
          <OnboardingGreeting />
        </>
      )}

      <div className="flex flex-col h-full space-y-4 flex-1">
        {/* Title and Description */}
        <div>
          <h1 className="onboarding-question mb-2">
            {title}
          </h1>
          {subtitle && (
            <p className="onboarding-subtitle mt-1 mb-2">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="onboarding-thinking-text mb-6">{description}</p>
          )}
        </div>

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto space-y-4 min-h-[300px] max-h-[400px] p-4 bg-secondary-bg rounded-lg border border-subtle-border">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex",
                message.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-lg p-3",
                  message.role === "user"
                    ? "bg-red text-inverse-text"
                    : "bg-primary-card text-primary-text border border-card-border"
                )}
              >
                <p className="text-sm">{message.content}</p>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-primary-card text-primary-text border border-card-border rounded-lg p-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full bg-secondary-text animate-pulse"
                      style={{
                        animationDelay: `${i * 0.2}s`,
                        animationDuration: "1s",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !disabled) {
                handleSend();
              }
            }}
            disabled={disabled || isTyping}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || disabled || isTyping}
            variant="secondary"
            className="onboarding-btn onboarding-btn-compact"
          >
            Send
          </Button>
        </div>

        {/* Continue button */}
        <div className="flex justify-end pt-2 mt-auto">
          <Button
            onClick={onContinue}
            disabled={!isValid || disabled}
            variant="primary"
            className="onboarding-btn onboarding-btn-primary"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}

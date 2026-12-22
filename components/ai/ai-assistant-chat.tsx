"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  BotOff,
  CircleExclamationPoint,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Siren,
  Sparkles,
  Stethoscope,
  TriangleAlert,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { RatingSummary } from "@/components/catalog/rating-summary";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label, Textarea } from "@/components/ui/form";
import { UserAvatar } from "@/components/user-avatar";
import { aiApi } from "@/lib/ai-api";
import { ApiError } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import type {
  AiAssistantResult,
  AiChatMessage,
  AiDepartmentSuggestion,
  AiUrgency,
} from "@/types/ai";
import type { PublicDoctor } from "@/types/catalog";

const AI_STATUS_KEY = ["ai", "status"] as const;
const MAX_HISTORY_MESSAGES = 12;
const MAX_TOTAL_CHARS = 8000;
const MAX_MESSAGE_LENGTH = 2000;

/** Shown until the server status arrives (or if it cannot be reached). */
const FALLBACK_DISCLAIMER =
  "CareSync AI Health Assistant provides general health information and triage guidance only. It is not a diagnosis or a substitute for professional medical advice. For emergencies or severe symptoms, call 999 or go to the nearest emergency department immediately.";

interface UrgencyMeta {
  label: string;
  variant: NonNullable<BadgeProps["variant"]>;
  hint: string;
}

const URGENCY_META: Record<AiUrgency, UrgencyMeta> = {
  emergency: {
    label: "Emergency",
    variant: "danger",
    hint: "Call 999 or go to the nearest emergency department now.",
  },
  urgent: {
    label: "Urgent",
    variant: "warning",
    hint: "Try to see a doctor within 24 hours.",
  },
  routine: {
    label: "Routine",
    variant: "info",
    hint: "Book a routine consultation when it suits you.",
  },
  general: {
    label: "General guidance",
    variant: "outline",
    hint: "",
  },
};

const SUGGESTED_PROMPTS = [
  {
    label: "Headache and fever",
    prompt:
      "I have had a headache and a mild fever since yesterday evening. What should I do?",
  },
  {
    label: "Child's cold and cough",
    prompt:
      "My 5-year-old child has a runny nose and a mild cough. Which specialist should I see?",
  },
  {
    label: "Itchy rash",
    prompt:
      "I have an itchy red rash on my arm that appeared two days ago. Which department should I consult?",
  },
  {
    label: "Lower back pain",
    prompt:
      "I have lower back pain after lifting something heavy yesterday. Do I need to see a doctor?",
  },
];

type ChatEntry =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; result: AiAssistantResult };

interface SendError {
  message: string;
  text: string;
  retryable: boolean;
}

function AssistantAvatar() {
  return (
    <span
      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
      aria-hidden="true"
    >
      <Bot className="h-4 w-4" />
    </span>
  );
}

function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end gap-3">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">
        <p className="whitespace-pre-line break-words text-sm leading-relaxed">
          {content}
        </p>
      </div>
      <span
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        aria-hidden="true"
      >
        <User className="h-4 w-4" />
      </span>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        Thinking about your symptoms...
      </div>
    </div>
  );
}

function DepartmentSuggestions({
  departments,
}: {
  departments: AiDepartmentSuggestion[];
}) {
  return (
    <section aria-label="Suggested departments">
      <h3 className="text-sm font-semibold text-foreground">
        Suggested department{departments.length === 1 ? "" : "s"}
      </h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {departments.map((department) => (
          <Link
            key={department.id}
            href={`/specialists?department=${encodeURIComponent(department.slug)}`}
            className="group flex flex-col rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Stethoscope
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                {department.name}
              </span>
              <ArrowRight
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
              {department.description}
            </p>
            <p className="mt-2 text-xs font-medium text-primary">
              {department.doctorCount === 0
                ? "No verified doctors listed yet"
                : `${department.doctorCount} verified ${
                    department.doctorCount === 1 ? "doctor" : "doctors"
                  }`}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SpecialistSuggestions({
  specialists,
}: {
  specialists: PublicDoctor[];
}) {
  return (
    <section aria-label="Recommended specialists">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Verified specialists you can book
        </h3>
        <Link
          href="/specialists"
          className="text-xs font-medium text-primary hover:underline"
        >
          Browse all specialists
        </Link>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {specialists.map((doctor) => {
          const location = doctor.area
            ? `${doctor.area}, ${doctor.city}`
            : doctor.city;

          return (
            <Link
              key={doctor.id}
              href={`/specialists/${doctor.id}`}
              className="group flex flex-col rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-start gap-3">
                <UserAvatar
                  name={doctor.name}
                  imageUrl={doctor.profileImage}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {doctor.name}
                    </span>
                    {doctor.verifiedBadge ? (
                      <span
                        className="inline-flex shrink-0 text-primary"
                        title="Credentials verified by CareSync"
                      >
                        <BadgeCheck
                          className="h-4 w-4"
                          aria-label="Credentials verified by CareSync"
                        />
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs font-medium text-primary">
                    {doctor.specialization}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {doctor.department.name}
                  </p>
                </div>
              </div>
              <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">
                {doctor.clinicName}, {location}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(doctor.consultationFee)}
                </span>
                <RatingSummary
                  average={doctor.ratingAverage}
                  count={doctor.ratingCount}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function AssistantMessage({ result }: { result: AiAssistantResult }) {
  const urgency = URGENCY_META[result.urgency] ?? URGENCY_META.general;

  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-4">
        <div className="rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant={urgency.variant}>{urgency.label}</Badge>
            {urgency.hint ? (
              <span className="text-xs text-muted-foreground">
                {urgency.hint}
              </span>
            ) : null}
          </div>

          {result.urgency === "emergency" ? (
            <div className="mb-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">
              <Siren
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                This could be an emergency. Call{" "}
                <a href="tel:999" className="underline underline-offset-2">
                  999
                </a>{" "}
                or go to the nearest emergency department right away.
              </p>
            </div>
          ) : null}

          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
            {result.reply}
          </p>

          {result.redFlags.length > 0 ? (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-2.5 dark:bg-amber-950/30">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900 dark:text-amber-200">
                <TriangleAlert
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                Seek urgent care if you notice
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900/90 dark:text-amber-100/90">
                {result.redFlags.map((flag, index) => (
                  <li key={`${flag}-${index}`}>{flag}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {result.departments.length > 0 ? (
          <DepartmentSuggestions departments={result.departments} />
        ) : null}

        {result.specialists.length > 0 ? (
          <SpecialistSuggestions specialists={result.specialists} />
        ) : null}

        <p className="text-xs leading-relaxed text-muted-foreground">
          {result.disclaimer}
        </p>
      </div>
    </div>
  );
}

/**
 * Public AI Health Assistant chat.
 *
 * Safety notice: the assistant gives general guidance and triage only. It
 * never diagnoses or prescribes, and emergencies are pointed to 999.
 */
export function AiAssistantChat() {
  const queryClient = useQueryClient();
  const idRef = useRef(0);

  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [history, setHistory] = useState<AiChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);
  const [notConfigured, setNotConfigured] = useState(false);

  const statusQuery = useQuery({
    queryKey: AI_STATUS_KEY,
    queryFn: aiApi.status,
    staleTime: 5 * 60 * 1000,
  });

  const status = statusQuery.data;
  const disclaimer = status?.disclaimer || FALLBACK_DISCLAIMER;
  const assistantAvailable = !notConfigured && status?.enabled !== false;

  const historyChars = history.reduce(
    (sum, message) => sum + message.content.length,
    0
  );
  const conversationFull = history.length >= MAX_HISTORY_MESSAGES;
  const draftTooLong =
    historyChars + draft.trim().length > MAX_TOTAL_CHARS;
  const canSend =
    assistantAvailable && !sending && !conversationFull && !draftTooLong;

  function makeId(prefix: string) {
    idRef.current += 1;
    return `${prefix}-${idRef.current}`;
  }

  function handleNewChat() {
    if (sending) return;
    setEntries([]);
    setHistory([]);
    setDraft("");
    setSendError(null);
  }

  function handleCheckAgain() {
    setNotConfigured(false);
    void queryClient.invalidateQueries({ queryKey: AI_STATUS_KEY });
  }

  async function handleSend(rawText: string) {
    const text = rawText.trim();
    if (!text || sending || !assistantAvailable || conversationFull) return;

    const nextHistory: AiChatMessage[] = [
      ...history,
      { role: "user", content: text },
    ];
    const totalChars = nextHistory.reduce(
      (sum, message) => sum + message.content.length,
      0
    );
    if (totalChars > MAX_TOTAL_CHARS) {
      const message =
        "This conversation is too long. Start a new chat to continue.";
      setSendError({ message, text, retryable: false });
      toast.error(message);
      return;
    }

    const userEntry: ChatEntry = {
      id: makeId("user"),
      role: "user",
      content: text,
    };

    setEntries((current) => [...current, userEntry]);
    setDraft("");
    setSendError(null);
    setSending(true);

    try {
      const result = await aiApi.chat(nextHistory);
      setHistory([
        ...nextHistory,
        { role: "assistant", content: result.reply },
      ]);
      setEntries((current) => [
        ...current,
        { id: makeId("assistant"), role: "assistant", result },
      ]);
    } catch (error) {
      // Roll the failed question back so the chat matches what the server has
      // actually seen, and hand the text back so the patient can retry or edit.
      setEntries((current) =>
        current.filter((entry) => entry.id !== userEntry.id)
      );
      setDraft((current) => (current.trim() ? current : text));
      const message = getFormErrorDetails(error).message;
      setSendError({ message, text, retryable: true });
      toast.error(message);

      if (error instanceof ApiError && error.code === "AI_NOT_CONFIGURED") {
        setNotConfigured(true);
        void queryClient.invalidateQueries({ queryKey: AI_STATUS_KEY });
      }
    } finally {
      setSending(false);
    }
  }

  function handleRetry() {
    if (!sendError || sending) return;
    const text = sendError.text;
    setSendError(null);
    void handleSend(text);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSend(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Let IME users (e.g. Bangla keyboards) confirm a composition with Enter.
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    void handleSend(draft);
  }

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">Safety notice</p>
          <p className="mt-0.5 leading-relaxed">{disclaimer}</p>
        </div>
      </div>

      {statusQuery.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          <span>
            We could not confirm whether the assistant is available. You can
            still try sending a message.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void statusQuery.refetch()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Check status
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-border">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base">
                Chat with the assistant
              </CardTitle>
              <CardDescription>
                General guidance only, not a medical diagnosis.
              </CardDescription>
            </div>
          </div>
          {entries.length > 0 || history.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              disabled={sending}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              New chat
            </Button>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-5 p-5">
          {entries.length === 0 && !sending ? (
            <div className="rounded-xl bg-accent/60 p-5">
              <div className="flex items-start gap-3">
                <Sparkles
                  className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Tell us what you are experiencing
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Describe your symptoms, how long you have had them and
                    anything that makes them better or worse. The assistant will
                    suggest a CareSync department and verified specialists you
                    can book. It cannot diagnose or prescribe.
                  </p>
                </div>
              </div>

              {assistantAvailable ? (
                <div className="mt-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Try asking about
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUGGESTED_PROMPTS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => void handleSend(item.prompt)}
                        disabled={!canSend && !sending}
                        className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div
            role="log"
            aria-live="polite"
            aria-label="Conversation with the AI Health Assistant"
            className="flex flex-col gap-5"
          >
            {entries.map((entry) =>
              entry.role === "user" ? (
                <UserMessage key={entry.id} content={entry.content} />
              ) : (
                <AssistantMessage key={entry.id} result={entry.result} />
              )
            )}
            {sending ? <ThinkingBubble /> : null}
          </div>
        </CardContent>
      </Card>

      {!assistantAvailable ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
                aria-hidden="true"
              >
                <BotOff className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  The AI Health Assistant is unavailable right now
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  The assistant is turned off on this server at the moment. You
                  can still browse verified specialists, clinics and
                  departments.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleCheckAgain}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Check again
              </Button>
              <Link
                href="/specialists"
                className={buttonVariants({ size: "sm" })}
              >
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Browse Specialists
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {sendError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="flex items-start gap-2">
                <CircleExclamationPoint
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{sendError.message}</span>
              </p>
              <div className="flex shrink-0 items-center gap-2">
                {sendError.retryable ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                    disabled={sending}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSendError(null)}
                  disabled={sending}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          ) : null}

          {conversationFull ? (
            <Card>
              <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  This conversation has reached its limit. Start a new chat to
                  ask another question.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNewChat}
                  disabled={sending}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  New chat
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-4">
                <form onSubmit={handleSubmit} noValidate>
                  <Label htmlFor="ai-message" className="sr-only">
                    Your message
                  </Label>
                  <Textarea
                    id="ai-message"
                    rows={3}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe your symptoms or ask a health question..."
                    maxLength={MAX_MESSAGE_LENGTH}
                    disabled={sending}
                    aria-invalid={Boolean(sendError)}
                    aria-describedby="ai-message-hint"
                    className="min-h-20"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p
                      id="ai-message-hint"
                      className={
                        draftTooLong
                          ? "text-xs font-medium text-destructive"
                          : "text-xs text-muted-foreground"
                      }
                    >
                      {draftTooLong
                        ? "This conversation is too long. Start a new chat to continue."
                        : "Enter to send · Shift + Enter for a new line"}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {draft.length}/{MAX_MESSAGE_LENGTH}
                      </span>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={!draft.trim() || !canSend}
                      >
                        {sending ? (
                          <LoaderCircle
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Send className="h-4 w-4" aria-hidden="true" />
                        )}
                        {sending ? "Sending..." : "Send"}
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

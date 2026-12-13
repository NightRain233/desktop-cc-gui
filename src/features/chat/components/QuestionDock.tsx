import { pendingInteractions } from "../pending-interactions";
import { useChatStore } from "../store";
import { centerColumnClass } from "../chat-column";
import { useScopedSessionKey } from "../split/session-scope";
import { QuestionCard } from "./QuestionCard";

/**
 * The active session's pending AskUserQuestion, or null. The dock takes over
 * the composer while a question is pending, so both the footer (to hide the
 * composer) and the dock itself resolve it through this hook.
 */
export function usePendingQuestion() {
  const key = useScopedSessionKey();
  return useChatStore((s) => {
    const messages = key && s.bySession[key]?.messages;
    return messages ? pendingInteractions(messages).question?.message ?? null : null;
  });
}

/**
 * Question panel that replaces the composer area while the CLI waits on the
 * control protocol: it covers the input box instead of pushing chat content
 * around, and the only exits are answering, the free-form input, or ignore.
 */
export function QuestionDock() {
  const pending = usePendingQuestion();
  const wide = useChatStore((s) => s.wideLayout);
  if (!pending) return null;
  return (
    <div className={centerColumnClass(wide)}>
      <div className="rounded-2xl border border-border-elevated bg-background-elevated px-4 py-3.5 shadow-composer">
        <QuestionCard message={pending} />
      </div>
    </div>
  );
}

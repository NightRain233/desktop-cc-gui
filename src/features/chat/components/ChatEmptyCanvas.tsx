import { useTranslation } from "react-i18next";
import { IS_MAC } from "@/lib/platform";
import { cx } from "@/utils/cx";

/**
 * Minimalist, restrained empty state shared by the no-session placeholder and
 * a brand-new empty conversation: subtle brand emblem, calm title, optional
 * subtitle, and whisper-quiet keyboard hints so visual gravity flows straight
 * down to the composer.
 */
export function ChatEmptyCanvas({
  title,
  hint,
  showShortcuts = true,
  className,
}: {
  title: string;
  hint?: string;
  showShortcuts?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const cmdKey = IS_MAC ? "⌘K" : "Ctrl+K";

  return (
    <div
      className={cx(
        "flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center select-none",
        className,
      )}
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-[13px] border border-border-elevated/80 bg-background-elevated p-2 shadow-card">
        <img
          src="/app-icon.png"
          alt=""
          aria-hidden
          className="size-full rounded-[7px] object-contain opacity-90"
        />
      </div>
      <h2 className="text-headline-medium tracking-[-0.015em] text-text-primary">
        {title}
      </h2>
      {hint && (
        <p className="mt-1.5 max-w-sm text-body-2-regular text-text-secondary">
          {hint}
        </p>
      )}
      {showShortcuts && (
        <div
          aria-hidden
          className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-caption-1-regular text-text-tertiary"
        >
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-border-button-default/80 bg-background-elevated px-1.5 py-0.5 font-mono text-[11px] leading-none text-text-secondary shadow-2xs">
              {cmdKey}
            </kbd>
            <span>{t("chat.emptyHintCommand")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-border-button-default/80 bg-background-elevated px-1.5 py-0.5 font-mono text-[11px] leading-none text-text-secondary shadow-2xs">
              @
            </kbd>
            <span>{t("chat.emptyHintFiles")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded-md border border-border-button-default/80 bg-background-elevated px-1.5 py-0.5 font-mono text-[11px] leading-none text-text-secondary shadow-2xs">
              /
            </kbd>
            <span>{t("chat.emptyHintSkills")}</span>
          </span>
        </div>
      )}
    </div>
  );
}

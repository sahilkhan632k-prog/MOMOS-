"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, MicOff, Search, X } from "lucide-react";
import type { CategoryDefinition, CategoryId } from "@/types/momo";

interface BrowserSpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface BrowserSpeechErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: BrowserSpeechResultEvent) => void) | null;
  onerror: ((event: BrowserSpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface CategoryTabsProps {
  categories: readonly CategoryDefinition[];
  activeCategory: CategoryId;
  onSelect: (category: CategoryId) => void;
  counts: Record<CategoryId, number>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onVoiceTranscript: (transcript: string) => {
    status: "added" | "sold-out" | "searched";
    message: string;
  };
}

export function CategoryTabs({
  categories,
  activeCategory,
  onSelect,
  counts,
  searchQuery,
  onSearchChange,
  onVoiceTranscript,
}: CategoryTabsProps) {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  const showFeedback = (
    tone: "info" | "success" | "error",
    text: string,
    durationMs = 3500
  ) => {
    setVoiceFeedback({ tone, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (durationMs > 0) {
      toastTimerRef.current = window.setTimeout(() => {
        setVoiceFeedback(null);
      }, durationMs);
    }
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  const handleToggleMic = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      showFeedback(
        "error",
        "Voice search isn't supported in this browser. Try Chrome on mobile or type above.",
        4500
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (!transcript) {
          showFeedback("info", "Didn't catch that. Tap mic and try again.");
          return;
        }
        const outcome = onVoiceTranscript(transcript);
        if (outcome.status === "added") {
          showFeedback("success", outcome.message, 4000);
        } else if (outcome.status === "sold-out") {
          showFeedback("error", outcome.message, 4000);
        } else {
          showFeedback("info", outcome.message, 3200);
        }
      };

      recognition.onerror = (event) => {
        const code = event.error ?? "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          showFeedback(
            "error",
            "Please allow microphone permission to search or order by voice.",
            4500
          );
        } else if (code === "no-speech") {
          showFeedback("info", "No speech heard. Tap mic and speak closer.");
        } else if (code !== "aborted") {
          showFeedback("error", "Couldn't listen right now. Please try typing.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      showFeedback(
        "info",
        'Listening… say "kurkure" or "2 full veg steamed"',
        0
      );
      recognition.start();
    } catch {
      setIsListening(false);
      showFeedback("error", "Couldn't start microphone. Please try again.");
    }
  };

  return (
    <div className="sticky top-0 z-30 border-y border-[#E8DFD1] bg-[#FBF7F0]/95 backdrop-blur-md">
      <div className="mx-auto max-w-2xl px-4 pb-2.5 pt-2.5">
        {/* Readable 48px Search Bar with Voice Mic + explicit Clear button */}
        <div className="relative flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6B6258]"
              aria-hidden="true"
            />
            <label htmlFor="menu-search" className="sr-only">
              Search or order menu items by voice
            </label>
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  e.preventDefault();
                  onSearchChange("");
                }
              }}
              placeholder={
                isListening
                  ? "Listening… speak now"
                  : "Search or say an order…"
              }
              autoComplete="off"
              spellCheck={false}
              className={`min-h-[48px] w-full rounded-xl border bg-white pl-10 text-[15px] font-medium text-[#1C1917] placeholder:text-[#6B6258] transition-colors focus:outline-none focus:ring-2 [&::-webkit-search-cancel-button]:hidden ${
                searchQuery ? "pr-22" : "pr-3"
              } ${
                isListening
                  ? "border-[#C83E2B] ring-2 ring-[#C83E2B]/20"
                  : "border-[#DFD5C7] focus:border-[#C83E2B] focus:ring-[#C83E2B]/15"
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-1.5 top-1/2 inline-flex min-h-[38px] -translate-y-1/2 items-center gap-1 rounded-lg bg-[#F2EBE0] px-2.5 text-[13px] font-bold text-[#1C1917] transition hover:bg-[#E6DCD0] active:scale-95"
              >
                <X className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* 48px One-Thumb Voice Mic Button */}
          <button
            type="button"
            onClick={handleToggleMic}
            aria-pressed={isListening}
            aria-label={
              isListening ? "Stop voice input" : "Search or order by voice"
            }
            className={`relative inline-flex h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border px-3 transition-all active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C83E2B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0] ${
              isListening
                ? "border-[#C83E2B] bg-[#C83E2B] text-white shadow-md shadow-[#C83E2B]/25"
                : "border-[#DFD5C7] bg-white text-[#1C1917] hover:border-[#C83E2B]/50 hover:text-[#C83E2B]"
            }`}
          >
            {isListening && (
              <span
                className="absolute inset-0 animate-ping rounded-xl bg-[#C83E2B] opacity-25"
                aria-hidden="true"
              />
            )}
            {isListening ? (
              <MicOff className="relative h-5 w-5" />
            ) : (
              <Mic className="relative h-5 w-5" />
            )}
          </button>
        </div>

        {/* Voice Feedback Banner */}
        {voiceFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-[13.5px] font-semibold ${
              voiceFeedback.tone === "success"
                ? "border-[#15803D]/25 bg-[#F0FDF4] text-[#15803D]"
                : voiceFeedback.tone === "error"
                  ? "border-[#C83E2B]/30 bg-[#FFF5F3] text-[#9A2C1D]"
                  : "border-[#E8DFD1] bg-[#F5EFE5] text-[#4F473F]"
            }`}
          >
            {voiceFeedback.tone === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            )}
            {voiceFeedback.tone === "info" && isListening && (
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#C83E2B]" />
            )}
            <span className="leading-snug">{voiceFeedback.text}</span>
          </div>
        )}

        {/* One-Thumb 48px Category Pills */}
        <nav
          aria-label="Menu categories"
          className="no-scrollbar -mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4"
        >
          {categories.map((cat) => {
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat.id)}
                aria-pressed={isActive}
                className={`inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[14.5px] font-bold whitespace-nowrap transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0] ${
                  isActive
                    ? "bg-[#1C1917] text-[#FBF7F0]"
                    : "border border-[#DFD5C7] bg-white text-[#4F473F] hover:border-[#1C1917]/40 hover:text-[#1C1917]"
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[12px] font-semibold tabular-nums ${
                    isActive ? "text-[#FBF7F0]/80" : "text-[#6B6258]"
                  }`}
                >
                  {counts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

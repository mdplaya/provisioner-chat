import React, { useEffect, useId, useRef, useState } from "react";
import { Plus, Check, Monitor, Database as DbIcon, HardDrive, SendHorizontal } from "lucide-react";

// ===== Types =====
export type Provider = "AWS" | "Azure" | "GCP" | "OnPrem";
export type Resource = "computer" | "database" | "storage";

interface UiState { provider: Provider | null; resource: Resource | null }
interface Message { id: string; role: "user" | "assistant"; text: string; status?: "sending" | "sent" }

// ===== Persistence =====
const LS_KEY = "provisioner:uiState";
const loadState = (): UiState | null => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) as UiState : null;
  } catch { return null }
};
const saveState = (s: UiState) => {
  try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch {}
};

// ===== Stubbed contracts =====
function onStateChanged(state: UiState) {
  // Illustrative payload you would POST to /api/agent/state
  // fetch('/api/agent/state', { method: 'POST', body: JSON.stringify(state) })
  //   .catch(console.error)
  //   .then(() => void 0)
  console.log("onStateChanged →", state);
}
function onSend(payload: { text: string; state: UiState }) {
  // Illustrative payload you would POST to /api/agent/run
  // await fetch('/api/agent/run', { method: 'POST', body: JSON.stringify(payload) })
  console.log("onSend →", payload);
}

// ===== Utility =====
const classNames = (...xs: Array<string | false | null | undefined>) => xs.filter(Boolean).join(" ");
const PROVIDERS: Provider[] = ["AWS", "Azure", "GCP", "OnPrem"]; // alphabetical
const RESOURCES: Array<{ key: Resource; label: string; Icon: React.ComponentType<any> }> = [
  { key: "computer", label: "Computer", Icon: Monitor },
  { key: "database", label: "Database", Icon: DbIcon },
  { key: "storage", label: "Storage", Icon: HardDrive },
];

// ===== Dropdown (single-select) =====
function ProviderDropdown({ value, onChange }: { value: Provider; onChange: (p: Provider) => void }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!open) return;
      if (!menuRef.current || !btnRef.current) return;
      const target = e.target as Node;
      if (!menuRef.current.contains(target) && !btnRef.current.contains(target)) {
        setOpen(false);
      }
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(v => !v)}
        className={classNames(
          "h-10 w-10 inline-flex items-center justify-center rounded-full border border-neutral-200 bg-white shadow-sm",
          "hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
          "transition motion-reduce:transition-none"
        )}
        title="Choose cloud provider"
      >
        <Plus className="h-5 w-5" aria-hidden />
        <span className="sr-only">Open provider menu</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Cloud provider"
          className="absolute z-20 mt-2 w-44 origin-top-left rounded-xl border border-neutral-200 bg-white p-1 shadow-lg"
        >
          {PROVIDERS.map((p) => (
            <button
              key={p}
              role="menuitemradio"
              aria-checked={value === p}
              onClick={() => { onChange(p); setOpen(false); }}
              className={classNames(
                "group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm",
                value === p ? "bg-indigo-50 text-indigo-700" : "hover:bg-neutral-50"
              )}
            >
              <span>{p}</span>
              <span className={classNames(
                "inline-flex h-5 w-5 items-center justify-center rounded-full border",
                value === p ? "border-indigo-600 bg-indigo-600 text-white" : "border-transparent text-transparent group-hover:text-neutral-400"
              )}
              >
                <Check className="h-3.5 w-3.5" aria-hidden />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== Icon Radio Group =====
function IconRadioGroup({
  value,
  onChange,
}: { value: Resource; onChange: (r: Resource) => void }) {
  const groupId = useId();
  const [focusIndex, setFocusIndex] = useState(0);

  useEffect(() => {
    const ix = RESOURCES.findIndex(r => r.key === value);
    if (ix >= 0) setFocusIndex(ix);
  }, [value]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = (focusIndex + dir + RESOURCES.length) % RESOURCES.length;
    setFocusIndex(next);
    onChange(RESOURCES[next]!.key);
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={groupId}
      onKeyDown={onKeyDown}
      className="inline-flex items-center gap-2"
    >
      <span id={groupId} className="sr-only">Resource type</span>
      {RESOURCES.map(({ key, label, Icon }) => {
        const selected = value === key;
        return (
          <button
            key={key}
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            title={label}
            onClick={() => onChange(key)}
            className={classNames(
              "h-10 min-w-10 inline-flex items-center justify-center gap-2 rounded-full border bg-white",
              "border-neutral-200 shadow-sm transition motion-reduce:transition-none",
              selected ? "ring-2 ring-indigo-500" : "hover:bg-neutral-50",
            )}
          >
            <Icon className={classNames("h-5 w-5", selected ? "text-indigo-600" : "text-neutral-600")}/>
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ===== App =====
export default function App() {
  const [ui, setUi] = useState<UiState>(() => loadState() ?? { provider: null, resource: null });
  const [messages, setMessages] = useState<Message[]>([
    { id: crypto.randomUUID(), role: "assistant", text: "Welcome! Pick a cloud and a resource, then describe what to provision." },
  ]);
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);

  // Ensure exactly-one rule; set sensible defaults on first load.
  useEffect(() => {
    if (!ui.provider || !ui.resource) {
      const next: UiState = {
        provider: ui.provider ?? "GCP",
        resource: ui.resource ?? "computer",
      };
      setUi(next);
      saveState(next);
      onStateChanged(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist and announce on change
  useEffect(() => { saveState(ui); onStateChanged(ui); }, [ui]);

  // Auto-scroll to bottom
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const canSend = text.trim().length > 0;

  function sendMessage() {
    if (!canSend) return;
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", text: text.trim(), status: "sending" };
    setMessages(prev => [...prev, userMsg]);
    setText("");
    onSend({ text: userMsg.text, state: ui });

    // Simulate an echo/ack + clear sending state.
    window.setTimeout(() => {
      setMessages(prev => prev.map(m => m.id === userMsg.id ? { ...m, status: "sent" } : m));
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(), role: "assistant",
        text: `Echo: ${userMsg.text}\n\n(Provider: ${ui.provider}, Resource: ${ui.resource})`
      }]);
    }, 700);
  }

  function onComposerKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="min-h-dvh w-full bg-neutral-100 text-neutral-900">
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col p-3 sm:p-6">
        {/* Header / Toolbar */}
        <div className="mx-auto mt-2 w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <ProviderDropdown
              value={(ui.provider ?? "GCP") as Provider}
              onChange={(p) => setUi(s => ({ ...s, provider: p }))}
            />
            <IconRadioGroup
              value={(ui.resource ?? "computer") as Resource}
              onChange={(r) => setUi(s => ({ ...s, resource: r }))}
            />
            <div className="ml-auto text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1">Selected: <strong className="font-semibold text-neutral-700">{ui.provider}</strong> · <strong className="font-semibold text-neutral-700 capitalize">{ui.resource}</strong></span>
            </div>
          </div>
        </div>

        {/* Chat Window */}
        <section className="mx-auto my-4 w-full max-w-2xl flex-1 overflow-hidden">
          <div
            ref={listRef}
            className="h-[56vh] rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:h-[60vh] overflow-y-auto"
            aria-label="Chat messages"
          >
            <ul className="space-y-3">
              {messages.map((m) => (
                <li key={m.id} className={classNames("flex", m.role === "user" ? "justify-end" : "justify-start")}> 
                  <div className={classNames(
                    "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                    m.role === "user" ? "bg-indigo-600 text-white" : "bg-neutral-100 text-neutral-900",
                    "shadow-sm"
                  )}>
                    <p className="whitespace-pre-wrap">{m.text}</p>
                    {m.status === "sending" && (
                      <span className="mt-1 block text-[11px] opacity-80 motion-safe:animate-pulse">Sending…</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Composer */}
        <form
          className="mx-auto mb-2 w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm"
          onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          aria-label="Message composer"
        >
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="composer" className="sr-only">Message</label>
              <textarea
                id="composer"
                className="block h-16 w-full resize-y rounded-xl border border-neutral-200 bg-white p-3 text-sm shadow-inner placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                placeholder="Describe what to provision… (Ctrl/⌘+Enter to send)"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onComposerKeyDown}
              />
            </div>
            <button
              type="submit"
              disabled={!canSend}
              className={classNames(
                "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm",
                "hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                "transition motion-reduce:transition-none"
              )}
              aria-label="Send message"
            >
              <SendHorizontal className="h-4 w-4" aria-hidden />
              <span>Send</span>
            </button>
          </div>
        </form>

        <footer className="mx-auto mb-4 w-full max-w-2xl text-center text-xs text-neutral-500">
          <p>No external network calls. State changes are logged to the console.</p>
        </footer>
      </main>
    </div>
  );
}

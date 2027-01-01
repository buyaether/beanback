import { useEffect, useState, useRef } from "react";
import { Send, MessagesSquare, X } from "lucide-react";

type Turn = { question: string; answer: string; source: string };
export function Chat() {
    const [turns, setTurns] = useState<Turn[]>([]);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const input = useRef<HTMLTextAreaElement>(null);
    const feed = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
    }, [turns, busy]);
    async function send() {
        const question = draft.trim();
        if (!question || busy) return;
        setBusy(true);
        setError("");
        try {
            const token = document.cookie
                .split("; ")
                .find((c) => c.startsWith("XSRF-TOKEN="))
                ?.slice(11);
            const result = await fetch("/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-XSRF-TOKEN": decodeURIComponent(token ?? ""),
                },
                body: JSON.stringify({
                    question,
                    history: turns
                        .slice(-4)
                        .map(({ question, answer }) => ({ question, answer })),
                }),
            });
            if (!result.ok) {
                setError(
                    result.status === 429
                        ? "Terlalu banyak pesan. Coba lagi dalam satu menit."
                        : result.status === 419
                          ? "Sesi berakhir. Muat ulang halaman."
                          : "Pesan gagal dijawab. Coba kirim lagi.",
                );
                return;
            }
            const { answer, source } = await result.json();
            setTurns((prev) => [...prev, { question, answer, source }]);
            setDraft("");
        } catch {
            setError("Periksa koneksi lalu kirim lagi.");
        } finally {
            setBusy(false);
            requestAnimationFrame(() => input.current?.focus());
        }
    }
    return (
        <section
            className="paper pad stack chat-body"
            style={{
                maxWidth: 760,
                margin: "0 auto",
                overflowWrap: "anywhere",
            }}
        >
            <div className="stack chat-feed" ref={feed}>
                {!turns.length && !busy && (
                    <>
                        <h2>Ada yang ingin kamu cek?</h2>
                        <p>
                            Chat hanya membaca data toko. Jika Gemini aktif,
                            pesan dan ringkasan toko dikirim ke Gemini. Hindari
                            data pribadi. Riwayat hilang saat keluar dari
                            halaman.
                        </p>
                        <div className="inline wrap">
                            {[
                                "Bagaimana stok bahan hari ini?",
                                "Berapa anggaran misi?",
                                "Siapa pemasok dalam rencana?",
                            ].map((q) => (
                                <button
                                    key={q}
                                    disabled={busy}
                                    onClick={() => {
                                        setDraft(q);
                                        input.current?.focus();
                                    }}
                                >
                                    {q}
                                </button>
                            ))}
                        </div>
                    </>
                )}
                <div
                    role="log"
                    className="stack"
                    style={{ whiteSpace: "pre-wrap" }}
                >
                    {turns.map((t, i) => (
                        <div key={i} className="ruled stack">
                            <p>
                                <strong>Kamu</strong>
                                {"\n"}
                                {t.question}
                            </p>
                            <p>
                                <strong>BeanBack · {t.source}</strong>
                                {"\n"}
                                {t.answer}
                            </p>
                        </div>
                    ))}
                </div>
                {busy && <p role="status">{draft}</p>}
            </div>{" "}
            <form
                className="stack"
                onSubmit={(e) => {
                    e.preventDefault();
                    void send();
                }}
            >
                <label htmlFor="question">Pertanyaanmu</label>
                <textarea
                    id="question"
                    ref={input}
                    rows={3}
                    maxLength={1000}
                    value={draft}
                    readOnly={busy}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (
                            e.key === "Enter" &&
                            !e.shiftKey &&
                            !e.nativeEvent.isComposing
                        ) {
                            e.preventDefault();
                            void send();
                        }
                    }}
                />
                {error && <p role="alert">{error}</p>}
                <div className="row wrap">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                            setTurns([]);
                            setDraft("");
                            setError("");
                        }}
                    >
                        Bersihkan chat
                    </button>
                    <button className="yellow" disabled={busy || !draft.trim()}>
                        <Send />
                        {busy ? "Menjawab…" : "Kirim"}
                    </button>
                </div>
            </form>
        </section>
    );
}

export function ChatPanel() {
    const panel = useRef<HTMLElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const start = useRef({ x: 0, y: 0, moved: false });
    return (
        <>
            <button
                ref={trigger}
                className="yellow chat-launch"
                popoverTarget="assistant"
                aria-label="Tanya AI"
                title="Tanya AI"
                onPointerDown={(e) => {
                    if (!e.isPrimary || e.button !== 0) return;
                    start.current = {
                        x: e.clientX,
                        y: e.clientY,
                        moved: false,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                    const button = e.currentTarget;
                    if (!e.isPrimary || !button.hasPointerCapture(e.pointerId))
                        return;
                    const drag = start.current;
                    if (
                        !drag.moved &&
                        Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8
                    )
                        return;
                    drag.moved = true;
                    button.dataset.side =
                        e.clientX > window.innerWidth / 2 ? "right" : "left";
                    button.style.setProperty(
                        "--chat-bottom",
                        window.innerHeight -
                            e.clientY -
                            button.offsetHeight / 2 +
                            "px",
                    );
                }}
                onClick={(e) => {
                    if (start.current.moved && e.detail !== 0)
                        e.preventDefault();
                    start.current.moved = false;
                }}
            >
                <MessagesSquare />
                <span>Tanya AI</span>
            </button>
            <aside
                ref={panel}
                id="assistant"
                aria-labelledby="assistant-title"
                popover="auto"
                onToggle={(e) => {
                    if (e.newState === "open")
                        panel.current
                            ?.querySelector("textarea")
                            ?.focus({ preventScroll: true });
                }}
            >
                <div className="row chat-heading">
                    <h2 id="assistant-title" className="inline">
                        <MessagesSquare />
                        Tanya AI
                    </h2>
                    <button
                        aria-label="Tutup chat"
                        onClick={() => {
                            panel.current?.hidePopover();
                            trigger.current?.focus();
                        }}
                    >
                        <X />
                    </button>
                </div>
                <Chat />
            </aside>
        </>
    );
}

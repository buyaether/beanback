import { useState, useEffect } from "react";
import { Link } from "@inertiajs/react";
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    ChevronRight,
    Clock3,
    History,
    Workflow,
    CloudRain,
    ReceiptText,
    Target,
    Sparkles,
    RotateCw,
    Info,
    NotebookPen,
    CheckCheck,
} from "lucide-react";
import {
    Modal,
    SupplierArt,
    SelectionLine,
    Lines,
    rp,
    number,
    type Page,
    type Plan,
} from "./ui";

const status: Record<string, string> = {
    pending: "Menunggu persetujuan",
    running: "Memproses",
    failed: "Gagal",
    revised: "Direvisi",
    approved: "Disetujui",
    blocked: "Perlu penyesuaian",
    empty: "Stok cukup",
    stale: "Data berubah",
    rejected: "Ditolak",
};
const steps = [
    "Memeriksa stok dan batch",
    "Membaca cuaca Bogor",
    "Menghitung kebutuhan bahan",
    "Mencari pemasok tersedia",
    "Membandingkan MOQ dan surplus",
    "Menyusun draf pesanan",
];
function Timeline({ plan }: { plan: Plan }) {
    return (
        <div className="stack">
            <p>
                {plan.agent ?? "Perencanaan"} ·{" "}
                {plan.weather?.label ?? "Menunggu cuaca"}
            </p>
            {plan.trace.map((log, i) => (
                <details key={i} className="trace">
                    <summary>
                        {log.tool === "Gemini" ? <Info /> : <Check />}
                        {steps[log.step]}{" "}
                        {log.ms != null && <small>{log.ms} ms</small>}
                    </summary>
                    <pre>{JSON.stringify(log, null, 2)}</pre>
                </details>
            ))}
            {plan.replans.map((msg, i) => (
                <div className="notice" key={i}>
                    {msg}
                </div>
            ))}
        </div>
    );
}
export function Command({ data, act, items, role }: Page) {
    const p = data.plan;
    const previous = data.history.find((v) => v.id === p.parent);
    const risk =
        p.status === "blocked"
            ? "Tinggi"
            : p.status !== "pending"
              ? "Belum dinilai"
              : p.replans.length || p.total > p.budget * 0.9
                ? "Sedang"
                : "Rendah";
    const [goal, setGoal] = useState(p.goal),
        [days, setDays] = useState(p.days),
        [budget, setBudget] = useState(String(p.budget)),
        [tab, setTab] = useState(0),
        [popup, setPopup] = useState("");
    const [weatherMode, setWeatherMode] = useState(
        p.weatherMode ?? data.defaultWeather,
    );
    const progress = p.status === "running" ? p.step : -1;
    const [old, setOld] = useState<Plan>();
    const changed =
        weatherMode !== (p.weatherMode ?? data.defaultWeather) ||
        days !== p.days ||
        Number(budget) !== p.budget ||
        goal !== p.goal;
    const pending = p.status === "pending" && !changed;
    const milk = p.groups.flatMap((g) => g.lines).find((l) => l.i === 0);
    const saving = p.comparison?.saving ?? 0;
    const close = () => setPopup("");
    useEffect(() => {
        if (progress < 0) return;
        const timer = setTimeout(() => act("step", { mission: p.id }), 120);
        return () => clearTimeout(timer);
    }, [progress, p.id, data.version]);
    function run() {
        close();
        setTab(0);
        act("plan", { days, budget: Number(budget), goal, weatherMode }, () => {
            if (window.innerWidth < 900)
                document.querySelector(".slip")?.scrollIntoView({
                    behavior:
                        matchMedia("(prefers-reduced-motion: no-preference)")
                            .matches &&
                        !document.documentElement.hasAttribute("data-keyboard")
                            ? "smooth"
                            : "instant",
                });
        });
    }
    return (
        <div className="workspace">
            <aside className="stack">
                <form
                    className="paper pad stack mission"
                    onSubmit={(e) => {
                        e.preventDefault();
                        run();
                    }}
                >
                    <h2>
                        <Target />
                        Misi Pengadaan
                    </h2>
                    <label>
                        Tujuan misi
                        <textarea
                            required
                            maxLength={300}
                            value={goal}
                            onChange={(e) => setGoal(e.target.value)}
                        />
                    </label>
                    <div>
                        <b>Periode kebutuhan</b>
                        <div className="segments">
                            {[2, 4, 7].map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    aria-pressed={days === n}
                                    onClick={() => setDays(n)}
                                >
                                    {n} hari
                                </button>
                            ))}
                        </div>
                    </div>
                    <label>
                        Batas anggaran
                        <div className="money">
                            <span>Rp</span>
                            <input
                                aria-label="Batas anggaran"
                                required
                                inputMode="numeric"
                                value={budget ? number(Number(budget)) : ""}
                                onChange={(e) =>
                                    setBudget(
                                        e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 9),
                                    )
                                }
                            />
                        </div>
                    </label>
                    <label className="inline">
                        <input
                            type="checkbox"
                            checked={weatherMode === "live"}
                            onChange={(e) =>
                                setWeatherMode(
                                    e.target.checked ? "live" : "fixture",
                                )
                            }
                        />
                        Gunakan cuaca langsung Open-Meteo
                    </label>
                    <button
                        className="yellow"
                        disabled={
                            !Number(budget) || !goal.trim() || progress >= 0
                        }
                    >
                        <Sparkles />
                        Jalankan Misi Pengadaan
                        <ArrowRight />
                    </button>
                    <div className="ruled">
                        <div className="label">Skenario cepat</div>
                        <div className="inline wrap">
                            {[
                                ["Mingguan", 7, 4200000],
                                ["Stok rutin", 4, 2500000],
                                ["Akhir pekan", 2, 1400000],
                            ].map(([name, d, b]) => (
                                <button
                                    className="small"
                                    key={name}
                                    type="button"
                                    onClick={() => {
                                        setDays(Number(d));
                                        setBudget(String(b));
                                        setGoal(
                                            name === "Stok rutin"
                                                ? "Jaga stok bahan tetap aman dan minimalkan sisa bahan yang cepat basi."
                                                : "Siapkan bahan untuk " +
                                                      d +
                                                      " hari sesuai anggaran.",
                                        );
                                    }}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
                <section className="paper pad">
                    <h3>
                        <History />
                        Riwayat misi
                    </h3>
                    {data.history.map((v, i) => (
                        <button
                            className="history row"
                            key={i}
                            onClick={() => {
                                setOld(v);
                                setPopup("old");
                            }}
                        >
                            <span>
                                {v.days} hari · {rp(v.budget)}
                                <small>
                                    {status[v.status]} · {v.time} WIB
                                </small>
                            </span>
                            <ChevronRight />
                        </button>
                    ))}
                </section>
            </aside>
            <article className="paper pad slip">
                <div className="row">
                    <h2>
                        <ReceiptText />
                        Order Slip
                    </h2>
                    <span className="pill" role="status">
                        <Clock3 />
                        {progress >= 0
                            ? "Memproses"
                            : changed
                              ? "Input berubah"
                              : status[p.status]}
                    </span>
                </div>
                <div className="strip row">
                    <span className="inline" aria-live="polite">
                        <CloudRain />
                        {p.step} langkah selesai · {p.weather?.label ?? "Bogor"}
                        {saving > 0 ? " · 1 adaptasi MOQ" : ""}
                    </span>
                    <button className="small" onClick={() => setPopup("trace")}>
                        <Workflow />
                        Lihat Jejak Agen
                    </button>
                </div>
                <div className="tabs">
                    {["Persetujuan", "Jejak Agen", "Perubahan DB"].map(
                        (name, i) => (
                            <button
                                aria-pressed={tab === i}
                                key={name}
                                onClick={() => setTab(i)}
                            >
                                {name}
                            </button>
                        ),
                    )}
                    <SelectionLine active={tab} />
                </div>
                <div className="slip-content" key={tab}>
                    {progress >= 0 ? (
                        <div className="stack progress-steps">
                            {steps.map((s, i) => (
                                <div
                                    key={s}
                                    className="inline"
                                    data-done={i < progress}
                                >
                                    {i < progress ? <Check /> : <Clock3 />}
                                    {s}
                                </div>
                            ))}
                        </div>
                    ) : p.status === "failed" ? (
                        <div className="stack">
                            <div className="notice">
                                Gemini gagal merespons. Draf belum diterbitkan.
                            </div>
                            <button
                                onClick={() => act("retry", { mission: p.id })}
                            >
                                Coba Lagi
                            </button>
                            <Timeline plan={p} />
                        </div>
                    ) : tab === 1 ? (
                        <Timeline plan={p} />
                    ) : tab === 2 ? (
                        <div className="stack">
                            <h3>Aktivitas sesi demo</h3>
                            {data.log.length ? (
                                data.log.map(([time, event], i) => (
                                    <div className="row" key={i}>
                                        <span>{event}</span>
                                        <code>{time}</code>
                                    </div>
                                ))
                            ) : (
                                <p>
                                    Belum ada perubahan data. Draf tidak
                                    mengubah stok.
                                </p>
                            )}
                        </div>
                    ) : (
                        <>
                            {(changed || p.status === "stale") && (
                                <div className="notice">
                                    {p.change && <strong>{p.change}. </strong>}
                                    Jalankan misi kembali untuk memperbarui
                                    draf. Rincian di bawah berasal dari misi
                                    sebelumnya.
                                </div>
                            )}
                            {p.weather?.source === "Tidak tersedia" && (
                                <div className="notice">
                                    Prakiraan tidak tersedia. Perhitungan
                                    memakai koreksi cuaca 0%.
                                </div>
                            )}
                            {p.agent === "Simulasi lokal" && (
                                <p className="text-sm mb-4">
                                    Perencanaan lokal · Gemini tidak digunakan
                                </p>
                            )}
                            <div className="row wrap">
                                <code>#RUN-{p.id.slice(0, 8)}</code>
                                <span className="pill">Risiko · {risk}</span>
                                <small>
                                    {data.history.length} misi terakhir
                                </small>
                            </div>
                            {p.note && (
                                <>
                                    <p>Catatan revisi · {p.note}</p>
                                    {previous && (
                                        <div className="ruled">
                                            <b>
                                                Perubahan dari{" "}
                                                {rp(previous.total)}
                                            </b>
                                            {items.map((name, i) => {
                                                const before =
                                                    previous.groups
                                                        .flatMap((g) => g.lines)
                                                        .find((l) => l.i === i)
                                                        ?.qty ?? 0;
                                                const after =
                                                    p.groups
                                                        .flatMap((g) => g.lines)
                                                        .find((l) => l.i === i)
                                                        ?.qty ?? 0;
                                                return before !== after ||
                                                    p.targets?.[i] != null ? (
                                                    <small key={i}>
                                                        {name} · {before} →{" "}
                                                        {after}{" "}
                                                        {data.materials[i].unit}{" "}
                                                        {p.targets?.[i] != null
                                                            ? " · Target " +
                                                              p.targets[i]
                                                            : ""}
                                                    </small>
                                                ) : null;
                                            })}
                                        </div>
                                    )}
                                </>
                            )}
                            {p.missing.length > 0 && (
                                <div className="notice">
                                    {p.note
                                        ? "Kebutuhan belum terpenuhi · "
                                        : "Pemasok tidak tersedia untuk "}
                                    {p.missing.join(", ")}. Periksa{" "}
                                    <Link href="/suppliers">
                                        katalog pemasok
                                    </Link>
                                    .
                                </div>
                            )}
                            {p.groups.length > 0 && (
                                <small>
                                    Biaya keranjang terendah untuk pemasok yang
                                    memenuhi tenggat dan batas pilihan. Ongkir
                                    dihitung sekali per pemasok.
                                </small>
                            )}
                            <div className="row label">
                                {p.groups.length}{" "}
                                {p.status === "approved" ? "PO" : "draf PO"} ·{" "}
                                {p.days} hari<span>Total per pemasok</span>
                            </div>
                            {p.groups.map((g, index) => (
                                <details
                                    className="supplier"
                                    open
                                    key={g.supplier}
                                >
                                    <summary>
                                        <SupplierArt
                                            supplier={
                                                data.suppliers[g.supplier]
                                            }
                                        />
                                        <span className="grow">
                                            <b>{g.name}</b>
                                            <small>
                                                Ongkir {rp(g.shipping)} ·{" "}
                                                {g.lines.length} bahan
                                            </small>
                                        </span>
                                        <code>{rp(g.total)}</code>
                                        <ChevronDown />
                                    </summary>
                                    {g.lines.map((l) => (
                                        <div className="slipLine" key={l.i}>
                                            <div>
                                                <b>{items[l.i]}</b>
                                                <small>
                                                    Perlu{" "}
                                                    {number(p.needs[l.i].qty)}{" "}
                                                    {l.unit} · MOQ {l.min} ·
                                                    Kelipatan {l.pack}
                                                </small>
                                            </div>
                                            <div>
                                                <code>
                                                    {l.qty} {l.unit} ×{" "}
                                                    {rp(l.price)}
                                                </code>
                                                <small>
                                                    {rp(l.qty * l.price)}
                                                </small>
                                            </div>
                                        </div>
                                    ))}
                                    <div className="inline wrap">
                                        <a
                                            className="button"
                                            href={`/missions/${p.id}/draft/${index}/pdf`}
                                        >
                                            Unduh draf PDF
                                        </a>
                                        <button onClick={() => setPopup("why")}>
                                            Mengapa jumlah ini?
                                        </button>
                                    </div>
                                </details>
                            ))}
                            {saving > 0 && milk && (
                                <div className="notice inline">
                                    <RotateCw />
                                    <span>
                                        <b>Hemat {rp(saving)} untuk susu</b>
                                        <small>
                                            {p.comparison?.extra ? (
                                                <>
                                                    Beli {milk.qty} L dan
                                                    hindari surplus{" "}
                                                    {p.comparison.extra} L
                                                    senilai{" "}
                                                    {rp(p.comparison.value)}.
                                                </>
                                            ) : (
                                                <>
                                                    Biaya lebih rendah dari{" "}
                                                    {p.comparison?.supplier}.
                                                </>
                                            )}
                                        </small>
                                    </span>
                                    <button
                                        className="plain"
                                        onClick={() => setPopup("why")}
                                    >
                                        Mengapa jumlah ini? <ArrowUpRight />
                                    </button>
                                </div>
                            )}
                            <div className="totals stack">
                                <div className="row">
                                    Batas anggaran<code>{rp(p.budget)}</code>
                                </div>
                                <div className="row">
                                    <b>Total pengadaan</b>
                                    <code className="big">{rp(p.total)}</code>
                                </div>
                                <div className="row">
                                    {p.budget >= p.total
                                        ? "Sisa anggaran"
                                        : "Kekurangan anggaran"}
                                    <code>
                                        {rp(Math.abs(p.budget - p.total))}
                                    </code>
                                </div>
                            </div>
                            {!saving && (
                                <button
                                    className="plain"
                                    onClick={() => setPopup("why")}
                                >
                                    <Info />
                                    Mengapa jumlah ini?
                                </button>
                            )}
                            {pending ? (
                                <div className="actions">
                                    <button
                                        className="plain"
                                        onClick={() => setPopup("reject")}
                                    >
                                        Tolak Misi
                                    </button>
                                    <Link
                                        className="button"
                                        href="/missions/revise"
                                    >
                                        <NotebookPen />
                                        Revisi dengan Catatan
                                    </Link>
                                    {role === "Manager" ? (
                                        <small>
                                            Menunggu persetujuan Owner
                                        </small>
                                    ) : (
                                        <button
                                            className="approve"
                                            onClick={() => setPopup("approve")}
                                        >
                                            <CheckCheck />
                                            Setujui & Eksekusi
                                        </button>
                                    )}
                                </div>
                            ) : p.status === "approved" ? (
                                <Link className="button dark" href="/orders">
                                    Buka PO & Audit Log <ArrowRight />
                                </Link>
                            ) : p.status === "blocked" ? (
                                <p>
                                    Periksa kekurangan atau anggaran. Sesuaikan
                                    periode dan jalankan misi baru untuk
                                    menghitung ulang tanpa batas revisi.
                                </p>
                            ) : null}
                        </>
                    )}
                </div>
            </article>
            <Modal
                open={popup === "trace"}
                drawer
                title="Jejak Agen"
                close={close}
            >
                <Timeline plan={p} />
            </Modal>
            <Modal open={popup === "old"} title="Riwayat misi" close={close}>
                {old && (
                    <>
                        <p>{old.goal}</p>
                        <p>
                            {old.days} hari · {status[old.status]} ·{" "}
                            {rp(old.total)}
                        </p>
                        {old.groups.map((g, i) => (
                            <div key={i} className="row">
                                {g.name}
                                <code>{rp(g.total)}</code>
                            </div>
                        ))}
                        <button
                            onClick={() => {
                                setGoal(old.goal);
                                setBudget(String(old.budget));
                                setDays(old.days);
                                close();
                            }}
                        >
                            Gunakan parameter
                        </button>
                    </>
                )}
            </Modal>
            <Modal
                open={popup === "why"}
                drawer
                title="Mengapa jumlah ini?"
                close={close}
            >
                {popup === "why" && (
                    <>
                        <p>
                            Proyeksi {p.days} hari · {p.period}. Perhitungan
                            memakai FIFO, batas pakai dan tanggal tiba. Biaya
                            per opsi termasuk ongkir terpisah. Untuk keranjang,
                            ongkir dihitung satu kali per pemasok.
                        </p>
                        {p.analysis.map((a, i) => (
                            <section className="ruled stack" key={i}>
                                <h3>{items[i]}</h3>
                                {p.needs?.[i] && (
                                    <p>Kurang mulai {p.needs[i].first}</p>
                                )}
                                {p.groups
                                    .filter((g) =>
                                        g.lines.some((l) => l.i === i),
                                    )
                                    .map((g) => (
                                        <p key={g.name}>
                                            Pilihan · {g.name} untuk total
                                            keranjang terendah yang memenuhi
                                            tenggat dan minimum pesanan.
                                        </p>
                                    ))}
                                {a.map((v, j) => (
                                    <div className="row" key={j}>
                                        {
                                            [
                                                "Permintaan dasar",
                                                "Tambahan karena hujan",
                                                "Stok terpakai",
                                                "Kiriman terpakai",
                                                "Kebutuhan bersih",
                                            ][j]
                                        }
                                        <code>
                                            {number(v)} {data.materials[i].unit}
                                        </code>
                                    </div>
                                ))}
                                {p.groups
                                    .flatMap((g) => g.lines)
                                    .find((l) => l.i === i)
                                    ?.options.map((o, k) => (
                                        <p key={k}>
                                            {o.name} · {rp(o.price)}/
                                            {data.materials[i].unit} · MOQ{" "}
                                            {o.min} · kelipatan {o.pack} ·{" "}
                                            {o.qty} {data.materials[i].unit} ·{" "}
                                            {rp(o.cost)}
                                        </p>
                                    ))}
                            </section>
                        ))}
                    </>
                )}
            </Modal>

            <Modal
                open={["approve", "reject"].includes(popup)}
                title={
                    popup === "approve"
                        ? "Terbitkan " + p.groups.length + " PO?"
                        : "Tolak misi ini?"
                }
                close={close}
            >
                <p>
                    {popup === "approve"
                        ? "Total " +
                          rp(p.total) +
                          " termasuk ongkir. Pesan hanya dicatat dalam simulasi."
                        : "Draf ini akan ditutup tanpa menerbitkan PO."}
                </p>
                <div className="row">
                    <button onClick={close}>Batal</button>
                    <button
                        className={popup === "approve" ? "approve" : "dark"}
                        onClick={() => act(popup, { mission: p.id }, close)}
                    >
                        {popup === "approve"
                            ? "Setujui & Eksekusi"
                            : "Tolak Misi"}
                    </button>
                </div>
            </Modal>
        </div>
    );
}

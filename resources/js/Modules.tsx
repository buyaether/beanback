import { useState, useEffect } from "react";
import { Link } from "@inertiajs/react";
import {
    Plus,
    Minus,
    Search,
    Trash2,
    Pencil,
    Download,
    RotateCcw,
    X,
} from "lucide-react";
import {
    Modal,
    Art,
    MenuArt,
    menuCategories,
    SupplierArt,
    Lines,
    rp,
    number,
    type Page,
    type Order,
} from "./ui";
function stock(data: Page["data"], today: string, i: number) {
    return data.batches.reduce(
        (n, b) => n + (b[0] === i && b[3] >= today ? b[1] : 0),
        0,
    );
}
function baseUnit(data: Page["data"], i: number) {
    return data.materials[i].unit === "L"
        ? "mL"
        : data.materials[i].unit === "kg"
            ? "g"
            : "pcs";
}
function recipeText(data: Page["data"], items: string[], recipe: number[]) {
    return recipe
        .map((q, i) =>
            q ? items[i] + " " + number(q) + "\u00a0" + baseUnit(data, i) : "",
        )
        .filter(Boolean)
        .join(" · ");
}
export function Inventory({ items, data, today, menu, act }: Page) {
    const [filter, setFilter] = useState("Semua"),
        [term, setTerm] = useState(""),
        [modal, setModal] = useState("");
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const rows = data.batches.map(([i, q, code, date, origin, id]) => ({
        id,
        i,
        q,
        code,
        origin,
        date,
        status: !q
            ? "Habis"
            : date < today
                ? "Kedaluwarsa"
                : Date.parse(date) - Date.parse(today) <=
                    86400000 * data.materials[i].warning
                    ? "Hampir basi"
                    : "Aman",
    }));
    const target = rows.find((r) => r.id === deleteId);
    const critical = rows.filter((r) => r.status === "Hampir basi").length;
    const result = rows.filter(
        (r) =>
            (filter === "Semua" ||
                r.status === filter ||
                (filter === "Menipis" &&
                    stock(data, today, r.i) <= data.materials[r.i].minimum)) &&
            (items[r.i] + r.code).toLowerCase().includes(term.toLowerCase()),
    );
    return (
        <div className="stack inventory">
            <div className="row wrap">
                <div className="inventory-tools">
                    <div className="inventory-tabs">
                        {["Stok & Batch", "Resep (BOM)", "Promo"].map(
                            (name, i) => (
                                <button
                                    key={name}
                                    aria-pressed={
                                        modal === String(i) || (!modal && !i)
                                    }
                                    onClick={() => setModal(String(i))}
                                >
                                    {name}
                                </button>
                            ),
                        )}
                    </div>
                    <Link className="button yellow" href="/command-center">
                        Buat Misi Restock
                    </Link>

                    <Link className="button dark" href="/inventory/create">
                        <Plus />
                        Tambah Bahan / Batch
                    </Link>
                </div>
                {critical > 0 && (
                    <div className="notice">
                        {critical} batch hampir basi ·{" "}
                        <Link href="/pos">Buka Kasir Mini</Link>
                    </div>
                )}
            </div>
            {(!modal || modal === "0") && (
                <section className="paper pad stack">
                    <div className="row wrap">
                        <div className="inline wrap stock-filters">
                            {[
                                "Semua",
                                "Aman",
                                "Hampir basi",
                                "Menipis",
                                "Kedaluwarsa",
                                "Habis",
                            ].map((f) => (
                                <button
                                    key={f}
                                    aria-pressed={filter === f}
                                    onClick={() => setFilter(f)}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                        <label className="search">
                            <Search />
                            <input
                                placeholder="Cari bahan atau batch"
                                aria-label="Cari bahan atau batch"
                                value={term}
                                onChange={(e) => setTerm(e.target.value)}
                            />
                        </label>
                    </div>
                    {data.incoming.length > 0 && (
                        <details>
                            <summary>
                                Dalam perjalanan · {data.incoming.length} item
                            </summary>
                            {data.incoming.map(([i, q, date], k) => (
                                <p key={k}>
                                    {items[i]} ·{" "}
                                    {number(
                                        q /
                                        (data.materials[i].unit === "pcs"
                                            ? 1
                                            : 1000),
                                    )}{" "}
                                    {data.materials[i].unit} · tiba {date}
                                </p>
                            ))}
                        </details>
                    )}
                    {result.map((r) => (
                        <div className="record ruled" key={r.code}>
                            <div className="inline">
                                <Art i={r.i} />
                                <div>
                                    <h3>{items[r.i]}</h3>
                                    <code>#{r.code}</code>
                                    <small>
                                        {r.origin ?? "Asal belum tercatat"}
                                    </small>
                                </div>
                            </div>
                            <code>
                                {number(
                                    r.q /
                                    (data.materials[r.i].unit === "pcs"
                                        ? 1
                                        : 1000),
                                )}{" "}
                                {data.materials[r.i].unit}
                            </code>
                            <div>
                                <small>Batas pakai</small>
                                {r.date}
                            </div>
                            <div className="stack">
                                <span className="pill">{r.status}</span>
                                <div className="inline">
                                    <Link
                                        className="button"
                                        href={`/inventory/${r.id}/edit`}
                                        aria-label={`Edit batch ${r.code}`}
                                        title="Edit batch"
                                    >
                                        <Pencil />
                                    </Link>
                                    <button
                                        aria-label={`Hapus batch ${r.code}`}
                                        title="Hapus batch"
                                        onClick={() => setDeleteId(r.id)}
                                    >
                                        <Trash2 />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {!result.length && <p>Tidak ada batch yang cocok.</p>}
                </section>
            )}
            {target && (
                <Modal
                    open
                    title="Hapus batch?"
                    close={() => setDeleteId(null)}
                >
                    <p>
                        Sisa {items[target.i]} #{target.code} sebanyak{" "}
                        {number(
                            target.q /
                            (data.materials[target.i].unit === "pcs"
                                ? 1
                                : 1000),
                        )}{" "}
                        {data.materials[target.i].unit} akan dikeluarkan dari
                        stok. Riwayat tetap tersimpan. Tindakan ini tidak bisa
                        dibatalkan.
                    </p>
                    <div className="inline">
                        <button onClick={() => setDeleteId(null)}>Batal</button>
                        <button
                            className="dark"
                            onClick={() => {
                                setDeleteId(null);
                                act("deleteBatch", { id: target.id });
                            }}
                        >
                            Hapus
                        </button>
                    </div>
                </Modal>
            )}
            {modal === "1" && (
                <section className="paper pad stack">
                    <h2>Resep & konsumsi harian</h2>
                    <p>
                        {data.plan.period ??
                            "Jalankan misi untuk estimasi penjualan"}
                    </p>
                    {menu.map(([name, , recipe]) => (
                        <div className="row ruled wrap" key={name}>
                            <div>
                                <b>{name}</b>
                                <small>{recipeText(data, items, recipe)}</small>
                            </div>
                            <code>
                                {data.plan.averages
                                    ? number(data.plan.averages[name] ?? 0)
                                    : "—"}{" "}
                                porsi/hari
                            </code>
                        </div>
                    ))}
                </section>
            )}
            {modal === "2" && (
                <section className="paper pad stack">
                    <h2>Gunakan stok hampir basi</h2>
                    {menu
                        .filter((m) => m[4] === "Paket Promo")
                        .map(([name, , recipe]) => {
                            const urgent = rows.filter(
                                (r) =>
                                    recipe[r.i] && r.status === "Hampir basi",
                            );
                            const max = Math.min(
                                ...recipe.map((q, i) =>
                                    q
                                        ? Math.floor(stock(data, today, i) / q)
                                        : Infinity,
                                ),
                            );
                            return (
                                <div key={name} className="row ruled wrap">
                                    <div>
                                        <b>{name}</b>
                                        <small>
                                            {recipeText(data, items, recipe)}
                                        </small>
                                        <small>
                                            {urgent.length
                                                ? "Prioritaskan " +
                                                urgent
                                                    .map((r) => "#" + r.code)
                                                    .join(", ")
                                                : "Tidak ada bahan mendesak"}{" "}
                                            · Maks. {max} paket
                                        </small>
                                    </div>
                                    {max > 0 && (
                                        <Link
                                            className="button dark"
                                            href="/pos?promo=1"
                                        >
                                            Buka Paket Promo
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                </section>
            )}
        </div>
    );
}
export function Suppliers({ demoMode, data, act, items }: Page) {
    const [popup, set] = useState(""),
        [id, select] = useState(0),
        [entry, edit] = useState<number[]>();
    const close = () => set("");
    return (
        <div className="stack">
            <div className="row wrap">
                <b>
                    {data.suppliers.length} mitra ·{" "}
                    {data.suppliers.filter((s) => s[5]).length} tersedia
                </b>
                <div className="inline wrap">
                    <Link className="button yellow" href="/command-center">
                        Rencanakan ulang
                    </Link>
                    {demoMode && (
                        <button onClick={() => set("Reset katalog")}>
                            <RotateCcw />
                            Reset katalog
                        </button>
                    )}

                    <Link className="button dark" href="/suppliers/create">
                        <Plus />
                        Tambah Pemasok
                    </Link>
                </div>
            </div>
            <div className="cards">
                {data.suppliers.map(
                    (
                        [
                            name,
                            city,
                            days,
                            fee,
                            list,
                            active,
                            category,
                            contact,
                            district,
                        ],
                        i,
                    ) => {
                        const orders = data.orders.filter(
                            (o) => o.supplier === i && o.name === name,
                        );
                        const done = orders.filter((o) => !remaining(o));
                        const timely = done.filter(
                            (o) =>
                                o.lastReceipt &&
                                o.lines.every((l) => l.eta! >= o.lastReceipt!),
                        ).length;
                        const chosen = data.plan.groups.some(
                            (g) => g.supplier === i && g.name === name,
                        );
                        return (
                            <section key={i} className="paper pad stack">
                                <div className="inline">
                                    <SupplierArt supplier={data.suppliers[i]} />
                                    <div>
                                        <h2>{name}</h2>
                                        <small>
                                            {category} · {city} · {days} hari ·
                                            Ongkir {rp(fee)} {district}{" "}
                                            {contact}
                                        </small>
                                        <small>
                                            {orders.length} PO · {done.length}{" "}
                                            selesai ·{" "}
                                            {done.length
                                                ? Math.round(
                                                    (timely * 100) /
                                                    done.length,
                                                ) + "% tepat waktu"
                                                : "Ketepatan belum dinilai"}
                                        </small>
                                        <small>
                                            {data.plan.status === "pending" &&
                                                chosen && (
                                                    <span className="pill">
                                                        Dipilih
                                                    </span>
                                                )}
                                            {data.plan.status === "pending" &&
                                                !chosen &&
                                                data.plan.groups.some((g) =>
                                                    g.lines.some((l) =>
                                                        list.some(
                                                            (row) =>
                                                                row[0] === l.i,
                                                        ),
                                                    ),
                                                ) && (
                                                    <span className="pill">
                                                        Dialihkan
                                                    </span>
                                                )}
                                            {!active && (
                                                <span className="pill">
                                                    Slot penuh
                                                </span>
                                            )}
                                        </small>
                                    </div>
                                </div>
                                <label className="inline supplier-availability">
                                    <input
                                        type="checkbox"
                                        checked={!active}
                                        onChange={() =>
                                            act("toggle", { id: i })
                                        }
                                    />
                                    Stok Habis / Slot Penuh
                                </label>
                                {list.map((row) => (
                                    <div
                                        key={row[0]}
                                        className="row ruled catalog-line"
                                    >
                                        <div>
                                            <b>{items[row[0]]}</b>
                                            <small>
                                                {rp(row[1])}/
                                                {data.materials[row[0]].unit} ·
                                                MOQ {row[2]} · Kelipatan{" "}
                                                {row[3]}
                                            </small>
                                        </div>
                                        <div className="inline">
                                            <Link
                                                className="button circle"
                                                href={`/suppliers/${i}/catalog/${row[0]}/edit`}
                                                aria-label={
                                                    "Edit item " + items[row[0]]
                                                }
                                            >
                                                <Pencil />
                                            </Link>
                                            <button
                                                className="circle"
                                                aria-label={
                                                    "Hapus item " +
                                                    items[row[0]]
                                                }
                                                onClick={() => {
                                                    select(i);
                                                    edit(row);
                                                    set("Hapus item");
                                                }}
                                            >
                                                <Trash2 />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                <Link
                                    className="button"
                                    href={`/suppliers/${i}/catalog/create`}
                                >
                                    <Plus />
                                    Tambah Item Katalog
                                </Link>
                            </section>
                        );
                    },
                )}
            </div>
            <Modal open={!!popup} title={popup} close={close}>
                {popup === "Reset katalog" ? (
                    <>
                        <p>
                            Perubahan pada seluruh katalog pemasok akan hilang.
                        </p>
                        <button onClick={() => act("catalogReset", {}, close)}>
                            Pulihkan katalog awal
                        </button>
                    </>
                ) : (
                    entry && (
                        <button
                            onClick={() =>
                                act("delete", { id, item: entry![0] }, close)
                            }
                        >
                            Hapus {items[entry![0]]}
                        </button>
                    )
                )}
            </Modal>
        </div>
    );
}
function remaining(o: Order) {
    return o.lines.some((l) => l.qty > l.received);
}
export function Orders({ data, items, act }: Page) {
    const [ids, setIds] = useState<number[]>([]),
        [audit, setAudit] = useState(false),
        [mobile, setMobile] = useState(innerWidth < 1024);
    useEffect(() => {
        const resize = () => setMobile(innerWidth < 1024);
        window.addEventListener("resize", resize);
        return () => window.removeEventListener("resize", resize);
    }, []);
    const orders = data.orders;
    const [search, setSearch] = useState("");
    const active = orders.filter(remaining);
    const matches = (o: Order) =>
        (o.code + " " + o.name)
            .toLowerCase()
            .includes(search.trim().toLowerCase());
    const monthNames = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember",
    ];
    const [query, setQuery] = useState("");
    const [year, setYear] = useState("");
    const [month, setMonth] = useState("");
    const years = Array.from(
        new Set([
            String(new Date().getFullYear()),
            ...data.log.map(([date]) => date.slice(6, 10)),
        ]),
    ).sort((a, b) => Number(b) - Number(a));
    const filtered = data.log.filter(([date, event, , , actor]) => {
        const textMatch = [event, actor]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase());
        const monthMatch = !month || date.slice(3, 5) === month;
        const yearMatch = !year || date.slice(6, 10) === year;
        return textMatch && monthMatch && yearMatch;
    });
    const csvParams = new URLSearchParams();
    if (audit) {
        if (query.trim()) csvParams.set("q", query.trim());
        if (year) csvParams.set("year", year);
        if (month) csvParams.set("month", month);
    }
    const csvHref = "/audit.csv" + (csvParams.toString() ? `?${csvParams}` : "");
    function open(i: number) {
        setIds((v) => [...v.filter((x) => x !== i), i].slice(-2));
    }
    return (
        <div className="paper pad stack">
            <div className="row wrap">
                <div className="inline">
                    <button
                        aria-pressed={!audit}
                        onClick={() => setAudit(false)}
                    >
                        Pesanan ({orders.length})
                    </button>
                    <button aria-pressed={audit} onClick={() => setAudit(true)}>
                        Audit Log
                    </button>
                </div>
                <a
                    className="button"
                    href={csvHref}
                >
                    <Download />
                    Audit CSV
                </a>
            </div>
            <div className="stack order-content" key={String(audit)}>
                {!audit && (
                    <div className="row wrap">
                        <b>
                            {active.length} PO aktif ·{" "}
                            {rp(active.reduce((sum, o) => sum + o.total, 0))}
                        </b>
                        <label className="search">
                            <Search />
                            <input
                                type="search"
                                placeholder="Cari PO atau pemasok"
                                aria-label="Cari PO atau pemasok"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </label>
                    </div>
                )}
                {audit && (
                    <div className="row wrap">
                        <label style={{ flex: "1 1 240px" }}>
                            Cari aktivitas
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Nama pegawai, menu, bahan, kode batch atau PO"
                            />
                        </label>
                        <label>
                            Bulan
                            <select
                                value={month}
                                onChange={(e) => setMonth(e.target.value)}
                            >
                                <option value="">Semua bulan</option>
                                {monthNames.map((name, idx) => (
                                    <option
                                        key={name}
                                        value={String(idx + 1).padStart(2, "0")}
                                    >
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Tahun
                            <select
                                value={year}
                                onChange={(e) => setYear(e.target.value)}
                            >
                                <option value="">Semua tahun</option>
                                {years.map((y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                )}
                {audit ? (
                    filtered.length ? (
                        filtered.map(([date, event, , , actor], i) => (
                            <div key={i} className="row ruled wrap">
                                <div style={{ overflowWrap: "anywhere" }}>
                                    <strong>{event}</strong>
                                    <div>{actor}</div>
                                </div>
                                <code>{date} WIB</code>
                            </div>
                        ))
                    ) : (
                        <p>Tidak ada aktivitas yang cocok.</p>
                    )
                ) : !orders.length ? (
                    <div className="empty stack">
                        <h2>Belum ada PO</h2>
                        <p>Pesanan akan muncul setelah misi disetujui.</p>
                        <Link className="button dark" href="/command-center">
                            Tinjau misi pengadaan
                        </Link>
                    </div>
                ) : !orders.some(matches) ? (
                    <p>Tidak ada PO yang cocok.</p>
                ) : (
                    orders.map(
                        (o, i) =>
                            matches(o) && (
                                <div key={o.id} className="poRow ruled">
                                    <div>
                                        <h3>
                                            {o.code} · {o.name}
                                        </h3>
                                        <small>
                                            {remaining(o)
                                                ? o.lines.some(
                                                    (l) => l.received,
                                                )
                                                    ? "Diterima sebagian"
                                                    : "Menunggu barang"
                                                : "Diterima"}{" "}
                                            ·{" "}
                                            {o.message === "FAILED"
                                                ? "Pesan gagal"
                                                : "Pesan simulasi"}
                                        </small>
                                    </div>
                                    <code>{rp(o.total)}</code>
                                    <div className="inline wrap">
                                        {o.message === "FAILED" && (
                                            <button
                                                onClick={() =>
                                                    act("retryMessage", {
                                                        id: i,
                                                    })
                                                }
                                            >
                                                Coba Kirim Lagi
                                            </button>
                                        )}
                                        <button onClick={() => open(i)}>
                                            Pratinjau
                                        </button>
                                        <a
                                            className="button"
                                            href={"/orders/" + o.id + "/pdf"}
                                        >
                                            Unduh PDF
                                        </a>
                                        {remaining(o) && (
                                            <Link
                                                className="button dark"
                                                href={`/orders/${o.id}/receipts/create`}
                                            >
                                                Konfirmasi Barang Diterima
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ),
                    )
                )}
            </div>
            <Modal
                open={!!ids.length}
                wide={!mobile && ids.length > 1}
                title="Pratinjau PO"
                close={() => setIds([])}
            >
                <div className="inline wrap">
                    {orders.map((o, i) => (
                        <button
                            key={i}
                            aria-pressed={(mobile
                                ? ids.slice(-1)
                                : ids
                            ).includes(i)}
                            onClick={() => open(i)}
                        >
                            {o.code}
                        </button>
                    ))}
                </div>
                <div className={ids.length === 2 && !mobile ? "compare" : ""}>
                    {(mobile ? ids.slice(-1) : ids).map((i) => {
                        const o = orders[i];
                        return (
                            <section className="stack po-preview" key={o.id}>
                                <div className="row">
                                    <h3>{o.name}</h3>
                                    <button
                                        aria-label={"Tutup " + o.code}
                                        className="circle"
                                        onClick={() =>
                                            setIds(ids.filter((x) => x !== i))
                                        }
                                    >
                                        <X />
                                    </button>
                                </div>
                                <Lines group={o} items={items} />
                                {o.notes.map((n, k) => (
                                    <p key={k}>Kondisi · {n}</p>
                                ))}
                                <details>
                                    <summary>Detail Teknis Webhook</summary>
                                    <pre>
                                        {JSON.stringify(
                                            {
                                                order: o.code,
                                                status: o.message,
                                                total: o.total,
                                            },
                                            null,
                                            2,
                                        )}
                                    </pre>
                                </details>
                            </section>
                        );
                    })}
                </div>
            </Modal>
        </div>
    );
}
export function Pos({ demoMode, data, items, menu, act, today, role }: Page) {
    const [cart, setCart] = useState(menu.map(() => 0));
    const [category, setCategory] = useState(
        location.search.includes("promo=1") ? 3 : 0,
    );
    const [preview, setPreview] = useState<{
        lines: { item: number; code: string; take: number }[];
        missing: string[];
    } | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        setPreview(null);
        setFailed(false);
        if (!cart.some(Boolean)) return;
        const abort = new AbortController();
        const query = new URLSearchParams();
        cart.forEach((q) => query.append("cart[]", String(q)));
        fetch("/api/sales/preview?" + query, {
            signal: abort.signal,
            headers: { Accept: "application/json" },
        })
            .then((r) => {
                if (!r.ok) throw Error();
                return r.json();
            })
            .then((p) => {
                if (!abort.signal.aborted) setPreview(p);
            })
            .catch(() => {
                if (!abort.signal.aborted) setFailed(true);
            });
        return () => abort.abort();
    }, [cart, data.version]);
    const change = (i: number, d: number) =>
        setCart(
            cart.map((n, k) =>
                k === i ? Math.min(100, Math.max(0, n + d)) : n,
            ),
        );
    const low = items.filter(
        (_, i) =>
            data.batches.reduce(
                (s, b) => s + (b[0] === i && b[3] >= today ? b[1] : 0),
                0,
            ) <= data.materials[i].minimum,
    );
    return (
        <div className="pos">
            <div className="stack">
                <div className="inline wrap">
                    {["Semua", ...menuCategories].map((name, i) => (
                        <button
                            key={name}
                            aria-pressed={category === i}
                            onClick={() => setCategory(i)}
                        >
                            {name}
                        </button>
                    ))}
                </div>
                <div
                    className="pos-catalog stack"
                    key={category}
                    role="region"
                    aria-label="Daftar produk dan transaksi"
                >
                    {!menu.some(
                        (m) =>
                            !category || m[4] === menuCategories[category - 1],
                    ) && <p>Belum ada menu di kategori ini.</p>}
                    <div className="cards">
                        {menu.map(
                            ([name, price, recipe], i) =>
                                (!category ||
                                    category ===
                                    menuCategories.indexOf(menu[i][4]) +
                                    1) && (
                                    <button
                                        className="paper product"
                                        key={name}
                                        onClick={() => change(i, 1)}
                                    >
                                        <MenuArt
                                            photo={menu[i][7]}
                                            recipe={recipe}
                                        />
                                        <b>{name}</b>
                                        <code>{rp(price)}</code>
                                        <div className="product-details">
                                            <small>
                                                {recipeText(
                                                    data,
                                                    items,
                                                    recipe,
                                                )}
                                            </small>
                                            {recipe.some(
                                                (q, k) =>
                                                    q > stock(data, today, k),
                                            ) && (
                                                    <small className="notice">
                                                        Bahan kurang
                                                    </small>
                                                )}
                                        </div>
                                        <Plus />
                                    </button>
                                ),
                        )}
                    </div>
                    <section className="paper pad stack">
                        <h3>Transaksi terakhir</h3>
                        {!data.recent.length && (
                            <p>Belum ada transaksi kasir.</p>
                        )}
                        {data.recent.map(([id, total, date]) => (
                            <div key={id} className="row ruled wrap">
                                <code>#TRX-{id}</code>
                                <small>{date} WIB</small>
                                <b>{rp(total)}</b>
                            </div>
                        ))}
                    </section>
                </div>
            </div>
            <aside className="paper pad stack">
                <h2>Pesanan</h2>
                {!cart.some(Boolean) && (
                    <p>Pilih menu untuk mulai mencatat pesanan.</p>
                )}
                {cart.map(
                    (n, i) =>
                        n > 0 && (
                            <div key={i} className="row">
                                <b>
                                    {menu[i][0]}
                                    <small>{rp(menu[i][1] * n)}</small>
                                </b>
                                <div className="inline">
                                    <button
                                        className="circle"
                                        aria-label="Kurangi"
                                        onClick={() => change(i, -1)}
                                    >
                                        <Minus />
                                    </button>
                                    {n}
                                    <button
                                        className="circle"
                                        aria-label="Tambah"
                                        onClick={() => change(i, 1)}
                                    >
                                        <Plus />
                                    </button>
                                </div>
                            </div>
                        ),
                )}
                <div className="row ruled">
                    Total
                    <code>
                        {rp(cart.reduce((s, n, i) => s + menu[i][1] * n, 0))}
                    </code>
                </div>
                {cart.some(Boolean) && (
                    <div className="ruled" aria-live="polite">
                        <h3>Estimasi FIFO</h3>
                        {preview ? (
                            <>
                                {preview.lines.map((l) => (
                                    <small key={l.code}>
                                        #{l.code} · {items[l.item]} −
                                        {number(l.take)}{" "}
                                        {baseUnit(data, l.item)}
                                    </small>
                                ))}
                                {!!preview.missing.length && (
                                    <p className="notice">
                                        Kurangi pesanan. Stok kurang untuk{" "}
                                        {preview.missing.join(", ")}.
                                    </p>
                                )}
                            </>
                        ) : failed ? (
                            <p>
                                Pratinjau gagal. Ubah jumlah untuk mencoba lagi.
                            </p>
                        ) : (
                            "Menghitung…"
                        )}
                    </div>
                )}
                <button
                    className="dark"
                    disabled={!cart.some(Boolean) || !!preview?.missing.length}
                    onClick={() =>
                        act("sale", { cart }, () => setCart(menu.map(() => 0)))
                    }
                >
                    Catat Pesanan
                </button>
                {demoMode &&
                    role !== "Kasir" &&
                    menu.some((m) => m[6] === 2 && m[0] === "Americano") && (
                        <>
                            <button onClick={() => act("simulate")}>
                                Simulasi 10 Transaksi
                            </button>
                            <small>
                                Simulasi mencatat 10 pesanan Americano.
                            </small>
                        </>
                    )}
                {!!low.length && (
                    <div className="notice">
                        Stok menipis · {low.join(", ")}.{" "}
                        {role === "Kasir" ? (
                            "Hubungi manajer."
                        ) : (
                            <Link href="/command-center">Buka misi</Link>
                        )}
                    </div>
                )}
            </aside>
        </div>
    );
}

export function MenuManager({ menu, items, data, act }: Page) {
    const [selected, setSelected] = useState<number | null>(null);
    const target = menu.find((m) => m[5] === selected);
    const [term, setTerm] = useState("");
    const visible = menu.filter((m) =>
        m[0].toLowerCase().includes(term.trim().toLowerCase()),
    );
    return (
        <section className="paper pad stack menu-manager">
            <div className="row wrap">
                <input
                    type="search"
                    aria-label="Cari menu"
                    placeholder="Cari nama menu"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                />
                <Link className="button yellow" href="/pos/menu/create">
                    <Plus />
                    Tambah Menu
                </Link>
            </div>
            {!visible.length && (
                <p>
                    {menu.length
                        ? "Menu tidak ditemukan. Coba kata lain."
                        : "Belum ada menu. Pilih Tambah Menu untuk mulai."}
                </p>
            )}
            {visible.map(([name, price, recipe, , category, id, , photo]) => (
                <div className="row wrap ruled" key={id}>
                    <div className="inline" style={{ flex: "1 1 320px" }}>
                        <div style={{ width: 84, flexShrink: 0 }}>
                            <MenuArt
                                key={photo}
                                photo={photo}
                                recipe={recipe}
                            />
                        </div>
                        <div style={{ overflowWrap: "anywhere" }}>
                            <h3>{name}</h3>
                            <b>{rp(price)}</b> · {category}
                            <small>{recipeText(data, items, recipe)}</small>
                        </div>
                    </div>
                    <div className="inline">
                        <Link
                            className="button"
                            aria-label={"Edit " + name}
                            href={`/pos/menu/${id}/edit`}
                        >
                            <Pencil />
                            Edit
                        </Link>
                        <button
                            aria-label={"Hapus " + name}
                            onClick={() => setSelected(id)}
                        >
                            <Trash2 />
                            Hapus
                        </button>
                    </div>
                </div>
            ))}
            {target && (
                <Modal open title="Hapus menu?" close={() => setSelected(null)}>
                    <p>
                        <strong>{target[0]}</strong> akan dihapus dari Kasir
                        Mini dan perencanaan berikutnya. Riwayat transaksi tetap
                        tersimpan.
                    </p>
                    <div className="inline">
                        <button onClick={() => setSelected(null)}>Batal</button>
                        <button
                            className="dark"
                            onClick={() => {
                                setSelected(null);
                                act("deleteMenu", { id: target[5] });
                            }}
                        >
                            Hapus
                        </button>
                    </div>
                </Modal>
            )}
        </section>
    );
}

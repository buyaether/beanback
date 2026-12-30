import { useState, useEffect } from "react";
import { Link } from "@inertiajs/react";
import {
    Plus,
    Minus,
    Search,
    Coffee,
    Trash2,
    Pencil,
    Download,
    RotateCcw,
    X,
    Store,
} from "lucide-react";
import { Modal, Art, Lines, rp, number, type Page, type Order } from "./ui";
export function Inventory({ items, data, today, menu }: Page) {
    const [filter, setFilter] = useState("Semua"),
        [term, setTerm] = useState(""),
        [modal, setModal] = useState("");
    const rows = data.batches.map(([i, q, code, date]) => ({
        i,
        q,
        code,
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
    const critical = rows.filter((r) => r.status === "Hampir basi").length;
    const result = rows.filter(
        (r) =>
            (filter === "Semua" || r.status === filter) &&
            (items[r.i] + r.code).toLowerCase().includes(term.toLowerCase()),
    );
    return (
        <div className="stack">
            <div className="row wrap">
                <div className="inline wrap">
                    <button onClick={() => setModal("recipes")}>
                        Resep & promo
                    </button>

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
            <section className="paper pad stack">
                <div className="row wrap">
                    <div className="inline wrap">
                        {[
                            "Semua",
                            "Aman",
                            "Hampir basi",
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
                        <span className="pill">{r.status}</span>
                    </div>
                ))}
                {!result.length && <p>Tidak ada batch yang cocok.</p>}
            </section>
            {modal && (
                <Modal title="Resep & promo" close={() => setModal("")}>
                    {menu.map(([name, , recipe]) => (
                        <div key={name}>
                            <b>{name}</b>
                            <small>
                                {recipe
                                    .map((qty, i) =>
                                        qty
                                            ? items[i] +
                                              " " +
                                              qty +
                                              " " +
                                              (i < 2
                                                  ? "mL"
                                                  : i === 2
                                                    ? "g"
                                                    : "pcs")
                                            : "",
                                    )
                                    .filter(Boolean)
                                    .join(" · ")}
                            </small>
                        </div>
                    ))}
                </Modal>
            )}
        </div>
    );
}
export function Suppliers({ data, act, items }: Page) {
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
                    <button onClick={() => set("Reset katalog")}>
                        <RotateCcw />
                        Reset katalog
                    </button>

                    <Link className="button dark" href="/suppliers/create">
                        <Plus />
                        Tambah Pemasok
                    </Link>
                </div>
            </div>
            <div className="cards">
                {data.suppliers.map(
                    ([name, city, days, fee, list, active, category], i) => (
                        <section key={i} className="paper pad stack">
                            <div className="inline">
                                {list.length ? (
                                    <Art i={list[0][0]} />
                                ) : (
                                    <Store />
                                )}
                                <div>
                                    <h2>{name}</h2>
                                    <small>
                                        {category} · {city} · {days} hari ·
                                        Ongkir {rp(fee)}
                                    </small>
                                </div>
                            </div>
                            <label className="inline">
                                <input
                                    type="checkbox"
                                    checked={!active}
                                    onChange={() => act("toggle", { id: i })}
                                />
                                Stok Habis / Slot Penuh
                            </label>
                            {list.map((row) => (
                                <div key={row[0]} className="row ruled">
                                    <div>
                                        <b>{items[row[0]]}</b>
                                        <small>
                                            {rp(row[1])}/
                                            {data.materials[row[0]].unit} · MOQ{" "}
                                            {row[2]} · Kelipatan {row[3]}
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
                                                "Hapus item " + items[row[0]]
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
                    ),
                )}
            </div>
            {popup && (
                <Modal title={popup} close={close}>
                    {popup === "Reset katalog" ? (
                        <>
                            <p>
                                Perubahan pada seluruh katalog pemasok akan
                                hilang.
                            </p>
                            <button
                                onClick={() => act("catalogReset", {}, close)}
                            >
                                Pulihkan katalog awal
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() =>
                                act("delete", { id, item: entry![0] }, close)
                            }
                        >
                            Hapus {items[entry![0]]}
                        </button>
                    )}
                </Modal>
            )}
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
    const [query, setQuery] = useState("");
    const filtered = data.log.filter(([, event]) =>
        event.toLowerCase().includes(query.toLowerCase()),
    );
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
                    href={
                        "/audit.csv?q=" + encodeURIComponent(audit ? query : "")
                    }
                >
                    <Download />
                    Audit CSV
                </a>
            </div>
            {audit && (
                <label>
                    Cari aktivitas
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Nama bahan, kode PO, atau peristiwa"
                    />
                </label>
            )}
            {audit ? (
                filtered.length ? (
                    filtered.map(([date, event], i) => (
                        <div key={i} className="row ruled">
                            <code>{date}</code>
                            {event}
                        </div>
                    ))
                ) : (
                    <p>Tidak ada aktivitas yang cocok.</p>
                )
            ) : !orders.length ? (
                <div className="empty stack">
                    <h2>Belum ada PO</h2>
                    <p>Pesanan akan muncul setelah misi disetujui.</p>
                    <Link className="button dark" href="/">
                        Tinjau misi pengadaan
                    </Link>
                </div>
            ) : (
                orders.map((o, i) => (
                    <div key={o.id} className="row ruled wrap">
                        <div>
                            <h3>
                                {o.code} · {o.name}
                            </h3>
                            <small>
                                {remaining(o)
                                    ? o.lines.some((l) => l.received)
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
                                        act("retryMessage", { id: i })
                                    }
                                >
                                    Coba Kirim Lagi
                                </button>
                            )}
                            <button onClick={() => open(i)}>Pratinjau</button>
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
                ))
            )}
            {!!ids.length && (
                <Modal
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
                    <div
                        className={ids.length === 2 && !mobile ? "compare" : ""}
                    >
                        {(mobile ? ids.slice(-1) : ids).map((i) => {
                            const o = orders[i];
                            return (
                                <section className="stack" key={i}>
                                    <div className="row">
                                        <h3>{o.name}</h3>
                                        <button
                                            aria-label={"Tutup " + o.code}
                                            className="circle"
                                            onClick={() =>
                                                setIds(
                                                    ids.filter((x) => x !== i),
                                                )
                                            }
                                        >
                                            <X />
                                        </button>
                                    </div>
                                    <Lines group={o} items={items} />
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
            )}
        </div>
    );
}
export function Pos({ data, items, menu, act, today }: Page) {
    const [cart, setCart] = useState(menu.map(() => 0));
    const change = (i: number, d: number) =>
        setCart(cart.map((n, k) => (k === i ? Math.max(0, n + d) : n)));
    const low = items.filter(
        (_, i) =>
            data.batches.reduce(
                (s, b) => s + (b[0] === i && b[3] >= today ? b[1] : 0),
                0,
            ) <= data.materials[i].minimum,
    );
    return (
        <div className="pos">
            <div className="cards">
                {menu.map(([name, price], i) => (
                    <button
                        className="paper product"
                        key={name}
                        onClick={() => change(i, 1)}
                    >
                        {i < 4 ? (
                            <Coffee size={36} />
                        ) : (
                            <Art i={i === 4 ? 3 : 4} />
                        )}
                        <b>{name}</b>
                        <code>{rp(price)}</code>
                        <Plus />
                    </button>
                ))}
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
                                <b>{menu[i][0]}</b>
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
                <button
                    className="dark"
                    disabled={!cart.some(Boolean)}
                    onClick={() =>
                        act("sale", { cart }, () => setCart(menu.map(() => 0)))
                    }
                >
                    Catat Pesanan
                </button>
                <button onClick={() => act("simulate")}>
                    Simulasi 10 Transaksi
                </button>
                <small>Simulasi mencatat 10 pesanan Americano.</small>
                {!!low.length && (
                    <div className="notice">
                        Stok menipis · {low.join(", ")}.{" "}
                        <Link href="/">Buka misi</Link>
                    </div>
                )}
            </aside>
        </div>
    );
}

import "../css/app.css";
import { createInertiaApp, Link, router } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
    CloudRain,
    RotateCcw,
    Menu,
    Store,
    ArrowUpRight,
    FlaskConical,
} from "lucide-react";
import { Modal, Brand, type Props, type Page } from "./ui";
import { Command } from "./Command";
import { Inventory, Suppliers, Orders, Pos } from "./Modules";
import { EntryPage, formTitles, type Entry } from "./EntryPage";

const paths = ["/", "/inventory", "/suppliers", "/orders", "/pos"];
const titles = [
    "Command Center",
    "Stok & Batch",
    "Pemasok",
    "PO & Audit Log",
    "Kasir Mini",
];
function Workspace(props: Props & { entry: Entry | null }) {
    const { path, data, entry } = props;
    const index = paths.indexOf(path);
    const Current = [Command, Inventory, Suppliers, Orders, Pos][index];
    const [modal, setModal] = useState("");
    const [message, setMessage] = useState("");
    const busy = useRef(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        document.title =
            (entry ? formTitles[entry.form] : titles[index]) + " · BeanBack";
    }, [index, entry]);
    useEffect(() => {
        if (message) {
            const id = setTimeout(() => setMessage(""), 4500);
            return () => clearTimeout(id);
        }
    }, [message]);
    const act: Page["act"] = (action, values = {}, done) => {
        if (busy.current) return;
        busy.current = true;
        setError("");
        setLoading(true);
        router.post(
            "/demo",
            { action, version: data.version, ...values },
            {
                headers: { "Idempotency-Key": data.version + "-" + action },
                preserveScroll: entry ? "errors" : action !== "reset",
                preserveState: action !== "reset",
                onSuccess: (page) => {
                    done?.();
                    const next = page.props.data as Props["data"];
                    if (!["plan", "step", "retry"].includes(action))
                        setMessage(next.log[0]?.[1] ?? "Demo dipulihkan");
                },
                onError: (errors) => {
                    setError(Object.values(errors).join(" "));
                },
                onFinish: () => {
                    busy.current = false;
                    setLoading(false);
                },
            },
        );
    };
    const links = paths.map((p, i) => (
        <Link
            key={p}
            href={p}
            aria-current={path === p ? "page" : undefined}
            onClick={() => setModal("")}
        >
            {titles[i]}
        </Link>
    ));
    return (
        <>
            <header className="top">
                <nav>{links.slice(0, 4)}</nav>
                <button
                    className="hamburger circle"
                    aria-label="Buka navigasi"
                    onClick={() => setModal("nav")}
                >
                    <Menu />
                </button>
                <Link className="brand" href="/">
                    <Brand />
                    BeanBack
                </Link>
                <div className="inline meta">
                    <span className="inline">
                        <FlaskConical />
                        Data Simulasi
                    </span>
                    <span className="weather inline">
                        <CloudRain />
                        {data.plan.weather?.source === "Open-Meteo"
                            ? "Bogor · Live"
                            : "Bogor"}
                    </span>
                    <button
                        onClick={() => setModal("reset")}
                        aria-label="Reset Demo"
                    >
                        <RotateCcw />
                        <span>Reset Demo</span>
                    </button>
                </div>
            </header>
            <main>
                <div className="mobile-meta">
                    <FlaskConical />
                    Data Simulasi ·{" "}
                    {data.plan.weather?.source === "Open-Meteo"
                        ? "Bogor · Live"
                        : "Bogor"}
                </div>
                {entry ? (
                    <EntryPage
                        {...props}
                        entry={entry}
                        parent={titles[index]}
                        busy={loading}
                        serverError={error}
                        save={act}
                    />
                ) : (
                    <>
                        <div className="pageTitle row">
                            <h1>{titles[index]}</h1>
                            {index !== 4 ? (
                                <Link className="button" href="/pos">
                                    <Store />
                                    Kasir Mini <ArrowUpRight />
                                </Link>
                            ) : (
                                <Link className="button" href="/">
                                    Misi <ArrowUpRight />
                                </Link>
                            )}
                        </div>
                        {error && (
                            <p role="alert" className="notice">
                                {error}
                            </p>
                        )}
                        <Current key={path} {...props} act={act} />
                    </>
                )}
            </main>
            {modal === "nav" && (
                <Modal title="Navigasi" close={() => setModal("")}>
                    <nav className="stack">{links}</nav>
                    <p>
                        Data Simulasi ·{" "}
                        {data.plan.weather?.source === "Open-Meteo"
                            ? "Bogor · Live"
                            : "Bogor"}
                    </p>
                </Modal>
            )}
            {modal === "reset" && (
                <Modal title="Reset Demo?" close={() => setModal("")}>
                    <p>
                        Seluruh perubahan stok, katalog, misi, dan pesanan pada
                        sesi ini akan diganti dengan data awal.
                    </p>
                    <div className="inline">
                        <button onClick={() => setModal("")}>Batal</button>
                        <button className="dark" onClick={() => act("reset")}>
                            Reset Demo
                        </button>
                    </div>
                </Modal>
            )}
            {(message || loading) && (
                <div role="status" className="toast">
                    {loading ? "Memproses…" : message}
                </div>
            )}
        </>
    );
}
void createInertiaApp({
    resolve: () => Workspace,
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});

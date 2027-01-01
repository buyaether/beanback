import "../css/app.css";
import { createInertiaApp, Link, router } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
    UserRound,
    Settings,
    RotateCcw,
    Menu,
    Store,
    ArrowUpRight,
} from "lucide-react";
import { Modal, SelectionLine, type Props, type Page } from "./ui";
import { Chat, ChatPanel } from "./Chat";
import { Command } from "./Command";
import { Inventory, Suppliers, Orders, Pos, MenuManager } from "./Modules";
import { EntryPage, formTitles, type Entry } from "./EntryPage";

// Tindakan keyboard harus langsung terlihat, termasuk saat dialog terbuka.
document.addEventListener(
    "keydown",
    () => {
        document.documentElement.dataset.keyboard = "";
    },
    true,
);
function usePointerMotion() {
    if (document.documentElement.hasAttribute("data-keyboard"))
        delete document.documentElement.dataset.keyboard;
}
document.addEventListener("pointerdown", usePointerMotion, true);
document.addEventListener("pointermove", usePointerMotion, true);

const paths = [
    "/command-center",
    "/inventory",
    "/suppliers",
    "/orders",
    "/pos",
];
const titles = [
    "Command Center",
    "Stok & Batch",
    "Pemasok",
    "PO & Audit Log",
    "Kasir Mini",
    "Tanya AI",
    "Kelola Menu",
];
function Navbar({
    path,
    role,
    hasPhoto,
    accountName,
    reset,
}: {
    path: string;
    role: Props["role"];
    hasPhoto: boolean;
    accountName: Props["accountName"];
    reset?: () => void;
}) {
    const [panel, setPanel] = useState("");
    const close = () => setPanel("");
    const cashier = role === "Kasir";
    const menu = (
        <>
            {!cashier && (
                <a
                    href="/dashboard"
                    aria-current={path === "/dashboard" ? "page" : undefined}
                >
                    Dashboard
                </a>
            )}
            {paths.map((url, i) => {
                if (cashier && i !== 4) return null;
                const PageLink = reset ? Link : "a";
                return (
                    <PageLink
                        key={url}
                        href={url}
                        onClick={close}
                        aria-current={path === url ? "page" : undefined}
                    >
                        {titles[i]}
                    </PageLink>
                );
            })}
        </>
    );
    const photo = hasPhoto ? (
        <img className="profile-photo" src="/profile/photo" alt="" />
    ) : null;
    const account = role ? (
        <>
            <a className="button" href="/profile">
                Profil
            </a>
            <button type="submit" form="logout">
                Keluar
            </button>
        </>
    ) : (
        <>
            <a href="/login" className="button">
                Masuk
            </a>
        </>
    );
    return (
        <>
            <header className="top">
                <button
                    className="hamburger circle"
                    aria-label="Buka navigasi"
                    onClick={() => setPanel("nav")}
                >
                    <Menu />
                </button>
                <a className="brand" href={cashier ? "/pos" : "/dashboard"}>
                    <img src="/beanback.svg" alt="" width="40" height="40" />
                    BeanBack
                </a>
                <nav aria-label="Utama">
                    {menu}
                    {(paths.includes(path) || path === "/dashboard") && (
                        <SelectionLine navigation active={path} />
                    )}
                </nav>
                <div className="inline meta">
                    {!role && reset && (
                        <button
                            className="circle"
                            title="Reset Demo"
                            aria-label="Reset Demo"
                            onClick={reset}
                        >
                            <RotateCcw />
                        </button>
                    )}
                    {role ? (
                        <button
                            aria-label="Menu akun"
                            onClick={() => setPanel("account")}
                        >
                            {photo ?? <UserRound />}
                            <span>{role}</span>
                        </button>
                    ) : (
                        <div className="inline guest-links">{account}</div>
                    )}
                    {role === "Owner" && (
                        <a
                            href="/settings"
                            className="button circle"
                            aria-label="Pengaturan toko"
                            title="Pengaturan toko"
                        >
                            <Settings />
                        </a>
                    )}
                </div>
            </header>
            <Modal
                open={!!panel}
                title={panel === "account" ? "Akun" : "Navigasi"}
                close={close}
            >
                {panel === "nav" && (
                    <nav className="stack" aria-label="Utama">
                        {menu}
                    </nav>
                )}
                {panel === "account" && role && (
                    <div className="account-summary">
                        {photo ?? (
                            <span aria-hidden="true">
                                {accountName
                                    ?.trim()
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((word) => Array.from(word)[0])
                                    .join("")
                                    .toUpperCase()}
                            </span>
                        )}
                        <div>
                            <strong>{accountName}</strong>
                            <div>Peran · {role}</div>
                        </div>
                    </div>
                )}
                <div className="inline wrap ruled">{account}</div>
            </Modal>
        </>
    );
}
const preview = document.querySelector<HTMLImageElement>(
    ".profile-preview img",
);
const picker = document.querySelector<HTMLInputElement>('input[name="photo"]');
if (preview && picker) {
    const remove = document.querySelector<HTMLInputElement>(
        'input[name="remove_photo"]',
    );
    const saved = preview.getAttribute("src");
    let url: string | undefined;
    function refreshPreview(image: HTMLImageElement, input: HTMLInputElement) {
        if (url) URL.revokeObjectURL(url);
        const file = input.files?.[0];
        url = file ? URL.createObjectURL(file) : undefined;
        const src = remove?.checked ? null : url || saved;
        image.hidden = !src;
        if (src) image.src = src;
        else image.removeAttribute("src");
    }
    preview.onerror = () => {
        preview.hidden = true;
    };
    picker.onchange = () => {
        if (remove) remove.checked = false;
        refreshPreview(preview, picker);
    };
    if (remove)
        remove.onchange = () => {
            if (remove.checked) picker.value = "";
            refreshPreview(preview, picker);
        };
}

const portal = document.getElementById("portal-navigation");
if (portal)
    createRoot(portal).render(
        <Navbar
            path={location.pathname}
            hasPhoto={portal.dataset.photo === "1"}
            accountName={portal.dataset.name || null}
            role={(portal.dataset.role || null) as Props["role"]}
        />,
    );

function Workspace(props: Props & { entry: Entry | null }) {
    const { path, data, entry } = props;
    const index =
        path === "/chat" ? 5 : path === "/pos/menu" ? 6 : paths.indexOf(path);
    const Current = [
        Command,
        Inventory,
        Suppliers,
        Orders,
        Pos,
        Chat,
        MenuManager,
    ][index];
    const [modal, setModal] = useState("");
    const [message, setMessage] = useState("");
    const [showMessage, setShowMessage] = useState(false);
    const busy = useRef(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        document.title =
            (entry ? formTitles[entry.form] : titles[index]) + " · BeanBack";
    }, [index, entry]);
    useEffect(() => {
        if (showMessage && !loading) {
            const id = setTimeout(() => setShowMessage(false), 4500);
            return () => clearTimeout(id);
        }
    }, [showMessage, message, loading]);
    const act: Page["act"] = (action, values = {}, done) => {
        if (busy.current) return;
        busy.current = true;
        setError("");
        setLoading(true);
        setShowMessage(false);
        // Misi sudah menampilkan langkah aktual. Hindari notifikasi yang berkedip.
        const mission = ["step", "plan", "retry"].includes(action);
        let completed = false;
        const timer =
            action === "step"
                ? undefined
                : setTimeout(() => {
                      setMessage("Memproses…");
                      setShowMessage(true);
                  }, 220);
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
                    if (!mission) {
                        completed = true;
                        setMessage(next.log[0]?.[1] ?? "Demo dipulihkan");
                        setShowMessage(true);
                    }
                },
                onError: (errors) => {
                    setError(Object.values(errors).join(" "));
                },
                onFinish: () => {
                    busy.current = false;
                    clearTimeout(timer);
                    if (!completed) setShowMessage(false);
                    setLoading(false);
                },
            },
        );
    };
    const cashier = props.role === "Kasir";
    return (
        <>
            <Navbar
                path={path}
                role={props.role}
                hasPhoto={props.hasPhoto}
                accountName={props.accountName}
                reset={() => setModal("reset")}
            />
            <main key={[path, entry?.form, entry?.id, entry?.item].join("/")}>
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
                        <div className="pageTitle row wrap">
                            <h1>{titles[index]}</h1>
                            <div className="page-tools">
                                {cashier ? (
                                    <a href="/profile">Profil Kasir</a>
                                ) : index === 4 ? (
                                    <Link className="button" href="/pos/menu">
                                        <Store />
                                        Kelola Menu
                                    </Link>
                                ) : index === 0 ? (
                                    <>
                                        <span className="summary">
                                            {data.plan.days} hari ·{" "}
                                            {data.plan.groups.length} pemasok ·
                                            Anggaran Rp
                                            {data.plan.budget.toLocaleString(
                                                "id-ID",
                                            )}
                                        </span>
                                    </>
                                ) : index !== 4 && index !== 5 ? (
                                    <Link className="button" href="/pos">
                                        <Store />
                                        Kasir Mini <ArrowUpRight />
                                    </Link>
                                ) : (
                                    <Link
                                        className="button"
                                        href="/command-center"
                                    >
                                        Misi <ArrowUpRight />
                                    </Link>
                                )}
                            </div>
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
            {!cashier && !entry && index !== 5 && (
                <ChatPanel key={path + data.version} />
            )}

            <Modal
                open={modal === "reset"}
                title="Reset Demo?"
                close={() => setModal("")}
            >
                <p>
                    Seluruh perubahan stok, katalog, misi, dan pesanan pada sesi
                    ini akan diganti dengan data awal.
                </p>
                <div className="inline">
                    <button onClick={() => setModal("")}>Batal</button>
                    <button className="dark" onClick={() => act("reset")}>
                        Reset Demo
                    </button>
                </div>
            </Modal>
            <div role="status" className="toast" data-visible={showMessage}>
                {message}
            </div>
        </>
    );
}
if (document.getElementById("app"))
    void createInertiaApp({
        resolve: () => Workspace,
        setup({ el, App, props }) {
            createRoot(el).render(<App {...props} />);
        },
    });

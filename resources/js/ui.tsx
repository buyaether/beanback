import { useState, useRef, useLayoutEffect, type ReactNode } from "react";
import { X } from "lucide-react";

// Inertia memasang ulang header saat berpindah halaman. Simpan hanya posisi
// garis terakhir, tanpa mempertahankan state formulir atau halaman lama.
let lastNavPosition = "";
export function SelectionLine({
    active,
    navigation = false,
}: {
    active: string | number;
    navigation?: boolean;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
        const line = ref.current!;
        const group = line.parentElement!;
        const target = group.querySelector<HTMLElement>(
            '[aria-current="page"], [aria-pressed="true"]',
        );
        if (!target) return;
        const place = () => {
            if (!target.offsetWidth) return;
            const position =
                "translateX(" +
                target.offsetLeft +
                "px) scaleX(" +
                target.offsetWidth +
                ")";
            if (
                navigation &&
                !line.style.transform &&
                lastNavPosition &&
                lastNavPosition !== position
            ) {
                line.style.transform = lastNavPosition;
                // Tetapkan posisi awal sebelum transisi CSS ke tautan baru.
                line.getBoundingClientRect();
            }
            line.style.transform = position;
            if (navigation) lastNavPosition = position;
        };
        place();
        const observer = new ResizeObserver(place);
        observer.observe(group);
        observer.observe(target);
        return () => observer.disconnect();
    }, [active, navigation]);
    return <span className="selection-line" ref={ref} aria-hidden="true" />;
}

export type Line = {
    unit: string;
    pack: number;
    eta?: string;
    i: number;
    qty: number;
    price: number;
    min: number;
    received: number;
    options: {
        name: string;
        qty: number;
        cost: number;
        price: number;
        min: number;
        pack: number;
        reason: string;
    }[];
};
export type Group = {
    supplier: number;
    name: string;
    total: number;
    shipping: number;
    lines: Line[];
};
export type Order = Group & {
    notes: string[];
    lastReceipt: string | null;
    code: string;
    id: string;
    date: string;
    message: string;
};
export type Plan = {
    targets?: Record<number, number>;
    parent?: string;
    averages?: Record<string, number>;
    weatherMode?: string;
    id: string;
    step: number;
    trace: { step: number; tool: string; result: unknown; ms?: number }[];
    period?: string;
    agent?: string;
    change?: string;
    weather?: { label: string; source: string };
    replans: string[];
    needs: Record<number, { first: string; qty: number; unit: string }>;
    comparison?: {
        supplier: string;
        saving: number;
        extra: number;
        value: number;
    } | null;
    goal: string;
    budget: number;
    days: number;
    total: number;
    time: string;
    groups: Group[];
    note: string;
    status: string;
    missing: string[];
    analysis: number[][];
};
export type Props = {
    demoMode: boolean;
    hasPhoto: boolean;
    accountName: string | null;
    role: "Owner" | "Manager" | "Kasir" | null;
    path: string;
    items: string[];
    today: string;
    menu: [
        name: string,
        price: number,
        recipe: number[],
        rain: number,
        category: string,
        id: number,
        slot: number,
        photo: number,
    ][];
    data: {
        plan: Plan;
        version: string;
        defaultWeather: string;
        materials: {
            unit: string;
            minimum: number;
            warning: number;
            lifetime: number;
        }[];
        incoming: [number, number, string][];
        history: Plan[];
        orders: Order[];
        log: [string, string, (string | null)?, (string | null)?, string?][];
        recent: [number, number, string][];
        batches: [number, number, string, string, string | null, number][];
        suppliers: [
            string,
            string,
            number,
            number,
            [number, number, number, number][],
            boolean,
            string,
            string | null,
            string | null,
        ][];
    };
};
export type Page = Props & {
    act: (
        action: string,
        values?: Record<string, string | number | number[] | (string | null)[]>,
        done?: () => void,
    ) => void;
};
export const rp = (amount: number) => "Rp" + amount.toLocaleString("id-ID");

export const number = (v: number) => v.toLocaleString("id-ID");
export function Modal({
    open,
    title,
    close,
    children,
    wide = false,
    drawer = false,
}: {
    open: boolean;
    title: string;
    close: () => void;
    children: ReactNode;
    wide?: boolean;
    drawer?: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    // Hanya simpan tampilan terakhir selama transisi keluar native.
    const [last, setLast] = useState<{
        children: ReactNode;
        title: string;
        wide: boolean;
    } | null>(null);
    useLayoutEffect(() => {
        if (open) setLast({ children, title, wide });
    }, [open, children, title, wide]);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (open) {
            const trigger = document.activeElement;
            el.showModal();
            return () => {
                el.close();
                if (trigger instanceof HTMLElement && trigger.isConnected)
                    trigger.focus({ preventScroll: true });
            };
        }

        // Fokus dan akses halaman sudah pulih meski animasi dibatalkan.
        let cancelled = false;
        Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(
            () => {
                if (!cancelled) setLast(null);
            },
        );
        return () => {
            cancelled = true;
        };
    }, [open]);
    const view = open ? { children, title, wide } : last;
    if (!view) return null;
    return (
        <dialog
            className={drawer ? "drawer" : view.wide ? "wide" : ""}
            ref={ref}
            inert={!open}
            aria-label={view.title}
            onCancel={close}
            onClick={(e) => {
                if (e.target === e.currentTarget) close();
            }}
        >
            <div className="pad stack">
                <div className="row">
                    <h2>{view.title}</h2>
                    <button
                        className="circle"
                        aria-label="Tutup"
                        onClick={close}
                    >
                        <X />
                    </button>
                </div>
                {view.children}
            </div>
        </dialog>
    );
}
// Gunakan identitas katalog yang sama pada kartu dan Order Slip.
export function SupplierArt({
    supplier,
}: {
    supplier?: Props["data"]["suppliers"][number];
}) {
    return <Art i={supplier?.[4][0]?.[0]} />;
}

export const menuCategories = ["Kopi", "Pastry", "Paket Promo", "Non-Kopi"];
export const menuPhotos: Record<string, string> = {
    "Caffè Latte": "caffe-latte",
    "Oat Latte": "oat-latte",
    Americano: "americano",
    Cappuccino: "cappuccino",
    "Butter Croissant": "butter-croissant",
    "Pain au Chocolat": "pain-au-chocolat",
    "Paket Pagi Hujan": "paket-pagi-hujan",
    "Paket Sore Hangat": "paket-sore-hangat",
};

export function MenuArt({
    photo,
    recipe,
}: {
    photo: number;
    recipe: number[];
}) {
    const image = Object.values(menuPhotos)[photo];
    const [failed, setFailed] = useState(false);
    if (image && !failed) {
        return (
            <img
                className="menu-photo"
                src={`/menu/${image}.webp`}
                alt=""
                width={504}
                height={378}
                onError={() => setFailed(true)}
            />
        );
    }
    const pastry = recipe[3] ? 3 : recipe[4] ? 4 : undefined;
    if (!recipe[2]) return <Art i={pastry} />;
    return (
        <span className="menu-art" aria-hidden="true">
            <Art
                i="coffee"
                milk={recipe[1] ? "oat" : recipe[0] ? "fresh" : undefined}
            />
            {pastry !== undefined && <Art i={pastry} />}
        </span>
    );
}

export function Art({
    i,
    milk,
}: {
    i?: number | "coffee";
    milk?: "fresh" | "oat";
}) {
    return (
        <svg
            className="art"
            viewBox="0 0 72 64"
            fill="white"
            stroke="#201d19"
            strokeWidth="2.1"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <ellipse
                cx="36"
                cy="56"
                rx="25"
                ry="3"
                fill="#e7dfcf"
                stroke="none"
            />
            {i === "coffee" ? (
                <g>
                    <path d="M52 22C71 17 69 42 51 41" fill="#fcf7ea" />
                    <path
                        d="M12 20H54Q55 51 38 51H28Q12 50 12 20Z"
                        fill={milk === "oat" ? "#e9cca2" : "#fff9ed"}
                    />
                    <ellipse
                        cx="33"
                        cy="20"
                        rx="21"
                        ry="6"
                        fill={milk ? "#925933" : "#472d20"}
                    />
                    {milk && (
                        <path
                            d="M25 20Q29 15 33 19Q37 15 41 20L33 23Z"
                            stroke="none"
                            fill="#fff9ed"
                        />
                    )}
                    <path
                        d="M11 50Q33 58 56 50M27 10Q23 7 27 4M38 10Q34 7 38 4"
                        fill="none"
                    />
                </g>
            ) : i === 0 || i === 1 ? (
                <g transform="rotate(-9 36 34)">
                    <path
                        d="M19 21L28 10H48L54 22V53L40 57L19 53Z"
                        fill={i === 1 ? "#e9cca2" : "#fcf7ea"}
                    />
                    <path d="M19 21L40 24L48 12M40 24V57M40 24L54 22M28 10V6H48V11Z" />
                    <path d="M19 44L40 48V56L19 53Z" fill="#24221f" />
                    <path fill="#fff" d="M30 28Q18 40 29 42Q39 41 30 28Z" />
                    <path d="M45 34L50 30M45 41L50 37M45 48L50 44" />
                </g>
            ) : i === 2 ? (
                <g transform="rotate(8 35 32)">
                    <path
                        fill="#e9cca2"
                        d="M17 7H53L51 15L57 50L53 56H15L19 16Z"
                    />
                    <path d="M19 13H51M16 49H48L51 16M48 49L53 56M22 10H38" />
                    <circle cx="34" cy="32" r="12" />
                    <ellipse
                        cx="34"
                        cy="32"
                        rx="5"
                        ry="8"
                        fill="#29231e"
                        transform="rotate(40 34 32)"
                    />
                    <path
                        d="M39 26C32 28 37 36 29 38"
                        stroke="white"
                        strokeWidth="1.4"
                    />
                </g>
            ) : i === 3 ? (
                <g fill="#f2c692" transform="rotate(10 36 34)">
                    <path d="M17 24Q2 32 9 52Q11 57 24 39H48Q65 61 64 49Q68 26 53 24Z" />
                    <path d="M27 14Q4 17 15 40L32 34M46 14Q69 17 57 40L40 34" />
                    <path d="M21 16Q35 5 51 16L44 36Q36 42 27 36Z" />
                    <path d="M27 18L29 25M44 18L42 23M18 23Q15 26 18 31M55 23L56 27M12 41L11 45" />
                </g>
            ) : i === 4 ? (
                <g transform="rotate(-10 36 32)" fill="#f2c692">
                    <path d="M11 38Q10 16 24 14H53Q65 15 61 41L48 50H19Q10 49 11 38Z" />
                    <path
                        d="M12 35Q14 29 22 30H42Q53 30 49 49H19Q9 47 12 35Z"
                        fill="#ffdfac"
                    />
                    <path d="M23 20L31 24M35 19L43 23M47 18L54 22" />
                    <g fill="#633c2b">
                        <circle cx="22" cy="40" r="4" />
                        <circle cx="40" cy="40" r="4" />
                    </g>
                </g>
            ) : (
                <g fill="#f3dfc5">
                    <path d="M13 19L36 9L59 19V44L36 55L13 44Z" />
                    <path
                        d="M13 19L36 30L59 19M36 30V55M25 14L48 25V36"
                        fill="none"
                    />
                </g>
            )}
        </svg>
    );
}
export function Lines({ group, items }: { group: Group; items: string[] }) {
    return (
        <div className="stack">
            {group.lines.map((l) => (
                <div key={l.i} className="row">
                    <span>
                        {items[l.i]} · {l.qty} {l.unit} × {rp(l.price)}
                    </span>
                    <code>{rp(l.qty * l.price)}</code>
                </div>
            ))}
            <div className="row">
                Ongkir<code>{rp(group.shipping)}</code>
            </div>
            <div className="row ruled">
                <b>Total</b>
                <code>{rp(group.total)}</code>
            </div>
        </div>
    );
}

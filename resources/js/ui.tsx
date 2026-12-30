import { useRef, useLayoutEffect, type ReactNode } from "react";
import { X } from "lucide-react";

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
    name: string;
    total: number;
    shipping: number;
    lines: Line[];
};
export type Order = Group & {
    code: string;
    id: string;
    date: string;
    message: string;
};
export type Plan = {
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
    path: string;
    items: string[];
    today: string;
    menu: [string, number, number[]][];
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
        log: [string, string][];
        batches: [number, number, string, string][];
        suppliers: [
            string,
            string,
            number,
            number,
            [number, number, number, number][],
            boolean,
            string,
        ][];
    };
};
export type Page = Props & {
    act: (
        action: string,
        values?: Record<string, string | number | number[]>,
        done?: () => void,
    ) => void;
};
export const rp = (amount: number) => "Rp" + amount.toLocaleString("id-ID");

export const number = (v: number) => v.toLocaleString("id-ID");
export function Modal({
    title,
    close,
    children,
    wide = false,
    drawer = false,
}: {
    title: string;
    close: () => void;
    children: ReactNode;
    wide?: boolean;
    drawer?: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useLayoutEffect(() => {
        const el = ref.current!;
        const trigger = document.activeElement as HTMLElement;
        el.showModal();
        return () => {
            el.close();
            trigger?.focus({ preventScroll: true });
        };
    }, []);
    return (
        <dialog
            className={drawer ? "drawer" : wide ? "wide" : ""}
            ref={ref}
            aria-label={title}
            onCancel={close}
            onClick={(e) => {
                if (e.target === e.currentTarget) close();
            }}
        >
            <div className="pad stack">
                <div className="row">
                    <h2>{title}</h2>
                    <button
                        className="circle"
                        aria-label="Tutup"
                        onClick={close}
                    >
                        <X />
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}
export function Brand() {
    return (
        <svg
            width="40"
            height="40"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <g transform="rotate(-10 24 24)">
                <path fill="white" d="M5 15H35C36 28 33 39 20 39S5 28 5 15Z" />
                <path d="M35 18C48 14 45 31 34 30M6 41Q21 45 37 41M15 10Q12 7 16 4M24 10Q21 7 25 3" />
                <path d="M12 22v2m13-2v2m-9 4q3 4 6 0" />
            </g>
        </svg>
    );
}
// Small ink drawings for the different supplier categories.
export function Art({ i }: { i: number }) {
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
            {i < 2 ? (
                <g transform="rotate(-9 36 34)">
                    <path
                        d="M19 21L28 10H48L54 22V53L40 57L19 53Z"
                        fill="#fcf7ea"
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
            ) : (
                <g fill="#f2c692" transform="rotate(10 36 34)">
                    <path d="M17 24Q2 32 9 52Q11 57 24 39H48Q65 61 64 49Q68 26 53 24Z" />
                    <path d="M27 14Q4 17 15 40L32 34M46 14Q69 17 57 40L40 34" />
                    <path d="M21 16Q35 5 51 16L44 36Q36 42 27 36Z" />
                    <path d="M27 18L29 25M44 18L42 23M18 23Q15 26 18 31M55 23L56 27M12 41L11 45" />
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

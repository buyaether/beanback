import { Link } from "@inertiajs/react";
import { ArrowLeft, Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { type Props, rp, menuCategories, menuPhotos } from "./ui";

export const formTitles = {
    createMenu: "Tambah Menu",
    editMenu: "Edit Menu",
    supplier: "Tambah Pemasok",
    batch: "Tambah Bahan / Batch",
    editBatch: "Edit Batch",
    catalog: "Tambah Item Katalog",
    edit: "Edit Item Katalog",
    receive: "Konfirmasi Barang Diterima",
    revise: "Revisi dengan Catatan",
};
export type Entry = {
    form: keyof typeof formTitles;
    id: number | null;
    item: number | null;
};

export function EntryPage({
    menu,
    entry,
    items,
    data,
    path,
    parent,
    save,
    busy,
    serverError,
}: Props & {
    entry: Entry;
    parent: string;
    busy: boolean;
    serverError: string;
    save: (
        action: string,
        fields: Record<string, string | number | number[] | (string | null)[]>,
    ) => void;
}) {
    const { form, id, item } = entry;
    const product =
        form === "editMenu" ? menu.find((m) => m[5] === id) : undefined;
    const isMenu = form === "createMenu" || form === "editMenu";
    const supplier =
        id !== null && (form === "catalog" || form === "edit")
            ? data.suppliers[id]
            : null;
    const batch =
        form === "editBatch"
            ? data.batches.find((b) => b[5] === id)
            : undefined;
    const order = form === "receive" ? data.orders[id!] : null;
    const row = supplier?.[4].find((r) => r[0] === item);
    const [selected, select] = useState(item ?? 0);
    const [u, setUnit] = useState("L"),
        [roasted, setRoasted] = useState(false);
    const unit = (i: number) => data.materials[i]?.unit ?? u;
    const [errors, setErrors] = useState<Record<string, string>>({});
    const details = {
        createMenu: "Tentukan harga jual dan resep untuk satu porsi.",
        editMenu:
            "Perubahan berlaku untuk penjualan berikutnya. Riwayat harga transaksi tetap tersimpan.",
        supplier:
            "Masukkan identitas pemasok dan ketentuan pengiriman. Setelah disimpan, Anda bisa menambahkan item katalog.",
        editBatch: batch
            ? items[batch[0]] +
              " · #" +
              batch[2] +
              " · Isi jumlah yang tersisa, bukan selisihnya. Koreksi dicatat dalam audit."
            : "",
        batch: "Catat batch baru untuk bahan yang tersedia. Kode batch dibuat otomatis saat disimpan.",
        catalog:
            supplier?.[0] + " · Pilih bahan dan tentukan syarat pemesanan.",
        edit:
            supplier?.[0] +
            " · Perubahan harga berlaku untuk perencanaan berikutnya.",
        receive:
            order?.code +
            " · " +
            order?.name +
            " · Catat jumlah yang benar-benar tiba.",
        revise:
            "Total draf saat ini " +
            rp(data.plan.total) +
            ". Sesuaikan periode atau anggaran untuk menghitung ulang. Catatan disimpan bersama draf.",
    };
    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const values = Object.fromEntries(
            new FormData(e.currentTarget),
        ) as Record<string, string>;
        const invalid: Record<string, string> = {};
        for (const el of e.currentTarget.elements) {
            if (!(
                el instanceof HTMLInputElement ||
                el instanceof HTMLTextAreaElement ||
                el instanceof HTMLSelectElement
            ))
                continue;
            if (!el.value.trim() && el.hasAttribute("data-optional")) continue;
            if (!el.value.trim()) invalid[el.name] = "Kolom ini wajib diisi.";
            else if (!el.validity.valid)
                invalid[el.name] =
                    el instanceof HTMLInputElement && el.type === "number"
                        ? "Masukkan angka " +
                          (el.step === "0.001"
                              ? "maksimal tiga desimal"
                              : "bulat") +
                          " antara " +
                          el.min +
                          " dan " +
                          el.max +
                          "."
                        : "Periksa kembali isian ini.";
        }
        const amounts = order?.lines.map((_, i) => Number(values[i]));
        if (amounts?.every((q) => q === 0))
            invalid["0"] = "Isi setidaknya satu jumlah yang diterima.";
        amounts?.forEach((n, i) => {
            if (n && !values["expiry" + i])
                invalid["expiry" + i] = "Isi batas pakai bahan ini.";
        });
        setErrors(invalid);
        if (Object.keys(invalid).length) {
            (
                e.currentTarget.elements.namedItem(
                    Object.keys(invalid)[0],
                ) as HTMLElement
            )?.focus();
            return;
        }
        if (isMenu)
            save(form, {
                ...(product ? { id: product[5] } : {}),
                name: values.name,
                price: values.price,
                category: values.category,
                photo: values.photo,
                recipe: items.map((_, i) => Number(values["recipe" + i])),
            });
        else if (order && amounts)
            save("receive", {
                id: id!,
                amounts,
                expiries: amounts.map((_, i) => values["expiry" + i] || null),
                condition_note: values.condition_note,
            });
        else if (form === "revise")
            save("revise", {
                goal: values.goal,
                note: values.note,
                days: values.days,
                budget: values.budget,
                targets: items.map((_, i) => values["target" + i] || null),
                preferred: items.map((_, i) => values["preferred" + i] || null),
            });
        else if (batch) save("editBatch", { ...values, id: batch[5] });
        else if (supplier)
            save("catalog", { ...values, id: id!, item: selected });
        else
            save(
                form,
                selected === -1 ? { ...values, newMaterial: 1 } : values,
            );
    }
    function feedback(name: string) {
        return (
            errors[name] && (
                <small id={"err-" + name} className="field-error">
                    {errors[name]}
                </small>
            )
        );
    }
    function field(
        name: string,
        label: string,
        value?: number | string,
        max = 999999,
        min = 1,
        type = "number",
        step = 1,
    ) {
        return (
            <label>
                {label}
                <input
                    type={type}
                    name={name}
                    required
                    defaultValue={value}
                    maxLength={type === "text" ? max : undefined}
                    min={type === "number" ? min : undefined}
                    max={type === "number" ? max : undefined}
                    step={type === "number" ? step : undefined}
                    aria-invalid={!!errors[name]}
                    aria-describedby={errors[name] ? "err-" + name : undefined}
                />
                {feedback(name)}
            </label>
        );
    }
    return (
        <section className="entry">
            <Link className="inline back-link" href={path}>
                <ArrowLeft />
                Kembali ke {parent}
            </Link>
            <h1>{formTitles[form]}</h1>
            <p>{details[form]}</p>
            <form
                noValidate
                className="paper pad"
                onSubmit={submit}
                onChange={(e) => {
                    const key = e.target.getAttribute("name");
                    if (!key) return;
                    setErrors((prev) => ({ ...prev, [key]: "" }));
                }}
            >
                {isMenu && (
                    <>
                        <h3>Informasi menu</h3>
                        <div className="entry-grid">
                            {field(
                                "name",
                                "Nama menu",
                                product?.[0],
                                60,
                                1,
                                "text",
                            )}
                            {field(
                                "price",
                                "Harga jual (Rp)",
                                product?.[1],
                                9999999,
                            )}
                            <label>
                                Kategori
                                <select
                                    name="category"
                                    defaultValue={product?.[4]}
                                >
                                    {menuCategories.map((c) => (
                                        <option key={c}>{c}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Foto produk
                                <select
                                    name="photo"
                                    defaultValue={product?.[7] ?? -1}
                                >
                                    <option value="-1">
                                        Ilustrasi otomatis
                                    </option>
                                    {Object.keys(menuPhotos).map((name, i) => (
                                        <option key={name} value={i}>
                                            {name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <h3>Resep per porsi</h3>
                        <p>
                            Isi takaran minimal satu bahan. Biarkan 0 untuk
                            bahan yang tidak digunakan.
                        </p>
                        <div className="entry-grid">
                            {items.map((name, i) => (
                                <div key={i}>
                                    {field(
                                        "recipe" + i,
                                        name +
                                            " (" +
                                            (unit(i) === "L"
                                                ? "mL"
                                                : unit(i) === "kg"
                                                  ? "g"
                                                  : "pcs") +
                                            ")",
                                        product?.[2][i] ?? 0,
                                        999999,
                                        0,
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
                {form === "supplier" && (
                    <>
                        <h3>Identitas pemasok</h3>
                        <div className="entry-grid">
                            {field(
                                "name",
                                "Nama pemasok",
                                undefined,
                                60,
                                1,
                                "text",
                            )}
                            <label>
                                Kategori
                                <select name="category">
                                    {[
                                        "Umum",
                                        "Susu",
                                        "Kopi",
                                        "Bakery",
                                        "Sirup",
                                        "Kemasan",
                                    ].map((name) => (
                                        <option key={name}>{name}</option>
                                    ))}
                                </select>
                            </label>
                            {field("city", "Kota", undefined, 40, 1, "text")}
                            <label>
                                Kecamatan
                                <input
                                    data-optional
                                    name="district"
                                    maxLength={60}
                                />
                            </label>
                            <label>
                                WhatsApp / Telegram simulasi
                                <input
                                    data-optional
                                    name="contact"
                                    maxLength={60}
                                    placeholder="@contoh_pemasok"
                                />
                            </label>
                        </div>
                        <h3 className="ruled">Pengiriman</h3>
                        <div className="entry-grid">
                            {field(
                                "lead",
                                "Waktu kirim (hari)",
                                undefined,
                                30,
                                0,
                            )}
                            {field(
                                "shipping",
                                "Ongkir (Rp)",
                                undefined,
                                999999,
                                0,
                            )}
                        </div>
                    </>
                )}
                {batch && (
                    <div className="entry-grid">
                        {field(
                            "qty",
                            "Sisa stok (" + unit(batch[0]) + ")",
                            batch[1] / (unit(batch[0]) === "pcs" ? 1 : 1000),
                            10000,
                            0,
                            "number",
                            unit(batch[0]) === "pcs" ? 1 : 0.001,
                        )}
                        {field(
                            "expiry",
                            "Batas pakai",
                            batch[3],
                            undefined,
                            undefined,
                            "date",
                        )}
                    </div>
                )}
                {(form === "batch" || supplier) && (
                    <label>
                        Bahan
                        <select
                            name="item"
                            value={selected}
                            disabled={form === "edit"}
                            onChange={(e) => select(Number(e.target.value))}
                        >
                            {form === "batch" && (
                                <option value={-1}>+ Bahan baru</option>
                            )}
                            {items.map((name, i) => (
                                <option key={i} value={i}>
                                    {name} ({unit(i)})
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {form === "batch" && selected === -1 && (
                    <div className="entry-grid">
                        {field("name", "Nama bahan", undefined, 60, 1, "text")}
                        <label>
                            Satuan
                            <select
                                name="unit"
                                value={u}
                                onChange={(e) => setUnit(e.target.value)}
                            >
                                <option>L</option>
                                <option>kg</option>
                                <option>pcs</option>
                            </select>
                        </label>
                        {field(
                            "minimum",
                            "Ambang minimum (" +
                                (u === "L" ? "mL" : u === "kg" ? "g" : "pcs") +
                                ")",
                            0,
                            9999999,
                            0,
                        )}
                        {field("warning", "Hampir basi (hari)", 1, 365, 0)}
                        {field("lifetime", "Umur simpan (hari)", 7, 3650)}
                    </div>
                )}
                {form === "batch" && (
                    <label>
                        Pemasok asal
                        <select name="origin" data-optional>
                            <option value="">Tidak diketahui</option>
                            {data.suppliers.map(([name], i) => (
                                <option key={i} value={i}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {form === "batch" && (
                    <label className="inline">
                        <input
                            type="checkbox"
                            name="useRoast"
                            checked={roasted}
                            onChange={(e) => setRoasted(e.target.checked)}
                        />
                        Hitung batas pakai dari tanggal sangrai
                    </label>
                )}
                {form === "batch" && (
                    <div className="entry-grid">
                        {field(
                            "qty",
                            "Jumlah (" + unit(selected) + ")",
                            undefined,
                            10000,
                            unit(selected) !== "pcs" ? 0.001 : 1,
                            "number",
                            unit(selected) !== "pcs" ? 0.001 : 1,
                        )}
                        {field(
                            roasted ? "roast" : "expiry",
                            roasted ? "Tanggal sangrai" : "Batas pakai",
                            undefined,
                            0,
                            0,
                            "date",
                        )}
                    </div>
                )}
                {supplier && (
                    <>
                        {form === "catalog" &&
                            supplier[4].some((r) => r[0] === selected) && (
                                <p className="notice">
                                    Bahan ini sudah ada. Menyimpan akan
                                    memperbarui ketentuan lama.
                                </p>
                            )}
                        {field(
                            "price",
                            "Harga per " + unit(selected) + " (Rp)",
                            row?.[1],
                            9999999,
                        )}
                        <div className="entry-grid">
                            {field(
                                "min",
                                "Minimum pembelian (" + unit(selected) + ")",
                                row?.[2],
                                1000,
                            )}
                            {field(
                                "pack",
                                "Kelipatan kemasan (" + unit(selected) + ")",
                                row?.[3],
                                1000,
                            )}
                        </div>
                    </>
                )}
                {order && (
                    <>
                        <div className="entry-grid">
                            {order.lines.map((l, i) => (
                                <div key={i}>
                                    {field(
                                        String(i),
                                        items[l.i] +
                                            " · sisa " +
                                            (l.qty - l.received) +
                                            " " +
                                            unit(l.i),
                                        l.qty - l.received,
                                        l.qty - l.received,
                                        0,
                                        "number",
                                        l.unit === "pcs" ? 1 : 0.001,
                                    )}
                                    <label>
                                        Batas pakai {items[l.i]}
                                        <input
                                            type="date"
                                            data-optional
                                            name={"expiry" + i}
                                        />
                                        {feedback("expiry" + i)}
                                    </label>
                                </div>
                            ))}
                        </div>
                        <label>
                            Catatan kondisi barang (opsional)
                            <textarea
                                name="condition_note"
                                data-optional
                                maxLength={300}
                            />
                        </label>
                    </>
                )}
                {form === "revise" && (
                    <>
                        <label>
                            Target per bahan
                            <small>
                                Kosongkan untuk perhitungan otomatis. Isi 0
                                untuk mengecualikan bahan. Kekurangan memblokir
                                persetujuan. Format catatan yang dikenali per
                                baris “Kurangi Butter Croissant menjadi 18 pcs”.
                                Gunakan kolom target untuk instruksi lain.
                            </small>
                        </label>
                        {items.map(
                            (name, i) =>
                                data.plan.needs[i] && (
                                    <div key={i} className="entry-grid">
                                        <label>
                                            {name} ({unit(i)})
                                            <input
                                                type="number"
                                                min={0}
                                                max={10000}
                                                name={"target" + i}
                                                data-optional
                                                placeholder="Otomatis"
                                            />
                                        </label>
                                        <label>
                                            Pemasok
                                            <select
                                                name={"preferred" + i}
                                                data-optional
                                            >
                                                <option value="">
                                                    Otomatis
                                                </option>
                                                {data.suppliers.map(
                                                    (s, k) =>
                                                        s[4].some(
                                                            (row) =>
                                                                row[0] === i,
                                                        ) && (
                                                            <option
                                                                key={k}
                                                                value={k}
                                                            >
                                                                {s[0]}
                                                            </option>
                                                        ),
                                                )}
                                            </select>
                                        </label>
                                    </div>
                                ),
                        )}
                        <label>
                            Tujuan misi
                            <textarea
                                required
                                name="goal"
                                maxLength={300}
                                defaultValue={data.plan.goal}
                            />
                            {feedback("goal")}
                        </label>
                        <div className="entry-grid">
                            <label>
                                Periode kebutuhan
                                <select
                                    name="days"
                                    defaultValue={data.plan.days}
                                >
                                    {[2, 4, 7].map((n) => (
                                        <option value={n} key={n}>
                                            {n} hari
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {field(
                                "budget",
                                "Batas anggaran (Rp)",
                                data.plan.budget,
                                999999999,
                            )}
                        </div>
                        <label>
                            Catatan untuk draf berikutnya
                            <textarea required name="note" maxLength={300} />
                            {feedback("note")}
                        </label>
                    </>
                )}
                {serverError && (
                    <p role="alert" className="field-error">
                        {serverError}
                    </p>
                )}
                <div className="ruled row wrap">
                    <Link className="button" href={path}>
                        Batal
                    </Link>
                    <button disabled={busy} className="dark" type="submit">
                        <Check />
                        {busy
                            ? "Menyimpan…"
                            : order
                              ? "Catat penerimaan"
                              : form === "revise"
                                ? "Hitung ulang"
                                : "Simpan"}
                    </button>
                </div>
            </form>
        </section>
    );
}

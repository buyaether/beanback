import '../css/app.css';
import { createInertiaApp, Link } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Coffee, ClipboardList, Store, Package, ShoppingBag, Compass } from 'lucide-react';

const sections = [
    { path: '/', name: 'Command Center', icon: Compass, detail: 'Rencanakan belanja bahan berdasarkan stok, cuaca dan anggaran.' },
    { path: '/inventory', name: 'Stok & Batch', icon: Package, detail: 'Periksa jumlah bahan dan masa simpan setiap batch.' },
    { path: '/suppliers', name: 'Pemasok', icon: Store, detail: 'Bandingkan harga, minimum pembelian dan waktu kirim.' },
    { path: '/orders', name: 'PO & Audit Log', icon: ClipboardList, detail: 'Telusuri pesanan, persetujuan dan penerimaan barang.' },
    { path: '/pos', name: 'Kasir Mini', icon: ShoppingBag, detail: 'Catat penjualan menu dan pemakaian bahan sesuai resep.' },
];

function Workspace({ path }: { path: string }) {
    const current = sections.find(item => item.path === path)!;
    return (
        <div className="mx-auto max-w-5xl px-5 sm:px-10">
            <header className="flex items-center justify-between border-b border-black/10 py-6">
                <Link href="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
                    <Coffee aria-hidden="true" />BeanBack
                </Link>
                <span className="rounded-full bg-[#e7eddb] px-3 py-2 text-xs font-bold text-[#365130]">Data Simulasi</span>
            </header>
            <main className="py-10 sm:py-16">
                <p className="font-mono text-xs uppercase tracking-widest text-[#904531]">Pratinjau navigasi</p>
                <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl">{current.name}</h1>
                <p className="mt-4 text-stone-600">{current.detail}</p>
                <p className="mt-2 text-sm text-stone-600">Fitur operasional belum aktif.</p>
                <nav aria-label="Modul lainnya" className="mt-10 grid gap-4 sm:grid-cols-2">
                    {sections.filter(item => item.path !== path).map(({path, name, detail, icon: Icon}) => (
                        <Link key={path} href={path} className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm hover:border-stone-500">
                            <div className="flex justify-between text-[#925839]"><Icon /><ArrowUpRight /></div>
                            <h2 className="mt-5 text-xl font-bold">{name}</h2>
                            <p className="mt-2 text-sm leading-6 text-stone-600">{detail}</p>
                        </Link>
                    ))}
                </nav>
            </main>
        </div>
    );
}

void createInertiaApp({
    resolve: () => Workspace,
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});

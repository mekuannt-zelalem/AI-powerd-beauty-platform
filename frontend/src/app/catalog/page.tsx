"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { CATEGORIES, CATEGORY_LABELS, type Category, type Product } from "@/lib/types";
import { Alert, EmptyState, PageHero, PageLoader, Swatch, formatPrice, titleCase } from "@/components/ui";

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      api<{ products: Product[] }>(`/products?${params}`)
        .then((r) => { setProducts(r.products); setError(null); })
        .catch((e) => setError(errorMessage(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [q, category]);

  return (
    <div className="page">
      <PageHero
        title="Product Catalog"
        subtitle="Every shade and accessory you can try on — tap any product to preview it live."
        image="/images/cosmetics-products.jpg"
        imageAlt="Cosmetics products"
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input className="input pl-9" placeholder="Search by name, brand or shade" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        </div>
        <div className="flex gap-1 overflow-x-auto">
          <button type="button" className={category === "" ? "btn-primary" : "btn-secondary"} onClick={() => setCategory("")}>All</button>
          {CATEGORIES.map((c) => (
            <button type="button" key={c} className={category === c ? "btn-primary" : "btn-secondary"} onClick={() => setCategory(c)}>{CATEGORY_LABELS[c]}</button>
          ))}
        </div>
      </div>
      <Alert>{error}</Alert>
      {!products ? <PageLoader /> : products.length === 0 ? <EmptyState title="No products match your search" /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <div key={p.id} className="card group flex flex-col overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="relative h-32 overflow-hidden" style={{ background: `${p.shade_hex}22` }}>
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <div className="flex h-full items-center justify-center"><Swatch hex={p.shade_hex} size={56} /></div>
                )}
                <span className="absolute left-2 top-2"><Swatch hex={p.shade_hex} size={22} /></span>
              </div>
              <div className="flex flex-1 flex-col p-4 pt-3">
              <p className="text-xs uppercase tracking-wide text-stone-400">{CATEGORY_LABELS[p.category]}{p.brand ? ` · ${p.brand}` : ""}</p>
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-stone-600">{p.shade_name}{p.style ? ` · ${titleCase(p.style)}` : ""}</p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="text-sm font-medium">{formatPrice(p.price)}</span>
                <Link href={`/try-on?products=${p.id}`} className="btn-primary px-3 py-1 text-xs">Try on</Link>
              </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

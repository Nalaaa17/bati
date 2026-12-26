"use client";

import React, { useMemo, useState } from "react";
import { Boxes, Check, Search } from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBati } from "@/lib/bati-store";
import {
  getCategoriesForBusiness,
  getDefaultCategory,
} from "@/lib/categories";
import { toast } from "sonner";

type StockFilter = "all" | "out";

export default function StokPage() {
  const { storeProfile, products, adjustStock, updateProduct } = useBati();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [lastSavedId, setLastSavedId] = useState<number | null>(null);

  const categories = useMemo(
    () => getCategoriesForBusiness(storeProfile?.businessType, products),
    [storeProfile?.businessType, products]
  );
  const fallbackCategory = getDefaultCategory(storeProfile?.businessType);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (filter === "out" && p.stock > 0) return false;
      if (selectedCategory !== "all") {
        const prodCat = p.category?.trim() || fallbackCategory;
        if (prodCat !== selectedCategory) return false;
      }
      return true;
    });
  }, [products, search, filter, selectedCategory, fallbackCategory]);

  const markSaved = (id: number) => {
    setLastSavedId(id);
    window.setTimeout(() => {
      setLastSavedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const handleAdjust = async (id: number, delta: number) => {
    await adjustStock(id, delta);
    markSaved(id);
  };

  const handleDirectInput = async (id: number, raw: string) => {
    const val = Math.max(0, parseInt(raw || "0", 10) || 0);
    await updateProduct(id, { stock: val });
    markSaved(id);
    toast.success("Stok diperbarui.", { duration: 1200 });
  };

  return (
    <BatiShell title="Edit Stok">
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Edit Stok Produk
            </h1>
            <p className="text-sm text-muted-foreground">
              Perubahan stok dan kategori langsung tersinkron ke kasir POS.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "out", label: "Habis" },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.key}
                type="button"
                size="sm"
                variant={filter === tab.key ? "default" : "outline"}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Pencarian & Filter Kategori */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-accent"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/60">
                <TableHead>Nama Produk</TableHead>
                <TableHead className="w-40">Kategori</TableHead>
                <TableHead className="w-28">Status</TableHead>
                <TableHead className="w-32 text-right">Stok</TableHead>
                <TableHead className="w-56 text-right">
                  Penyesuaian Cepat
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <Boxes className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Tidak ada produk yang sesuai filter.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((p) => {
                  const prodCat = p.category?.trim() || fallbackCategory;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{p.name}</span>
                          {lastSavedId === p.id ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--success)]">
                              <Check className="h-3 w-3" />
                              Tersimpan
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={prodCat}
                          onValueChange={async (val) => {
                            if (val) {
                              await updateProduct(p.id, { category: val });
                              markSaved(p.id);
                            }
                          }}
                        >
                          <SelectTrigger className="h-8 text-xs w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat} value={cat}>
                                {cat}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {p.stock <= 0 ? (
                          <Badge variant="destructive" className="text-[11px]">
                            Habis
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)] text-[11px]"
                          >
                            Tersedia
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          min={0}
                          value={p.stock}
                          onChange={(e) =>
                            handleDirectInput(p.id, e.target.value)
                          }
                          className="ml-auto h-9 w-24 text-right font-mono tabular-nums"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAdjust(p.id, -1)}
                            disabled={p.stock <= 0}
                            className="h-9 min-w-[40px] font-mono tabular-nums"
                          >
                            -1
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAdjust(p.id, 1)}
                            className="h-9 min-w-[40px] font-mono tabular-nums"
                          >
                            +1
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAdjust(p.id, 10)}
                            className="h-9 min-w-[44px] font-mono tabular-nums"
                          >
                            +10
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </BatiShell>
  );
}

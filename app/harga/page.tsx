"use client";

import React, { useState } from "react";
import { Plus, Tags, Trash2 } from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBati } from "@/lib/bati-store";
import {
  getCategoriesForBusiness,
  getDefaultCategory,
} from "@/lib/categories";
import type { Product } from "@/lib/types";
import { toast } from "sonner";

export default function HargaPage() {
  const { storeProfile, products, addProduct, updateProduct, deleteProduct } =
    useBati();
  const categories = getCategoriesForBusiness(
    storeProfile?.businessType,
    products
  );
  const fallbackCategory = getDefaultCategory(storeProfile?.businessType);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const activeCategory = category || fallbackCategory;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Nama produk wajib diisi.");
      return;
    }
    const priceNum = Math.max(0, parseInt(price || "0", 10) || 0);
    const stockNum = Math.max(0, parseInt(stock || "0", 10) || 0);
    await addProduct({
      name,
      category: activeCategory,
      price: priceNum,
      stock: stockNum,
    });
    setName("");
    setPrice("");
    setStock("10");
    toast.success("Produk baru ditambahkan.");
  };

  return (
    <BatiShell title="Edit Harga & Produk">
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Edit Harga &amp; Kelola Produk
          </h1>
          <p className="text-sm text-muted-foreground">
            Tambah produk baru atau ubah nama dan harga jual langsung pada
            tabel.
          </p>
        </div>

        {/* Form Tambah Produk */}
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-secondary p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-4 space-y-1.5">
            <Label htmlFor="new-name">Nama Produk</Label>
            <Input
              id="new-name"
              placeholder="Contoh: Matcha Latte"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-white"
            />
          </div>
          <div className="sm:col-span-3 space-y-1.5">
            <Label>Kategori</Label>
            <Select
              value={activeCategory}
              onValueChange={(v) => {
                if (v) setCategory(v);
              }}
            >
              <SelectTrigger className="bg-white w-full">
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
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="new-price">Harga Jual (Rp)</Label>
            <Input
              id="new-price"
              type="number"
              min={0}
              step={500}
              placeholder="15000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-white font-mono tabular-nums"
            />
          </div>
          <div className="sm:col-span-1 space-y-1.5">
            <Label htmlFor="new-stock">Stok</Label>
            <Input
              id="new-stock"
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="bg-white font-mono tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="h-10 w-full">
              <Plus className="mr-1.5 h-4 w-4" />
              Tambah
            </Button>
          </div>
        </form>

        {/* Tabel Inline Edit */}
        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/60">
                <TableHead>Nama Produk</TableHead>
                <TableHead className="w-40">Kategori</TableHead>
                <TableHead className="w-20 text-right">Stok</TableHead>
                <TableHead className="w-48 text-right">
                  Harga Jual (Rp)
                </TableHead>
                <TableHead className="w-16 text-right">Hapus</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <Tags className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Belum ada produk. Tambahkan produk di atas.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Input
                        value={p.name}
                        onChange={(e) =>
                          updateProduct(p.id, { name: e.target.value })
                        }
                        className="h-9 font-medium"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={p.category?.trim() || fallbackCategory}
                        onValueChange={(v) => {
                          if (v) updateProduct(p.id, { category: v });
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs w-36">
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
                    <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                      {p.stock}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="relative ml-auto max-w-[180px]">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                          Rp
                        </span>
                        <Input
                          type="number"
                          min={0}
                          step={500}
                          value={p.price}
                          onChange={(e) =>
                            updateProduct(p.id, {
                              price: Math.max(
                                0,
                                parseInt(e.target.value || "0", 10) || 0
                              ),
                            })
                          }
                          className="h-9 pl-9 text-right font-mono tabular-nums"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${p.name}`}
                        onClick={() => setDeleteTarget(p)}
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus produk ini?</AlertDialogTitle>
              <AlertDialogDescription>
                Produk <strong>{deleteTarget?.name}</strong> akan dihapus dari
                daftar kasir. Riwayat transaksi lama tetap tersimpan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (deleteTarget) {
                    deleteProduct(deleteTarget.id);
                    toast.success(`${deleteTarget.name} dihapus.`);
                    setDeleteTarget(null);
                  }
                }}
              >
                Hapus Produk
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </BatiShell>
  );
}

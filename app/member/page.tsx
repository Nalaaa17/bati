"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { MemberOtpDialog } from "@/components/member-otp-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { useBati } from "@/lib/bati-store";
import type { Member } from "@/lib/types";
import { toast } from "sonner";

export default function MemberPage() {
  const { settings, members, transactions, deleteMember } = useBati();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || m.phone.includes(q)
    );
  }, [members, search]);

  const getTrxCount = (memberId: number) =>
    transactions.filter((t) => t.memberId === memberId).length;

  if (!settings.enableMember) {
    return (
      <BatiShell title="Kelola Member">
        <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
          <Users className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <h1 className="text-xl font-bold">Fitur Member Sedang Nonaktif</h1>
          <p className="text-sm text-muted-foreground">
            Aktifkan toggle Fitur Member di Pengaturan untuk mengelola pelanggan,
            verifikasi OTP WhatsApp, dan kirim struk ke WA.
          </p>
          <Link href="/pengaturan">
            <Button>Buka Pengaturan</Button>
          </Link>
        </div>
      </BatiShell>
    );
  }

  return (
    <BatiShell title="Kelola Member">
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Kelola Member</h1>
            <p className="text-sm text-muted-foreground">
              Daftar pelanggan terdaftar beserta verifikasi OTP WhatsApp lokal.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditTarget(null);
              setDialogOpen(true);
            }}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            Tambah Member
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama atau nomor WA..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/60">
                <TableHead>Nama Pelanggan</TableHead>
                <TableHead>No. WhatsApp</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Transaksi</TableHead>
                <TableHead className="w-28 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <Users className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Belum ada member yang sesuai.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {m.phone}
                    </TableCell>
                    <TableCell>
                      {m.isVerified ? (
                        <Badge
                          variant="outline"
                          className="border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)] text-[11px]"
                        >
                          <ShieldCheck className="mr-1 h-3 w-3" />
                          Terverifikasi
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[11px]">
                          Belum Verifikasi
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {getTrxCount(m.id)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${m.name}`}
                          onClick={() => {
                            setEditTarget(m);
                            setDialogOpen(true);
                          }}
                          className="h-8 w-8"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${m.name}`}
                          onClick={() => setDeleteTarget(m)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <MemberOtpDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          initialMember={editTarget}
        />

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus member ini?</AlertDialogTitle>
              <AlertDialogDescription>
                Data member <strong>{deleteTarget?.name}</strong> akan dihapus.
                Riwayat transaksi sebelumnya tetap tersimpan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async () => {
                  if (deleteTarget) {
                    await deleteMember(deleteTarget.id);
                    toast.success(`${deleteTarget.name} dihapus.`);
                    setDeleteTarget(null);
                  }
                }}
              >
                Hapus Member
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </BatiShell>
  );
}

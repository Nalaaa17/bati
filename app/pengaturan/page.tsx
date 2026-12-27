"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Download,
  ImagePlus,
  KeyRound,
  Lock,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { PinVerifyDialog } from "@/components/pin-verify-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { BUSINESS_TYPES, resolveBusinessType } from "@/lib/categories";
import { toast } from "sonner";

export default function PengaturanPage() {
  const { isHydrated, storeProfile } = useBati();

  if (!isHydrated) {
    return (
      <BatiShell title="Pengaturan">
        <div className="mx-auto max-w-3xl p-4 sm:p-6">
          <p className="text-sm text-muted-foreground">Memuat pengaturan...</p>
        </div>
      </BatiShell>
    );
  }

  return (
    <PengaturanContent
      key={`${storeProfile?.updatedAt ?? "empty"}-${storeProfile?.name ?? ""}`}
    />
  );
}

function PengaturanContent() {
  const {
    storeProfile,
    settings,
    products,
    promos,
    members,
    shifts,
    transactions,
    updateStoreProfile,
    updateSettings,
    importBackupState,
    hardWipeAllData,
  } = useBati();

  const [name, setName] = useState(storeProfile?.name ?? "");
  const [businessType, setBusinessType] = useState(
    resolveBusinessType(storeProfile?.businessType)
  );
  const [address, setAddress] = useState(storeProfile?.address ?? "");
  const [contact, setContact] = useState(storeProfile?.contact ?? "");
  const [logoBase64, setLogoBase64] = useState(storeProfile?.logoBase64 ?? "");
  const [qrisImageBase64, setQrisImageBase64] = useState(
    storeProfile?.qrisImageBase64 ?? ""
  );
  const [ownerPinInput, setOwnerPinInput] = useState(settings.ownerPin ?? "");
  const [shiftPinInput, setShiftPinInput] = useState(settings.shiftPin ?? "");
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(
    null
  );
  const [wipePinOpen, setWipePinOpen] = useState(false);
  const [wipeConfirmOpen, setWipeConfirmOpen] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Nama UMKM tidak boleh kosong.");
      return;
    }
    await updateStoreProfile({
      name: name.trim(),
      businessType,
      address: address.trim(),
      contact: contact.trim(),
      logoBase64,
      qrisImageBase64,
    });
    toast.success("Profil usaha diperbarui.");
  };

  const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
  ]);

  const handleQrisUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran gambar QRIS maksimal 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setQrisImageBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran logo maksimal 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveOwnerPin = async () => {
    const clean = ownerPinInput.replace(/\D/g, "");
    if (clean && (clean.length < 4 || clean.length > 6)) {
      toast.error("Sandi Owner harus 4 sampai 6 digit angka.");
      return;
    }
    await updateSettings({ ownerPin: clean || null });
    toast.success(
      clean
        ? "Sandi Owner diaktifkan untuk Edit Harga, Promo & Pengaturan."
        : "Sandi Owner dinonaktifkan."
    );
  };

  const handleSaveShiftPin = async () => {
    const clean = shiftPinInput.replace(/\D/g, "");
    if (clean && (clean.length < 4 || clean.length > 6)) {
      toast.error("Sandi Shift harus 4 sampai 6 digit angka.");
      return;
    }
    await updateSettings({ shiftPin: clean || null });
    toast.success(
      clean
        ? "Sandi Shift diaktifkan untuk Buka Shift & Akhiri Shift."
        : "Sandi Shift dinonaktifkan."
    );
  };

  const handleRequestWipe = () => {
    setWipeConfirmText("");
    if (settings.ownerPin) {
      setWipePinOpen(true);
    } else {
      setWipeConfirmOpen(true);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      storeProfile,
      settings,
      products,
      promos,
      members,
      shifts,
      transactions,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bati_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("File backup JSON berhasil diunduh.");
  };

  const handleSelectRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingRestoreJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <BatiShell title="Pengaturan">
      <div className="mx-auto max-w-3xl p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Pengaturan</h1>
          <p className="text-sm text-muted-foreground">
            Sesuaikan profil toko, modul kasir, PIN Owner, dan backup lokal.
          </p>
        </div>

        {/* 1. Profil Usaha */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-lg border border-border bg-card p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Profil Usaha
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Nama UMKM / Usaha</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Jenis Usaha</Label>
              <Select
                value={businessType}
                onValueChange={(v) => {
                  if (v) setBusinessType(resolveBusinessType(v));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Alamat Usaha</Label>
              <Input
                placeholder="Jl. Merdeka No. 12"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Kontak / No. WhatsApp</Label>
              <Input
                placeholder="0812-3456-7890"
                className="font-mono tabular-nums"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5">
                {logoBase64 ? (
                  <div className="relative h-12 w-12 rounded border border-border bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoBase64}
                      alt="Logo"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setLogoBase64("")}
                      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-accent">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{logoBase64 ? "Ganti Logo" : "Upload Logo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                {qrisImageBase64 ? (
                  <div className="relative h-12 w-12 rounded border border-border bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrisImageBase64}
                      alt="QRIS"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setQrisImageBase64("")}
                      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-accent">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>
                    {qrisImageBase64 ? "Ganti QRIS" : "Upload QR Code QRIS"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrisUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
            <Button type="submit" size="sm">
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Simpan Profil
            </Button>
          </div>
        </form>

        {/* 2. Fitur Modular */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Fitur Modular
          </h2>

          <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">
                Fitur Member &amp; Struk WA
              </Label>
              <p className="text-xs text-muted-foreground">
                Menampilkan menu Kelola Member, pemilihan member di kasir, dan
                tombol Kirim Struk ke WhatsApp.
              </p>
            </div>
            <Switch
              checked={settings.enableMember}
              onCheckedChange={(checked) => {
                updateSettings({ enableMember: checked });
                toast.success(
                  checked
                    ? "Fitur Member diaktifkan."
                    : "Fitur Member disembunyikan."
                );
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">Mode Shift Kasir</Label>
              <p className="text-xs text-muted-foreground">
                Mengaktifkan pencatatan omzet per shift dan tombol Akhiri Shift.
                Matikan jika toko dijaga sendiri.
              </p>
            </div>
            <Switch
              checked={settings.enableShift}
              onCheckedChange={(checked) => {
                updateSettings({ enableShift: checked });
                toast.success(
                  checked
                    ? "Mode Shift diaktifkan."
                    : "Mode Shift dimatikan (rekap harian)."
                );
              }}
            />
          </div>
        </div>

        {/* 3. Keamanan Lokal: Sandi Shift vs Sandi Owner + Pemulihan */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-5">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Keamanan Lokal (Sandi Shift &amp; Sandi Owner)
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Pisahkan sandi kasir untuk shift dan sandi admin untuk pengaturan
              sensitif. Kosongkan untuk menonaktifkan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Sandi Shift */}
            <div className="space-y-2 rounded-md border border-border bg-secondary/40 p-3.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                Sandi Shift (Buka &amp; Akhiri Shift)
              </Label>
              <div className="flex gap-2">
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="4–6 digit"
                  value={shiftPinInput}
                  onChange={(e) =>
                    setShiftPinInput(e.target.value.replace(/\D/g, ""))
                  }
                  className="bg-white font-mono tracking-widest"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-white shrink-0"
                  onClick={handleSaveShiftPin}
                >
                  Simpan
                </Button>
              </div>
            </div>

            {/* Sandi Owner */}
            <div className="space-y-2 rounded-md border border-border bg-secondary/40 p-3.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" />
                Sandi Owner (Harga, Promo, Pengaturan)
              </Label>
              <div className="flex gap-2">
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="4–6 digit"
                  value={ownerPinInput}
                  onChange={(e) =>
                    setOwnerPinInput(e.target.value.replace(/\D/g, ""))
                  }
                  className="bg-white font-mono tracking-widest"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-white shrink-0"
                  onClick={handleSaveOwnerPin}
                >
                  Simpan
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Backup & Restore JSON */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Backup &amp; Restore Data Lokal
          </h2>
          <p className="text-xs text-muted-foreground">
            Cadangkan seluruh data ke file <span className="font-mono">.json</span>{" "}
            sebelum mengganti perangkat atau membersihkan browser.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportBackup}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export Backup (.json)
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3.5 text-sm font-medium hover:bg-accent">
              <Upload className="h-4 w-4" />
              <span>Import Restore (.json)</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleSelectRestoreFile}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* 5. Zona Berbahaya (Danger Zone) */}
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-5 space-y-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <h2 className="text-sm font-semibold uppercase tracking-wider">
              Zona Berbahaya
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Menghapus seluruh profil UMKM, produk, promo, member, riwayat shift,
            transaksi, dan cache browser dari perangkat ini secara permanen.
          </p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRequestWipe}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Hapus Akun &amp; Data
          </Button>
        </div>

        {/* Verifikasi Owner PIN sebelum Hard Wipe */}
        <PinVerifyDialog
          open={wipePinOpen}
          onOpenChange={setWipePinOpen}
          pinType="owner"
          title="Verifikasi Sandi Owner"
          description="Masukkan Sandi Owner untuk melanjutkan penghapusan total akun dan data."
          onVerified={() => {
            setWipePinOpen(false);
            setWipeConfirmOpen(true);
          }}
        />

        {/* Konfirmasi Ganda Ketik HAPUS */}
        <AlertDialog open={wipeConfirmOpen} onOpenChange={setWipeConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Hapus permanen semua akun &amp; data?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Tindakan ini tidak dapat dibatalkan. Seluruh database IndexedDB,
                pengaturan, dan cache aplikasi akan dibersihkan total. Ketik{" "}
                <strong className="font-mono text-foreground">HAPUS</strong>{" "}
                untuk mengonfirmasi.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-2">
              <Input
                placeholder="Ketik HAPUS"
                value={wipeConfirmText}
                onChange={(e) => setWipeConfirmText(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setWipeConfirmText("")}>
                Batal
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={wipeConfirmText.trim() !== "HAPUS"}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async () => {
                  await hardWipeAllData();
                }}
              >
                Ya, Bersihkan Total
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog
          open={Boolean(pendingRestoreJson)}
          onOpenChange={(open) => {
            if (!open) setPendingRestoreJson(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Timpa data dengan file backup?</AlertDialogTitle>
              <AlertDialogDescription>
                Seluruh data produk, promo, member, dan transaksi saat ini akan
                diganti dengan isi file backup JSON yang dipilih.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  if (pendingRestoreJson) {
                    const res = await importBackupState(pendingRestoreJson);
                    setPendingRestoreJson(null);
                    if (res.ok) {
                      toast.success("Data berhasil dipulihkan dari backup.");
                    } else {
                      toast.error(res.error);
                    }
                  }
                }}
              >
                Ya, Pulihkan Data
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </BatiShell>
  );
}

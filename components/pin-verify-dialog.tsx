"use client";

import React, { useState } from "react";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBati } from "@/lib/bati-store";
import { toast } from "sonner";

interface PinVerifyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pinType: "owner" | "shift";
  title?: string;
  description?: string;
  onVerified: () => void;
}

export function PinVerifyDialog({
  open,
  onOpenChange,
  pinType,
  title,
  description,
  onVerified,
}: PinVerifyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[390px]">
        {open ? (
          <PinVerifyForm
            key={pinType}
            pinType={pinType}
            title={title}
            description={description}
            onClose={() => onOpenChange(false)}
            onVerified={onVerified}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PinVerifyForm({
  pinType,
  title,
  description,
  onClose,
  onVerified,
}: {
  pinType: "owner" | "shift";
  title?: string;
  description?: string;
  onClose: () => void;
  onVerified: () => void;
}) {
  const { settings, updateSettings } = useBati();
  const [mode, setMode] = useState<"enter" | "reset">("enter");

  const [pinInput, setPinInput] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const expectedPin =
    pinType === "owner" ? settings.ownerPin : settings.shiftPin;
  const labelName = pinType === "owner" ? "Sandi Owner" : "Sandi Shift";

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!expectedPin || pinInput === expectedPin) {
      onClose();
      onVerified();
      return;
    }
    setErrorMsg(`${labelName} salah. Periksa kembali.`);
  };

  const handleResetPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const clean = newPin.replace(/\D/g, "");
    if (clean.length < 4 || clean.length > 6) {
      setErrorMsg("Sandi baru harus 4 sampai 6 digit angka.");
      return;
    }
    if (clean !== confirmPin) {
      setErrorMsg("Konfirmasi sandi baru tidak cocok.");
      return;
    }

    await updateSettings(
      pinType === "owner" ? { ownerPin: clean } : { shiftPin: clean }
    );
    toast.success(`${labelName} berhasil diperbarui.`);
    onClose();
    onVerified();
  };

  if (mode === "enter") {
    return (
      <form onSubmit={handlePinSubmit}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            {title || `Masukkan ${labelName}`}
          </DialogTitle>
          <DialogDescription>
            {description ||
              (pinType === "owner"
                ? "Menu ini dilindungi Sandi Owner untuk mencegah perubahan tanpa izin."
                : "Aksi shift ini dilindungi Sandi Shift.")}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-3">
          <Input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
            autoFocus
            className="h-11 text-center font-mono text-lg tracking-[0.4em]"
          />

          <div className="flex items-center justify-between">
            {errorMsg ? (
              <p className="text-xs font-medium text-destructive">{errorMsg}</p>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setNewPin("");
                setConfirmPin("");
                setMode("reset");
              }}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Lupa Sandi?
            </button>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">Verifikasi</Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <form onSubmit={handleResetPinSubmit}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--success)]" />
          Reset {labelName} Baru
        </DialogTitle>
        <DialogDescription>
          Atur ulang sandi baru 4–6 digit angka. Data transaksi dan produk toko
          tetap aman.
        </DialogDescription>
      </DialogHeader>

      <div className="py-4 space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Sandi Baru (4–6 digit)</Label>
          <Input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
            autoFocus
            className="text-center font-mono text-lg tracking-[0.4em]"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Konfirmasi Sandi Baru</Label>
          <Input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
            className="text-center font-mono text-lg tracking-[0.4em]"
          />
        </div>
        {errorMsg ? (
          <p className="text-xs font-medium text-destructive">{errorMsg}</p>
        ) : null}
      </div>

      <DialogFooter className="flex-row justify-between sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setErrorMsg(null);
            setMode("enter");
          }}
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Kembali
        </Button>
        <Button type="submit">Simpan Sandi Baru</Button>
      </DialogFooter>
    </form>
  );
}

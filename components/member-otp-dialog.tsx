"use client";

import React, { useState } from "react";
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
import { Send, ShieldCheck, SkipForward } from "lucide-react";
import { useBati } from "@/lib/bati-store";
import { normalizeWaPhone } from "@/lib/format";
import type { Member } from "@/lib/types";
import { toast } from "sonner";

interface MemberOtpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMember?: Member | null;
  onSuccess?: (member: Member) => void;
}

export function MemberOtpDialog({
  open,
  onOpenChange,
  initialMember = null,
  onSuccess,
}: MemberOtpDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        {open ? (
          <MemberOtpForm
            key={initialMember ? `edit-${initialMember.id}` : "new"}
            initialMember={initialMember}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function MemberOtpForm({
  initialMember,
  onClose,
  onSuccess,
}: {
  initialMember: Member | null;
  onClose: () => void;
  onSuccess?: (member: Member) => void;
}) {
  const { storeProfile, addMember, updateMember } = useBati();
  const [name, setName] = useState(initialMember?.name ?? "");
  const [phone, setPhone] = useState(initialMember?.phone ?? "");
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isEditingSamePhone =
    Boolean(initialMember) &&
    normalizeWaPhone(phone) === initialMember?.phone;

  const handleSendOtp = () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("Nama member wajib diisi.");
      return;
    }
    const normalized = normalizeWaPhone(phone);
    if (!normalized || normalized.length < 10) {
      setErrorMsg(
        "Masukkan nomor WhatsApp yang valid (contoh: 081234567890)."
      );
      return;
    }

    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);

    const storeName = storeProfile?.name || "Bati UMKM";
    const text = `Halo Kak ${name.trim()}, kode verifikasi member ${storeName} Anda adalah: *${code}*. Mohon sebutkan ke kasir.`;
    const waUrl = `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    toast.success(`Kode OTP dibuat untuk ${normalized}`);
  };

  const handleVerifyAndSave = async () => {
    setErrorMsg(null);
    if (!generatedOtp) {
      setErrorMsg("Kirim kode verifikasi terlebih dahulu.");
      return;
    }
    if (otpInput.trim() !== generatedOtp) {
      setErrorMsg("Kode OTP 4 digit tidak cocok. Periksa kembali.");
      return;
    }
    await saveMemberRecord(true);
  };

  const handleSaveNameOnly = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("Nama member wajib diisi.");
      return;
    }
    await saveMemberRecord(initialMember?.isVerified ?? false);
  };

  const handleSkipVerification = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("Nama member wajib diisi.");
      return;
    }
    await saveMemberRecord(false);
  };

  const saveMemberRecord = async (isVerified: boolean) => {
    if (initialMember) {
      const res = await updateMember(initialMember.id, {
        name,
        phone,
        isVerified,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      toast.success(
        isVerified
          ? "Member terverifikasi dan diperbarui."
          : "Data member diperbarui tanpa verifikasi."
      );
      onClose();
      return;
    }

    const res = await addMember({ name, phone, isVerified });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    toast.success(
      isVerified
        ? `${res.member.name} terdaftar & terverifikasi.`
        : `${res.member.name} terdaftar (belum terverifikasi).`
    );
    onSuccess?.(res.member);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {initialMember ? "Edit & Verifikasi Member" : "Tambah Member Baru"}
        </DialogTitle>
        <DialogDescription>
          Kirim kode OTP 4 digit langsung ke WhatsApp pelanggan tanpa API
          berbayar.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-2">
        <div className="space-y-1.5">
          <Label htmlFor="member-name">Nama Pelanggan</Label>
          <Input
            id="member-name"
            placeholder="Contoh: Siti Rahmawati"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="member-wa">Nomor WhatsApp</Label>
          <div className="flex gap-2">
            <Input
              id="member-wa"
              placeholder="0812-3456-7890"
              className="font-mono tabular-nums"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleSendOtp}
              className="shrink-0"
            >
              <Send className="mr-1.5 h-4 w-4" />
              Kirim OTP
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Awalan <span className="font-mono">08...</span> otomatis diubah ke{" "}
            <span className="font-mono">628...</span>
          </p>
        </div>

        {generatedOtp ? (
          <div className="rounded-md border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-3 space-y-2">
            <Label htmlFor="otp-code" className="text-xs font-semibold">
              Masukkan Kode OTP 4 Digit dari Pelanggan
            </Label>
            <Input
              id="otp-code"
              maxLength={4}
              inputMode="numeric"
              placeholder="0000"
              value={otpInput}
              onChange={(e) =>
                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              className="h-11 text-center font-mono text-lg font-bold tracking-[0.4em] tabular-nums bg-white"
            />
          </div>
        ) : null}

        {errorMsg ? (
          <p className="text-xs font-medium text-destructive">{errorMsg}</p>
        ) : null}
      </div>

      <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
        {isEditingSamePhone && !generatedOtp ? (
          <>
            <Button type="button" variant="ghost" onClick={onClose}>
              Batal
            </Button>
            <Button type="button" onClick={handleSaveNameOnly}>
              Simpan Perubahan
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={handleSkipVerification}
              className="text-muted-foreground"
            >
              <SkipForward className="mr-1.5 h-4 w-4" />
              Lewati Verifikasi
            </Button>
            <Button
              type="button"
              onClick={handleVerifyAndSave}
              disabled={!generatedOtp}
            >
              <ShieldCheck className="mr-1.5 h-4 w-4" />
              Verifikasi &amp; Simpan
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}

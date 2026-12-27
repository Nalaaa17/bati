import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { BatiProvider } from "@/lib/bati-store";
import { PwaRegister } from "@/components/pwa-register";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Bati | Kasir Lokal UMKM",
  description:
    "Aplikasi kasir Point of Sale (POS) berbasis lokal untuk UMKM Indonesia. Cepat, offline-ready, dan gratis selamanya.",
  icons: {
    icon: "/logo-bati.png",
    shortcut: "/logo-bati.png",
    apple: "/logo-bati.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Bati",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <PwaRegister />
        <BatiProvider>
          <TooltipProvider>
            {children}
            <Toaster position="bottom-right" richColors />
          </TooltipProvider>
        </BatiProvider>
      </body>
    </html>
  );
}

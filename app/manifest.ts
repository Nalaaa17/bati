import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bati — Kasir Lokal UMKM",
    short_name: "Bati",
    description:
      "Aplikasi kasir Point of Sale (POS) Local-First untuk UMKM Indonesia. Cepat, offline-ready, dan gratis selamanya.",
    start_url: "/pos",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    orientation: "any",
    icons: [
      {
        src: "/logo-bati.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

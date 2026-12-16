import type { MetadataRoute } from "next";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

const SITE = process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br";

// Refaz a lista de hora em hora, para os fretes novos entrarem no Google.
export const revalidate = 3600;

/** Páginas públicas e cada frete ativo (cada frete tem página própria). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const agora = new Date();
  const fixas: MetadataRoute.Sitemap = [
    { url: SITE, lastModified: agora, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/rodovias`, lastModified: agora, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE}/cadastro`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/entrar`, lastModified: agora, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/termos`, lastModified: agora, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/privacidade`, lastModified: agora, changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const snap = await getAdminDb()
      .collection(COLLECTIONS.fretes)
      .where("status", "==", "ativo")
      .limit(2000)
      .get();
    const fretes: MetadataRoute.Sitemap = snap.docs.map((d) => {
      const atualizado = d.data().atualizadoEm as { toDate?: () => Date } | undefined;
      return {
        url: `${SITE}/frete/${d.id}`,
        lastModified: atualizado?.toDate?.() ?? agora,
        changeFrequency: "daily",
        priority: 0.7,
      };
    });
    return [...fixas, ...fretes];
  } catch {
    return fixas;
  }
}

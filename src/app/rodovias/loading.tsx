import { EsqueletoListaCards } from "@/components/shared/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="container max-w-3xl pb-20 pt-28">
      <Skeleton className="h-3 w-48" />
      <Skeleton className="mt-4 h-9 w-80 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-6 h-10 w-56 rounded-lg" />
      <EsqueletoListaCards quantidade={5} />
    </main>
  );
}

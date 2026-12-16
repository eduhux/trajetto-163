import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { SeloBR163 } from "@/components/shared/marco-km";

const COLS = [
  {
    titulo: "Plataforma",
    links: [
      { href: "/#como-funciona", label: "Como funciona" },
      { href: "/#recursos", label: "Recursos" },
      { href: "/#planos", label: "Planos" },
      { href: "/rodovias", label: "Rodovias interditadas" },
    ],
  },
  {
    titulo: "Conta",
    links: [
      { href: "/entrar", label: "Entrar" },
      { href: "/cadastro?tipo=cliente", label: "Criar conta de cliente" },
      { href: "/cadastro?tipo=motorista", label: "Criar conta de motorista" },
    ],
  },
  {
    titulo: "Legal",
    links: [
      { href: "/termos", label: "Termos de uso" },
      { href: "/privacidade", label: "Privacidade" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="faixa-grafite">
      <div className="container py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo size="md" href={null} />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
              Conectando fretes de carga pesada no Brasil inteiro.
            </p>
          </div>
          {COLS.map((col) => (
            <div key={col.titulo}>
              <h4 className="text-sm text-muted-foreground">
                {col.titulo}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-sm text-foreground/80 transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Trajjeto 163. Todos os direitos reservados.</p>
          <span className="flex items-center gap-2 text-muted-foreground"><SeloBR163 className="h-6" /> <span className="font-mono">Brasil inteiro, todas as cidades</span></span>
        </div>
      </div>
    </footer>
  );
}

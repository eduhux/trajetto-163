import type { Metadata } from "next";
import Link from "next/link";
import { PaginaLegal, Secao } from "@/components/shared/pagina-legal";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Termos de uso",
  description:
    "As regras para usar o Trajjeto 163: cadastro, publicação de fretes, chat, avaliações, planos e responsabilidades.",
  alternates: { canonical: "/termos" },
};

export default function TermosPage() {
  return (
    <PaginaLegal
      titulo="Termos de uso"
      resumo={`Estes termos são o acordo entre você e o ${LEGAL.nomeServico}. Ao criar uma conta ou usar a plataforma, você concorda com eles. Leia com atenção, principalmente as seções 2 e 9, que explicam o que a plataforma faz e o que fica sob responsabilidade de quem contrata e de quem transporta.`}
    >
      <Secao numero={1} titulo="Quem somos">
        <p>
          O {LEGAL.nomeServico} é uma plataforma on-line operada por{" "}
          <strong>{LEGAL.responsavel}</strong>, contato{" "}
          <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
            {LEGAL.email}
          </a>
          .
        </p>
      </Secao>

      <Secao numero={2} titulo="O que a plataforma faz e o que não faz">
        <p>
          O {LEGAL.nomeServico} aproxima quem tem carga para enviar (o <strong>cliente</strong>)
          de quem transporta carga pesada (o <strong>motorista</strong>) entre Mato Grosso do Sul,
          Mato Grosso, São Paulo e Minas Gerais. Oferecemos o espaço para publicar fretes, buscar cargas,
          conversar pelo chat e avaliar quem trabalhou com você.
        </p>
        <p>
          <strong>Não somos transportadora, agenciadora de cargas nem parte do contrato de
          frete.</strong> O valor, o prazo, a forma de pagamento, o seguro e todas as condições do
          transporte são combinados diretamente entre cliente e motorista. Não recebemos, não
          retemos e não repassamos o pagamento do frete, e não cobramos comissão sobre ele.
        </p>
      </Secao>

      <Secao numero={3} titulo="Cadastro">
        <ul>
          <li>Para criar uma conta, você precisa ter 18 anos ou mais.</li>
          <li>
            Os dados informados devem ser verdadeiros e estar atualizados. CPF, CNPJ e CNH de
            outra pessoa não podem ser usados.
          </li>
          <li>
            A conta é pessoal. Você é responsável por manter a sua senha em sigilo e por tudo o
            que for feito com a sua conta.
          </li>
          <li>
            Podemos pedir a confirmação de dados ou documentos e recusar ou suspender cadastros
            com informações falsas ou suspeitas.
          </li>
        </ul>
      </Secao>

      <Secao numero={4} titulo="Regras para quem publica fretes">
        <ul>
          <li>
            Publique apenas cargas reais, com origem, destino, peso, datas e valor corretos.
          </li>
          <li>
            É proibido anunciar carga ilegal, roubada, sem nota fiscal quando a lei exigir, ou
            produto perigoso sem a sinalização e a documentação exigidas.
          </li>
          <li>
            Mantenha o anúncio atualizado e encerre o frete quando ele for fechado ou cancelado.
          </li>
        </ul>
      </Secao>

      <Secao numero={5} titulo="Regras para motoristas">
        <ul>
          <li>
            Você é responsável por ter CNH válida na categoria correta, registro na ANTT (RNTRC)
            quando exigido, veículo em condições de rodar e toda a documentação do transporte.
          </li>
          <li>
            Aceite apenas fretes que o seu veículo comporta, respeitando os limites de peso e as
            leis de trânsito.
          </li>
          <li>Cumpra o que foi combinado com o cliente ou avise com antecedência.</li>
        </ul>
      </Secao>

      <Secao numero={6} titulo="Conversas e conduta">
        <ul>
          <li>
            A negociação pode acontecer pelo chat da plataforma ou pelo WhatsApp. Um motorista com
            conta pode abrir o WhatsApp de quem anunciou o frete pelo botão do site, e quem anunciou
            vê o WhatsApp de quem chamou. O texto público do frete não pode ter telefone.
          </li>
          <li>
            É proibido ofender, ameaçar, discriminar, enviar spam, aplicar golpes ou pedir
            pagamento antecipado de taxas que não fazem parte do frete.
          </li>
          <li>
            Desconfie de propostas fora do comum. Na dúvida, confira os dados da outra parte antes
            de fechar.
          </li>
        </ul>
      </Secao>

      <Secao numero={7} titulo="Avaliações">
        <p>
          Depois de um frete, cliente e motorista podem se avaliar. As avaliações devem ser
          honestas e se referir ao serviço realizado. É proibido criar avaliações falsas, combinar
          notas ou usar a avaliação para ameaçar a outra parte. Avaliações que descumprirem essas
          regras podem ser removidas.
        </p>
      </Secao>

      <Secao numero={8} titulo="Planos e pagamento">
        <ul>
          <li>
            O plano <strong>Gratuito</strong> libera publicar e buscar fretes, conversar, receber
            alertas, acompanhar entregas e usar as calculadoras, sem cobrança. Para evitar spam, cada
            conta pode publicar até 200 fretes por mês.
          </li>
          <li>
            Os planos pagos são o <strong>Motorista Pro</strong> (R$ 19,90 por mês ou R$ 199,00 por
            ano) e o <strong>Empresa Pro</strong> (R$ 79,00 por mês ou R$ 790,00 por ano). Eles dão
            os benefícios mostrados na página de planos, como destaque, alerta antecipado e o Selo
            Profissional. O Selo Profissional depende da conferência dos documentos pela equipe e
            só aparece enquanto o plano estiver ativo. O impulso avulso de um frete custa R$ 9,90 e
            deixa o frete em destaque por 3 dias. Os preços podem mudar. Uma mudança não afeta o
            período que você já pagou.
          </li>
          <li>
            A assinatura é cobrada de forma recorrente pelo Mercado Pago, no mesmo dia do ciclo,
            até ser cancelada.
          </li>
          <li>
            Você pode cancelar quando quiser, na página Assinatura. Ao cancelar, as cobranças
            futuras param e o plano Pro continua valendo até o fim do período já pago. Depois
            disso, a conta volta ao plano Gratuito.
          </li>
          <li>
            <strong>Direito de arrependimento:</strong> você pode desistir da contratação em até 7
            dias depois do primeiro pagamento e receber o valor de volta, como garante o Código de
            Defesa do Consumidor. Basta escrever para o nosso e-mail de contato.
          </li>
        </ul>
      </Secao>

      <Secao numero={9} titulo="Responsabilidades">
        <p>
          Como a plataforma não participa do transporte, não respondemos por: atraso, perda, avaria
          ou roubo da carga; falta de pagamento do frete; acidentes; multas; informações falsas
          prestadas por usuários; nem por acordos feitos fora da plataforma.
        </p>
        <p>
          Fazemos o possível para manter o site no ar e seguro, mas ele pode ficar fora do ar em
          manutenções ou por falhas de terceiros. Nesse caso, não há indenização por lucros que
          você deixou de ganhar.
        </p>
        <p>
          Nada nestes termos limita direitos que a lei garante a você como consumidor.
        </p>
      </Secao>

      <Secao numero={10} titulo="Suspensão e encerramento">
        <p>
          Podemos suspender ou encerrar contas que descumprirem estes termos, apresentarem sinais
          de fraude ou colocarem outros usuários em risco, removendo anúncios e mensagens
          relacionados. Você pode excluir a sua conta a qualquer momento, pelo botão Excluir
          minha conta, no seu perfil.
        </p>
      </Secao>

      <Secao numero={11} titulo="Privacidade">
        <p>
          O uso dos seus dados é explicado na{" "}
          <Link href="/privacidade" className="text-trajetto underline-offset-4 hover:underline">
            Política de Privacidade
          </Link>
          , que faz parte destes termos.
        </p>
      </Secao>

      <Secao numero={12} titulo="Mudanças e foro">
        <p>
          Podemos atualizar estes termos. A data no topo da página mostra a última versão. Se a
          mudança for importante, avisaremos na plataforma ou por e-mail antes de ela valer.
        </p>
        <p>
          Estes termos seguem as leis brasileiras. Fica eleito o foro de {LEGAL.foro} para
          resolver qualquer disputa, ressalvado o direito do consumidor de propor a ação no foro
          do próprio domicílio.
        </p>
      </Secao>
    </PaginaLegal>
  );
}

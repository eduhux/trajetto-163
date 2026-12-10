import type { Metadata } from "next";
import Link from "next/link";
import { PaginaLegal, Secao } from "@/components/shared/pagina-legal";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Quais dados o Trajjeto 163 coleta, para que usa, com quem compartilha e como você exerce os seus direitos pela LGPD.",
  alternates: { canonical: "/privacidade" },
};

export default function PrivacidadePage() {
  return (
    <PaginaLegal
      titulo="Política de Privacidade"
      resumo={`Aqui explicamos, em linguagem direta, quais dados o ${LEGAL.nomeServico} coleta, por que coleta, com quem compartilha e como você pode pedir para ver, corrigir ou apagar o que é seu. Esta política segue a Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).`}
    >
      <Secao numero={1} titulo="Quem cuida dos seus dados">
        <p>
          O {LEGAL.nomeServico} é operado por <strong>{LEGAL.responsavel}</strong>, que é o
          controlador dos dados pessoais tratados na plataforma, nos termos da LGPD. O contato
          para qualquer assunto de privacidade, inclusive como encarregado de dados, é{" "}
          <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
            {LEGAL.email}
          </a>
          .
        </p>
      </Secao>

      <Secao numero={2} titulo="Quais dados coletamos">
        <p>
          <strong>De todos os usuários:</strong> nome completo, e-mail, CPF ou CNPJ, telefone,
          cidade e estado, e foto de perfil, se você enviar uma.
        </p>
        <p>
          <strong>Dos motoristas, além disso:</strong> número, categoria e foto da CNH, placa e
          capacidade de carga do veículo e as rotas em que costuma rodar.
        </p>
        <p>
          <strong>Do uso da plataforma:</strong> os fretes que você publica, as mensagens e os
          anexos trocados no chat, as avaliações que você dá e recebe, e dados técnicos de acesso
          (endereço IP, data e hora, tipo de aparelho e navegador), registrados pelos nossos
          provedores de hospedagem.
        </p>
        <p>
          <strong>Do pagamento:</strong> o Mercado Pago processa as assinaturas. Nós recebemos
          apenas o status da assinatura, o valor e a data da próxima cobrança. Os dados do seu
          cartão ou da sua conta ficam com o Mercado Pago e nunca passam pelo nosso sistema.
        </p>
      </Secao>

      <Secao numero={3} titulo="Para que usamos">
        <ul>
          <li>
            Criar e manter a sua conta e permitir que você publique, encontre e negocie fretes
            (execução do contrato com você).
          </li>
          <li>
            Mostrar aos outros usuários as informações necessárias para a negociação, como o
            nome de quem publicou o frete e a reputação de quem está no chat.
          </li>
          <li>
            Conferir a identidade e a habilitação dos motoristas e prevenir fraudes, contas falsas
            e golpes (legítimo interesse e proteção ao crédito).
          </li>
          <li>Cobrar e gerenciar as assinaturas dos planos pagos.</li>
          <li>
            Ligar quem tem carga a quem roda: um motorista com conta pode abrir o WhatsApp de quem
            anunciou o frete, e quem anunciou vê o WhatsApp dos motoristas que chamaram.
          </li>
          <li>Responder pedidos, reclamações e cumprir obrigações legais.</li>
        </ul>
        <p>Não vendemos os seus dados e não os usamos para publicidade de terceiros.</p>
      </Secao>

      <Secao numero={4} titulo="O que fica visível para outras pessoas">
        <ul>
          <li>
            <strong>Fretes publicados são públicos:</strong> origem, destino, carga, peso, datas,
            valor e o nome de quem publicou podem ser vistos por qualquer pessoa, inclusive por
            quem recebe o link compartilhado no WhatsApp.
          </li>
          <li>
            <strong>No chat,</strong> o outro participante vê o seu nome, a sua foto de perfil e a
            sua reputação na plataforma.
          </li>
          <li>
            <strong>Telefone (WhatsApp):</strong> não fica público. Ele só é usado para abrir a
            conversa no WhatsApp entre um motorista com conta e quem anunciou um frete, quando um
            deles toca no botão do WhatsApp.
          </li>
          <li>
            <strong>Nunca ficam públicos:</strong> CPF ou CNPJ, e-mail, número e foto da CNH. Esses
            dados só são acessados por você e pela administração da plataforma.
          </li>
        </ul>
      </Secao>

      <Secao numero={5} titulo="Com quem compartilhamos">
        <p>Usamos serviços de terceiros que tratam dados em nosso nome:</p>
        <ul>
          <li>
            <strong>Google Firebase</strong>, para login, banco de dados e armazenamento de fotos
            e anexos.
          </li>
          <li>
            <strong>Vercel</strong>, para hospedar o site.
          </li>
          <li>
            <strong>Mercado Pago</strong>, para processar os pagamentos das assinaturas.
          </li>
        </ul>
        <p>
          Alguns desses serviços guardam dados em servidores fora do Brasil, com as garantias de
          proteção exigidas pela LGPD. Também podemos compartilhar dados com autoridades quando
          houver ordem judicial ou obrigação legal.
        </p>
      </Secao>

      <Secao numero={6} titulo="Por quanto tempo guardamos">
        <p>
          Guardamos os seus dados enquanto a sua conta estiver ativa. Quando você exclui a conta,
          apagamos o seu perfil e as suas fotos, encerramos os seus fretes ativos e trocamos o
          seu nome por &quot;Usuário excluído&quot; nas conversas, fretes antigos e avaliações, que
          continuam visíveis para a outra parte da negociação. Só mantemos o que a lei nos
          obriga a guardar: os registros de acesso são guardados por 6 meses, como exige o Marco Civil da
          Internet (Lei 12.965/2014), e os registros de pagamento pelo prazo exigido pela
          legislação fiscal.
        </p>
      </Secao>

      <Secao numero={7} titulo="Seus direitos">
        <p>Pela LGPD, você pode, a qualquer momento:</p>
        <ul>
          <li>confirmar se tratamos os seus dados e pedir uma cópia deles;</li>
          <li>corrigir dados incompletos ou errados (boa parte você mesmo edita no seu perfil);</li>
          <li>
            excluir sua conta e seus dados a qualquer momento, pelo botão Excluir minha conta,
            no seu perfil;
          </li>
          <li>saber com quem compartilhamos os seus dados;</li>
          <li>revogar um consentimento que tenha dado;</li>
          <li>reclamar na Autoridade Nacional de Proteção de Dados (ANPD).</li>
        </ul>
        <p>
          Para exercer qualquer um desses direitos, escreva para{" "}
          <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
            {LEGAL.email}
          </a>{" "}
          a partir do e-mail da sua conta. Respondemos em até 15 dias.
        </p>
      </Secao>

      <Secao numero={8} titulo="Segurança">
        <p>
          O acesso aos dados é controlado por regras no banco de dados: cada usuário só lê o
          próprio perfil, as conversas são vistas apenas pelos participantes e a foto da CNH só é
          acessada pelo próprio motorista e pela administração. A conexão com o site é sempre
          criptografada. Nenhum sistema é totalmente imune a falhas. Se acontecer um incidente que
          possa causar risco ou dano relevante a você, avisaremos você e a ANPD.
        </p>
      </Secao>

      <Secao numero={9} titulo="Cookies e armazenamento no navegador">
        <p>
          Usamos apenas o armazenamento necessário para manter você conectado à sua conta e
          lembrar algumas preferências, como o tutorial de boas-vindas já visto. Não usamos
          cookies de publicidade.
        </p>
      </Secao>

      <Secao numero={10} titulo="Menores de idade">
        <p>
          A plataforma é destinada a maiores de 18 anos. Não criamos contas de menores de idade de
          forma consciente. Se identificarmos uma, ela será encerrada.
        </p>
      </Secao>

      <Secao numero={11} titulo="Mudanças nesta política">
        <p>
          Podemos atualizar esta política. A data no topo da página mostra a última versão. Se a
          mudança for importante, avisaremos na plataforma ou por e-mail. Veja também os{" "}
          <Link href="/termos" className="text-trajetto underline-offset-4 hover:underline">
            Termos de uso
          </Link>
          .
        </p>
      </Secao>
    </PaginaLegal>
  );
}

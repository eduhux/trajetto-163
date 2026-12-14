import { IMPULSO, PRECOS } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";

/**
 * Base de respostas do assistente de suporte. O assistente procura a
 * pergunta pelas palavras-chave; quando não acha ou a pessoa pede, a conversa
 * vai para a equipe, que responde pelo admin.
 */
export interface TopicoSuporte {
  id: string;
  titulo: string;
  palavras: string[];
  resposta: string;
  link?: { href: string; rotulo: string };
  publico?: "motorista" | "cliente";
}

const m = formatCurrencyBRL;

export const TOPICOS_SUPORTE: TopicoSuporte[] = [
  {
    id: "publicar",
    titulo: "Como publico um frete?",
    palavras: ["publicar", "anunciar", "anuncio", "postar", "cadastrar frete", "novo frete", "carga"],
    resposta:
      "No menu, toque em Publicar frete. Preencha origem, destino, carga e valor. Publicar é grátis e sem limite. Os motoristas com alerta naquela rota recebem o aviso no celular.",
    link: { href: "/publicar", rotulo: "Publicar frete" },
    publico: "cliente",
  },
  {
    id: "achar",
    titulo: "Como acho frete e falo com quem anunciou?",
    palavras: ["achar", "buscar", "procurar", "encontrar", "frete", "contato", "whatsapp", "falar", "conversar"],
    resposta:
      "Em Buscar fretes, filtre por estado, cidade e valor. Em cada frete tem o botão WhatsApp, que abre a conversa direto com quem anunciou, e o botão Conversar, para o chat do site. Para usar o WhatsApp é preciso ter o e-mail confirmado.",
    link: { href: "/fretes", rotulo: "Buscar fretes" },
  },
  {
    id: "alertas",
    titulo: "Como recebo aviso de frete na minha rota?",
    palavras: ["alerta", "aviso", "notificação", "notificacao", "rota", "voltar vazio", "retorno"],
    resposta:
      "Em Alertas, salve as rotas que você roda e ligue as notificações do celular. No plano gratuito são 2 rotas; no Motorista Pro são 6 e o aviso chega pelo menos 15 minutos antes dos outros motoristas.",
    link: { href: "/alertas", rotulo: "Abrir Alertas" },
    publico: "motorista",
  },
  {
    id: "disponivel",
    titulo: "Estou com o caminhão vazio. Como aviso as empresas?",
    palavras: ["vazio", "disponível", "disponivel", "caminhão parado", "caminhao parado", "sem carga", "anunciar caminhão", "anunciar caminhao"],
    resposta:
      "No menu, toque em Estou vazio. Diga onde o caminhão está, para quais estados aceita ir e quando sai. As empresas veem em Caminhões disponíveis e te chamam no WhatsApp. No gratuito é 1 anúncio por 3 dias; no Motorista Pro são 3 anúncios, 7 dias e no topo da lista.",
    link: { href: "/disponivel", rotulo: "Anunciar caminhão vazio" },
    publico: "motorista",
  },
  {
    id: "volta",
    titulo: "Como acho frete de volta?",
    palavras: ["volta", "retorno", "voltar vazio", "frete de volta", "frete de retorno"],
    resposta:
      "Quando um frete é fechado com você, abra Viagens. Embaixo da viagem aparece quantos fretes saem da cidade e do estado onde você vai descarregar, com o botão Ver fretes de volta. Se não tiver nenhum, use Anunciar que estou vazio lá e as empresas te chamam.",
    link: { href: "/viagens", rotulo: "Abrir Viagens" },
    publico: "motorista",
  },
  {
    id: "alcance",
    titulo: "Quantos motoristas viram o meu frete?",
    palavras: ["viram", "visualizações", "visualizacoes", "alcance", "quantos motoristas", "ninguém chamou", "ninguem chamou"],
    resposta:
      "Em Meus fretes, cada frete no ar mostra quantos motoristas receberam o alerta da rota, quantas vezes ele foi visto e quantos chamaram no WhatsApp. Se estiver parado, impulsione ou confira se o valor está acima do piso da ANTT.",
    link: { href: "/meus-fretes", rotulo: "Abrir Meus fretes" },
    publico: "cliente",
  },
  {
    id: "caminhoes",
    titulo: "Como acho um caminhão disponível?",
    palavras: ["achar caminhão", "achar caminhao", "caminhões disponíveis", "caminhoes disponiveis", "preciso de caminhão", "preciso de caminhao", "motorista disponível", "motorista disponivel"],
    resposta:
      "Em Caminhões, veja os motoristas com o caminhão vazio, filtre pelo estado onde ele está e para onde aceita ir, e toque em Chamar no WhatsApp.",
    link: { href: "/caminhoes", rotulo: "Ver caminhões disponíveis" },
    publico: "cliente",
  },
  {
    id: "fechar",
    titulo: "Combinei pelo WhatsApp. Como marco no site?",
    palavras: ["fechei", "fechar", "combinei", "combinado", "interessados", "escolher motorista"],
    resposta:
      "Quem anunciou abre Meus fretes, toca em Interessados e depois em Fechei com ele. O motorista vê o frete em Viagens e marca Carregado, Saí para viagem e Entregue. Quem anunciou acompanha tudo, inclusive no mapa.",
    link: { href: "/meus-fretes", rotulo: "Meus fretes" },
  },
  {
    id: "acompanhar",
    titulo: "Como acompanho a entrega no mapa?",
    palavras: ["acompanhar", "rastrear", "rastreio", "mapa", "localização", "localizacao", "onde está", "gps", "tempo real"],
    resposta:
      "Depois de marcar Saí para viagem, o motorista toca em Compartilhar localização. O mapa do link de acompanhamento mostra a carreta e se atualiza sozinho. A posição só é enviada com a página do Trajjeto aberta no celular do motorista; se ele fechar, o mapa avisa há quanto tempo foi a última posição.",
  },
  {
    id: "localizacao_parou",
    titulo: "A localização parou de atualizar",
    palavras: ["localização parou", "localizacao parou", "parou de atualizar", "parou", "não atualiza", "nao atualiza", "travou", "sumiu", "não aparece", "nao aparece"],
    resposta:
      "O celular só manda a posição com a página do Trajjeto aberta. Peça para o motorista abrir Viagens (ou a conversa do frete), conferir se o GPS está ligado e se o navegador tem permissão de localização. Se for fechar o navegador, ele pode mandar a localização em tempo real pelo WhatsApp.",
  },
  {
    id: "planos",
    titulo: "Quanto custa? O que é o plano Pro?",
    palavras: ["preço", "preco", "custa", "valor do plano", "plano", "premium", "assinar", "quanto custa"],
    resposta: `Usar o Trajjeto é grátis: publicar, buscar, conversar, alertas, acompanhamento e calculadoras. O Motorista Pro custa ${m(PRECOS.motorista.mensal)} por mês (ou ${m(PRECOS.motorista.anual)} por ano) e o Empresa Pro custa ${m(PRECOS.cliente.mensal)} por mês (ou ${m(PRECOS.cliente.anual)} por ano). O Pro dá destaque, alerta antecipado e o Selo Profissional.`,
    link: { href: "/planos", rotulo: "Ver planos" },
  },
  {
    id: "cancelar",
    titulo: "Como cancelo a assinatura?",
    palavras: ["minha assinatura", "cancelar assinatura", "cancelar", "cancelamento", "desistir", "reembolso", "estorno", "arrependimento", "cobrança", "cobranca"],
    resposta:
      "Na página Assinatura, toque em Cancelar assinatura. As cobranças param e o plano continua valendo até o fim do período pago. Se for dentro de 7 dias do primeiro pagamento, você tem direito ao reembolso: fale com a equipe por aqui.",
    link: { href: "/assinatura", rotulo: "Minha assinatura" },
  },
  {
    id: "impulso",
    titulo: "O que é impulsionar um frete?",
    palavras: ["impulsionar", "impulso", "destaque", "topo", "urgente"],
    resposta: `Em Meus fretes, o botão Impulsionar deixa o frete no topo da busca por ${IMPULSO.dias} dias e avisa os motoristas daquela rota como frete urgente. Custa ${m(IMPULSO.preco)}, pago uma vez no cartão ou boleto. Quem é Empresa Pro já tem todos os fretes em destaque.`,
    link: { href: "/meus-fretes", rotulo: "Meus fretes" },
    publico: "cliente",
  },
  {
    id: "verificado",
    titulo: "Como ganho o selo de verificado?",
    palavras: ["verificado", "verificar", "verificação", "verificacao", "selo verde", "cnh", "placa", "documento"],
    resposta:
      "O selo de verificado é grátis para motoristas. Deixe a CNH e a placa certas no seu perfil; a equipe confere e pode pedir foto da CNH e do documento do veículo pelo WhatsApp.",
    link: { href: "/perfil", rotulo: "Meu perfil" },
    publico: "motorista",
  },
  {
    id: "selo",
    titulo: "O que é o Selo Profissional?",
    palavras: ["selo profissional", "profissional", "rntrc", "antt", "cnpj"],
    resposta:
      "É o selo de quem tem o plano Pro e passou pela conferência: para motoristas a equipe confere o RNTRC na ANTT; para empresas o CNPJ é conferido na Receita na hora e, se estiver ativo, o selo sai na mesma hora. Peça na página Assinatura depois de assinar o Pro.",
    link: { href: "/assinatura", rotulo: "Minha assinatura" },
  },
  {
    id: "calculadoras",
    titulo: "Como calculo o custo da viagem e o piso da ANTT?",
    palavras: ["custo", "diesel", "pedágio", "pedagio", "piso", "antt", "lucro", "calcular", "calculadora", "imposto", "cbs", "ibs", "líquido", "liquido"],
    resposta:
      "Em Calculadoras você vê a rota no mapa, o diesel, o pedágio, o lucro e o piso mínimo da ANTT. Na outra aba, o frete líquido com CBS e IBS. Tudo grátis.",
    link: { href: "/custo-viagem", rotulo: "Abrir Calculadoras" },
  },
  {
    id: "pagamento_frete",
    titulo: "Como funciona o pagamento do frete?",
    palavras: ["pagamento do frete", "receber", "pagar o frete", "adiantamento", "golpe", "taxa", "pix do frete"],
    resposta:
      "O Trajjeto não fica com dinheiro do frete nem cobra comissão: o valor é combinado e pago direto entre vocês. Cuidado com quem pede taxa adiantada para liberar carga; isso é golpe comum. Se acontecer, use o botão Denunciar.",
  },
  {
    id: "senha",
    titulo: "Esqueci a senha",
    palavras: ["senha", "esqueci", "entrar", "login", "acesso", "não consigo entrar", "nao consigo entrar"],
    resposta:
      "Na tela de entrar, toque em Esqueci minha senha e informe o e-mail do cadastro. O link para criar uma senha nova chega no seu e-mail; confira também o spam.",
    link: { href: "/recuperar-senha", rotulo: "Recuperar senha" },
  },
  {
    id: "email",
    titulo: "Não recebi o e-mail de confirmação",
    palavras: ["confirmar", "confirmação", "confirmacao", "e-mail", "email", "não chegou", "nao chegou"],
    resposta:
      "Na faixa amarela do topo do site, toque em Reenviar e-mail. Depois de abrir o link, toque em Já confirmei. Confira a caixa de spam e as abas Promoções e Atualizações. Se continuar sem chegar, fale com a equipe por aqui.",
  },
  {
    id: "denunciar",
    titulo: "Quero denunciar um frete ou uma pessoa",
    palavras: ["denunciar", "denúncia", "denuncia", "golpista", "fraude", "falso", "ameaça", "ameaca"],
    resposta:
      "Use o botão Denunciar no próprio frete ou no topo da conversa. A equipe analisa todas as denúncias. Se for urgente, fale com a equipe por aqui também.",
  },
  {
    id: "excluir",
    titulo: "Como apago minha conta?",
    palavras: ["excluir", "apagar", "deletar", "remover conta", "lgpd", "meus dados"],
    resposta:
      "Em Meu perfil, no final da página, toque em Excluir conta. Seus dados são apagados e, se você tiver plano Pro, a assinatura é cancelada.",
    link: { href: "/perfil", rotulo: "Meu perfil" },
  },
];

function normalizar(t: string) {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Raiz simples da palavra, para "cancelo" achar "cancelar" e "publiquei" achar "publicar". */
function raiz(w: string) {
  return w.length <= 5 ? w : w.slice(0, Math.max(5, w.length - 2));
}

/** Acha o tópico que mais combina com a pergunta. Devolve null se nada servir. */
export function buscarTopico(pergunta: string): TopicoSuporte | null {
  const p = ` ${normalizar(pergunta).replace(/[^a-z0-9 ]/g, " ")} `;
  const tokens = p.split(/\s+/).filter(Boolean);
  let melhor: { t: TopicoSuporte; pontos: number } | null = null;
  for (const t of TOPICOS_SUPORTE) {
    let pontos = 0;
    for (const palavra of t.palavras) {
      const w = normalizar(palavra);
      if (w.includes(" ")) {
        if (p.includes(` ${w} `) || p.includes(w)) pontos += 3;
      } else if (tokens.includes(w)) {
        pontos += w.length >= 6 ? 2 : 1;
      } else if (w.length > 5 && tokens.some((tok) => tok.startsWith(raiz(w)))) {
        pontos += 1.5;
      }
    }
    if (pontos > 0 && (!melhor || pontos > melhor.pontos)) melhor = { t, pontos };
  }
  return melhor?.t ?? null;
}

/** Pede para falar com uma pessoa? */
export function querAtendente(pergunta: string) {
  const p = normalizar(pergunta);
  return ["atendente", "humano", "pessoa", "equipe", "suporte", "falar com alguem", "falar com voces"].some((x) =>
    p.includes(x),
  );
}

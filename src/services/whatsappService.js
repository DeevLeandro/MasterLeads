import { toWhatsAppNumber, firstDisplayName } from '../utils/formatters'
import { COMMERCIAL_NAME } from '../utils/constants'

export const MESSAGE_KINDS = [
  { id: 'primeiro', label: 'Primeiro contato' },
  { id: 'portabilidade', label: 'Portabilidade (outra operadora)' },
  { id: 'aparelho', label: 'Oferta de aparelho' },
  { id: 'acessorios', label: 'Acessórios' },
  { id: 'plano', label: 'Plano TIM / upgrade' },
  { id: 'followup', label: 'Acompanhamento (follow-up)' },
]

const firstName = (n = '') => (n.trim().split(/\s+/)[0] || '')

/**
 * Regras de copywriting TIM Camboriú:
 *  - identidade SEMPRE "TIM Camboriú"
 *  - vendedor = dono do perfil (lead.vendedor || store.nome)
 *  - nunca promete preço, só convida a simular
 *  - desconto em aparelho/acessório SEMPRE condicionado a plano/portabilidade
 *  - frases curtas, sem gatilhos de spam ("clique", "urgente", "promoção")
 */
export function buildMessage(kind, lead, store) {
  const nome = firstDisplayName(lead.nome) || 'tudo bem'
  const vendedor = (lead.vendedor || store?.nome || '').trim() || 'seu consultor'
  const abertura = `Olá, ${nome}! Aqui é ${vendedor}, da ${COMMERCIAL_NAME}.`
  const operadoraAtual = (lead.operadora || '').trim()
  const outraOperadora = operadoraAtual && operadoraAtual !== 'TIM' && operadoraAtual !== 'Não informado'

  switch (kind) {
    /* ---------------- PORTABILIDADE ---------------- */
    case 'portabilidade':
      if (outraOperadora) {
        return (
          `${abertura} Vi que você está com a ${operadoraAtual} hoje. ` +
          `Me conta uma coisa: ela tem te atendido como você espera? E quanto você paga no seu plano atual? ` +
          `Pergunto porque na TIM temos condições que costumam surpreender quem vem de outra operadora, ` +
          `e consigo verificar sem compromisso o que faz mais sentido pra você.`
        )
      }
      return (
        `${abertura} Vi seu interesse em conhecer melhor os planos da TIM. ` +
        `Me diz uma coisa: qual operadora você usa hoje e quanto está pagando no seu plano? ` +
        `Com essa informação eu já consigo te mostrar as opções que realmente valem a pena pra você.`
      )

    /* ---------------- APARELHO ---------------- */
    case 'aparelho':
      if (outraOperadora) {
        return (
          `${abertura} Sobre o aparelho que você comentou: ` +
          `dependendo do plano TIM que a gente fechar, consigo condições de até 40% ou mais de desconto em aparelhos e acessórios da loja. ` +
          `Quer que eu simule algumas opções com base no que você procura hoje?`
        )
      }
      return (
        `${abertura} Vi que você está de olho em um aparelho novo. ` +
        `Dependendo do seu plano, consigo condições especiais em aparelhos e acessórios aqui na loja — em alguns casos, 40% ou mais de desconto. ` +
        `Me conta qual modelo você tem em mente e quanto pretende investir, que eu vejo o que consigo encaixar pra você.`
      )

    /* ---------------- ACESSÓRIOS ---------------- */
    case 'acessorios':
      return (
        `${abertura} Vi que você tem interesse em acessórios. ` +
        `Aqui na loja temos opções que combinam com seu aparelho, e em alguns casos consigo condições especiais em acessórios quando fechamos um plano ou uma portabilidade. ` +
        `Me conta o que você está procurando que eu já vejo o que consigo fazer pra você.`
      )

    /* ---------------- PLANO / UPGRADE ---------------- */
    case 'plano':
      if (outraOperadora) {
        return (
          `${abertura} Vi que hoje você está com a ${operadoraAtual}. ` +
          `Posso te mostrar como a TIM fica no seu caso? ` +
          `Só preciso saber quanto você paga hoje e o que costuma usar mais (internet, ligações, redes sociais) — aí eu já te trago as opções que realmente compensam.`
        )
      }
      return (
        `${abertura} Vi que você quer rever seu plano. ` +
        `Me conta quanto você paga hoje e o que mais usa no celular (internet, ligações, apps). ` +
        `Com isso eu já consigo te mostrar as opções TIM que fazem mais sentido pro seu perfil.`
      )

    /* ---------------- FOLLOW-UP ---------------- */
    case 'followup':
      return (
        `${abertura} Passando pra saber se você conseguiu pensar sobre o que a gente conversou. ` +
        `Ficou alguma dúvida que eu possa esclarecer? Estou por aqui pra te ajudar.`
      )

    /* ---------------- PRIMEIRO CONTATO ---------------- */
    default:
      if (outraOperadora) {
        return (
          `${abertura} Recebi seu contato e já quero entender melhor o que você procura. ` +
          `Vi que hoje você usa a ${operadoraAtual} — ela está te atendendo bem? E quanto você paga no seu plano? ` +
          `Com essas informações eu já consigo te mostrar as opções da TIM que fazem sentido pro seu uso.`
        )
      }
      return (
        `${abertura} Recebi seu contato e estou aqui pra te ajudar a encontrar a melhor opção. ` +
        `Posso te fazer duas perguntas rápidas pra já direcionar o que faz mais sentido pra você?`
      )
  }
}

export function defaultKind(lead) {
  if (['Aguardando retorno', 'Proposta apresentada'].includes(lead.status)) return 'followup'
  const i = lead.interesse || ''
  if (i === 'Portabilidade') return 'portabilidade'
  if (i === 'Aparelho' || i === 'Aparelho + plano') return 'aparelho'
  if (i === 'Acessórios') return 'acessorios'
  if (i === 'Plano de telefonia') return 'plano'
  return 'primeiro'
}

export function whatsappLink(phone, text = '') {
  const n = toWhatsAppNumber(phone)
  if (!n) return null
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

/**
 * Dicas anti-banimento exibidas ao vendedor.
 * Regras baseadas nas diretrizes do WhatsApp Business para números pessoais.
 */
export const WHATSAPP_SAFETY_RULES = [
  {
    title: 'Envie no máximo 30 a 50 mensagens por dia',
    detail: 'Acima disso o WhatsApp pode classificar seu número como spam. Se precisar falar com muita gente, divida ao longo do dia.',
  },
  {
    title: 'Espere 2 a 3 minutos entre um envio e outro',
    detail: 'Envios em rajada (10 seguidos em 1 minuto) são o principal motivo de banimento.',
  },
  {
    title: 'Só envie para quem já demonstrou interesse',
    detail: 'Este CRM só deve ser usado com leads que vieram do MAILING ou de contato direto. Nunca importe listas compradas.',
  },
  {
    title: 'Peça para o cliente salvar seu número',
    detail: 'Se o cliente salva seu contato, o WhatsApp entende que a conversa é legítima. Diga: "Salva meu número aí pra facilitar".',
  },
  {
    title: 'Personalize sempre a mensagem',
    detail: 'Este sistema já usa o primeiro nome do cliente. Nunca apague — mensagens idênticas em massa são o gatilho nº 1 de banimento.',
  },
  {
    title: 'Evite mandar links em excesso',
    detail: 'O link wa.me só é usado para abrir a conversa. Dentro do WhatsApp, evite colar links de sites na primeira mensagem.',
  },
  {
    title: 'Se possível, use o WhatsApp Business',
    detail: 'O WhatsApp Business tem limites mais altos e recursos como respostas rápidas, catálogo e etiquetas. Recomendado para vendedores.',
  },
]
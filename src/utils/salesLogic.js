import { differenceInDays, parseISO, isPast, isToday } from 'date-fns'

// Configuração de pesos (transparente para futura customização)
export const SCORE_WEIGHTS = {
  interesse: 20,
  proposta: 30,
  resposta: 15,
  proximo_contato_hoje: 15,
  atraso_moderado: 10,
  atraso_grave: 20,
  sem_interacao_7_dias: 15,
}

export function getLeadScore(lead) {
  if (['Convertido', 'Perdido'].includes(lead.status)) {
    return { score: 0, class: 'Fechado', color: 'gray' }
  }

  let score = 0
  const hasInteresse = lead.interesse && lead.interesse !== 'Outros' && lead.interesse !== 'Plano de telefonia'
  const hasProposta = lead.status === 'Proposta apresentada'
  const hasResposta = (lead.notas || []).some(n => n.tipo === 'resposta' || n.texto?.toLowerCase().includes('respondeu'))
  
  // 1. Interesse Demonstrado
  if (hasInteresse) score += SCORE_WEIGHTS.interesse

  // 2. Proposta Apresentada
  if (hasProposta) score += SCORE_WEIGHTS.proposta

  // 3. Respostas Registradas
  if (hasResposta) score += SCORE_WEIGHTS.resposta

  // 4. Próximo Retorno
  if (lead.proximoContato) {
    const date = parseISO(lead.proximoContato)
    if (isToday(date)) {
      score += SCORE_WEIGHTS.proximo_contato_hoje
    } else if (isPast(date)) {
      const diasAtraso = differenceInDays(new Date(), date)
      if (diasAtraso > 3) score += SCORE_WEIGHTS.atraso_grave
      else score += SCORE_WEIGHTS.atraso_moderado
    }
  }

  // 5. Tempo sem interação (baseado na data de atualização)
  const diasSemInteracao = differenceInDays(new Date(), parseISO(lead.atualizadoEm))
  if (diasSemInteracao >= 7 && score > 0) {
    // Só pontua ociosidade se o lead já tinha potencial (senão não faz sentido)
    score += SCORE_WEIGHTS.sem_interacao_7_dias
  }

  // Limita o score a 100
  score = Math.min(100, score)

  // Classificação
  let classLabel = 'Baixa'
  let color = 'gray'
  if (score >= 90) { classLabel = 'Muito Alta'; color = 'red' }
  else if (score >= 70) { classLabel = 'Alta'; color = 'orange' }
  else if (score >= 40) { classLabel = 'Média'; color = 'blue' }

  return { score, class: classLabel, color }
}

export function getNextAction(lead) {
  if (lead.status === 'Novo') return 'Fazer o primeiro contato'
  if (lead.status === 'Proposta apresentada') return 'Cobrar resposta da proposta'
  if (lead.status === 'Aguardando retorno') return 'Verificar se já pensou no que conversamos'
  
  if (lead.proximoContato && isPast(parseISO(lead.proximoContato))) {
    return 'Retorno atrasado - Entrar em contato urgente'
  }
  if (lead.proximoContato && isToday(parseISO(lead.proximoContato))) {
    return 'Retorno agendado para hoje'
  }
  
  return 'Manter acompanhamento'
}

export const INTERACTION_TYPES = [
  { id: 'whatsapp', label: 'WhatsApp Enviado', icon: 'MessageCircle' },
  { id: 'ligacao', label: 'Ligação Realizada', icon: 'Phone' },
  { id: 'resposta', label: 'Cliente Respondeu', icon: 'MessageSquare' },
  { id: 'proposta', label: 'Proposta Apresentada', icon: 'FileText' },
  { id: 'retorno', label: 'Retorno Solicitado', icon: 'CalendarClock' },
  { id: 'venda', label: 'Venda Realizada', icon: 'CheckCircle2' },
  { id: 'sem_interesse', label: 'Cliente sem Interesse', icon: 'XCircle' },
  { id: 'nota', label: 'Observação Livre', icon: 'StickyNote' },
]
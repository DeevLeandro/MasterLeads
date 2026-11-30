import { differenceInDays, parseISO, isPast, isToday } from 'date-fns'

export function getLeadScore(lead) {
  if (['Convertido', 'Perdido'].includes(lead.status)) {
    return { score: 0, class: 'Fechado', color: 'gray', reason: 'Lead já finalizado' }
  }

  let score = 0
  const reasons = []

  // 1. Interesse (0 a 25)
  if (lead.interesse === 'Aparelho + plano' || lead.interesse === 'Portabilidade') {
    score += 25
    reasons.push('Interesse alto (Portabilidade/Aparelho)')
  } else if (lead.interesse === 'Plano de telefonia') {
    score += 15
    reasons.push('Interesse em plano')
  }

  // 2. Status (0 a 30)
  if (lead.status === 'Proposta apresentada') {
    score += 30
    reasons.push('Proposta já apresentada')
  } else if (lead.status === 'Aguardando retorno') {
    score += 20
    reasons.push('Aguardando resposta do cliente')
  } else if (lead.status === 'Novo') {
    score += 10
    reasons.push('Novo lead para contato')
  }

  // 3. Próximo Contato (0 a 30)
  if (lead.proximoContato) {
    const date = parseISO(lead.proximoContato)
    if (isToday(date)) {
      score += 20
      reasons.push('Retorno agendado para HOJE')
    } else if (isPast(date)) {
      score += 30
      reasons.push('Retorno ATRASADO (prioridade)')
    } else {
      score += 10
      reasons.push('Retorno agendado para o futuro')
    }
  } else {
    // Se não tem data, perde pontos se estiver parado
    const diasSemAtualizar = differenceInDays(new Date(), parseISO(lead.atualizadoEm || lead.criadoEm))
    if (diasSemAtualizar > 3) score -= 10
  }

  // 4. Tempo sem interação
  const diasSemInteracao = differenceInDays(new Date(), parseISO(lead.atualizadoEm || lead.criadoEm))
  if (diasSemInteracao >= 7) {
    score += 15
    reasons.push(`Esfriando: sem interação há ${diasSemInteracao} dias`)
  }

  // Normalização (0 a 100)
  score = Math.max(0, Math.min(100, score))

  let classification = 'Baixa'
  let color = 'gray'
  if (score >= 80) { classification = 'Muito Alta'; color = 'red' }
  else if (score >= 60) { classification = 'Alta'; color = 'orange' }
  else if (score >= 40) { classification = 'Média'; color = 'blue' }

  return { score, class: classification, color, reason: reasons.join(' · ') }
}
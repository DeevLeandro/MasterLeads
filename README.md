# MASTER LEADS

Inteligência comercial para cada loja. MVP sem servidor: React + Vite, dados no `localStorage` do navegador.

**Status:** Fase 1 de 4 (perfis de loja, leads com tabela, filtros e WhatsApp, backup manual).

## Rodar localmente

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera a pasta dist/
npm run preview    # testa o build localmente
```

Requer Node 20 ou superior.

## Publicar na Vercel

O projeto já está configurado (`vercel.json`): framework Vite, build `npm run build`, saída `dist`.
Não há backend, variáveis de ambiente nem banco de dados.

### Opção A: pelo GitHub (recomendada)

1. Crie um repositório no GitHub e envie o projeto (sem `node_modules` e sem `dist`, já ignorados pelo `.gitignore`).
2. Em [vercel.com/new](https://vercel.com/new), clique em **Import** no repositório.
3. Confirme: Framework **Vite**, Build Command `npm run build`, Output Directory `dist`. Nada mais a preencher.
4. Clique em **Deploy**. Cada novo `git push` na branch principal publica uma nova versão.

### Opção B: pela linha de comando

```bash
npm i -g vercel
vercel          # primeiro deploy (preview)
vercel --prod   # publicação em produção
```

## Roteamento (HashRouter)

O app usa `HashRouter`: as rotas ficam depois do `#`, então abrir ou recarregar qualquer link funciona em hospedagem estática, sem regras de rewrite.

| Tela | Endereço |
|---|---|
| Área administrativa | `https://SEU-DOMINIO/#/leads` |
| Página pública de captação (Fase 3) | `https://SEU-DOMINIO/#/captar?...` |

A rota pública `/captar` já existe fora da área administrativa (não exige perfil ativo). O formulário em si chega na Fase 3.

## Pontos de atenção (leia antes de usar na loja)

- **Os dados pertencem a um navegador e a um endereço.** O `localStorage` é isolado por domínio. Dados salvos em `master-leads.vercel.app` não aparecem em `outro-nome.vercel.app`, nem em `localhost`, nem em outro computador ou celular.
- **Use sempre o domínio de produção.** Os links de *preview* da Vercel (um por deploy) têm endereços diferentes e, portanto, bases vazias. Não cadastre leads reais neles. Se for trocar o domínio, exporte o backup antes.
- **Se o navegador limpar os dados do site, os leads somem.** Faça backup em *Configurações → Exportar backup JSON*. O dashboard avisa quando o último backup tem 7 dias ou mais.
- A separação entre lojas é organizacional, não é segurança: quem usa o mesmo navegador acessa todos os perfis dele.
- Não há login. Quem abrir o sistema no navegador da loja vê os dados da loja.

## Estrutura

```
src/
  components/{layout,ui,forms,leads,dashboard}
  pages/        Onboarding, Dashboard, Leads, Configuracoes, Captacao, Placeholder
  services/     storageService, storeService, leadService, whatsappService, backupService
  utils/        constants, formatters, validators
  context/      StoreContext
  hooks/        useLeads
  styles/       variables.css, index.css
```

Dados no `localStorage` (prefixo `masterleads:v1:`): `stores`, `activeStoreId`, `store:<id>:leads`, `store:<id>:lastBackup`. Cada loja usa chaves próprias.

## Roteiro

- **Fase 1 (esta):** perfis, leads (CRUD, busca, filtros, detalhes, anotações, retorno agendado), WhatsApp, backup manual.
- **Fase 2:** Kanban, Follow-ups, Dashboard com gráficos.
- **Fase 3:** Portabilidade, Prospecção empresarial, Captação pública (Raio-X), Relatórios com CSV.
- **Fase 4:** importar/restaurar backup com validação, excluir perfil, revisão final.

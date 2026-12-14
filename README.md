# Fluxa — seu dinheiro em movimento

Produto digital de controle financeiro pessoal reconstruído a partir da
planilha **Fluxa Comercial Mobile 3.2**. Posicionamento: *descubra quanto da
sua renda dos próximos meses já está comprometida em parcelas de cartão —
antes da fatura fechar.*

> Estado atual: código completo e testado localmente, adaptado para
> **lançamento com custo zero** (Netlify Free + Supabase Free + Asaas sem
> mensalidade + subdomínio gratuito). **Ainda não está no ar nem
> vendendo** — para isso faltam só as contas do dono, criadas por ele
> seguindo o roteiro “Lançamento custo zero” abaixo. Sem backend
> configurado, o site abre em modo demonstração com dados de exemplo
> identificados, sem salvar nada e sem fingir cobrança.

## Stack e por quê

| Camada | Escolha | Motivo |
| --- | --- | --- |
| App | Next.js 16 (App Router) + TypeScript | Um código só para landing, app e APIs; tipagem estrita |
| Estilo | CSS próprio, mobile-first | Sem dependência pesada; rápido no celular |
| Auth + banco | Supabase Free (Auth + Postgres com RLS) | Cadastro/login/recuperação prontos, dados isolados por usuário no banco, grátis para validar |
| Pagamento | Asaas (assinatura, checkout hospedado) | Pix e cartão no Brasil, sem mensalidade (só taxa por venda), sem dados de cartão passando pelo Fluxa, webhook para ativar Premium |
| Hospedagem | Netlify Free | Uso comercial permitido no plano grátis (300 créditos/mês), adaptador oficial OpenNext para Next.js, subdomínio gratuito. A Vercel Hobby é só para uso pessoal/não comercial, por isso não serve para vender |
| Testes | Vitest | Cálculos financeiros testados sem precisar de banco |

Valores monetários são **centavos inteiros** em todo o sistema (banco e
cálculos), para nunca ter erro de ponto flutuante em dinheiro.

## O que o produto faz

- **Landing de venda** com dor, como funciona em 3 passos, preview
  identificado como exemplo ilustrativo (sem depoimento inventado), planos
  com preço visível e FAQ.
- **Termos e privacidade** (texto-base para revisão jurídica) e suporte
  configurável por variável de ambiente.
- **Auth real** via Supabase: cadastro com aceite de termos, login,
  recuperação e redefinição de senha, rotas `/app` protegidas.
- **Dashboard** com seletor de mês/ano: receitas recebidas, despesas e
  compromissos, saldo projetado, % da renda comprometida, faturas, contas
  pendentes, guardado no mês, resultado de caixa acumulado, faturas/limites
  por cartão e indicador de metas.
- **Receitas** (categorias da planilha, origem, Recebido/Pendente),
  **despesas** (categoria, fixa/variável, forma de pagamento, vencimento,
  Pago/Pendente), **cartões** (limite, fechamento, vencimento, fatura,
  parcelas futuras, limite livre estimado), **compras 1x** com fatura
  automática pelo dia de fechamento, **parcelamentos** (cartão ou outra
  forma, parcelas pagas editáveis, próximo vencimento, status no mês) e
  **metas** com progresso.
- **Previsão** de comprometimento mês a mês: 3 meses no grátis, 12 no
  Premium.
- **Relatórios** (Premium): demonstrativo mensal/anual e ranking de
  categorias.
- **Onboarding** “Começar aqui”, inspirado na aba COMEÇAR AQUI da planilha,
  incluindo a regra de ouro: cada gasto uma única vez (1x = compras no
  cartão; 2x+ = parcelamentos).
- **Freemium**: grátis com 1 cartão, até 2 metas, previsão de 3 meses, sem
  relatórios/exportação. Premium fundador **R$ 14,90/mês ou R$ 119,90/ano**
  com cartões/metas ilimitados, previsão de 12 meses, relatórios e
  exportação. Limites aplicados na interface, nas server actions e por
  triggers no banco. Garantia de 7 dias comunicada na landing, nos planos,
  no upgrade e nos termos.

## Regras da planilha preservadas (e correções)

Preservado e testado em `tests/finance.test.ts`:

1. Receita só conta no dashboard/relatórios quando **Recebido**; pendentes
   ficam visíveis. Competência da receita = mês da data.
2. Despesa **pendente** tem competência do vencimento; **paga**, da data do
   lançamento.
3. Compra 1x cai na fatura do mês seguinte se o dia da compra passar do
   fechamento do cartão.
4. Parcela = `ROUND(total/qtd)` com ajuste de centavos na última, fechando
   o total exato. Parcelas pagas editáveis; projeção respeita pagas e
   restantes; próximo vencimento = 1ª parcela + pagas.
5. Fatura do cartão = compras 1x da competência + parcela do mês dos
   parcelamentos naquele cartão. Parcelas futuras = saldo em aberto −
   parcela do mês. Limite livre estimado = limite − (fatura + futuras),
   nunca negativo, com aviso de que é estimativa.
6. Compromissos do mês = despesas diretas + faturas + parcelas fora de
   cartão. Sem dupla contagem: parcelamento não entra como despesa nem como
   compra 1x, e a fatura não é somada de novo como despesa direta.
7. Categorias e listas iguais às da planilha.

Correções intencionais em relação às fórmulas da planilha:

- **Ranking de categorias acumulado**: a planilha somava o **valor total**
  dos parcelamentos (`SUMIFS(PARCELAMENTOS!D...)`), contando parcelas
  futuras como gasto já feito. No app entram só as **parcelas já pagas**.
- **Saldo parcelado em aberto**: a planilha fazia
  `total − pagas × ROUND(total/qtd)`, que pode deixar resíduo de centavos
  num parcelamento quitado. No app é a soma exata das parcelas restantes.
- **Resultado de caixa acumulado**: a planilha subtraía só despesas diretas
  pagas, ignorando compras de cartão faturadas e parcelas pagas (caixa
  superestimado). No app essas saídas também entram, até o fim do mês
  selecionado.

## Estrutura de pastas

```text
src/
  app/
    page.tsx                 landing de venda
    (public)/                planos, termos, privacidade, entrar,
                             criar-conta, recuperar/redefinir senha
    app/                     área logada (dashboard, começar aqui,
                             receitas, despesas, cartões e parcelas,
                             metas, previsão, relatórios, upgrade,
                             configurações) + actions.ts (CRUD)
    api/checkout/            cria cliente/assinatura no Asaas
    api/webhooks/asaas/      ativa/desativa Premium via webhook
    api/exportar/            exportação JSON (Premium)
    auth/callback/           retorno de confirmação/recuperação
  components/                header/footer, formulário de auth, UI do app
  lib/
    finance.ts               todos os cálculos (puros e testados)
    plans.ts                 preços e limites grátis/Premium
    data.ts                  leitura da sessão/dados (+ demo sem backend)
    asaas.ts                 cliente da API do Asaas (só servidor)
    supabase/                clientes browser/servidor/admin
  proxy.ts                   renova sessão e protege /app
supabase/migrations/         schema SQL versionado (tabelas, RLS, triggers)
tests/                       testes dos cálculos e dos limites de plano
netlify.toml                 deploy na Netlify (build + Node 22; o
                             adaptador Next.js é automático, sem plugin fixo)
.env.example                 variáveis de ambiente (só exemplos vazios)
```

## Rodar localmente

Pré-requisito: Node.js 20+.

```bash
npm install
cp .env.example .env.local   # preencha com SUAS chaves (veja abaixo)
npm run dev                  # http://localhost:3000
```

Sem preencher `.env.local`, o site abre em modo demonstração (landing,
planos e telas do app com dados de exemplo). Cadastro, salvamento e
pagamento só funcionam com as contas configuradas.

Qualidade:

```bash
npm test          # testes dos cálculos e limites
npm run lint      # ESLint
npm run typecheck # TypeScript estrito
npm run build     # build de produção
```

## Lançamento custo zero (roteiro do dono, passo a passo)

Este roteiro foi pensado para quem **não é técnico** e está começando **sem
dinheiro para investir**: tudo aqui é grátis para começar, e os custos só
aparecem quando o Fluxa crescer (veja “Limites do grátis” no fim). Faça na
ordem, sem pular. Em cada etapa, anote o que foi pedido no fim dela e avise
quem está te ajudando — **sem nunca mandar senha ou chave secreta por chat**.
Senhas e chaves só são coladas nos painéis oficiais (GitHub, Supabase,
Netlify, Asaas).

Você vai criar 4 contas gratuitas, todas **no seu nome e com seu e-mail**:
GitHub (guarda o código), Supabase (login + banco de dados), Netlify
(hospedagem do site) e Asaas (receber Pix/cartão). Use um e-mail que você
lê todo dia e senhas diferentes em cada conta (se puder, ative a
verificação em duas etapas).

### Etapa 0 — Antes de começar (5 min)

- Tenha em mãos o arquivo `fluxa-codigo.zip` descompactado numa pasta do
  computador. Dentro dela devem estar `package.json`, `netlify.toml`,
  `src/`, `supabase/` etc. (se só tiver outra pasta dentro, abra até achar
  esses arquivos).
- Confira que **não** existe nenhum arquivo `.env.local` nessa pasta. Se
  existir, apague: segredo nunca vai para o GitHub.
- No celular dá para fazer quase tudo, mas subir o código (etapa 1) é bem
  mais fácil num computador. Se não tiver computador, peça ajuda nessa
  etapa em vez de travar nela.

**Ao concluir, avise:** “pasta do código pronta”.

### Etapa 1 — GitHub: guardar o código (grátis)

1. Crie a conta em https://github.com (plano Free).
2. Clique em **New repository** (novo repositório). Nome: `fluxa`.
   Marque **Private** (privado — o código é seu, ninguém precisa ver).
   Não marque nenhuma opção de README/.gitignore automático.
3. Na página do repositório vazio, clique em **uploading an existing
   file** e arraste **o conteúdo** da pasta do Fluxa (os arquivos e pastas
   de dentro dela, não o `.zip` e não a pasta de fora). O `netlify.toml`
   e o `package.json` precisam ficar na raiz do repositório.
   - Não suba `node_modules/`, `.next/` nem `.env.local`, se existirem.
   - Se o GitHub reclamar de muitos arquivos, suba em duas ou três
     levas pela mesma tela (**Add file → Upload files**).
4. Clique em **Commit changes** para confirmar o envio.

Alternativa se você tiver alguém técnico por perto: essa pessoa pode subir
com Git/GitHub Desktop. Deploy manual arrastando pasta na Netlify **não**
serve para este app, porque ele tem servidor (login, APIs, webhook) — o
caminho certo e gratuito é GitHub → Netlify, como neste roteiro.

**Ao concluir, avise:** o endereço do repositório (ex.:
`github.com/seu-usuario/fluxa`) e se ele ficou privado. Não mande senha.

### Etapa 2 — Supabase: login e banco de dados (grátis)

1. Crie a conta em https://supabase.com e crie um projeto novo no plano
   **Free**. Nome: `fluxa`. Guarde a senha do banco que ele pedir num
   lugar seguro (você quase não vai usá-la, mas não pode perder).
   Escolha a região mais perto do Brasil que estiver disponível.
2. Com o projeto aberto, vá em **SQL Editor → New query**.
3. Abra o arquivo `supabase/migrations/0001_fluxa_schema.sql` da pasta do
   código, copie **tudo** e cole no editor. Clique em **Run**.
   - Se der erro, copie a mensagem de erro (ela não tem segredo) e peça
     ajuda antes de tentar de novo — não rode duas vezes sem orientação.
4. Confira em **Table Editor** se apareceram as tabelas (profiles,
   incomes, expenses, cards, card_purchases, installment_plans, goals).
5. Pegue as chaves em **Project Settings → API** (em projetos novos pode
   estar em **Settings → API Keys**). Você vai usar três valores na
   etapa 3: **Project URL**, **anon key** (pública) e **service_role /
   secret key** (secreta!). Não mande nenhuma delas por chat — só cole na
   Netlify na próxima etapa.
6. As URLs de autenticação você configura na etapa 4, depois de saber o
   endereço do site na Netlify.

**Ao concluir, avise:** “Supabase criado e SQL rodado sem erro” (ou cole a
mensagem de erro, se houve).

### Etapa 3 — Netlify: colocar o site no ar (grátis)

1. Crie a conta em https://www.netlify.com (plano **Free**) — pode entrar
   com a conta do GitHub que você acabou de criar.
2. Clique em **Add new project → Import an existing project → GitHub** e
   autorize a Netlify a ver o repositório `fluxa`. Selecione ele.
3. A Netlify reconhece o Next.js sozinha e já lê o `netlify.toml` deste
   código: comando de build `npm run build`, pasta de publicação `.next`.
   Não precisa mudar nada aqui e **não** instale plugin nenhum — o
   adaptador oficial do Next.js entra automaticamente a cada build.
4. Antes do primeiro deploy (ou logo depois, em **Project configuration
   → Environment variables**), cadastre as variáveis abaixo, uma por uma,
   com escopo **Builds + Functions** (se a tela perguntar). Cole os
   valores direto dos painéis de origem, sem passar por chat:

   | Variável | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase (etapa 2) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key do Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role/secret key do Supabase (**secreta**) |
   | `NEXT_PUBLIC_SUPPORT_EMAIL` | seu e-mail de suporte (o que você lê) |
   | `NEXT_PUBLIC_COMPANY_NAME` | seu nome ou nome da empresa (opcional por ora) |
   | `NEXT_PUBLIC_COMPANY_DOCUMENT` | CPF/CNPJ exibido no rodapé (opcional por ora) |

   As variáveis do Asaas entram na etapa 5. `NEXT_PUBLIC_SITE_URL` entra
   na etapa 4, quando você souber o endereço do site.
5. Clique em **Deploy**. A primeira publicação leva alguns minutos. No
   fim, a Netlify mostra o endereço gratuito, algo como
   `https://algum-nome-123.netlify.app`.
6. (Recomendado) Em **Project configuration → General → Project name**,
   troque para um nome limpo, ex.: `fluxa-claudio`, virando
   `https://fluxa-claudio.netlify.app`. Faça isso **antes** da etapa 4,
   porque esse endereço vai ser cadastrado no Supabase e no Asaas.
7. Abra o endereço no celular: a página inicial e os planos devem abrir.
   O cadastro ainda pode falhar até a etapa 4 — é esperado.

> Regra de ouro da Netlify: mudou qualquer variável de ambiente, precisa
> de um **novo deploy** para valer (**Deploys → Trigger deploy**).

**Ao concluir, avise:** o endereço `https://....netlify.app` do site e se
a página inicial abriu. Não mande nenhuma chave.

### Etapa 4 — Ligar o login ao endereço do site

1. Volte ao Supabase: **Authentication → URL Configuration**.
   - **Site URL:** `https://SEU-SITE.netlify.app` (sem barra no final)
   - **Redirect URLs:** adicione
     `https://SEU-SITE.netlify.app/auth/callback`
2. Na Netlify, cadastre a variável
   `NEXT_PUBLIC_SITE_URL=https://SEU-SITE.netlify.app` e faça um novo
   deploy (**Deploys → Trigger deploy → Deploy site**).
3. Teste de verdade no celular, como um usuário novo:
   - Crie uma conta com seu e-mail, confirme pelo link que chegar na
     caixa de entrada e entre.
   - Lance uma receita, uma despesa, um cartão e uma compra parcelada.
   - Saia e entre de novo: os dados têm que continuar lá.
   - Teste “Esqueci minha senha” e veja se o e-mail chega.
   - Se o e-mail de confirmação não chegar, olhe spam/lixo eletrônico e
     avise — o plano grátis do Supabase tem limite baixo de e-mails de
     autenticação por hora, então não fique clicando muitas vezes.

**Ao concluir, avise:** “cadastro, login e lançamentos funcionando” ou
descreva exatamente onde travou (texto da tela ajuda; senha, nunca).

### Etapa 5 — Asaas: receber pagamento (sem mensalidade)

O Asaas não cobra mensalidade nem adesão: você só paga uma taxa quando
uma venda cai (Pix/boleto com taxa fixa por recebimento; cartão com
percentual). Primeiro teste **sem dinheiro real**, no ambiente sandbox.

1. Crie a conta de testes em https://sandbox.asaas.com e, em
   **Integrações → Chave de API**, gere a chave de API do sandbox.
2. Invente um token de webhook: uma frase longa e aleatória (ex.:
   gerada pelo seu gerenciador de senhas). Guarde junto das suas senhas.
3. No Asaas sandbox, cadastre o webhook (**Integrações → Webhooks**):
   - URL: `https://SEU-SITE.netlify.app/api/webhooks/asaas`
   - Token de autenticação: o token que você inventou no passo anterior
   - Eventos: cobranças e assinaturas (pagamento confirmado/recebido,
     vencido, reembolsado, cancelado — marque os de cobrança/assinatura
     que a tela oferecer)
4. Na Netlify, cadastre as variáveis e faça novo deploy:
   - `ASAAS_API_KEY` = chave do **sandbox** (**secreta**)
   - `ASAAS_API_URL` = `https://api-sandbox.asaas.com/v3`
   - `ASAAS_WEBHOOK_TOKEN` = o token que você inventou (**secreto**)
5. Teste a compra completa no seu site, logado com sua conta de teste:
   - Assine o Premium (mensal e, se der, anual) e pague na página do
     Asaas com os dados de teste do sandbox.
   - Confira se o Fluxa reconheceu e liberou o Premium (previsão de
     12 meses, relatórios).
   - Cancele a assinatura e confira: o Premium continua até o fim do
     período pago, sem renovar.
   - Simule um reembolso no sandbox e confira se o Premium encerra.
   - Observe como funciona a renovação pagando no Pix (pode chegar um
     novo link a cada ciclo) e no cartão. **Não prometa “Pix
     Automático”** para clientes sem confirmar que sua conta é elegível.
6. Só depois de tudo funcionar no sandbox: crie/valide sua conta real em
   https://www.asaas.com (é aqui que entram seus dados de verdade para
   receber), gere a chave de **produção**, cadastre o mesmo webhook na
   conta real e troque na Netlify `ASAAS_API_KEY` e
   `ASAAS_API_URL=https://api.asaas.com/v3`. Novo deploy em seguida.
7. Faça uma compra real sua, de baixo risco, e teste o reembolso dentro
   da garantia de 7 dias. Só então divulgue para valer.

**Ao concluir cada parte, avise:** “sandbox testado: compra, cancelamento
e reembolso ok” e depois “produção ligada e compra real testada”. Nunca
mande chave de API nem o token do webhook.

### Etapa 6 — Antes de divulgar (checklist rápido)

- [ ] E-mail de suporte funcionando e respondido por você.
- [ ] Nome/documento do responsável preenchidos nas variáveis
      (`NEXT_PUBLIC_COMPANY_NAME` / `NEXT_PUBLIC_COMPANY_DOCUMENT`) e
      termos/privacidade revisados (veja o checklist jurídico/fiscal
      abaixo — vender sem isso é risco seu).
- [ ] Enquadramento para receber decidido **com contador** (PF, MEI ou
      outro), nota fiscal e impostos entendidos.
- [ ] Teste com uma segunda conta: um usuário não pode ver dados do
      outro.
- [ ] Você sabe onde olhar se algo quebrar: **Netlify → Deploys/Logs**,
      **Supabase → Logs**, **Asaas → cobranças/webhooks**.

### Limites do grátis (e o plano de upgrade com a primeira receita)

Custo zero não é custo para sempre — é uma rampa. Os limites que você
precisa conhecer:

- **Netlify Free:** 300 créditos/mês compartilhados entre deploys,
  tráfego e funções. Se estourar, o site **pausa até o mês seguinte**
  (não gera fatura surpresa). Para os primeiros usuários, sobra; evite
  ficar fazendo deploy toda hora sem necessidade, porque deploy também
  consome crédito.
- **Supabase Free:** 500 MB de banco e até 50 mil usuários ativos/mês,
  mas o projeto **pausa após cerca de 1 semana sem atividade** (com
  usuários usando, não pausa; se pausar, reative pelo painel) e **não
  tem backup automático**. Exporte os dados de vez em quando pelo painel
  enquanto estiver no grátis.
- **E-mails de login:** o Supabase grátis limita os e-mails de
  confirmação/recuperação por hora. Se muita gente se cadastrar de uma
  vez, alguns e-mails podem atrasar — é um dos primeiros upgrades a
  considerar (SMTP próprio) quando houver tração.
- **Asaas:** sem mensalidade; a taxa sai de cada venda. Num Premium
  anual de R$ 119,90 no Pix, a taxa é de poucos reais (confira a tabela
  vigente dentro da sua conta). Cartão pode demorar para liberar o
  dinheiro se você não antecipar (antecipação custa taxa extra).
- **Subdomínio gratuito** (`....netlify.app`): funciona, mas passa menos
  confiança para um app financeiro.

Ordem sugerida para reinvestir a **primeira receita**:
1. **Domínio próprio** no seu nome (ex.: `fluxa.com.br`) — depois é só
   apontar na Netlify e atualizar `NEXT_PUBLIC_SITE_URL`, as URLs do
   Supabase e o webhook do Asaas.
2. **Supabase Pro** quando houver usuários pagantes dependendo do app
   (sem pausa, com backup).
3. **Netlify pago** se os créditos do grátis começarem a apertar.
4. Contador/revisão jurídica, se ainda não tiver feito.

Como funciona a cobrança no código: o checkout cria cliente e assinatura
no Asaas com `billingType: UNDEFINED` e redireciona para a página de
pagamento hospedada do Asaas (`invoiceUrl`), onde o pagador escolhe Pix
ou cartão — nenhum dado de cartão passa pelo Fluxa. O webhook confirma
pagamento (`PAYMENT_CONFIRMED`/`PAYMENT_RECEIVED`) e ativa o Premium até
o fim do ciclo + 3 dias de tolerância; atraso marca `overdue` e o Premium
expira em `premium_until`; reembolso/chargeback encerra o Premium;
cancelamento interrompe a renovação mantendo o período já pago.

### Variáveis de ambiente (resumo)

Veja `.env.example`. Todas são cadastradas na Netlify (**Project
configuration → Environment variables**, escopo Builds + Functions) e
toda mudança pede um novo deploy.

| Variável | Onde pegar | Secreta? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Endereço do site na Netlify (depois, seu domínio) | Não |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → API | Não |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API | Não (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API | **Sim — só servidor** |
| `ASAAS_API_KEY` | Asaas → Integrações | **Sim — só servidor** |
| `ASAAS_API_URL` | Sandbox ou produção | Não |
| `ASAAS_WEBHOOK_TOKEN` | Você define ao cadastrar o webhook | **Sim** |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Seu e-mail de suporte | Não |
| `NEXT_PUBLIC_COMPANY_NAME` / `NEXT_PUBLIC_COMPANY_DOCUMENT` | Seus dados (nome/CNPJ) exibidos no rodapé | Não |

## Checklist antes de vender (não é aconselhamento jurídico/fiscal)

- [ ] Decidir enquadramento para receber (PF, MEI ou outro) **com contador**,
      emissão de nota fiscal e impostos sobre a assinatura.
- [ ] Revisão jurídica de termos/privacidade e preenchimento do
      responsável/controlador e canal do titular (LGPD).
- [ ] E-mail de suporte funcionando. Domínio próprio no seu nome assim
      que a primeira receita permitir (no lançamento custo zero, o
      subdomínio gratuito da Netlify segura a validação).
- [ ] Teste completo no sandbox do Asaas e uma compra real sua em produção,
      incluindo cancelamento e reembolso de 7 dias.
- [ ] Conferir no Supabase que um usuário não enxerga dados de outro (RLS).
- [ ] Definir rotina de suporte: cobrança que não renovou, Pix vencido,
      troca de cartão, pedido de reembolso.
- [ ] Exportação periódica dos dados pelo painel do Supabase enquanto
      estiver no plano grátis (ele não tem backup automático).
- [ ] Não prometer Pix Automático, Open Finance ou resultado financeiro.

## Validação comercial (próximos passos)

Meta: **20 pagantes reais em 30 dias de oferta ativa; 100 em 90 dias**
(~R$ 11.990/ano brutos se todos anuais, antes de taxas/impostos/reembolsos).
Canais de baixo custo: conteúdo curto mostrando a previsão de parcelas,
conversas manuais com quem tem 2+ cartões, comunidades de finanças pessoais
e microparcerias. Não fazer ainda: Open Finance, app nativo, IA/WhatsApp,
ERP para MEI, anúncio em escala, vários planos ou vitalício.

## Limitações conhecidas

- Sem as contas/chaves do dono, nada foi publicado nem cobrado; a
  integração Asaas/Supabase está codada mas **não foi exercitada contra os
  serviços reais** — o teste no sandbox é obrigatório antes de vender.
- Categorias são as padrão da planilha (sem edição personalizada no MVP).
- Sem importação automática de fatura/extrato (lançamento manual, como na
  planilha) e sem Open Finance.
- “Guardado no mês” da meta é um campo que você ajusta; ao usar “Guardar”,
  ele soma no mês atual — vire o mês editando a meta quando necessário.
- Alertas por e-mail/WhatsApp de vencimento ainda não existem; a previsão
  dentro do app é o recurso atual.

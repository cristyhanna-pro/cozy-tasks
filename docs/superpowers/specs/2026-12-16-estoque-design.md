# PRD: Aba Estoque

**Versão:** 1.1
**Data:** 2026-12-16
**Status:** Em revisão

## 1. Resumo
Uma aba nova no Cozy Tasks para registrar produtos e itens de casa: quantos tenho e quanto dura cada unidade. Quando um item está acabando, o app cria a tarefa "Comprar X" e manda uma notificação push no celular, para que o item nunca chegue a faltar. Com o tempo, o app aprende quanto cada item realmente dura e guarda o histórico de compras.

## 2. Problema
Hoje não há como saber quando um produto vai acabar. O item só é lembrado depois que já faltou.

## 3. Objetivo
Nenhum item cadastrado chega a zero sem que exista uma tarefa de compra aberta e um aviso no celular antes.

## 4. Usuária
Uso pessoal: a lista é só da dona da conta, sem compartilhamento. Ela usa o app todo dia, principalmente pelo celular, como PWA.

## 5. Funcionalidades

### MUST HAVE (v1)
- [ ] **Cadastrar item:** nome, categoria (opcional), quantidade atual, dias que cada unidade dura, mínimo para avisar (padrão 2).
- [ ] **Editar e excluir item.**
- [ ] **Editar a quantidade à mão** a qualquer momento (registra uma "contagem").
- [ ] **Comprei:** informa quantas unidades comprou e elas são somadas à quantidade estimada atual.
- [ ] **Acabou:** zera a quantidade e cria na hora a tarefa "Comprar X" com prazo para hoje.
- [ ] **Estimativa automática** do que resta, pelo tempo passado desde a última contagem.
- [ ] **Status visual por item:** ok, acabando (no mínimo ou abaixo dele) e acabou.
- [ ] **Tarefa automática "Comprar X"** quando o item chega ao mínimo. Ela vai para Tarefas e para o Google Calendar, se estiver ligado.
- [ ] **Notificação push diária** com os itens que chegaram ao mínimo. Funciona com o app fechado.
- [ ] **Histórico de compras por item:** data e quantidade de cada Comprei, Acabou e contagem.
- [ ] **Aprender a duração:** o app ajusta os dias por unidade a partir do consumo real observado.
- [ ] **Widget "Comprar em breve" no Dashboard.**
- [ ] **"Estoque" no menu:** barra inferior do mobile, sidebar, título da top bar e paleta de comandos.
- [ ] **Ligar ou desligar as notificações** em Configurações.

### FORA DO ESCOPO (v1)
- [x] Lista compartilhada com outras pessoas da casa. A lista é só da usuária.
- [x] Preço das compras. O histórico guarda só a data e a quantidade.
- [x] Push para outros eventos do app (tarefas com prazo etc.). Por enquanto o push é só do estoque.

## 6. Regras

### Estimativa
- **Restante:** `restante = max(0, quantity − floor(dias desde last_counted_on ÷ days_per_unit))`
- **Data prevista de acabar:** `last_counted_on + quantity × days_per_unit`
- **Hoje:**
  - nas ações da usuária, vem do celular (data local);
  - na rotina diária, é calculado em `America/Sao_Paulo` com `toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })`;
  - nunca usar a data UTC do servidor.

### Eventos e histórico
Toda mudança de quantidade grava uma linha em `stock_events`:
- **compra (Comprei):**
  - item: `quantity = restante + compradas` e `last_counted_on = hoje`;
  - conclui a tarefa ligada (`status: "done"`) e limpa `buy_task_id`.
- **acabou:**
  - item: `quantity = 0` e `last_counted_on = hoje`;
  - cria a tarefa com prazo hoje, se não houver tarefa aberta.
- **contagem (edição manual):**
  - item: `quantity = valor` e `last_counted_on = hoje`.

O histórico do item mostra os eventos, do mais novo para o mais antigo.

### Aprender a duração
- Só **acabou** e **contagem** trazem informação real. Comprei não traz, porque só soma unidades.
- A cada um deles, com `dias = hoje − last_counted_on` e `consumidas = quantity (antes) − valor real`:
  - se `dias ≥ 1` e `consumidas ≥ 1`, então `observado = dias ÷ consumidas`, gravado em `stock_events.observed_days_per_unit`;
  - `days_per_unit = round(média dos últimos 3 observado do item)`, com mínimo de 1.
- Na tela, o item mostra "duração aprendida" quando já há pelo menos 1 observação.
- A usuária pode sobrescrever a duração à mão. A próxima observação volta a ajustar.

### Tarefa automática
- **Gatilho:** `restante ≤ min_quantity` e o item sem tarefa aberta (`buy_task_id` vazio).
- **Tarefa criada:** "Comprar {nome}", com `category: "domestico"`, `priority` padrão e prazo na data prevista de acabar (ou hoje, se já passou).
- **Onde o gatilho roda:**
  - na rotina diária;
  - logo após Acabou, contagem ou edição do item (sessão da usuária).
- **Sem tarefa repetida:**
  - após criar a tarefa, grava `buy_task_id` com `update ... where buy_task_id is null`;
  - se 0 linhas mudaram, exclui a tarefa recém-criada.
- Tarefa concluída sem Comprei não gera outra.
- Se a usuária excluir a tarefa, o vínculo some (`on delete set null`) e a próxima rotina cria outra.

### Rotina diária e push
- **Agendamento:** Vercel Cron, 1 vez por dia, às 09:00 de Brasília (`0 12 * * *` UTC).
- **Rota:** `GET /api/cron/stock`.
  - Exige `Authorization: Bearer ${CRON_SECRET}` e devolve 401 sem ele.
- **Passos para cada usuária com itens:**
  1. Roda o gatilho da tarefa automática.
  2. Junta os itens que estão no mínimo ou abaixo dele e ainda não foram notificados hoje (`last_notified_on < hoje`).
  3. Se houver algum, manda **um** push: título "Hora de comprar", texto com os nomes (até 3 e "+N"). Toque abre `/estoque`.
  4. Grava `last_notified_on = hoje` nesses itens.
- **Repetição:** um item continua sendo avisado todo dia até a usuária marcar Comprei. Assim o aviso não some se ela ignorar.
- **Calendar na rotina:** usa o `google_refresh_token` de `user_profiles` para pegar um access token. A função `refreshGoogleAccessToken`, hoje privada em `actions/tasks.ts`, vai para `lib/google/calendar.ts` e passa a ser exportada.
- **Inscrição vencida:** se o envio responder 404 ou 410, apaga a inscrição.
- **Ativar:** em Configurações, um botão "Notificações de estoque":
  - pede permissão ao navegador;
  - cria a inscrição com `PushManager.subscribe` usando a chave VAPID pública;
  - salva em `push_subscriptions`.
  - Desligar apaga a inscrição.
- **iPhone:** o push só funciona com o app instalado na tela de início (iOS 16.4 ou mais novo). A tela de Configurações avisa isso quando o navegador não suporta push.

### Widget "Comprar em breve"
- Mostra no Dashboard os itens com status acabando ou acabou, ordenados pela data prevista de acabar, no máximo 5.
- Cada linha tem nome, restante e "acaba em N dias".
- Leva para `/estoque`.
- Some quando não há itens.

## 7. Fluxos
1. **Cadastrar:** Estoque, botão + → nome, quantidade, dias por unidade, mínimo → salva. Se já nascer no mínimo, a tarefa é criada na hora.
2. **Dia a dia:**
   - às 9h a rotina confere o estoque;
   - "Comprar Papel higiênico" aparece em Tarefas e no Calendar;
   - chega o push "Hora de comprar: Papel higiênico".
3. **Compra:** Estoque → Comprei → informa 4 → a quantidade sobe, a tarefa é concluída e a compra entra no histórico.
4. **Acabou antes do previsto:** Acabou → quantidade 0, tarefa com prazo hoje, e o app encurta a duração aprendida.
5. **Ativar notificações:** Configurações → Notificações de estoque → o navegador pede permissão → ativo.

## 8. Requisitos técnicos

### Banco (migration rodada à mão no SQL Editor do Supabase e salva em `supabase/migrations/`)
- **`stock_items`**
  - `id uuid pk default gen_random_uuid()`
  - `user_id uuid not null references auth.users on delete cascade`
  - `name text not null`, `category text`
  - `quantity int not null default 0 check (quantity >= 0)`
  - `days_per_unit int not null check (days_per_unit > 0)`
  - `min_quantity int not null default 2 check (min_quantity >= 0)`
  - `last_counted_on date not null`, `last_notified_on date`
  - `buy_task_id uuid references tasks(id) on delete set null`
  - `created_at`, `updated_at`
- **`stock_events`**
  - `id uuid pk default gen_random_uuid()`
  - `user_id uuid not null references auth.users on delete cascade`
  - `item_id uuid not null references stock_items(id) on delete cascade`
  - `type text not null check (type in ('compra','acabou','contagem'))`
  - `quantity int not null check (quantity >= 0)`: compradas, ou o valor contado
  - `observed_days_per_unit numeric`
  - `occurred_on date not null`, `created_at`
- **`push_subscriptions`**
  - `id uuid pk default gen_random_uuid()`
  - `user_id uuid not null references auth.users on delete cascade`
  - `endpoint text not null unique`, `p256dh text not null`, `auth text not null`
  - `created_at`
- **RLS nas 3 tabelas:**
  - `enable row level security` mais 4 policies (select, insert, update, delete) com `auth.uid() = user_id`, no padrão de `tasks` em `references/migrations-ready.sql`;
  - a rotina usa a service role key, que ignora RLS, e por isso só roda no servidor.

### Variáveis de ambiente novas (Vercel e `.env.local`)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` da dona)
- `SUPABASE_SERVICE_ROLE_KEY`: só no servidor, nunca com prefixo `NEXT_PUBLIC_`
- `CRON_SECRET`

### Dependência nova
- `web-push` (+ `@types/web-push` em dev). Ela assina e criptografa o push pelo padrão VAPID, o que não vale reescrever à mão.
- O resto usa o que já existe: `date-fns`, `zod`, `@supabase/supabase-js`.

### Arquivos novos
- `app/(dashboard)/estoque/page.tsx`
- `components/stock/stock-view.tsx` (lista, formulário, Comprei/Acabou, histórico)
- `components/dashboard/buy-soon-widget.tsx`
- `actions/stock.ts`, `actions/push.ts` (salvar/apagar inscrição)
- `hooks/use-stock.ts`
- `lib/validations/stock.ts`
- `lib/stock.ts`: funções puras de restante, data prevista, observado e média, com testes
- `lib/push.ts` (envio com `web-push`)
- `lib/supabase/admin.ts` (cliente com service role, só servidor)
- `app/api/cron/stock/route.ts`
- `vercel.json` (`crons`)
- `supabase/migrations/<data>_estoque.sql`

### Arquivos alterados
- `types/database.types.ts`: bloco adicionado à mão, sem rodar `supabase gen types`, que apagaria os aliases.
- Navegação: `components/layout/bottom-nav.tsx`, `sidebar.tsx`, `top-bar.tsx` e `components/ui/command-palette.tsx`.
- `components/dashboard/dashboard-view.tsx`: insere o widget.
- `components/dashboard/settings-view.tsx`: botão de notificações.
- `public/sw.js`: handlers `push` e `notificationclick`.
- `lib/google/calendar.ts` e `actions/tasks.ts`: mover e exportar `refreshGoogleAccessToken`.
- Padrão de erro: seguir `actions/tasks.ts`, não `body-logs.ts`.

## 9. Abordagens consideradas

### Notificação
| Abordagem | Prós | Contras |
|---|---|---|
| **Push de verdade com rotina diária** (escolhida) | Avisa com o app fechado, sem depender do Calendar. A rotina também cria as tarefas. | Peças novas: chaves VAPID, tabela de inscrições, `web-push`, service role key e cron. No iPhone exige o app instalado. |
| Lembrete do Google Calendar | Nada novo para construir. | Só funciona com o Calendar conectado, e o aviso vem do Google, não do app. |

### Quando criar a tarefa
| Abordagem | Prós | Contras |
|---|---|---|
| **Rotina diária + na hora após Acabou/contagem** (escolhida) | Não depende de abrir o app. A lista de Tarefas só mostra o que está acabando. | Precisa renovar o token do Google no servidor. Isso usa o refresh token que já é salvo hoje. |
| Conferir ao abrir o app | Sem servidor extra. | Atrasa se o app não for aberto, e o push precisaria da rotina de qualquer jeito. |
| Criar já no Comprei | Simples. | Uma tarefa futura por item fica semanas parada na lista. |

### Aprender a duração
| Abordagem | Prós | Contras |
|---|---|---|
| **Média das últimas 3 observações de Acabou/contagem** (escolhida) | Adapta-se rápido e uma compra antecipada não distorce, porque Comprei não conta. | Precisa que a usuária marque Acabou ou corrija a quantidade de vez em quando. |
| Intervalo entre compras | Não exige contagem. | Compras antecipadas (promoção) distorcem a duração. |

## 10. Riscos
| Risco | Impacto | Mitigação |
|---|---|---|
| Migration fora do repo | Tabelas ausentes em produção | Salvar o SQL em `supabase/migrations/` e rodar antes do deploy |
| RLS esquecida | Dados expostos pela anon key | `enable row level security` no mesmo SQL e teste com outro usuário |
| Service role key vazada | Acesso total ao banco | Só em `lib/supabase/admin.ts`, importado apenas pela rota do cron; sem `NEXT_PUBLIC_` |
| Rota do cron chamada por qualquer um | Pushes e tarefas falsas | Checar `CRON_SECRET` antes de tudo |
| Tipos escritos à mão | Divergência com o banco | Copiar exatamente as colunas do SQL |
| Gatilho rodando 2 vezes ao mesmo tempo | Tarefa duplicada | `update ... where buy_task_id is null` e excluir a tarefa se 0 linhas mudaram |
| Refresh token do Google revogado | Tarefa sem evento no Calendar | A tarefa é criada mesmo assim; o evento é ignorado sem erro |
| Push no iPhone | Aviso não chega | Instruir a instalar na tela de início e mostrar o aviso em Configurações |
| Plano Hobby da Vercel | Cron limitado a 1 vez por dia | 1 vez por dia é o que a feature precisa |

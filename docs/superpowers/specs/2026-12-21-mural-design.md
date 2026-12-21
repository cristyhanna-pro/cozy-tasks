# Mural de cartas: design

Data: 2026-12-21. Status: aguardando aprovação. A checagem do revisor foi incorporada.

## Por que

A dona do app sente que ele não dá vontade de voltar todo dia. A primeira onda (números justos, semana com folga, Desfazer) não mudou isso, porque ela é muito visual. O que a faz abrir o Instagram e o Pinterest todo dia são imagens novas de coisas que ela ama: natureza, paisagens, arte, texturas, moda e praia. Ela gosta de desafio.

A ideia é que **cada tarefa concluída vire uma carta com uma foto nova**. As cartas vão para um **mural tipo Pinterest**.

## Metas

- **Prender a tarefa à recompensa.** Concluir uma tarefa (status passa para `done`) revela 1 carta-foto inédita, com uma animação de **carta que vira**.
- **Desafio.** Fechar o dia (tudo de hoje feito) dá uma **carta dourada** extra, que aparece no mural com moldura dourada.
- **Dar um motivo visível para abrir o app.** A tela inicial mostra "Sua próxima carta": um verso de carta com "?" que balança de leve. Também mostra as cartas viradas hoje.
- **Página `/mural`.** Grade estilo Pinterest (masonry) com as cartas mais novas no topo e filtro por tema. Os chips mostram a contagem por tema, e o cabeçalho mostra o total e as douradas.
- **O layout deixa de ser sempre igual.** O fundo do cartão principal da tela inicial passa a ser a última carta revelada, no lugar da foto fixa do picsum.

## Fora de escopo

- O lembrete push diário das tarefas, que fica para a segunda onda.
- A Access Key do Unsplash dentro do app. O acervo é estático; veja Restrições.
- Coleções em álbum com meta "x/30" (a opção B do mockup, não escolhida).
- Compartilhar cartas e qualquer coisa social.

## O que não fazer

- Recompensa sem tarefa. Dia vazio não dá carta: ela pediu desafio.
- Confete ou barulho a cada tarefa. A animação é uma só, a carta virando.
- Tom de culpa.

## Restrições

- **De onde vêm as fotos.** O acervo estático tem 885 fotos únicas do Unsplash, coletadas pelo conector do Unsplash. Ficam em `data/unsplash/*.jsonl`, com 6 temas de cerca de 150 fotos cada. O app não tem chave do Unsplash.
- **Regras do Unsplash.**
  - As imagens são carregadas direto da URL `images.unsplash.com`, sem cópia.
  - Toda carta aberta mostra "foto de {autor} no Unsplash", com links que levam `?utm_source=cozy_tasks&utm_medium=referral`.
  - shortcut: o "download tracking" da API exige chave e fica de fora. Para cumprir 100%, é preciso criar uma Access Key.
- **Stack existente.** Next 16 com cacheComponents, Supabase com RLS, TanStack Query e framer-motion. O padrão é server action com `getCalendarContext()`/`createClient()`, igual a `actions/tasks.ts` e `actions/stock.ts`.
- **CSP.** O `img-src` do `next.config.ts` precisa incluir `https://images.unsplash.com`. Hoje ele não inclui.
- **SQL.** Roda pelo conector do Supabase, como na migração do Estoque.

## Abordagens consideradas

1. **Revelar no servidor, dentro de `updateTask`.** Esta é a escolhida. Quando o status vira `done`, a mesma action sorteia a foto, grava a carta e devolve `{ card }`. O `useUpdateTask` vê a carta e abre a revelação. Cobre todas as telas que concluem tarefa (dashboard, tarefas, calendário e o drawer), porque todas usam esse hook. O sorteio fica no servidor, então não dá para trapacear pelo console.
2. **Revelar no cliente.** O componente sorteia a foto e grava. É mais simples, mas teria de ser repetido em cada tela, e o acervo de cerca de 400 KB iria para o navegador.
3. **Revelar por trigger no Postgres.** O acervo teria de morar no banco (885 linhas de seed). É mais pesado de manter e reabastecer.

## Design

### Dados

O acervo é `lib/mural/photos.ts` (server-only), gerado a partir dos JSONL. Cada foto tem: `id`, `theme`, `url`, `thumb`, `color`, `width`, `height`, `alt`, `author`, `author_url` e `photo_url`. O acervo não vai para o bundle do cliente.

Tabela nova, `public.mural_cards`:

| Coluna | Tipo |
|---|---|
| `id` | uuid, PK |
| `user_id` | uuid, FK para `auth.users`, on delete cascade |
| `photo_id` | text |
| `theme` | text |
| `golden` | bool, default false |
| `task_id` | uuid, FK para `tasks`, on delete set null, nulo nas douradas |
| `revealed_on` | date |
| `created_at` | timestamptz |

Restrições e regras de acesso:

- **Unique** em (`user_id`, `photo_id`): a mesma foto nunca se repete.
- **Unique parcial** em (`task_id`) onde `task_id` não é nulo: 1 carta por tarefa, e reconcluir não gera outra.
- **Unique parcial** em (`user_id`, `revealed_on`) onde `golden`: 1 dourada por dia.
- **RLS:** 4 políticas, todas com `auth.uid() = user_id`.

### Sorteio

O sorteio pega uma foto aleatória entre as que o usuário ainda não tem. Ele prefere o tema menos revelado até agora e, dentro do tema, escolhe ao acaso. Assim os temas avançam juntos. Quando o acervo acaba, nenhuma carta é criada e o app mostra "Você revelou todas! Novas cartas em breve".

### Fluxo

1. O `updateTask` termina, e o `status` é `done`.
2. A função `revealForTask(supabase, user, taskId)` insere a carta com `on conflict do nothing`.
3. Em seguida ela confere se o dia fechou. Fechou quando todas as tarefas com vencimento **hoje** estão feitas e há pelo menos 1 concluída hoje. As atrasadas não contam, para que uma tarefa antiga esquecida não bloqueie a dourada para sempre. Nesse caso insere a dourada do dia.
4. A action devolve `{ cards: Card[] }`, com 0 a 2 cartas.
5. O `useUpdateTask.onSuccess` empurra as cartas para um store de revelação.
6. O `RevealOverlay`, montado no layout do dashboard, mostra a carta virando. Uma segunda carta (a dourada) vem depois da primeira. O botão "Guardar no mural" fecha a revelação, e tocar fora também fecha.

**Desfazer:** a carta **fica** no mural. Reconcluir a mesma tarefa não revela outra foto, por causa do unique em `task_id`. Isso impede trocar de foto desmarcando e marcando a tarefa de novo. A carta só aparece na transição real para `done`, quando o status anterior não era `done`.

**Estoque:** o botão "repus" conclui a tarefa de compra no servidor (`markRestocked`, em `actions/stock.ts`). A carta é gravada, mas sem a animação de virar. Ela aparece na faixa "Viradas hoje" e no mural.

### Telas

- **Tela inicial**
  - O `DeepFocusCard` ("Hoje, só isso") sai.
  - No lugar dele entra `NextCardTeaser`:
    - o verso da carta com "?", balançando a cada poucos segundos;
    - "Sua próxima carta / Conclua 1 tarefa para virar. Feche o dia e ganhe uma carta dourada ✦";
    - a faixa "Viradas hoje · N", com as miniaturas das cartas de hoje, que levam a `/mural`.
  - O cartão principal usa a última carta revelada como fundo.
- **`/mural`**
  - Cabeçalho: "Meu mural" e "N cartas · M douradas".
  - Chips: Todas, Natureza, Paisagens, Praia, Arte, Texturas e Moda, cada um com a contagem.
  - Grade masonry de 2 colunas no celular, usando CSS `columns`. As douradas têm moldura dourada.
  - Tocar numa carta abre a foto grande com o crédito do Unsplash.
  - Mural vazio: "Conclua sua primeira tarefa para virar a primeira carta".
- **Navegação:** "Mural" entra na barra de baixo no lugar de "Config", e Config passa para o ícone da barra de cima. Também entra na sidebar e na command palette.

### Correções da onda 1 que entram junto

- **Bolinhas da semana:** as folgas vão para os dias perdidos mais recentes, e não mais para os mais antigos.
- **Lista "Escolher da lista" cortada:** sai junto com o "Hoje, só isso".

## Decidido com ela

- A tarefa revela a foto, sem imagem de consolo em dia vazio. Ela gosta de desafio.
- As fotos vêm do Unsplash, num acervo montado pelo Claude.
- A revelação é a carta que vira.
- O mural é tipo Pinterest.

## Decisões do Claude, que ela pode corrigir

- Carta dourada ao fechar o dia.
- O "Hoje, só isso" sai da tela inicial. Ela não gostou dele, e o teaser da carta ocupa o lugar.
- A última carta vira o fundo do cartão principal.
- "Mural" toma o lugar de "Config" na barra de baixo.
- Desfazer não apaga a carta. Reconcluir a tarefa não dá foto nova, então não dá para trocar de foto.
- A dourada vale para as tarefas com vencimento hoje. As atrasadas não bloqueiam.
- Uma tarefa concluída pelo Estoque ("repus") ganha a carta sem a animação.
- O sorteio equilibra os temas.

## Fica com quem constrói

O tempo e a curva da animação de virar, os detalhes de espaçamento e o texto exato do crédito, desde que dentro das regras do Unsplash.

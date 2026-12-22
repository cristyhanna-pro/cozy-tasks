# Metas diárias, medalhas e troféus — desenho

Status: aguardando aprovação. A checagem do revisor não deixou perguntas.

## Por quê

A usuária quer 3 atividades obrigatórias por dia, como um desafio de constância, além das tarefas comuns. Ela gosta de desafio. A recompensa precisa ser difícil de ganhar e ficar à vista:

- uma semana sem falhar dá uma medalha;
- um mês perfeito dá um troféu diferente para cada mês;
- o troféu só é dela depois que escreve um relatório do percurso.

## Metas, não-metas, anti-metas

**Metas**
- Card "Metas do dia" no topo da tela inicial, com 3 metas e um ✓ em cada uma.
- Medalha por semana perfeita (de segunda a domingo).
- Troféu por mês perfeito, que só é liberado depois do relatório.
- Estante de conquistas, onde ela relê os relatórios.

**Não-metas (agora)**
- Push lembrando as metas à noite. Fica para a segunda onda.
- Metas com quantidade ("2 L de água"). O ✓ é sim ou não.
- Mais ou menos de 3 metas.

**Anti-metas**
- Qualquer brecha além da janela de 2 dias: marcar dia mais antigo, trocar meta no meio do mês, dia de folga.
- Metas gerarem cartas do mural. Seriam 3 fotos "grátis" por dia.
- Metas misturadas na lista de tarefas.

## Abordagens consideradas

- **A) Metas separadas das tarefas (escolhida pela usuária).** Ficam em tabelas próprias. Medalhas e troféus são calculados a partir dos ✓, e só o relatório fica guardado.
- **B) Metas como 3 tarefas recorrentes.** Foi descartada porque:
  - as metas apareceriam na lista de tarefas;
  - cada uma revelaria uma carta do mural;
  - travar a troca das metas até a virada do mês ficaria improvisado.

## Regras (decididas com a usuária)

- **Metas:** 3, escolhidas por ela.
- **Troca:** só na virada do mês. As metas do mês ficam travadas até o fim dele.
- **Dia cumprido:** as 3 metas com ✓ naquele dia.
- **Medalha:** uma semana de segunda a domingo com os 7 dias cumpridos.
- **Troféu:** um mês do calendário com todos os dias cumpridos, sem nenhuma falha.
- **Relatório:** o troféu fica "trancado" até ela escrever o relatório. Depois de escrito, o troféu é dela.

## Decisões do Claude (ela pode corrigir)

- **Janela de 2 dias (pedido dela):** dá para marcar ou desmarcar hoje e os 2 dias anteriores, para quando ela esquecer de anotar num dia corrido. Um dia só vira falha definitiva quando sai da janela. Antes disso, aparece como "pendente".
  - Exemplo: o domingo pode ser anotado até terça. A medalha da semana sai quando os 7 dias estão cumpridos, mesmo que o último ✓ chegue na terça.
  - O card mostra os dias da janela que ainda faltam: "Ontem: 2/3 · anotar".
- **Semana incompleta não conta:** se ela começa no meio da semana, essa semana não dá medalha.
- **Mês em que ela começa:** os dias anteriores ao início contam como não cumpridos. Por isso o primeiro mês não dá troféu se ela começar depois do dia 1. Não é uma regra especial, é consequência da regra do troféu.
- **Virada do mês:** no primeiro acesso do mês, o card pede "Escolha as metas de {Mês}" com as do mês anterior já preenchidas. Confirmar leva um toque.
  - Enquanto as metas do mês não forem escolhidas, o dia não pode ser cumprido.
  - Se ela só abrir o app no dia 2, o dia 1 foi falha.
- **12 troféus:** um por mês do ano, cada um com nome e cor próprios.
  - Janeiro: Aurora, Fevereiro: Maré, Março: Folha, Abril: Orvalho, Maio: Brisa, Junho: Fogueira, Julho: Neblina, Agosto: Vento, Setembro: Flor, Outubro: Raiz, Novembro: Chuva, Dezembro: Estrela.
  - Visual: o ícone de troféu tingido com a cor do mês.
- **Perguntas-guia do relatório:**
  - "O que foi mais difícil?"
  - "O que mudou em você?"
  - "Do que você mais se orgulha?"
  - "Escreva livre" (opcional).
  - Só as três primeiras são obrigatórias.
- **Conquistas:** página `/conquistas`.
  - Medalhas agrupadas por mês.
  - Estante do ano com 12 lugares: troféu ganho, troféu trancado esperando relatório, ou vazio.
  - Tocar num troféu abre o relatório dele.
  - Acesso pelo link "Ver conquistas" no card e pela paleta de comandos. Não entra na barra de baixo, que já está cheia.
- **Como fica o card:**
  - "Metas do dia · 2/3".
  - As 3 metas com ✓.
  - A linha da semana, com 7 bolinhas de seg a dom: cumprido, falhou, hoje, futuro.
  - "🏅 N medalhas".
  - Quando há um troféu esperando relatório, aparece uma faixa dourada: "Dezembro perfeito! Escreva seu relatório para receber o Troféu Estrela."

## Dados

- **`goal_months`**
  - Colunas: `id`, `user_id`, `month` (date, dia 1 do mês), `goals text[]` (exatamente 3, não vazias), `report jsonb null`, `report_written_at timestamptz null`, `created_at`.
  - Unique `(user_id, month)`.
  - Depois de criada, a linha não troca `goals`. A troca é recusada no servidor.
- **`goal_checks`**
  - Colunas: `user_id`, `day date`, `goal_index smallint` (0 a 2), `created_at`.
  - Chave primária `(user_id, day, goal_index)`.
  - Marcar insere a linha. Desmarcar apaga a linha.
- Nas duas tabelas, RLS do próprio dono, no mesmo padrão do Estoque.
- **Contas puras (com testes):** dia cumprido, bolinhas da semana, número de medalhas, mês perfeito e troféu pendente ou ganho.
  - Calculadas a partir dos `goal_checks` do período. Nada de cron.
- **Validação no servidor:**
  - O `day` marcado precisa estar dentro da janela: de `todayInSaoPaulo() - 2` até `todayInSaoPaulo() + 1`. O `+1` cobre a diferença de fuso.
  - A janela, a trava das metas e o relatório escrito uma vez só valem também no banco, não só na tela. A janela vai na RLS de `goal_checks`. A trava de `goals` e o relatório escrito uma vez só vão num trigger em `goal_months`. Assim a regra não depende só do app.
  - Precisa existir `goal_months` para o mês desse dia.
  - O relatório só pode ser salvo para um mês perfeito que já terminou, e só uma vez.

## Fica para quem constrói

- O layout fino do card e da página, seguindo o estilo atual do dashboard.
- A animação ao ganhar a medalha e ao liberar o troféu, desde que respeite o reduced motion.
- Onde o card entra em relação à "Sua próxima carta" do mural. Ele fica acima dela.

## Ordem

Vem depois que o mural e a correção das tarefas recorrentes forem publicados, num pacote próprio.

# Novo início: "Seu mural de hoje" — desenho

Status: aguardando aprovação. A checagem do revisor não deixou perguntas para a usuária.

## Por quê

A usuária abre o app e a tela inicial parece a mesma de sempre. Ela quer sentir vontade de cumprir as tarefas e se sentir obrigada a cumpri-las. Também quer que abrir o app vire automático. Ela é muito visual (Instagram/Pinterest).

As ondas anteriores só acrescentaram peças à mesma fila vertical, e por isso a tela não mudou de verdade. Agora o próprio início vira o mural do dia: o que falta fazer aparece "apagado" e chama o olho, e cada tarefa feita revela uma foto ali mesmo.

## Metas, não-metas, anti-metas

**Metas**
- O início é um mural estilo Pinterest das tarefas de hoje. Cada tarefa ainda não feita é uma foto borrada com o nome por cima, e a tarefa feita mostra a foto nítida.
- Tocar numa tarefa a conclui, e a carta vira (a mesma revelação de hoje).
- As metas do dia ficam numa faixa própria no topo, sem foto.

**Não-metas (agora)**
- Mudar as abas Tarefas, Calendário, Estoque ou Mural. Todas continuam como estão.
- Push e lembretes.
- Fotos dos produtos no Estoque. É um pedido separado, a confirmar com ela.

**Anti-metas**
- Meta gerar foto ou carta. A decisão é dela: medalha e troféu já são a recompensa das metas.
- Verde na tela nova. A faixa das metas é azul bebê.
- Esconder tarefa atrasada. A atrasada continua no mural, marcada como atrasada.

## Abordagens consideradas

A usuária escolheu o layout **C · Mural de hoje** entre três opções:
- **A · Foto escondida:** uma única foto borrada que vai ficando nítida.
- **B · Corrente:** dias seguidos em destaque e uma lista de "Hoje você prometeu".
- **C · Mural de hoje:** escolhido.

Metas como foto (opção 2) foram descartadas por ela, com a opção 1 escolhida.

Como mostrar a foto borrada antes de concluir (decisão do Claude):
- **(escolhida)** A foto borrada é a mesma que vai ser revelada, e é fixa por tarefa.
  - **Como escolher:** entre as fotos que ela ainda não tem, ordenar por `hash(taskId + photoId)` e ficar com a menor.
  - **Revelação:** na conclusão, o servidor usa a mesma regra, então o que estava borrado é o que aparece.
  - **Estabilidade:** um bloco só troca de foto se aquela foto exata for revelada por outra tarefa antes, o que é raro.
  - **Duplicatas:** duas tarefas pendentes podem apontar para a mesma foto. Na grade, a segunda pega a próxima da sua própria ordem, e assim cada uma mostra uma foto diferente.
  - **Custo:** o equilíbrio por tema do sorteio atual deixa de valer para tarefas. As cartas douradas e o Estoque seguem como hoje.
- **Descartada:** manter o sorteio atual equilibrado por tema. Ele muda a cada conclusão, e as fotos borradas trocariam umas pelas outras depois de cada revelação.
- **Descartada:** uma foto genérica borrada e outra foto na revelação. Quebra a sensação de "descobrir o que estava escondido".
- **Descartada:** guardar a foto escolhida no banco. Pede mudar o banco sem necessidade.

## O desenho (aprovado em mockup, versão 3)

De cima para baixo no início:

1. **Topo**
   - Data.
   - "Seu mural de hoje".
   - "{n} de {total} revelada(s) · faltam {k}".
   - Uma barra dourada de progresso.
2. **Faixa das metas** (o `GoalsCard` atual, restilizado)
   - Cores: fundo azul bebê (≈ `#CFE6F7`) e texto azul-escuro (≈ `#1F3A52` / `#2B5C85`). O ✓ marcado fica dourado (`#E6B84E`).
   - Conteúdo: as 3 metas para marcar, a semana em bolinhas, "🏅 N medalha(s)", "Ver conquistas" e a faixa do relatório quando houver. O formulário "Escolha as metas de {Mês}" continua igual.
3. **Mural de hoje**
   - Duas colunas em alvenaria (alturas variadas), com as tarefas de **hoje e as atrasadas**.
     - Pendente: a foto borrada, com o nome por cima. A atrasada leva uma linha "atrasada · {quando}".
     - Concluída hoje: a foto nítida do card revelado, com ✓ e o nome embaixo.
   - **Toque numa pendente:** conclui a tarefa e mostra a carta virando (o overlay atual). Depois disso, a foto fica nítida na grade.
   - **Desfazer:** continua existindo, com o mesmo aviso de hoje.
     - Pela regra do mural, quem desfaz mantém a carta.
     - Por isso o bloco volta a ficar borrado com a foto que ela já ganhou.
     - Ao concluir de novo, a foto só fica nítida, sem carta virando e sem carta nova.
   - **Toque numa tarefa já revelada (decisão do Claude):** amplia a foto, como no Mural. Não desfaz a tarefa: o Desfazer fica no aviso e na aba Tarefas. Os blocos já revelados não usam `aria-pressed`, porque não são interruptores.
   - **"+ tarefa de hoje":** um bloco tracejado dentro da grade que abre a anotação rápida. Cria a tarefa para hoje, como a captura atual.
4. **"Depois":** lista compacta das tarefas pendentes com data futura ou sem data, sem foto.
   - **Decisão do Claude:** cada item tem o círculo de concluir, como as seções de hoje.
   - Concluir pelo "Depois" vira a carta normalmente, e a tarefa passa para a grade de hoje como revelada.
5. **"Comprar em breve"** (o widget do Estoque) continua no fim.

**Sai do início:**
- o topo creme com o bonsai e a frase;
- o card grande com foto e porcentagem;
- "Sua próxima carta";
- as 5 seções por categoria, que continuam na aba Tarefas.

## Fica para quem constrói

- Alturas da alvenaria. Sugestão: variar pelo tamanho do título ou pelo índice, de forma estável entre renderizações.
- O estado vazio. Exemplo: nenhuma tarefa hoje → "Seu mural de hoje está vazio · + tarefa de hoje".
- O caso de todas as fotos já reveladas, quando o pool acaba: o bloco aparece sem foto, num fundo neutro.
- Acessibilidade: cada bloco é um botão com o nome da tarefa e o estado (`aria-pressed`). O nome não pode ficar ilegível sobre a foto, por isso vai uma sombra/gradiente. Respeitar o reduced motion.
- Desempenho no celular: fotos pequenas (`thumb`) e `loading="lazy"`. O desfoque é feito em CSS.

## Restrições

- Next.js 16 (cacheComponents), React 19, Tailwind v4, TanStack Query. Seguir o padrão atual de `dashboard-view.tsx`, `mural-view.tsx` e `goals-card.tsx`.
- A regra de "dia fechado" e a carta dourada continuam iguais.
- Sem mudanças no banco.

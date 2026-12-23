# Layout de PC — design curto

**Data:** 2026-12-23 · **Tamanho:** mudança pequena · **Escolha da usuária:** opção A, "Mural largo"

## Por quê
No PC o app aparece numa coluna estreita no meio da tela, com muito espaço vazio e letras pequenas, porque o layout foi feito para celular. Ela quer usar o app pelo PC (atalho na Área de Trabalho) com a tela aproveitada.

## Abordagens consideradas
- **A · Mural largo (escolhida):** a mesma tela do celular, só que mais larga. As metas ficam em cima e o mural ganha mais colunas.
- B · Metas fixas numa coluna à esquerda do mural. Descartada pela usuária.
- C · Painel com agenda numa coluna à direita. Descartada pela usuária.

## Design
- **Início:** o conteúdo passa de 768px para até ~1150px no PC. O mural escolhe quantas colunas cabem: 2 no celular, até 4 no PC. A conta usa a largura real do mural, não a da tela. O tile "+ tarefa de hoje" continua sempre por último na última coluna. No PC as metas do dia ficam lado a lado, numa faixa.
- **Letras maiores:** a partir de 1280px de largura, o conteúdo ganha zoom de ~1,15×. A barra lateral não muda. Decisão minha: muitos tamanhos no código estão em px, então o zoom aumenta tudo por igual sem mexer em cada tela.
- **Outras abas no PC:**
  - Mural e Estoque ganham mais colunas: Estoque 2 → 3–4, Mural 3 → 4.
  - Tarefas e Calendário ficam um pouco mais largos.
  - Config não muda.
- **Celular:** nada muda.

## Fora do escopo
Novos blocos ou informações, porque a opção A não acrescenta conteúdo, e mudanças de cores ou fontes.

## Deixado para quem constrói
As larguras exatas de cada aba e o número de colunas em cada largura de tela. Critério: nenhuma coluna mais estreita que ~200px.

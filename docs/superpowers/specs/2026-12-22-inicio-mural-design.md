# Cara nova do app: Início "feed do Pinterest", visual único e fotos no Estoque — desenho

Status: aguardando aprovação. A checagem do revisor foi respondida.

Mockups aprovados (em `.superpowers/brainstorm/1588-1797948483/content/`):
- `layout-inicio-v3.html`: a ordem das seções do Início.
- `visual-app-v3.html`: o feed do Pinterest, os cartões flutuando, e as telas de Tarefas, Calendário e Estoque.

## Por quê

Quando a usuária abre o app, a tela inicial parece a mesma de sempre. Ela quer três coisas:
- sentir vontade de cumprir as tarefas;
- sentir que é obrigada a cumpri-las;
- abrir o app sem pensar, de forma automática.

Ela é muito visual (Instagram/Pinterest).

As ondas anteriores só acrescentaram peças à mesma fila vertical, por isso a tela não mudou de verdade. Agora o próprio Início vira um feed do Pinterest com as tarefas do dia:
- o que falta fazer aparece borrado e trancado, e chama o olho;
- cada tarefa feita revela uma foto ali mesmo.

Ela também pediu que **tudo case**: cores, layouts e cartões iguais em todas as abas. Pediu ainda que **o Estoque tenha foto obrigatória** em cada produto.

## Metas, não-metas, anti-metas

**Metas**
1. O Início é um feed do Pinterest com as tarefas de hoje e as atrasadas. Cada tarefa é um pin:
   - a foto em cima e o nome embaixo;
   - a pendente aparece borrada, com 🔒;
   - a feita aparece nítida, com ✓ dourado.
2. Tocar numa tarefa pendente conclui a tarefa, e a carta vira (a mesma revelação de hoje).
3. As metas do dia ficam numa faixa azul bebê no topo do Início, sem foto.
4. Um visual único em todas as telas:
   - mesma paleta;
   - cartões brancos sem contorno, com sombra "flutuando";
   - mesmos títulos.
5. O Estoque vira uma vitrine de fotos. Nenhum produto novo é salvo sem foto.

**Não-metas (agora)**
- Push e lembretes.
- Mudar regras de negócio: dia fechado, carta dourada, metas, medalhas, troféus e a previsão do Estoque continuam iguais.
- Modo escuro.

**Anti-metas**
- Meta gerar foto ou carta. A decisão é dela: a recompensa das metas já é a medalha e o troféu.
- Verde em qualquer tela.
- Linhas ou contornos escuros em volta dos cartões. Ela recusou isso explicitamente.
- Esconder tarefa atrasada. A atrasada continua no feed, marcada como atrasada.
- Foto de produto visível para outra pessoa. As fotos são privadas.

## Abordagens consideradas

**O layout do Início.** Ela escolheu **C · Mural de hoje (feed do Pinterest)** entre três opções:
- **A · Foto escondida:** uma única foto borrada que vai ficando nítida.
- **B · Corrente:** os dias seguidos em destaque e a lista "Hoje você prometeu".
- **C:** o feed, que foi o escolhido.

As metas como foto foram descartadas por ela: as metas ficam numa faixa própria.

**Como mostrar a foto borrada antes de concluir (decisão do Claude).**
- **Escolhida:** a foto borrada é a mesma que vai ser revelada, e é fixa por tarefa.
  - **Escolha da foto:** entre as fotos que ela ainda não tem, ordenar por `hash(taskId + photoId)` e ficar com a menor.
  - **Na conclusão:** o servidor (`lib/mural/reveal.ts`) usa a mesma regra, então o que estava borrado é o que aparece.
  - **Raro:** um pin só troca de foto se aquela foto for revelada antes por outra tarefa.
  - **Duas pendentes com a mesma foto:** a segunda pega a próxima foto da sua própria ordem.
  - **Custo:** o equilíbrio por tema deixa de valer para as tarefas. A carta dourada continua com o sorteio atual.
- **Descartada:** o sorteio atual equilibrado por tema. Ele muda a cada conclusão, e as fotos borradas ficariam trocando de lugar.
- **Descartada:** uma foto genérica borrada e outra foto na revelação. Isso quebra o "descobrir o que estava escondido".
- **Descartada:** guardar no banco a foto escolhida para cada tarefa. Seria mudar o banco sem necessidade.

**Como aplicar o visual novo (decisão do Claude).**
- **Escolhida:** trocar os tokens em `app/globals.css` (cores, sombras, contornos) e depois passar tela por tela, tirando as cores fixas.
  - Hoje o verde aparece fixo em cerca de 10 arquivos: `goals-card`, `dashboard-view`, `tasks-view`, `calendar-view`, `next-card-teaser`, `report-dialog`, `month-goals-form` e os ícones `app/icon.tsx` e `app/apple-icon.tsx`.
  - Todo o resto já lê os tokens.
- **Descartada:** reescrever todos os componentes do zero. É muito código para o mesmo resultado.

**Onde guardar as fotos do Estoque (decisão do Claude).**
- **Escolhida:** Supabase Storage, num bucket **privado** `stock-photos`.
  - A foto é lida por URL assinada.
  - Fica uma coluna `photo_path` em `stock_items`.
- **Descartada:** um bucket público, porque qualquer pessoa com o link veria a foto.
- **Descartada:** a foto em base64 no banco, que pesa e deixa a tela lenta.

## O desenho

### 1. Visual único (todas as telas)

**Paleta:**

| Papel | Cor |
|---|---|
| Fundo | creme `#F7F2EA` |
| Cartões | branco `#FFFFFF` |
| Destaques (faixa das metas, etiquetas) | azul bebê `#CFE6F7` |
| Botões, ✓ pendente, dia de hoje, aba ativa | azul médio `#2B5C85` |
| Títulos e texto forte | azul-escuro `#1F3A52` |
| Feito e prêmio (✓ marcado, barra de progresso, medalha) | dourado `#E6B84E` |
| Texto | tinta `#262B30` |
| Texto secundário | `#8A8275` |
| Atrasada | `#C94040` |

As cores de prioridade (urgente, alta, média, baixa) continuam, com uma troca: a **baixa** sai do verde `#5A7D35` e passa para o azul médio.

**Cartões:**
- Brancos, **sem contorno**.
- Raio de 16px.
- Sombra flutuando: `0 8px 20px -6px rgba(31,58,82,.22), 0 2px 6px rgba(31,58,82,.06)`.
- Os tokens `--shadow-*` deixam de ser `none`. O `--border` dos cartões fica transparente.
- Uma linha divisória entre itens de lista é permitida, num tom claro `#E6DDCF`. Linha escura, nunca.
- Para marcar o tipo de um cartão, como no Calendário, usar uma faixa interna à esquerda (`inset box-shadow`), não um contorno.

**Títulos de tela:**
- A fonte display atual (Big Shoulders), em caixa alta e azul-escuro.
- A data ou o subtítulo vem em texto secundário pequeno.

**Navegação de baixo:**
- Fundo branco e ícones cinza.
- A aba ativa fica em azul médio.
- As 5 abas continuam: Início, Tarefas, Calendário, Estoque e Mural.

**Botão "+" flutuante:** círculo azul médio com sombra.

**Ícones do app** (`app/icon.tsx`, `app/apple-icon.tsx`): saem do verde e passam para o azul-escuro com dourado.

### 2. Início — feed do Pinterest

De cima para baixo:

1. **Topo**
   - A data.
   - O título "SEU MURAL DE HOJE".
   - "{n} de {total} reveladas · faltam {k}".
   - Uma barra dourada de progresso.
2. **Faixa das metas**
   - É o `GoalsCard` atual com estilo novo: fundo azul bebê e texto azul-escuro. O ✓ marcado fica dourado.
   - Mostra as 3 metas para marcar, a semana em bolinhas, "🏅 N", "Ver conquistas" e a faixa do relatório, quando houver.
   - O formulário de escolha das metas do mês continua igual.
3. **O feed**
   - **Itens:** as tarefas de **hoje e as atrasadas**, em duas colunas de alvenaria com alturas variadas.
   - **Cada pin:** foto com raio de 16px e sombra flutuando, e o nome **embaixo** da foto, como no Pinterest.
   - **Pendente:**
     - a foto vem borrada (CSS `blur`, levemente escurecida), com 🔒 no centro;
     - a atrasada leva embaixo do nome a linha "atrasada · {quando}", em `#C94040`.
   - **Feita hoje:** a foto nítida do card revelado, com ✓ dourado no canto e o nome riscado e esmaecido.
   - **Toque numa pendente:** conclui a tarefa e mostra a carta virando, com o overlay atual. Depois o pin fica nítido.
   - **Desfazer:** continua no aviso de sempre.
     - Pela regra do mural, quem desfaz mantém a carta: o pin volta a ficar borrado com a foto que já ganhou.
     - Concluir de novo deixa o pin nítido, sem virar a carta e sem carta nova.
   - **Toque numa tarefa feita (decisão do Claude):** amplia a foto, como no Mural. Não desfaz a tarefa.
   - **"+ tarefa de hoje":**
     - um bloco tracejado azul dentro do feed, que abre a anotação rápida;
     - cria a tarefa para hoje, igual à captura atual.
4. **"Depois"**
   - Uma lista compacta, sem foto, com as tarefas pendentes com data futura ou sem data.
   - Cada item tem o círculo de concluir (decisão do Claude). Concluir dali vira a carta normalmente, e a tarefa sobe para o feed como revelada.
5. **"Comprar em breve"**: o widget do Estoque continua no fim.

**Sai do Início:**
- o topo creme com o bonsai e a frase;
- o card grande com foto e porcentagem;
- "Sua próxima carta";
- as 5 seções por categoria, que continuam na aba Tarefas.

### 3. Tarefas

- **Organização:** as tarefas continuam agrupadas por categoria, e cada uma é um cartão branco flutuando com:
  - o círculo de concluir;
  - o título;
  - a data ou "atrasada";
  - uma etiqueta azul bebê de recorrência ("diária", "dias úteis"…).
- **Filtro de data no topo:** **Hoje / Semana / Todas**, em pílulas. A ativa fica em azul médio. É um filtro novo.
  - **Decisão do Claude:** "Hoje" inclui as atrasadas, e "Semana" vai até o domingo.
- **O que continua:** a aba de feitas e o filtro de prioridade continuam como hoje, só com o visual novo.
- **Botão "+":** fica flutuando em azul e abre o formulário atual.
- **Gaveta e formulário:** o drawer e o form da tarefa ganham o visual novo, com a mesma estrutura.

### 4. Calendário

- **Mês:** o mês fica num cartão branco flutuando.
  - O dia de hoje é um círculo azul médio.
  - Os dias com coisa marcada levam um ponto dourado embaixo.
- **Lista do dia:** embaixo do mês, um cartão por tarefa, com uma faixa interna na cor da prioridade.
  - **Decisão do Claude:** o mockup mostrava também um "compromisso do Google", mas o app hoje só *envia* tarefas para o Google e não lê a agenda de lá.
  - Ler a agenda do Google seria uma função nova, então fica fora daqui. O Calendário mostra só as tarefas.
- **Comportamento (decisão do Claude):** tudo o que o Calendário tem hoje continua, só com o visual novo:
  - a troca Mês/Sem e a faixa da semana;
  - os anéis de consistência nos dias passados;
  - arrastar uma tarefa para outro dia;
  - os pontos coloridos por prioridade, com a legenda;
  - tocar numa tarefa para editar.
  O ponto dourado do mockup era só ilustração. Os pontos continuam com a cor da prioridade.

### 5. Estoque — vitrine com foto obrigatória

**Vitrine:**
- Uma grade de 2 colunas de cartões flutuando.
- **Ações do dia a dia (decisão dela):** "Comprei", "Acabou", a quantidade e o status **saem do cartão** e vão para dentro do produto.
  - O cartão da vitrine mostra só a foto, o nome e a etiqueta de duração.
  - Tocar no cartão abre o drawer do produto. Lá ficam, logo abaixo da foto grande:
    - os botões "Comprei" e "Acabou";
    - o campo de quantidade;
    - o status;
    - e depois o que o drawer já tem.
  - Ela aceitou um toque a mais em troca de uma vitrine limpa.
- Cada cartão tem a foto em cima (proporção fixa, `object-fit: cover`), o nome e uma etiqueta de duração:
  - azul bebê: "dura 20 dias";
  - terracota claro: "acaba em 3 dias".
- O resumo do topo é algo como "2 acabando esta semana".

**Cadastro:**
- Um cartão tracejado "📷 Novo produto · comece pela foto" abre o formulário.
- O **primeiro passo é a foto** (decisão dela). O formulário abre com uma **caixa de foto vazia** e dois botões:
  - **"📷 Tirar foto":** `<input type="file" accept="image/*" capture="environment">`, que abre a câmera direto.
  - **"🖼️ Galeria":** `<input type="file" accept="image/*">`, sem `capture`.
- Escolhida a foto, ela aparece na caixa, com a opção de trocar.
- As fotos são sempre dela. O app nunca preenche com foto de banco de imagens: as fotos do Unsplash no mockup eram só ilustração.
- **Sem foto, o botão Salvar fica desabilitado.** O servidor também recusa um item novo sem `photo_path`.

**Antes de enviar:**
- A imagem é reduzida no aparelho: lado maior de 1080px, JPEG com qualidade de 0,8, feito com canvas.
- Isso deixa a foto leve e o envio rápido.

**Editar:**
- No drawer do produto, a foto aparece grande, com o botão "Trocar foto".
- Apagar o produto apaga também a foto no Storage.

**Item antigo sem foto:**
- Hoje existe 1 produto cadastrado.
- Ele aparece com um bloco "📷 adicionar foto" no lugar da foto até receber uma.
- Ele não é bloqueado nem apagado.

**Armazenamento:**
- **Bucket:** `stock-photos`, privado.
- **Caminho:** `{user_id}/{uuid}.jpg`.
- **RLS em `storage.objects`:** cada usuária só lê, grava e apaga dentro da própria pasta (`(storage.foldername(name))[1] = auth.uid()::text`).
- **Banco:** a migração adiciona `stock_items.photo_path text` (anulável, por causa do item antigo).
- **Exibição:** por URLs assinadas, geradas em lote (`createSignedUrls`) e válidas por 1 hora.
- **Ordem do cadastro:** primeiro envia a foto, depois insere o item com o `photo_path`. Se a inserção falhar, a foto que sobrar é aceitável.

### 6. Mural, Conquistas e Configurações

- Mesmo padrão visual: fundo creme, cartões flutuando e títulos em azul-escuro.
- Nenhuma mudança de comportamento.

## Ordem de construção

1. Visual único (tokens e ícones) e o Início novo.
2. Tarefas, Calendário, Mural, Conquistas e Configurações com o visual novo.
3. Fotos no Estoque: migração, bucket, upload, vitrine e edição.

Cada parte pode ser publicada sozinha.

## Fica para quem constrói

- **Alturas da alvenaria:** devem ser estáveis entre renderizações. Por exemplo, variar pelo índice ou pelo tamanho do título.
- **Estado vazio do feed:** "Seu mural de hoje está vazio" mais o bloco "+ tarefa de hoje".
- **Pool de fotos esgotado:** o pin aparece sem foto, num fundo azul bebê.
- **Acessibilidade:**
  - o pin pendente é um botão "Concluir {tarefa}";
  - o pin feito é um botão "Ver foto de {tarefa}";
  - sem `aria-pressed`;
  - o nome fica fora da foto, então é sempre legível;
  - respeitar o reduced motion;
  - o contraste do texto no azul bebê deve passar no WCAG AA.
- **Desempenho no celular:**
  - fotos do feed em tamanho pequeno, com `loading="lazy"`;
  - URLs assinadas em lote, nunca uma por cartão.

## Restrições

- Next.js 16 (cacheComponents), React 19, Tailwind v4, TanStack Query e Supabase. Seguir os padrões atuais:
  - `dashboard-view.tsx`, `mural-view.tsx`, `goals-card.tsx`;
  - `actions/stock.ts`;
  - `getCalendarContext()` para autenticação no servidor.
- A regra de "dia fechado" e a carta dourada continuam iguais.
- **Mudanças no banco:** só a coluna `stock_items.photo_path`, o bucket `stock-photos` e as policies do Storage.
- Aplicar em produção só com a aprovação dela.

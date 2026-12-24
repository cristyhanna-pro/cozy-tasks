# Estoque: medida (un, kg, L) e nível do item aberto (design curto, aprovado)

## Por quê
A usuária conta carne por kg, não por unidade. Também não tem como dizer que a pasta de dente está no fim.

## O que ela decidiu
- Cada item tem uma medida: **un**, **kg** ou **L**. Gramas e ml entram como decimal (0,3 kg, 0,5 L).
- Itens em **un** ganham 4 botões de nível no detalhe: **Cheio · Metade · Quase no fim · Acabou**.
- Ficou de fora, por decisão dela:
  - porcentagem;
  - barra arrastável;
  - marcar o nível na foto;
  - IA que lê o nível.
- Também ficou de fora a validade da carne.

## Abordagens consideradas
1. **Porcentagem 0–100%.** É precisão falsa e precisaria de um slider, parente da barra que foi revertida.
2. **Só níveis fixos.** Precisaria de coluna e status separados e não conversaria com a previsão.
3. **Fração da unidade.** Reaproveita tudo.
4. **Escolhida:** a interface de (2) gravando os dados de (3). Avaliamos marcar o nível na foto, que só serve para frascos transparentes. Ela descartou.

## Como funciona
- **Schema.** Migração `20261224_estoque_unidade.sql`:
  - `stock_items.unit text not null default 'un' check (unit in ('un','kg','L'))`;
  - `stock_items.quantity` e `min_quantity` → `numeric(10,2)`;
  - `stock_events.quantity` → `numeric(10,2)`;
  - `days_per_unit` continua `int`, agora significando "dias que dura 1 un / 1 kg / 1 L".
- **Cálculo** (`lib/stock.ts`): o consumo passa a ser contínuo.
  - `restante = max(0, quantity − dias/days_per_unit)`.
  - Para itens inteiros já existentes, os status ok/acabando/acabou mudam no mesmo dia de antes.
- **Exibição** (`formatQty`):
  - `un` mostra `ceil` do restante. O número é idêntico ao de hoje.
  - `kg` e `L` mostram até 2 casas, com vírgula.
- **Nível.** A fração da unidade aberta é `restante − (ceil(restante) − 1)`.
  - Acima de 0,75 = cheio; acima de 0,35 = metade; acima de 0 = quase no fim.
  - Cheio, Metade e Quase no fim gravam uma contagem com `fechadas + 1 / 0,5 / 0,15`.
  - Acabou usa o fluxo "acabou" que já existe.
  - Avisos e tarefa de compra não mudam: 0,15 ≤ `min_quantity` vira "acabando".
- **Entrada de números.** Os campos aceitam vírgula: `type="text" inputMode="decimal"`, com a vírgula trocada por ponto.
- **Trocar a medida de um item:**
  - o form limpa quantidade e duração e exige as duas de novo;
  - a action apaga `observed_days_per_unit` dos eventos antigos do item e grava a contagem sem aprender.
  - Assim o aprendizado não mistura un com kg.
- **Dica no form** para item único em un: usar `min_quantity` 0,25 para avisar quando estiver quase no fim.

## Riscos
- A migração `int→numeric` é só de ida: voltar exige arredondar frações.
- Ordem segura: migração antes do deploy. O código antigo lê `numeric` sem problema.

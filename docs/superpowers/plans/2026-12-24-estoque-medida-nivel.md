# Estoque: medida e nível — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada item do estoque tem uma medida (un, kg ou L), aceita quantidades decimais e, em un, tem os botões de nível Cheio, Metade, Quase no fim e Acabou.

**Architecture:**
- `quantity` e `min_quantity` passam a ser `numeric`, e o consumo é contínuo em `lib/stock.ts`.
- O nível é a fração da unidade aberta, gravada como uma contagem comum.
- A troca de medida zera o aprendizado.

**Tech Stack:** Next.js 16, React 19, TanStack Query, Supabase, zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-estoque-medida-nivel-design.md`

## Global Constraints
- Medidas, exatamente: `'un' | 'kg' | 'L'`; default `'un'`.
- Níveis:
  - frações gravadas: Cheio = 1, Metade = 0,5, Quase no fim = 0,15;
  - rótulos: fração > 0,75 cheio, > 0,35 metade, > 0 quase no fim.
- Com unidade inteira, a exibição em `un` não muda em relação a hoje (`ceil`).
- Entrada aceita vírgula decimal.
- Nada de verde.
- A migração só vai para prod com o ok da usuária, antes do deploy.

## Review Focus
- "1,5" com vírgula no form e no drawer: precisa virar 1.5, não NaN.
- Float: `3 − 7/7` exibido como 2, não como 3 por ruído de float. O `formatQty` arredonda antes do `ceil`.
- Troca de un para kg sem reinformar a quantidade: deve ser bloqueada no form e na action.
- Item com `quantity` 0 em un: os botões de nível gravam 1 / 0,5 / 0,15 (zero fechados).
- `min_quantity` decimal (0,25) aceito pelo schema e pelo banco.

---

### Task 1: Migração, tipos e cálculo
**Files:**
- `supabase/migrations/20261224_estoque_unidade.sql`
- `types/database.types.ts`
- `lib/stock.ts` (+ teste)
- `lib/validations/stock.ts` (+ teste)

**Produces:**
- `type StockUnit = 'un'|'kg'|'L'`
- `remainingUnits` contínuo
- `parseQty(v: string): number`: trata a vírgula; vazio dá NaN.
- `formatQty(n: number, unit: StockUnit): string`
- `openLevel(remaining: number): 'cheio'|'metade'|'quase'|'acabou'`
- `levelQuantity(remaining: number, level: 'cheio'|'metade'|'quase'): number`
- Schemas sem `.int()` em `quantity` e `min_quantity`; `unit` no schema; `boughtSchema` > 0.

- [ ] Testes:
  - `remainingUnits(base, '2026-12-08')` ≈ 2,857.
  - `formatQty(remainingUnits(base,'2026-12-08'),'un') === '3'`.
  - `formatQty(2.0000001,'un') === '2'`.
  - `formatQty(1.5,'kg') === '1,5'`.
  - `parseQty('1,5') === 1.5`.
  - `openLevel(0.15) === 'quase'`; `openLevel(2) === 'cheio'`; `openLevel(1.5) === 'metade'`; `openLevel(0) === 'acabou'`.
  - `levelQuantity(2.4,'metade') === 2.5`; `levelQuantity(0,'quase') === 0.15`.
  - O status de base nos dias 07, 08 e 22 é igual ao de hoje.
- [ ] Implementar, rodar `npx vitest run lib`, commitar.

### Task 2: Action
**Files:** `actions/stock.ts`
- [ ] Aceitar `unit` no create e no update.
- [ ] Update com `unit` diferente da atual:
  - exige `quantity` e `days_per_unit` no payload; sem eles, retorna INVALID;
  - zera `observed_days_per_unit` dos eventos do item;
  - grava a contagem sem aprender (`recordCount(..., learn=false)`).
- [ ] tsc, commit.

### Task 3: Telas
**Files:**
- `components/stock/stock-item-form.tsx`
- `components/stock/stock-item-drawer.tsx`
- `components/stock/stock-ui.tsx`
- `components/dashboard/buy-soon-widget.tsx`

- [ ] **Form:**
  - Chips de medida: Unidade / Kg / Litro.
  - Rótulos por medida.
  - Inputs com `type=text inputMode=decimal` e `parseQty`.
  - Trocar a medida na edição limpa a quantidade e a duração e manda as duas.
  - Dica de `min_quantity` 0,25.
- [ ] **Drawer:**
  - A quantidade atual usa `formatQty`/`parseQty`.
  - Comprei aceita decimal.
  - Histórico com a medida.
  - Em un, os botões de nível marcam o nível atual. Cheio, Metade e Quase usam `countStock(levelQuantity(...))`. Acabou abre o confirmar já existente.
- [ ] **Widget:** `formatQty` + medida.
- [ ] Testes, build, tsc, commit.

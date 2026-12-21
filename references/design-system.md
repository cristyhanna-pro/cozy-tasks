# COZY TASKS — Design System v3
## Warm Minimal

---

## Conceito

**Warm Minimal** — a limpeza de um Sunday morning. Clean o suficiente para parecer premium, quente o suficiente para parecer pessoal. Inspirado em três referências:

- **Shihab App** — mobile-first, tipografia grande e bold no greeting, cards rounded com fotos de natureza, fundo quente
- **Zen Tea** — branco puro, espaço negativo generoso, verde sage como acento, calmaria proposital  
- **Panora** — dark mode profundo, fotografias full-bleed com tipografia overlaid gigante, glassmorphism sutil

Modo claro como padrão. Dark mode disponível como toggle.

---

## Paleta de Cores

### Light Mode

| Token | Hex | Uso |
|-------|-----|-----|
| `--bg` | `#F7F5F2` | Background principal (warm off-white) |
| `--surface` | `#FFFFFF` | Cards, modais, superfícies elevadas |
| `--surface-2` | `#F2F0EB` | Superfícies secundárias, hover |
| `--surface-3` | `#EAE7E0` | Inputs, divisores |
| `--border` | `#E5E1DA` | Bordas padrão |
| `--border-strong` | `#CBC6BE` | Bordas fortes, separadores |
| `--text` | `#1A1816` | Texto primário |
| `--text-2` | `#6B6560` | Texto secundário |
| `--text-3` | `#A8A39C` | Texto terciário, placeholders |
| `--accent` | `#5C7A5C` | Sage green — ações primárias, links ativos |
| `--accent-2` | `#4A6A4A` | Accent hover |
| `--accent-bg` | `#EEF2EE` | Background tintado de acento |

### Dark Mode

| Token | Hex | Uso |
|-------|-----|-----|
| `--bg` | `#0D0D12` | Background (Panora-inspired dark) |
| `--surface` | `#15151E` | Cards |
| `--surface-2` | `#1E1E28` | Superfícies secundárias |
| `--surface-3` | `#262632` | Inputs |
| `--border` | `#282832` | Bordas |
| `--border-strong` | `#38384A` | Bordas fortes |
| `--text` | `#F0EDE8` | Texto primário |
| `--text-2` | `#9A9AAA` | Texto secundário |
| `--text-3` | `#60606E` | Texto terciário |
| `--accent` | `#7C9A7C` | Sage (mais claro para dark) |
| `--accent-bg` | `#1A261A` | Background tintado |

### Semânticas (ambos os modos)

| Token | Light | Dark |
|-------|-------|------|
| success | `#4A7C59` | `#5A9A6A` |
| warning | `#B45309` | `#D46A20` |
| danger | `#9B3A3A` | `#C45555` |

---

## Tipografia

### Fontes

| Papel | Família | Pesos | Uso |
|-------|---------|-------|-----|
| **Display** | Instrument Serif | 400, 400 italic | Greeting, hero titles, números grandes |
| **Body** | DM Sans | 300–700 | Texto geral, labels, botões |
| **Mono** | DM Mono | 300–500 | Timestamps, badges, código |

### Scale

| Nome | Tamanho | Fonte | Uso típico |
|------|---------|-------|-----------|
| `display-xl` | clamp(2.5rem, 5vw, 4rem) | Instrument Serif italic | Greeting no dashboard |
| `display-lg` | 2rem | Instrument Serif | Títulos de página |
| `display-md` | 1.5rem | Instrument Serif | Seções |
| `body-lg` | 16px | DM Sans 500 | Labels de seção |
| `body-md` | 14px | DM Sans 400 | Texto padrão |
| `body-sm` | 13px | DM Sans 400 | Secondary text |
| `caption` | 11–12px | DM Sans 400–500 | Metadados |
| `micro` | 10–11px | DM Mono 400 | Timestamps, badges |

---

## Espaçamento e Grid

- **Grid**: fluid, single column no mobile / 2 colunas no desktop quando necessário
- **Max-width content**: `max-w-2xl` (672px) — focado, pessoal, não spread
- **Page padding**: `px-5` (mobile) / `px-6` (desktop)
- **Section gap**: `space-y-6` entre seções
- **Card padding**: `p-4` (small) / `p-5` (default) / `p-6` (large)

---

## Border Radius

| Token | Valor | Uso |
|-------|-------|-----|
| `--radius-sm` | 8px | Tags, chips, badges |
| `--radius-md` | 12px | Inputs, small cards |
| `--radius-lg` | 16px | Cards principais |
| `--radius-xl` | 20px | Modais, drawers |
| `--radius-2xl` | 24px | Hero cards grandes |
| `--radius-full` | 999px | Pills, avatares |

---

## Sombras

```css
--shadow-sm:   0 1px 2px rgba(0,0,0,0.04);
--shadow-md:   0 4px 16px rgba(0,0,0,0.07);
--shadow-lg:   0 8px 32px rgba(0,0,0,0.10);
--shadow-card: 0 2px 8px rgba(0,0,0,0.05), 0 0 0 1px rgba(0,0,0,0.04);
```

---

## Padrões de Componentes

### Cards de projeto
- Border-radius: `--radius-2xl` (24px)
- Foto full-bleed opcional como background + dark overlay
- Título em branco sobre foto ou em `--text` sobre superfície limpa
- Progress bar fina em `--accent`

### Task items (lista)
- Border-radius: `--radius-md` (12px)
- Priority: dot colorido 8×8px no lado esquerdo (não borda)
- Hover: `--surface-2` background + `--shadow-sm`
- Done: texto riscado + opacidade 50%

### Tags/badges de status
- Border-radius: `--radius-full` (pill shape)
- Background: cor semântica com 15% opacidade
- Text: cor semântica
- Fonte: DM Sans 11px 500

### Botão primário
- Background: `--accent`
- Text: branco
- Border-radius: `--radius-md`
- Hover: `--accent-2`

### Botão secundário
- Background: `--surface`
- Border: `1px solid --border`
- Border-radius: `--radius-md`
- Hover: `--surface-2`

### Inputs
- Background: `--surface`
- Border: `1px solid --border`
- Border-radius: `--radius-md`
- Focus: border `--accent`, outline none

### Navigation Sidebar (desktop)
- Background: `--surface`
- Border-right: `1px solid --border`
- Logo: rounded-xl com `--accent` bg + "C" italic em branco
- Items ativos: `--accent-bg` bg + `--accent` text, `--radius-xl`
- Items inativos: `--text-2`, hover: `--surface-2`

### Bottom Nav (mobile)
- Background: `--surface` com blur
- Ativo: dot `--accent` abaixo do ícone + text `--accent`
- Inativo: `--text-3`

---

## Padrões de Página

### Dashboard
1. **Greeting header**: "Bom dia, Hanna!" em Instrument Serif italic + data pequena + quote
2. **Hero card** (Shihab/Panora style): rounded-2xl com foto da natureza como bg + dark overlay + "X tarefas hoje"
3. **Stats row**: 3 cards pequenos (Pendentes / Hoje / Concluídas)
4. **Tarefas de hoje**: lista limpa com checkboxes
5. **Atrasadas** (se houver): seção com borda danger

### Tasks
1. **Page header**: título "Tarefas" em display, botão Nova Tarefa
2. **Stats** em números inline
3. **Lista**: agrupada por status/prioridade, items com radius

### Kanban
1. **Page header**: limpo, sem gradiente escuro
2. **Filter bar**: chips rounded
3. **Colunas**: cards com `--radius-lg`, header `--surface-2`
4. **Task cards**: `--surface` + `--shadow-sm` + priority dot

### Calendar
1. **Page header**: limpo
2. **Week strip**: dias em pill, ativo em `--accent`
3. **Events**: cards rounded com cor da categoria

---

## CSS Tokens (@theme no globals.css)

```css
@theme {
  --font-display: var(--font-instrument), 'Georgia', serif;
  --font-body:    var(--font-dm-sans), system-ui, sans-serif;
  --font-mono:    var(--font-dm-mono), 'Courier New', monospace;
  --font-sans:    var(--font-dm-sans), system-ui, sans-serif;
  --font-ui:      var(--font-dm-sans), system-ui, sans-serif;
}
```

## Google Fonts (layout.tsx)

```tsx
import { Instrument_Serif, DM_Sans, DM_Mono } from "next/font/google";
```

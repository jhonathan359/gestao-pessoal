# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Inicia o servidor de desenvolvimento (Vite HMR)
npm run build     # Build de produção para a pasta dist/
npm run preview   # Serve o build de produção localmente
npm run lint      # Executa ESLint em todo o projeto
```

Não há testes automatizados neste projeto.

## Arquitetura

Aplicação React 19 + Vite com Tailwind CSS 4. Sem roteador — a navegação entre páginas é feita por estado local (`active`) no `App.jsx`, que renderiza condicionalmente cada módulo.

### Providers (ordem de aninhamento)

```
ThemeProvider > UIProvider > FinancialProvider > TimeProvider > AppContent
```

- **ThemeProvider** (`ThemeContext`) — dark/light mode via classe `dark` no `<html>`, persistido em localStorage.
- **UIProvider** (`UIContext`) — controla quais itens do menu lateral estão visíveis. O item `config` é sempre visível.
- **FinancialProvider** (`FinancialContext`) — estado central de finanças: transações, recorrentes, metas, dívidas e configuração. Na inicialização, gera automaticamente transações do ciclo atual a partir dos recorrentes ativos.
- **TimeProvider** (`TimeContext`) — estado independente para o módulo de tempo: registros, categorias, hábitos, logs de hábitos e blocos do planejador semanal.

### Persistência

Toda a persistência é em **localStorage** — não há backend. Duas camadas de storage:

- `src/utils/storage.js` — finanças (`financial_config`, `financial_transactions`, `financial_recurring`, `financial_goals`, `financial_debts`). Inclui função `migrate()` para compatibilidade com dados salvos em versões antigas.
- `src/utils/timeStorage.js` — módulo de tempo (chaves separadas).

### Conceito de Ciclo Financeiro

O "mês financeiro" não é o mês calendário. É controlado por `config.cycleDay` (dia do mês em que inicia o ciclo). `getCycleRange(cycleDay)` em `dateHelpers.js` calcula o início e fim do ciclo atual. Ao usar datas de transações, sempre parse com `T12:00:00` para evitar bugs de timezone.

### Regras de negócio (`src/utils/rules.js`)

Implementa as regras RN01–RN10:
- **RN01**: limite global de gastos = `monthlyIncome * budgetLimit / 100` (calculado sempre sobre a renda *configurada*, não a lançada)
- **RN03**: limite por categoria (`limitPercent` de cada categoria)
- **RN05**: status do orçamento — `healthy / warning / alert / critical / exceeded`
- **RN06**: alertas preventivos (badge vermelho no sidebar)
- **RN07**: classificação de saúde financeira
- **RN10**: dados para fechamento do ciclo
- Score financeiro ponderado (0–100) com 5 critérios

### Transações Recorrentes

`getTransactionsToGenerate()` em `recurring.js` verifica quais recorrentes ativos ainda não geraram transação no ciclo atual e retorna as que devem ser criadas. Isso é executado no mount do `FinancialProvider` e também ao adicionar/reativar um recorrente.

### Módulos da aplicação

| Rota (`active`) | Componente | Contexto usado |
|---|---|---|
| `dashboard` | `Dashboard` | `useFinancial` |
| `transactions` | `Transactions` | `useFinancial` |
| `recurring` | `Recurring` | `useFinancial` |
| `reports` | `Reports` | `useFinancial` |
| `goals` | `Goals` | `useFinancial` |
| `debts` | `Debts` | `useFinancial` |
| `time` | `TimeTracker` | `useTime` |
| `kanban` | `Kanban` | local state |
| `config` | `ConfigPanel` | `useFinancial`, `useUI` |

### Componentes shared

Em `src/components/shared/`: `Alert`, `Button`, `Input`, `NumberInput`, `DatePicker`, `CustomSelect`, `ImageUpload`, `InfoTooltip`, `Modal`. Preferir reutilizá-los em vez de criar novos.

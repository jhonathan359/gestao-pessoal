# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Frontend
npm run dev           # Inicia o servidor de desenvolvimento (Vite HMR) — porta 5173
npm run build         # Build de produção para a pasta dist/
npm run preview       # Serve o build de produção localmente
npm run lint          # Executa ESLint em todo o projeto

# Backend
npm run server        # Inicia o servidor Go (go run .) — porta 3001
npm run server:build  # Compila o binário: server/gestao-server.exe
```

Para rodar o projeto completo, abra dois terminais:
1. `npm run server` — backend Go + Firebird
2. `npm run dev`    — frontend Vite (proxy `/api` → `localhost:3001`)

Não há testes automatizados neste projeto.

## Arquitetura

Aplicação React 19 + Vite com Tailwind CSS 4 no frontend, e um servidor Go (Gin) com banco Firebird 4.0 no backend. Sem roteador frontend — a navegação é feita por estado local (`active`) no `App.jsx`.

```
Frontend (Vite :5173)  →  /api/*  →  Backend Go (Gin :3001)  →  Firebird 4.0
```

### Stack

| Camada | Tecnologia | Versão |
|---|---|---|
| Frontend | React + Vite + Tailwind CSS 4 | React 19 |
| Backend | Go + Gin | go 1.22 |
| Banco | Firebird | 4.0.6 |
| Driver Go | nakagami/firebirdsql | v0.9.17 |
| Banco (arquivo) | `C:\gestao.fdb` | — |

### Providers (ordem de aninhamento — frontend)

```
ThemeProvider > UIProvider > FinancialProvider > TimeProvider > AppContent
```

- **ThemeProvider** (`ThemeContext`) — dark/light mode via classe `dark` no `<html>`, persistido em localStorage.
- **UIProvider** (`UIContext`) — controla quais itens do menu lateral estão visíveis. O item `config` é sempre visível.
- **FinancialProvider** (`FinancialContext`) — carrega config, transações, recorrentes, metas e dívidas via API. Na inicialização, gera automaticamente transações do ciclo atual a partir dos recorrentes ativos.
- **TimeProvider** (`TimeContext`) — carrega categorias de tempo, registros, hábitos, logs de hábitos e blocos semanais via API.

### Persistência

Toda a persistência é no **banco Firebird** via API REST. Não há mais uso de localStorage para dados financeiros ou de tempo (exceto a sessão ativa do cronômetro, que é efêmera).

- **`src/utils/api.js`** — cliente HTTP centralizado. Todas as chamadas à API passam por aqui.
- **`server/`** — backend Go com Gin. Cada handler em `h_*.go`.
- **`server/db.go`** — conexão, `createSchema()` (cria tabelas se não existirem) e `seedDefaults()` (dados iniciais).
- **`server/.env`** — configuração de conexão (não versionado). Ver `server/.env.example`.

O dicionário completo do banco está em **`docs/DATABASE.md`**.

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

`getTransactionsToGenerate()` em `recurring.js` verifica quais recorrentes ativos ainda não geraram transação no ciclo atual e retorna as que devem ser criadas. Executado no mount do `FinancialProvider` e ao adicionar/reativar um recorrente. A geração em lote usa `POST /api/transactions/batch`.

### API REST (Go/Gin)

Todos os endpoints têm prefixo `/api`. O Vite proxy redireciona `/api/*` → `http://localhost:3001`.

| Método | Rota | Handler |
|---|---|---|
| GET/PUT | `/config` | configuração global |
| POST/PUT/DELETE | `/categories/:id` | categorias de despesa |
| POST/PUT/DELETE | `/income-categories/:id` | categorias de renda |
| POST/PUT/DELETE | `/payment-methods/:id` | formas de pagamento |
| GET/POST | `/transactions` | lançamentos |
| POST | `/transactions/batch` | criação em lote |
| PUT/DELETE | `/transactions/:id` | lançamento individual |
| GET/POST/PUT/DELETE | `/recurring/:id` | recorrentes |
| GET/POST/PUT/DELETE | `/goals/:id` | metas |
| GET/POST/PUT/DELETE | `/debts/:id` | dívidas |
| POST | `/debts/:id/payments` | pagamento de dívida |
| DELETE | `/debts/:id/payments/:pid` | remover pagamento |
| GET/POST/PUT/DELETE | `/time/categories/:id` | categorias de tempo |
| GET/POST/PUT/DELETE | `/time/entries/:id` | registros de tempo |
| GET/POST/PUT/DELETE | `/habits/:id` | hábitos |
| GET | `/habit-logs` | logs de hábitos |
| POST | `/habit-logs/toggle` | marcar/desmarcar hábito |
| GET/POST/PUT/DELETE | `/week-blocks/:id` | planejador semanal |
| POST | `/week-blocks/batch` | criação em lote de blocos |
| GET/POST/PUT/DELETE | `/kanban/tasks/:id` | tarefas Kanban |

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

## Banco de Dados Firebird

- **Arquivo:** `C:\gestao.fdb`
- **Serviço:** `FirebirdServerDefaultInstance` (Windows Service, inicia com o sistema)
- **Porta:** `3050`
- **Usuário:** `SYSDBA` / **Senha:** `masterkey`
- **Schema:** criado automaticamente pelo `server/db.go` na primeira inicialização
- **Ferramenta GUI:** DBeaver em `C:\DBeaver\dbeaver\dbeaver.exe`

### Configuração do servidor Go (`server/.env`)

```env
FB_USER=SYSDBA
FB_PASS=masterkey
FB_HOST=localhost
FB_PORT=3050
FB_DATABASE=C:\gestao.fdb
SERVER_PORT=3001
```

### Problema conhecido: driver nakagami + Firebird 4.0

O driver `nakagami/firebirdsql` requer a versão **v0.9.17+** para conectar ao Firebird 4.0 com autenticação Srp256. Versões anteriores (≤ v0.9.10) travavam indefinidamente no `db.Ping()`. O `firebird.conf` usa `AuthServer = Srp256, Srp, Legacy_Auth` e `WireCrypt = Enabled`.

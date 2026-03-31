# Dicionário de Banco de Dados — Gestão Pessoal

Banco de dados **Firebird 4.0** · arquivo `C:\gestao.fdb` · charset `UTF8` · page size `8192`

---

## Sumário de Tabelas

| Tabela | Descrição |
|---|---|
| [CONFIG](#config) | Configuração global da aplicação (registro único) |
| [EXP_CATEGORIES](#exp_categories) | Categorias de despesa |
| [INC_CATEGORIES](#inc_categories) | Categorias de receita |
| [PAY_METHODS](#pay_methods) | Formas de pagamento |
| [TRANSACTIONS](#transactions) | Lançamentos financeiros (receitas e despesas) |
| [RECURRING](#recurring) | Transações recorrentes (templates) |
| [GOALS](#goals) | Metas financeiras |
| [DEBTS](#debts) | Dívidas |
| [DEBT_PAYMENTS](#debt_payments) | Pagamentos realizados de dívidas |
| [TIME_CATS](#time_cats) | Categorias do módulo de controle de tempo |
| [TIME_ENTRIES](#time_entries) | Registros de tempo cronometrado |
| [HABITS](#habits) | Hábitos do módulo de acompanhamento |
| [HABIT_LOGS](#habit_logs) | Logs de conclusão de hábitos por data |
| [WEEK_BLOCKS](#week_blocks) | Blocos do planejador semanal |
| [KANBAN_TASKS](#kanban_tasks) | Tarefas do quadro Kanban |

---

## CONFIG

Registro único (ID = 1). Armazena os parâmetros globais do ciclo financeiro.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `INTEGER` | NÃO | — | PK. Sempre 1 |
| `MONTHLY_INCOME` | `NUMERIC(15,2)` | NÃO | `5000` | Renda mensal configurada (base de cálculo dos limites) |
| `BUDGET_LIMIT` | `NUMERIC(5,2)` | NÃO | `80` | Limite global de gastos em % da renda (RN01) |
| `RESERVE_RATE` | `NUMERIC(5,2)` | NÃO | `20` | Taxa de reserva/poupança em % |
| `CYCLE_DAY` | `SMALLINT` | NÃO | `1` | Dia do mês que inicia o ciclo financeiro |

**JSON (API):** `{ monthlyIncome, budgetLimit, reserveRate, cycleDay, categories[], incomeCategories[], paymentMethods[] }`

---

## EXP_CATEGORIES

Categorias de despesa configuráveis pelo usuário.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(100)` | NÃO | — | Nome da categoria |
| `CAT_TYPE` | `VARCHAR(20)` | NÃO | `'essential'` | Tipo: `essential` ou `leisure` |
| `LIMIT_PERCENT` | `NUMERIC(5,2)` | NÃO | `10` | Limite em % da renda mensal (RN03) |
| `IMAGE_DATA` | `BLOB SUB_TYPE TEXT` | SIM | — | Imagem em base64 (ícone personalizado) |

**Seed:** Alimentação (25%), Moradia (30%), Transporte (15%), Saúde (10%), Lazer (10%), Compras (10%)

---

## INC_CATEGORIES

Categorias de receita configuráveis pelo usuário.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(100)` | NÃO | — | Nome da categoria |
| `IMAGE_DATA` | `BLOB SUB_TYPE TEXT` | SIM | — | Imagem em base64 |

**Seed:** Salário, Freelance, Investimentos, Outros

---

## PAY_METHODS

Formas de pagamento configuráveis pelo usuário.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(100)` | NÃO | — | Nome do método |
| `IMAGE_DATA` | `BLOB SUB_TYPE TEXT` | SIM | — | Imagem em base64 |

**Seed:** Pix, Crédito, Débito, Dinheiro, Transferência, Boleto

---

## TRANSACTIONS

Todos os lançamentos financeiros (receitas e despesas). Inclui lançamentos manuais e os gerados automaticamente por recorrentes.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `DESCRIPTION` | `VARCHAR(200)` | NÃO | — | Descrição do lançamento |
| `AMOUNT` | `NUMERIC(15,2)` | NÃO | — | Valor em reais |
| `TX_TYPE` | `VARCHAR(10)` | NÃO | — | Tipo: `income` ou `expense` |
| `CATEGORY_ID` | `VARCHAR(36)` | SIM | — | FK → `EXP_CATEGORIES.ID` ou `INC_CATEGORIES.ID` |
| `PAY_METHOD_ID` | `VARCHAR(36)` | SIM | — | FK → `PAY_METHODS.ID` |
| `TX_DATE` | `DATE` | NÃO | — | Data do lançamento |
| `CYCLE_START` | `DATE` | SIM | — | Início do ciclo financeiro ao qual pertence |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações livres |
| `RECURRING_ID` | `VARCHAR(36)` | SIM | — | FK → `RECURRING.ID` (se gerado automaticamente) |

> **Nota:** Não há FK declarada no banco — a integridade é gerenciada pela aplicação.

---

## RECURRING

Templates de transações recorrentes. A cada novo ciclo, o `FinancialProvider` gera lançamentos em `TRANSACTIONS` para os recorrentes ativos que ainda não foram gerados no ciclo atual.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `DESCRIPTION` | `VARCHAR(200)` | NÃO | — | Descrição |
| `AMOUNT` | `NUMERIC(15,2)` | NÃO | — | Valor |
| `TX_TYPE` | `VARCHAR(10)` | NÃO | — | `income` ou `expense` |
| `CATEGORY_ID` | `VARCHAR(36)` | SIM | — | FK → categorias |
| `PAY_METHOD_ID` | `VARCHAR(36)` | SIM | — | FK → `PAY_METHODS.ID` |
| `DAY_OF_MONTH` | `SMALLINT` | NÃO | `1` | Dia do mês em que ocorre |
| `IS_ACTIVE` | `SMALLINT` | NÃO | `1` | `1` = ativo, `0` = inativo |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |
| `OCCURRENCES_GENERATED` | `INTEGER` | NÃO | `0` | Contador de ciclos gerados (controle de deduplicação) |

---

## GOALS

Metas financeiras com acompanhamento de progresso.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(200)` | NÃO | — | Nome da meta |
| `TARGET_AMOUNT` | `NUMERIC(15,2)` | NÃO | — | Valor alvo |
| `CURRENT_AMOUNT` | `NUMERIC(15,2)` | NÃO | `0` | Valor já acumulado |
| `ICON` | `VARCHAR(50)` | SIM | — | Nome do ícone (Lucide) |
| `COLOR` | `VARCHAR(20)` | SIM | — | Cor hex |
| `DEADLINE` | `DATE` | SIM | — | Prazo da meta |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## DEBTS

Dívidas com acompanhamento de saldo e pagamentos.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(200)` | NÃO | — | Nome da dívida |
| `CREDITOR` | `VARCHAR(200)` | SIM | — | Nome do credor |
| `TOTAL_AMOUNT` | `NUMERIC(15,2)` | NÃO | — | Valor original da dívida |
| `REMAINING_BALANCE` | `NUMERIC(15,2)` | NÃO | — | Saldo restante |
| `INTEREST_RATE` | `NUMERIC(5,2)` | NÃO | `0` | Taxa de juros anual em % |
| `PAYMENT_DAY` | `SMALLINT` | SIM | — | Dia do mês do vencimento |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |
| `IS_ACTIVE` | `SMALLINT` | NÃO | `1` | `1` = ativa, `0` = quitada |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## DEBT_PAYMENTS

Pagamentos individuais realizados em uma dívida.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `DEBT_ID` | `VARCHAR(36)` | NÃO | — | FK → `DEBTS.ID` |
| `AMOUNT` | `NUMERIC(15,2)` | NÃO | — | Valor pago |
| `PAY_DATE` | `DATE` | NÃO | — | Data do pagamento |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |

---

## TIME_CATS

Categorias do módulo de controle de tempo (ex.: Trabalho, Lazer, Sono).

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(100)` | NÃO | — | Nome da categoria |
| `COLOR` | `VARCHAR(20)` | NÃO | — | Cor hex para visualização |
| `HOURLY_RATE` | `NUMERIC(15,2)` | SIM | — | Valor/hora (opcional, para cálculo de custo) |

**Seed:** Trabalho, Trânsito, Tarefas de Casa, Alimentação, Exercício, Estudo, Lazer, Sono/Descanso, Saúde/Médico, Compras/Banco, Higiene Pessoal, Freelance

---

## TIME_ENTRIES

Registros de sessões cronometradas.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `DESCRIPTION` | `VARCHAR(200)` | SIM | — | Descrição da atividade |
| `CATEGORY_ID` | `VARCHAR(36)` | SIM | — | FK → `TIME_CATS.ID` |
| `START_TIME` | `TIMESTAMP` | SIM | — | Início da sessão |
| `END_TIME` | `TIMESTAMP` | SIM | — | Fim da sessão |
| `DURATION` | `INTEGER` | SIM | — | Duração em segundos |
| `ENTRY_DATE` | `DATE` | NÃO | — | Data do registro |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## HABITS

Hábitos acompanhados diariamente.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `NAME` | `VARCHAR(200)` | NÃO | — | Nome do hábito |
| `DESCRIPTION` | `BLOB SUB_TYPE TEXT` | SIM | — | Descrição |
| `FREQUENCY` | `VARCHAR(20)` | NÃO | `'daily'` | Frequência: `daily` ou `weekly` |
| `TARGET` | `INTEGER` | NÃO | `1` | Meta de repetições por período |
| `COLOR` | `VARCHAR(20)` | SIM | — | Cor hex |
| `ICON` | `VARCHAR(50)` | SIM | — | Nome do ícone (Lucide) |
| `IS_ACTIVE` | `SMALLINT` | NÃO | `1` | `1` = ativo |
| `SORT_ORDER` | `INTEGER` | NÃO | `0` | Ordem de exibição |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## HABIT_LOGS

Registros de conclusão de hábitos. Um registro por hábito por data.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `HABIT_ID` | `VARCHAR(36)` | NÃO | — | FK → `HABITS.ID` |
| `LOG_DATE` | `DATE` | NÃO | — | Data de conclusão |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |

> O endpoint `POST /habit-logs/toggle` insere ou remove o log (toggle) para `{ habitId, date }`.

---

## WEEK_BLOCKS

Blocos do planejador semanal — cada bloco representa uma categoria alocada em um dia da semana.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `BLOCK_DATE` | `DATE` | NÃO | — | Data do bloco |
| `CATEGORY_ID` | `VARCHAR(36)` | SIM | — | FK → `TIME_CATS.ID` |
| `TITLE` | `VARCHAR(200)` | SIM | — | Título personalizado |
| `COLOR` | `VARCHAR(20)` | SIM | — | Cor hex (sobrescreve a da categoria) |
| `NOTES` | `BLOB SUB_TYPE TEXT` | SIM | — | Observações |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## KANBAN_TASKS

Tarefas do quadro Kanban. `TAGS`, `CHECKLIST` e `IMAGE_DATA` são armazenados como JSON serializado em BLOB TEXT.

| Coluna | Tipo | Nulo | Padrão | Descrição |
|---|---|---|---|---|
| `ID` | `VARCHAR(36)` | NÃO | — | PK. UUID v4 |
| `TITLE` | `VARCHAR(200)` | NÃO | — | Título da tarefa |
| `DESCRIPTION` | `BLOB SUB_TYPE TEXT` | SIM | — | Descrição detalhada |
| `PRIORITY` | `VARCHAR(20)` | NÃO | `'medium'` | Prioridade: `low`, `medium`, `high`, `urgent` |
| `DUE_DATE` | `DATE` | SIM | — | Prazo |
| `TAGS` | `BLOB SUB_TYPE TEXT` | SIM | — | JSON: `["tag1","tag2"]` |
| `IMAGE_DATA` | `BLOB SUB_TYPE TEXT` | SIM | — | Imagem em base64 |
| `CHECKLIST` | `BLOB SUB_TYPE TEXT` | SIM | — | JSON: `[{"id":"…","text":"…","done":false}]` |
| `COLUMN_ID` | `VARCHAR(20)` | NÃO | — | Coluna do quadro: `todo`, `doing`, `done` |
| `BOARD_ID` | `VARCHAR(20)` | NÃO | — | Quadro: `work`, `personal`, etc. |
| `CREATED_AT` | `TIMESTAMP` | NÃO | `CURRENT_TIMESTAMP` | Data de criação |

---

## Relações entre tabelas

```
CONFIG (1)
  └── EXP_CATEGORIES (N)   via config.categories[]
  └── INC_CATEGORIES (N)   via config.incomeCategories[]
  └── PAY_METHODS    (N)   via config.paymentMethods[]

TRANSACTIONS (N)
  ├── CATEGORY_ID  → EXP_CATEGORIES.ID  (expense)
  ├── CATEGORY_ID  → INC_CATEGORIES.ID  (income)
  ├── PAY_METHOD_ID → PAY_METHODS.ID
  └── RECURRING_ID  → RECURRING.ID      (se gerado automaticamente)

DEBTS (1) ──── DEBT_PAYMENTS (N)  via DEBT_PAYMENTS.DEBT_ID

TIME_ENTRIES (N) → TIME_CATS.ID  via CATEGORY_ID
WEEK_BLOCKS  (N) → TIME_CATS.ID  via CATEGORY_ID
HABIT_LOGS   (N) → HABITS.ID     via HABIT_ID
```

> Todas as FKs são lógicas — não há constraints declaradas no banco. A integridade é garantida pela camada de aplicação (Go).

---

## Conexão (DBeaver / JDBC)

```
URL:      jdbc:firebirdsql://localhost:3050/C:/gestao.fdb
Usuário:  SYSDBA
Senha:    masterkey
Charset:  UTF8
```

## Conexão (Go / nakagami driver)

```
DSN: SYSDBA:masterkey@localhost:3050/C:\gestao.fdb
Driver: github.com/nakagami/firebirdsql v0.9.17
```

Configuração via `server/.env` (veja `server/.env.example`).

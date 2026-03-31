package main

import (
	"database/sql"
	"fmt"
	"os"
	"strings"

	_ "github.com/nakagami/firebirdsql"
)

// App é o container principal da aplicação
type App struct {
	DB *sql.DB
}

func initDB() (*sql.DB, error) {
	dsn := os.Getenv("FB_DSN")
	if dsn == "" {
		user := getenv("FB_USER", "SYSDBA")
		pass := getenv("FB_PASS", "masterkey")
		host := getenv("FB_HOST", "localhost")
		port := getenv("FB_PORT", "3050")
		dbPath := getenv("FB_DATABASE", `C:\gestao.fdb`)
		dsn = fmt.Sprintf("%s:%s@%s:%s/%s", user, pass, host, port, dbPath)
	}

	db, err := sql.Open("firebirdsql", dsn)
	if err != nil {
		return nil, fmt.Errorf("sql.Open: %w", err)
	}
	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("ping falhou — verifique se o Firebird está rodando e o arquivo .fdb existe: %w", err)
	}
	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(5)
	return db, nil
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// tableExists verifica via catálogo do sistema se a tabela já existe
func tableExists(db *sql.DB, name string) bool {
	var count int
	db.QueryRow(
		"SELECT COUNT(*) FROM RDB$RELATIONS WHERE RDB$RELATION_NAME = ? AND RDB$SYSTEM_FLAG = 0",
		strings.ToUpper(name),
	).Scan(&count)
	return count > 0
}

func mustExec(db *sql.DB, query string) error {
	_, err := db.Exec(query)
	return err
}

func createSchema(db *sql.DB) error {
	tables := []struct {
		name string
		ddl  string
	}{
		{"CONFIG", `CREATE TABLE CONFIG (
			ID             INTEGER       NOT NULL PRIMARY KEY,
			MONTHLY_INCOME NUMERIC(15,2) DEFAULT 5000 NOT NULL,
			BUDGET_LIMIT   NUMERIC(5,2)  DEFAULT 80   NOT NULL,
			RESERVE_RATE   NUMERIC(5,2)  DEFAULT 20   NOT NULL,
			CYCLE_DAY      SMALLINT      DEFAULT 1    NOT NULL
		)`},
		{"EXP_CATEGORIES", `CREATE TABLE EXP_CATEGORIES (
			ID            VARCHAR(36)   NOT NULL PRIMARY KEY,
			NAME          VARCHAR(100)  NOT NULL,
			CAT_TYPE      VARCHAR(20)   DEFAULT 'essential' NOT NULL,
			LIMIT_PERCENT NUMERIC(5,2)  DEFAULT 10 NOT NULL,
			IMAGE_DATA    BLOB SUB_TYPE TEXT
		)`},
		{"INC_CATEGORIES", `CREATE TABLE INC_CATEGORIES (
			ID         VARCHAR(36)  NOT NULL PRIMARY KEY,
			NAME       VARCHAR(100) NOT NULL,
			IMAGE_DATA BLOB SUB_TYPE TEXT
		)`},
		{"PAY_METHODS", `CREATE TABLE PAY_METHODS (
			ID         VARCHAR(36)  NOT NULL PRIMARY KEY,
			NAME       VARCHAR(100) NOT NULL,
			IMAGE_DATA BLOB SUB_TYPE TEXT
		)`},
		{"TRANSACTIONS", `CREATE TABLE TRANSACTIONS (
			ID            VARCHAR(36)   NOT NULL PRIMARY KEY,
			DESCRIPTION   VARCHAR(200)  NOT NULL,
			AMOUNT        NUMERIC(15,2) NOT NULL,
			TX_TYPE       VARCHAR(10)   NOT NULL,
			CATEGORY_ID   VARCHAR(36),
			PAY_METHOD_ID VARCHAR(36),
			TX_DATE       DATE          NOT NULL,
			CYCLE_START   DATE,
			NOTES         BLOB SUB_TYPE TEXT,
			RECURRING_ID  VARCHAR(36)
		)`},
		{"RECURRING", `CREATE TABLE RECURRING (
			ID                    VARCHAR(36)   NOT NULL PRIMARY KEY,
			DESCRIPTION           VARCHAR(200)  NOT NULL,
			AMOUNT                NUMERIC(15,2) NOT NULL,
			TX_TYPE               VARCHAR(10)   NOT NULL,
			CATEGORY_ID           VARCHAR(36),
			PAY_METHOD_ID         VARCHAR(36),
			DAY_OF_MONTH          SMALLINT      DEFAULT 1 NOT NULL,
			IS_ACTIVE             SMALLINT      DEFAULT 1 NOT NULL,
			NOTES                 BLOB SUB_TYPE TEXT,
			OCCURRENCES_GENERATED INTEGER       DEFAULT 0 NOT NULL
		)`},
		{"GOALS", `CREATE TABLE GOALS (
			ID             VARCHAR(36)   NOT NULL PRIMARY KEY,
			NAME           VARCHAR(200)  NOT NULL,
			TARGET_AMOUNT  NUMERIC(15,2) NOT NULL,
			CURRENT_AMOUNT NUMERIC(15,2) DEFAULT 0 NOT NULL,
			ICON           VARCHAR(50),
			COLOR          VARCHAR(20),
			DEADLINE       DATE,
			NOTES          BLOB SUB_TYPE TEXT,
			CREATED_AT     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
		{"DEBTS", `CREATE TABLE DEBTS (
			ID                VARCHAR(36)   NOT NULL PRIMARY KEY,
			NAME              VARCHAR(200)  NOT NULL,
			CREDITOR          VARCHAR(200),
			TOTAL_AMOUNT      NUMERIC(15,2) NOT NULL,
			REMAINING_BALANCE NUMERIC(15,2) NOT NULL,
			INTEREST_RATE     NUMERIC(5,2)  DEFAULT 0 NOT NULL,
			PAYMENT_DAY       SMALLINT,
			NOTES             BLOB SUB_TYPE TEXT,
			IS_ACTIVE         SMALLINT      DEFAULT 1 NOT NULL,
			CREATED_AT        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
		{"DEBT_PAYMENTS", `CREATE TABLE DEBT_PAYMENTS (
			ID       VARCHAR(36)   NOT NULL PRIMARY KEY,
			DEBT_ID  VARCHAR(36)   NOT NULL,
			AMOUNT   NUMERIC(15,2) NOT NULL,
			PAY_DATE DATE          NOT NULL,
			NOTES    BLOB SUB_TYPE TEXT
		)`},
		{"TIME_CATS", `CREATE TABLE TIME_CATS (
			ID          VARCHAR(36)   NOT NULL PRIMARY KEY,
			NAME        VARCHAR(100)  NOT NULL,
			COLOR       VARCHAR(20)   NOT NULL,
			HOURLY_RATE NUMERIC(15,2)
		)`},
		{"TIME_ENTRIES", `CREATE TABLE TIME_ENTRIES (
			ID          VARCHAR(36)  NOT NULL PRIMARY KEY,
			DESCRIPTION VARCHAR(200),
			CATEGORY_ID VARCHAR(36),
			START_TIME  TIMESTAMP,
			END_TIME    TIMESTAMP,
			DURATION    INTEGER,
			ENTRY_DATE  DATE         NOT NULL,
			NOTES       BLOB SUB_TYPE TEXT,
			CREATED_AT  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
		{"HABITS", `CREATE TABLE HABITS (
			ID          VARCHAR(36)  NOT NULL PRIMARY KEY,
			NAME        VARCHAR(200) NOT NULL,
			DESCRIPTION BLOB SUB_TYPE TEXT,
			FREQUENCY   VARCHAR(20)  DEFAULT 'daily' NOT NULL,
			TARGET      INTEGER      DEFAULT 1 NOT NULL,
			COLOR       VARCHAR(20),
			ICON        VARCHAR(50),
			IS_ACTIVE   SMALLINT     DEFAULT 1 NOT NULL,
			SORT_ORDER  INTEGER      DEFAULT 0 NOT NULL,
			CREATED_AT  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
		{"HABIT_LOGS", `CREATE TABLE HABIT_LOGS (
			ID       VARCHAR(36) NOT NULL PRIMARY KEY,
			HABIT_ID VARCHAR(36) NOT NULL,
			LOG_DATE DATE        NOT NULL,
			NOTES    BLOB SUB_TYPE TEXT
		)`},
		{"WEEK_BLOCKS", `CREATE TABLE WEEK_BLOCKS (
			ID          VARCHAR(36)  NOT NULL PRIMARY KEY,
			BLOCK_DATE  DATE         NOT NULL,
			CATEGORY_ID VARCHAR(36),
			TITLE       VARCHAR(200),
			COLOR       VARCHAR(20),
			NOTES       BLOB SUB_TYPE TEXT,
			CREATED_AT  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
		{"KANBAN_TASKS", `CREATE TABLE KANBAN_TASKS (
			ID          VARCHAR(36)  NOT NULL PRIMARY KEY,
			TITLE       VARCHAR(200) NOT NULL,
			DESCRIPTION BLOB SUB_TYPE TEXT,
			PRIORITY    VARCHAR(20)  DEFAULT 'medium' NOT NULL,
			DUE_DATE    DATE,
			TAGS        BLOB SUB_TYPE TEXT,
			IMAGE_DATA  BLOB SUB_TYPE TEXT,
			CHECKLIST   BLOB SUB_TYPE TEXT,
			COLUMN_ID   VARCHAR(20)  NOT NULL,
			BOARD_ID    VARCHAR(20)  NOT NULL,
			CREATED_AT  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP NOT NULL
		)`},
	}

	for _, t := range tables {
		if !tableExists(db, t.name) {
			if err := mustExec(db, t.ddl); err != nil {
				return fmt.Errorf("criar tabela %s: %w", t.name, err)
			}
		}
	}
	return nil
}

func seedDefaults(db *sql.DB) error {
	var count int

	// Config inicial
	db.QueryRow("SELECT COUNT(*) FROM CONFIG WHERE ID = 1").Scan(&count)
	if count == 0 {
		if _, err := db.Exec("INSERT INTO CONFIG (ID) VALUES (1)"); err != nil {
			return err
		}
	}

	// Categorias de despesa
	expCats := []struct {
		id, name, typ string
		lp            float64
	}{
		{"1", "Alimentação", "essential", 25},
		{"2", "Moradia", "essential", 30},
		{"3", "Transporte", "essential", 15},
		{"4", "Saúde", "essential", 10},
		{"5", "Lazer", "leisure", 10},
		{"6", "Compras", "leisure", 10},
	}
	for _, c := range expCats {
		db.QueryRow("SELECT COUNT(*) FROM EXP_CATEGORIES WHERE ID = ?", c.id).Scan(&count)
		if count == 0 {
			db.Exec("INSERT INTO EXP_CATEGORIES (ID, NAME, CAT_TYPE, LIMIT_PERCENT) VALUES (?,?,?,?)",
				c.id, c.name, c.typ, c.lp)
		}
	}

	// Categorias de renda
	incCats := []struct{ id, name string }{
		{"inc1", "Salário"}, {"inc2", "Freelance"}, {"inc3", "Investimentos"}, {"inc4", "Outros"},
	}
	for _, c := range incCats {
		db.QueryRow("SELECT COUNT(*) FROM INC_CATEGORIES WHERE ID = ?", c.id).Scan(&count)
		if count == 0 {
			db.Exec("INSERT INTO INC_CATEGORIES (ID, NAME) VALUES (?,?)", c.id, c.name)
		}
	}

	// Métodos de pagamento
	pms := []struct{ id, name string }{
		{"pm1", "Pix"}, {"pm2", "Crédito"}, {"pm3", "Débito"},
		{"pm4", "Dinheiro"}, {"pm5", "Transferência"}, {"pm6", "Boleto"},
	}
	for _, p := range pms {
		db.QueryRow("SELECT COUNT(*) FROM PAY_METHODS WHERE ID = ?", p.id).Scan(&count)
		if count == 0 {
			db.Exec("INSERT INTO PAY_METHODS (ID, NAME) VALUES (?,?)", p.id, p.name)
		}
	}

	// Categorias de tempo
	tcs := []struct{ id, name, color string }{
		{"tc1", "Trabalho", "#3b82f6"}, {"tc2", "Trânsito", "#f97316"},
		{"tc3", "Tarefas de Casa", "#f59e0b"}, {"tc4", "Alimentação", "#10b981"},
		{"tc5", "Exercício", "#ef4444"}, {"tc6", "Estudo", "#8b5cf6"},
		{"tc7", "Lazer", "#ec4899"}, {"tc8", "Sono / Descanso", "#06b6d4"},
		{"tc9", "Saúde / Médico", "#84cc16"}, {"tc10", "Compras / Banco", "#a78bfa"},
		{"tc11", "Higiene Pessoal", "#fb7185"}, {"tc12", "Freelance", "#14b8a6"},
	}
	for _, t := range tcs {
		db.QueryRow("SELECT COUNT(*) FROM TIME_CATS WHERE ID = ?", t.id).Scan(&count)
		if count == 0 {
			db.Exec("INSERT INTO TIME_CATS (ID, NAME, COLOR) VALUES (?,?,?)", t.id, t.name, t.color)
		}
	}

	return nil
}

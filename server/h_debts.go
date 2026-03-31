package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListDebts(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, NAME, CREDITOR, TOTAL_AMOUNT, REMAINING_BALANCE,
		       INTEREST_RATE, PAYMENT_DAY, NOTES, IS_ACTIVE, CREATED_AT
		FROM DEBTS ORDER BY CREATED_AT
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []Debt{}
	for rows.Next() {
		var d Debt
		var creditor sql.NullString
		var payDay sql.NullInt64
		var isActive int
		var createdAt time.Time
		var notesBytes []byte

		if err := rows.Scan(
			&d.ID, &d.Name, &creditor, &d.TotalAmount, &d.RemainingBalance,
			&d.InterestRate, &payDay, &notesBytes, &isActive, &createdAt,
		); err != nil {
			continue
		}

		d.Creditor = nullStr(creditor)
		d.PaymentDay = nullInt64(payDay)
		d.IsActive = isActive == 1
		d.Notes = blobToPtr(notesBytes)
		d.CreatedAt = fmtTS(createdAt)
		d.Payments = a.loadDebtPayments(d.ID)
		result = append(result, d)
	}

	c.JSON(http.StatusOK, result)
}

func (a *App) loadDebtPayments(debtID string) []DebtPayment {
	rows, err := a.DB.Query(
		"SELECT ID, DEBT_ID, AMOUNT, PAY_DATE, NOTES FROM DEBT_PAYMENTS WHERE DEBT_ID=? ORDER BY PAY_DATE",
		debtID,
	)
	if err != nil {
		return []DebtPayment{}
	}
	defer rows.Close()

	payments := []DebtPayment{}
	for rows.Next() {
		var p DebtPayment
		var payDate time.Time
		var notesBytes []byte
		rows.Scan(&p.ID, &p.DebtID, &p.Amount, &payDate, &notesBytes)
		p.Date = fmtDate(payDate)
		p.Notes = blobToPtr(notesBytes)
		payments = append(payments, p)
	}
	return payments
}

func (a *App) CreateDebt(c *gin.Context) {
	var d Debt
	if err := c.ShouldBindJSON(&d); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if d.ID == "" {
		d.ID = uuid.New().String()
	}
	isActive := 1
	if !d.IsActive {
		isActive = 0
	}
	_, err := a.DB.Exec(`
		INSERT INTO DEBTS
		  (ID, NAME, CREDITOR, TOTAL_AMOUNT, REMAINING_BALANCE,
		   INTEREST_RATE, PAYMENT_DAY, NOTES, IS_ACTIVE)
		VALUES (?,?,?,?,?,?,?,?,?)`,
		d.ID, d.Name, strOrNil(d.Creditor), d.TotalAmount, d.RemainingBalance,
		d.InterestRate, intOrNil(d.PaymentDay), strOrNil(d.Notes), isActive,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if d.Payments == nil {
		d.Payments = []DebtPayment{}
	}
	c.JSON(http.StatusOK, d)
}

func (a *App) UpdateDebt(c *gin.Context) {
	id := c.Param("id")
	var d Debt
	if err := c.ShouldBindJSON(&d); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	isActive := 1
	if !d.IsActive {
		isActive = 0
	}
	_, err := a.DB.Exec(`
		UPDATE DEBTS SET
		  NAME=?, CREDITOR=?, TOTAL_AMOUNT=?, REMAINING_BALANCE=?,
		  INTEREST_RATE=?, PAYMENT_DAY=?, NOTES=?, IS_ACTIVE=?
		WHERE ID=?`,
		d.Name, strOrNil(d.Creditor), d.TotalAmount, d.RemainingBalance,
		d.InterestRate, intOrNil(d.PaymentDay), strOrNil(d.Notes), isActive, id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	d.ID = id
	d.Payments = a.loadDebtPayments(id)
	c.JSON(http.StatusOK, d)
}

func (a *App) DeleteDebt(c *gin.Context) {
	id := c.Param("id")
	a.DB.Exec("DELETE FROM DEBT_PAYMENTS WHERE DEBT_ID=?", id)
	if _, err := a.DB.Exec("DELETE FROM DEBTS WHERE ID=?", id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (a *App) AddDebtPayment(c *gin.Context) {
	debtID := c.Param("id")
	var p DebtPayment
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if p.ID == "" {
		p.ID = uuid.New().String()
	}
	p.DebtID = debtID

	payDate, err := time.Parse("2006-01-02", p.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}

	_, err = a.DB.Exec(
		"INSERT INTO DEBT_PAYMENTS (ID, DEBT_ID, AMOUNT, PAY_DATE, NOTES) VALUES (?,?,?,?,?)",
		p.ID, p.DebtID, p.Amount, payDate, strOrNil(p.Notes),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Atualiza saldo restante
	a.DB.Exec(
		"UPDATE DEBTS SET REMAINING_BALANCE = REMAINING_BALANCE - ? WHERE ID=?",
		p.Amount, debtID,
	)

	// Retorna a dívida atualizada
	var d Debt
	var creditor sql.NullString
	var payDay sql.NullInt64
	var isActive int
	var createdAt time.Time
	var notesBytes []byte

	a.DB.QueryRow(`
		SELECT ID, NAME, CREDITOR, TOTAL_AMOUNT, REMAINING_BALANCE,
		       INTEREST_RATE, PAYMENT_DAY, NOTES, IS_ACTIVE, CREATED_AT
		FROM DEBTS WHERE ID=?`, debtID,
	).Scan(&d.ID, &d.Name, &creditor, &d.TotalAmount, &d.RemainingBalance,
		&d.InterestRate, &payDay, &notesBytes, &isActive, &createdAt)

	d.Creditor = nullStr(creditor)
	d.PaymentDay = nullInt64(payDay)
	d.IsActive = isActive == 1
	d.Notes = blobToPtr(notesBytes)
	d.CreatedAt = fmtTS(createdAt)
	d.Payments = a.loadDebtPayments(debtID)

	c.JSON(http.StatusOK, d)
}

func (a *App) DeleteDebtPayment(c *gin.Context) {
	debtID := c.Param("id")
	pid := c.Param("pid")

	// Recupera o valor para reverter o saldo
	var amount float64
	a.DB.QueryRow("SELECT AMOUNT FROM DEBT_PAYMENTS WHERE ID=?", pid).Scan(&amount)

	if _, err := a.DB.Exec("DELETE FROM DEBT_PAYMENTS WHERE ID=?", pid); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// Reverte o saldo
	a.DB.Exec("UPDATE DEBTS SET REMAINING_BALANCE = REMAINING_BALANCE + ? WHERE ID=?", amount, debtID)

	c.JSON(http.StatusOK, gin.H{"ok": true})
}

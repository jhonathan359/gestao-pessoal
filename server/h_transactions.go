package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListTransactions(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, DESCRIPTION, AMOUNT, TX_TYPE,
		       CATEGORY_ID, PAY_METHOD_ID, TX_DATE, CYCLE_START,
		       NOTES, RECURRING_ID
		FROM TRANSACTIONS
		ORDER BY TX_DATE DESC
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []Transaction{}
	for rows.Next() {
		var t Transaction
		var catID, pmID, recurID sql.NullString
		var cycleStart *time.Time
		var txDate time.Time
		var notesBytes []byte

		if err := rows.Scan(
			&t.ID, &t.Description, &t.Amount, &t.Type,
			&catID, &pmID, &txDate, &cycleStart,
			&notesBytes, &recurID,
		); err != nil {
			continue
		}

		t.Date = fmtDate(txDate)
		t.CycleStart = nullTimeToDate(cycleStart)
		t.CategoryID = nullStr(catID)
		t.PaymentMethodID = nullStr(pmID)
		t.RecurringID = nullStr(recurID)
		t.Notes = blobToPtr(notesBytes)
		result = append(result, t)
	}

	c.JSON(http.StatusOK, result)
}

func (a *App) CreateTransaction(c *gin.Context) {
	var t Transaction
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if t.ID == "" {
		t.ID = uuid.New().String()
	}
	txDate, err := time.Parse("2006-01-02", t.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida: " + t.Date})
		return
	}

	_, err = a.DB.Exec(`
		INSERT INTO TRANSACTIONS
		  (ID, DESCRIPTION, AMOUNT, TX_TYPE, CATEGORY_ID, PAY_METHOD_ID, TX_DATE, CYCLE_START, NOTES, RECURRING_ID)
		VALUES (?,?,?,?,?,?,?,?,?,?)`,
		t.ID, t.Description, t.Amount, t.Type,
		strOrNil(t.CategoryID), strOrNil(t.PaymentMethodID),
		txDate, dateOrNil(t.CycleStart),
		strOrNil(t.Notes), strOrNil(t.RecurringID),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, t)
}

func (a *App) BatchCreateTransactions(c *gin.Context) {
	var txs []Transaction
	if err := c.ShouldBindJSON(&txs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result := make([]Transaction, 0, len(txs))
	for _, t := range txs {
		if t.ID == "" {
			t.ID = uuid.New().String()
		}
		txDate, err := time.Parse("2006-01-02", t.Date)
		if err != nil {
			continue
		}
		_, err = a.DB.Exec(`
			INSERT INTO TRANSACTIONS
			  (ID, DESCRIPTION, AMOUNT, TX_TYPE, CATEGORY_ID, PAY_METHOD_ID, TX_DATE, CYCLE_START, NOTES, RECURRING_ID)
			VALUES (?,?,?,?,?,?,?,?,?,?)`,
			t.ID, t.Description, t.Amount, t.Type,
			strOrNil(t.CategoryID), strOrNil(t.PaymentMethodID),
			txDate, dateOrNil(t.CycleStart),
			strOrNil(t.Notes), strOrNil(t.RecurringID),
		)
		if err == nil {
			result = append(result, t)
		}
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) UpdateTransaction(c *gin.Context) {
	id := c.Param("id")
	var t Transaction
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	txDate, err := time.Parse("2006-01-02", t.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}
	_, err = a.DB.Exec(`
		UPDATE TRANSACTIONS SET
		  DESCRIPTION=?, AMOUNT=?, TX_TYPE=?, CATEGORY_ID=?,
		  PAY_METHOD_ID=?, TX_DATE=?, CYCLE_START=?, NOTES=?, RECURRING_ID=?
		WHERE ID=?`,
		t.Description, t.Amount, t.Type,
		strOrNil(t.CategoryID), strOrNil(t.PaymentMethodID),
		txDate, dateOrNil(t.CycleStart),
		strOrNil(t.Notes), strOrNil(t.RecurringID), id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	t.ID = id
	c.JSON(http.StatusOK, t)
}

func (a *App) DeleteTransaction(c *gin.Context) {
	id := c.Param("id")
	if _, err := a.DB.Exec("DELETE FROM TRANSACTIONS WHERE ID=?", id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

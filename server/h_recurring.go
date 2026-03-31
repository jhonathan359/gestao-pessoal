package main

import (
	"database/sql"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListRecurring(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, DESCRIPTION, AMOUNT, TX_TYPE,
		       CATEGORY_ID, PAY_METHOD_ID, DAY_OF_MONTH,
		       IS_ACTIVE, NOTES, OCCURRENCES_GENERATED
		FROM RECURRING ORDER BY DESCRIPTION
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []Recurring{}
	for rows.Next() {
		var r Recurring
		var catID, pmID sql.NullString
		var isActive int
		var notesBytes []byte

		if err := rows.Scan(
			&r.ID, &r.Description, &r.Amount, &r.Type,
			&catID, &pmID, &r.DayOfMonth,
			&isActive, &notesBytes, &r.OccurrencesGenerated,
		); err != nil {
			continue
		}

		r.IsActive = isActive == 1
		r.CategoryID = nullStr(catID)
		r.PaymentMethodID = nullStr(pmID)
		r.Notes = blobToPtr(notesBytes)
		result = append(result, r)
	}

	c.JSON(http.StatusOK, result)
}

func (a *App) CreateRecurring(c *gin.Context) {
	var r Recurring
	if err := c.ShouldBindJSON(&r); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if r.ID == "" {
		r.ID = uuid.New().String()
	}
	isActive := 0
	if r.IsActive {
		isActive = 1
	}
	_, err := a.DB.Exec(`
		INSERT INTO RECURRING
		  (ID, DESCRIPTION, AMOUNT, TX_TYPE, CATEGORY_ID, PAY_METHOD_ID,
		   DAY_OF_MONTH, IS_ACTIVE, NOTES, OCCURRENCES_GENERATED)
		VALUES (?,?,?,?,?,?,?,?,?,?)`,
		r.ID, r.Description, r.Amount, r.Type,
		strOrNil(r.CategoryID), strOrNil(r.PaymentMethodID),
		r.DayOfMonth, isActive,
		strOrNil(r.Notes), r.OccurrencesGenerated,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, r)
}

func (a *App) UpdateRecurring(c *gin.Context) {
	id := c.Param("id")
	var r Recurring
	if err := c.ShouldBindJSON(&r); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	isActive := 0
	if r.IsActive {
		isActive = 1
	}
	_, err := a.DB.Exec(`
		UPDATE RECURRING SET
		  DESCRIPTION=?, AMOUNT=?, TX_TYPE=?, CATEGORY_ID=?, PAY_METHOD_ID=?,
		  DAY_OF_MONTH=?, IS_ACTIVE=?, NOTES=?, OCCURRENCES_GENERATED=?
		WHERE ID=?`,
		r.Description, r.Amount, r.Type,
		strOrNil(r.CategoryID), strOrNil(r.PaymentMethodID),
		r.DayOfMonth, isActive,
		strOrNil(r.Notes), r.OccurrencesGenerated, id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	r.ID = id
	c.JSON(http.StatusOK, r)
}

func (a *App) DeleteRecurring(c *gin.Context) {
	id := c.Param("id")
	// Remove transações geradas por este recorrente
	a.DB.Exec("DELETE FROM TRANSACTIONS WHERE RECURRING_ID=?", id)
	if _, err := a.DB.Exec("DELETE FROM RECURRING WHERE ID=?", id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

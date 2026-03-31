package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListGoals(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, NAME, TARGET_AMOUNT, CURRENT_AMOUNT,
		       ICON, COLOR, DEADLINE, NOTES, CREATED_AT
		FROM GOALS ORDER BY CREATED_AT
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []Goal{}
	for rows.Next() {
		var g Goal
		var icon, color sql.NullString
		var deadline *time.Time
		var createdAt time.Time
		var notesBytes []byte

		if err := rows.Scan(
			&g.ID, &g.Name, &g.TargetAmount, &g.CurrentAmount,
			&icon, &color, &deadline, &notesBytes, &createdAt,
		); err != nil {
			continue
		}

		g.Icon = nullStr(icon)
		g.Color = nullStr(color)
		g.Deadline = nullTimeToDate(deadline)
		g.Notes = blobToPtr(notesBytes)
		g.CreatedAt = fmtTS(createdAt)
		result = append(result, g)
	}

	c.JSON(http.StatusOK, result)
}

func (a *App) CreateGoal(c *gin.Context) {
	var g Goal
	if err := c.ShouldBindJSON(&g); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if g.ID == "" {
		g.ID = uuid.New().String()
	}

	_, err := a.DB.Exec(`
		INSERT INTO GOALS
		  (ID, NAME, TARGET_AMOUNT, CURRENT_AMOUNT, ICON, COLOR, DEADLINE, NOTES)
		VALUES (?,?,?,?,?,?,?,?)`,
		g.ID, g.Name, g.TargetAmount, g.CurrentAmount,
		strOrNil(g.Icon), strOrNil(g.Color),
		dateOrNil(g.Deadline), strOrNil(g.Notes),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	// Lê o createdAt gerado pelo banco
	var createdAt time.Time
	a.DB.QueryRow("SELECT CREATED_AT FROM GOALS WHERE ID=?", g.ID).Scan(&createdAt)
	g.CreatedAt = fmtTS(createdAt)
	c.JSON(http.StatusOK, g)
}

func (a *App) UpdateGoal(c *gin.Context) {
	id := c.Param("id")
	var g Goal
	if err := c.ShouldBindJSON(&g); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	_, err := a.DB.Exec(`
		UPDATE GOALS SET
		  NAME=?, TARGET_AMOUNT=?, CURRENT_AMOUNT=?,
		  ICON=?, COLOR=?, DEADLINE=?, NOTES=?
		WHERE ID=?`,
		g.Name, g.TargetAmount, g.CurrentAmount,
		strOrNil(g.Icon), strOrNil(g.Color),
		dateOrNil(g.Deadline), strOrNil(g.Notes), id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	g.ID = id
	c.JSON(http.StatusOK, g)
}

func (a *App) DeleteGoal(c *gin.Context) {
	if _, err := a.DB.Exec("DELETE FROM GOALS WHERE ID=?", c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

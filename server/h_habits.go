package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListHabits(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, NAME, DESCRIPTION, FREQUENCY, TARGET,
		       COLOR, ICON, IS_ACTIVE, SORT_ORDER, CREATED_AT
		FROM HABITS ORDER BY SORT_ORDER, NAME
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []Habit{}
	for rows.Next() {
		var h Habit
		var color, icon sql.NullString
		var descBytes []byte
		var isActive int
		var createdAt time.Time

		if err := rows.Scan(
			&h.ID, &h.Name, &descBytes, &h.Frequency, &h.Target,
			&color, &icon, &isActive, &h.Order, &createdAt,
		); err != nil {
			continue
		}

		h.Description = blobToPtr(descBytes)
		h.Color = nullStr(color)
		h.Icon = nullStr(icon)
		h.IsActive = isActive == 1
		h.CreatedAt = fmtTS(createdAt)
		result = append(result, h)
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) CreateHabit(c *gin.Context) {
	var h Habit
	if err := c.ShouldBindJSON(&h); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if h.ID == "" {
		h.ID = uuid.New().String()
	}
	isActive := 1
	if !h.IsActive {
		isActive = 0
	}
	_, err := a.DB.Exec(`
		INSERT INTO HABITS
		  (ID, NAME, DESCRIPTION, FREQUENCY, TARGET, COLOR, ICON, IS_ACTIVE, SORT_ORDER)
		VALUES (?,?,?,?,?,?,?,?,?)`,
		h.ID, h.Name, strOrNil(h.Description), h.Frequency, h.Target,
		strOrNil(h.Color), strOrNil(h.Icon), isActive, h.Order,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, h)
}

func (a *App) UpdateHabit(c *gin.Context) {
	id := c.Param("id")
	var h Habit
	if err := c.ShouldBindJSON(&h); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	isActive := 1
	if !h.IsActive {
		isActive = 0
	}
	a.DB.Exec(`
		UPDATE HABITS SET
		  NAME=?, DESCRIPTION=?, FREQUENCY=?, TARGET=?,
		  COLOR=?, ICON=?, IS_ACTIVE=?, SORT_ORDER=?
		WHERE ID=?`,
		h.Name, strOrNil(h.Description), h.Frequency, h.Target,
		strOrNil(h.Color), strOrNil(h.Icon), isActive, h.Order, id,
	)
	h.ID = id
	c.JSON(http.StatusOK, h)
}

func (a *App) DeleteHabit(c *gin.Context) {
	id := c.Param("id")
	a.DB.Exec("DELETE FROM HABIT_LOGS WHERE HABIT_ID=?", id)
	a.DB.Exec("DELETE FROM HABITS WHERE ID=?", id)
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// ── Logs de hábitos ────────────────────────────────────────────────────────

func (a *App) ListHabitLogs(c *gin.Context) {
	rows, err := a.DB.Query("SELECT ID, HABIT_ID, LOG_DATE, NOTES FROM HABIT_LOGS ORDER BY LOG_DATE")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []HabitLog{}
	for rows.Next() {
		var l HabitLog
		var logDate time.Time
		var notesBytes []byte
		rows.Scan(&l.ID, &l.HabitID, &logDate, &notesBytes)
		l.Date = fmtDate(logDate)
		l.Notes = blobToPtr(notesBytes)
		result = append(result, l)
	}
	c.JSON(http.StatusOK, result)
}

// ToggleHabitLog cria ou remove o log de hábito para a data informada
func (a *App) ToggleHabitLog(c *gin.Context) {
	var body struct {
		HabitID string `json:"habitId"`
		Date    string `json:"date"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	logDate, err := time.Parse("2006-01-02", body.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}

	var existingID string
	a.DB.QueryRow(
		"SELECT ID FROM HABIT_LOGS WHERE HABIT_ID=? AND LOG_DATE=?",
		body.HabitID, logDate,
	).Scan(&existingID)

	if existingID != "" {
		// Já existe → remove (toggle off)
		a.DB.Exec("DELETE FROM HABIT_LOGS WHERE ID=?", existingID)
		c.JSON(http.StatusOK, gin.H{"action": "removed", "id": existingID})
	} else {
		// Não existe → cria (toggle on)
		newID := uuid.New().String()
		a.DB.Exec(
			"INSERT INTO HABIT_LOGS (ID, HABIT_ID, LOG_DATE) VALUES (?,?,?)",
			newID, body.HabitID, logDate,
		)
		c.JSON(http.StatusOK, gin.H{
			"action": "created",
			"log": HabitLog{ID: newID, HabitID: body.HabitID, Date: body.Date},
		})
	}
}

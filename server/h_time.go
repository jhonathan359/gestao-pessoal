package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ── Categorias de tempo ────────────────────────────────────────────────────

func (a *App) ListTimeCategories(c *gin.Context) {
	rows, err := a.DB.Query("SELECT ID, NAME, COLOR, HOURLY_RATE FROM TIME_CATS ORDER BY NAME")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []TimeCategory{}
	for rows.Next() {
		var tc TimeCategory
		var hr sql.NullFloat64
		if err := rows.Scan(&tc.ID, &tc.Name, &tc.Color, &hr); err != nil {
			continue
		}
		tc.HourlyRate = nullFloat64(hr)
		result = append(result, tc)
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) AddTimeCategory(c *gin.Context) {
	var tc TimeCategory
	if err := c.ShouldBindJSON(&tc); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if tc.ID == "" {
		tc.ID = uuid.New().String()
	}
	_, err := a.DB.Exec(
		"INSERT INTO TIME_CATS (ID, NAME, COLOR, HOURLY_RATE) VALUES (?,?,?,?)",
		tc.ID, tc.Name, tc.Color, floatOrNil(tc.HourlyRate),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tc)
}

func (a *App) UpdateTimeCategory(c *gin.Context) {
	id := c.Param("id")
	var tc TimeCategory
	if err := c.ShouldBindJSON(&tc); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	a.DB.Exec(
		"UPDATE TIME_CATS SET NAME=?, COLOR=?, HOURLY_RATE=? WHERE ID=?",
		tc.Name, tc.Color, floatOrNil(tc.HourlyRate), id,
	)
	tc.ID = id
	c.JSON(http.StatusOK, tc)
}

func (a *App) DeleteTimeCategory(c *gin.Context) {
	a.DB.Exec("DELETE FROM TIME_CATS WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// ── Registros de tempo ─────────────────────────────────────────────────────

func (a *App) ListTimeEntries(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, DESCRIPTION, CATEGORY_ID, START_TIME, END_TIME,
		       DURATION, ENTRY_DATE, NOTES, CREATED_AT
		FROM TIME_ENTRIES ORDER BY ENTRY_DATE DESC, CREATED_AT DESC
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []TimeEntry{}
	for rows.Next() {
		var e TimeEntry
		var desc, catID sql.NullString
		var startTime, endTime *time.Time
		var duration sql.NullInt64
		var entryDate, createdAt time.Time
		var notesBytes []byte

		if err := rows.Scan(
			&e.ID, &desc, &catID, &startTime, &endTime,
			&duration, &entryDate, &notesBytes, &createdAt,
		); err != nil {
			continue
		}

		e.Description = nullStr(desc)
		e.CategoryID = nullStr(catID)
		e.StartTime = nullTimeToTS(startTime)
		e.EndTime = nullTimeToTS(endTime)
		e.Duration = nullInt64(duration)
		e.Date = fmtDate(entryDate)
		e.Notes = blobToPtr(notesBytes)
		e.CreatedAt = fmtTS(createdAt)
		result = append(result, e)
	}

	c.JSON(http.StatusOK, result)
}

func (a *App) CreateTimeEntry(c *gin.Context) {
	var e TimeEntry
	if err := c.ShouldBindJSON(&e); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if e.ID == "" {
		e.ID = uuid.New().String()
	}
	entryDate, err := time.Parse("2006-01-02", e.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}
	_, err = a.DB.Exec(`
		INSERT INTO TIME_ENTRIES
		  (ID, DESCRIPTION, CATEGORY_ID, START_TIME, END_TIME, DURATION, ENTRY_DATE, NOTES)
		VALUES (?,?,?,?,?,?,?,?)`,
		e.ID, strOrNil(e.Description), strOrNil(e.CategoryID),
		tsOrNil(e.StartTime), tsOrNil(e.EndTime),
		intOrNil(e.Duration), entryDate, strOrNil(e.Notes),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, e)
}

func (a *App) UpdateTimeEntry(c *gin.Context) {
	id := c.Param("id")
	var e TimeEntry
	if err := c.ShouldBindJSON(&e); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	entryDate, err := time.Parse("2006-01-02", e.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}
	a.DB.Exec(`
		UPDATE TIME_ENTRIES SET
		  DESCRIPTION=?, CATEGORY_ID=?, START_TIME=?, END_TIME=?,
		  DURATION=?, ENTRY_DATE=?, NOTES=?
		WHERE ID=?`,
		strOrNil(e.Description), strOrNil(e.CategoryID),
		tsOrNil(e.StartTime), tsOrNil(e.EndTime),
		intOrNil(e.Duration), entryDate, strOrNil(e.Notes), id,
	)
	e.ID = id
	c.JSON(http.StatusOK, e)
}

func (a *App) DeleteTimeEntry(c *gin.Context) {
	a.DB.Exec("DELETE FROM TIME_ENTRIES WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

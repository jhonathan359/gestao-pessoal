package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListWeekBlocks(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, BLOCK_DATE, CATEGORY_ID, TITLE, COLOR, NOTES, CREATED_AT
		FROM WEEK_BLOCKS ORDER BY BLOCK_DATE, CREATED_AT
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []WeekBlock{}
	for rows.Next() {
		var b WeekBlock
		var catID, title, color sql.NullString
		var blockDate, createdAt time.Time
		var notesBytes []byte

		if err := rows.Scan(
			&b.ID, &blockDate, &catID, &title, &color, &notesBytes, &createdAt,
		); err != nil {
			continue
		}

		b.Date = fmtDate(blockDate)
		b.CategoryID = nullStr(catID)
		b.Title = nullStr(title)
		b.Color = nullStr(color)
		b.Notes = blobToPtr(notesBytes)
		b.CreatedAt = fmtTS(createdAt)
		result = append(result, b)
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) CreateWeekBlock(c *gin.Context) {
	var b WeekBlock
	if err := c.ShouldBindJSON(&b); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if b.ID == "" {
		b.ID = uuid.New().String()
	}
	blockDate, err := time.Parse("2006-01-02", b.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}
	_, err = a.DB.Exec(`
		INSERT INTO WEEK_BLOCKS (ID, BLOCK_DATE, CATEGORY_ID, TITLE, COLOR, NOTES)
		VALUES (?,?,?,?,?,?)`,
		b.ID, blockDate, strOrNil(b.CategoryID), strOrNil(b.Title),
		strOrNil(b.Color), strOrNil(b.Notes),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, b)
}

func (a *App) BatchCreateWeekBlocks(c *gin.Context) {
	var blocks []WeekBlock
	if err := c.ShouldBindJSON(&blocks); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result := make([]WeekBlock, 0, len(blocks))
	for _, b := range blocks {
		if b.ID == "" {
			b.ID = uuid.New().String()
		}
		blockDate, err := time.Parse("2006-01-02", b.Date)
		if err != nil {
			continue
		}
		_, err = a.DB.Exec(`
			INSERT INTO WEEK_BLOCKS (ID, BLOCK_DATE, CATEGORY_ID, TITLE, COLOR, NOTES)
			VALUES (?,?,?,?,?,?)`,
			b.ID, blockDate, strOrNil(b.CategoryID), strOrNil(b.Title),
			strOrNil(b.Color), strOrNil(b.Notes),
		)
		if err == nil {
			result = append(result, b)
		}
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) UpdateWeekBlock(c *gin.Context) {
	id := c.Param("id")
	var b WeekBlock
	if err := c.ShouldBindJSON(&b); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	blockDate, err := time.Parse("2006-01-02", b.Date)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "data inválida"})
		return
	}
	a.DB.Exec(`
		UPDATE WEEK_BLOCKS SET
		  BLOCK_DATE=?, CATEGORY_ID=?, TITLE=?, COLOR=?, NOTES=?
		WHERE ID=?`,
		blockDate, strOrNil(b.CategoryID), strOrNil(b.Title),
		strOrNil(b.Color), strOrNil(b.Notes), id,
	)
	b.ID = id
	c.JSON(http.StatusOK, b)
}

func (a *App) DeleteWeekBlock(c *gin.Context) {
	a.DB.Exec("DELETE FROM WEEK_BLOCKS WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

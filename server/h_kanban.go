package main

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) ListKanbanTasks(c *gin.Context) {
	rows, err := a.DB.Query(`
		SELECT ID, TITLE, DESCRIPTION, PRIORITY, DUE_DATE,
		       TAGS, IMAGE_DATA, CHECKLIST, COLUMN_ID, BOARD_ID, CREATED_AT
		FROM KANBAN_TASKS ORDER BY CREATED_AT
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []KanbanTask{}
	for rows.Next() {
		var t KanbanTask
		var descBytes, tagsBytes, imgBytes, checkBytes []byte
		var dueDate *time.Time
		var colID, boardID sql.NullString
		var createdAt time.Time

		if err := rows.Scan(
			&t.ID, &t.Title, &descBytes, &t.Priority, &dueDate,
			&tagsBytes, &imgBytes, &checkBytes, &colID, &boardID, &createdAt,
		); err != nil {
			continue
		}

		t.Description = blobToPtr(descBytes)
		t.DueDate = nullTimeToDate(dueDate)
		t.Image = blobToPtr(imgBytes)
		t.Column = colID.String
		t.Board = boardID.String
		t.CreatedAt = fmtTS(createdAt)

		// Deserializa tags
		if len(tagsBytes) > 0 {
			json.Unmarshal(tagsBytes, &t.Tags)
		}
		if t.Tags == nil {
			t.Tags = []string{}
		}

		// Deserializa checklist
		if len(checkBytes) > 0 {
			json.Unmarshal(checkBytes, &t.Checklist)
		}
		if t.Checklist == nil {
			t.Checklist = []ChecklistItem{}
		}

		result = append(result, t)
	}
	c.JSON(http.StatusOK, result)
}

func (a *App) CreateKanbanTask(c *gin.Context) {
	var t KanbanTask
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if t.ID == "" {
		t.ID = uuid.New().String()
	}
	if t.Tags == nil {
		t.Tags = []string{}
	}
	if t.Checklist == nil {
		t.Checklist = []ChecklistItem{}
	}

	tagsJSON, _ := json.Marshal(t.Tags)
	checkJSON, _ := json.Marshal(t.Checklist)

	_, err := a.DB.Exec(`
		INSERT INTO KANBAN_TASKS
		  (ID, TITLE, DESCRIPTION, PRIORITY, DUE_DATE, TAGS, IMAGE_DATA, CHECKLIST, COLUMN_ID, BOARD_ID)
		VALUES (?,?,?,?,?,?,?,?,?,?)`,
		t.ID, t.Title, strOrNil(t.Description), t.Priority,
		dateOrNil(t.DueDate), string(tagsJSON), strOrNil(t.Image),
		string(checkJSON), t.Column, t.Board,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, t)
}

func (a *App) UpdateKanbanTask(c *gin.Context) {
	id := c.Param("id")
	var t KanbanTask
	if err := c.ShouldBindJSON(&t); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if t.Tags == nil {
		t.Tags = []string{}
	}
	if t.Checklist == nil {
		t.Checklist = []ChecklistItem{}
	}

	tagsJSON, _ := json.Marshal(t.Tags)
	checkJSON, _ := json.Marshal(t.Checklist)

	_, err := a.DB.Exec(`
		UPDATE KANBAN_TASKS SET
		  TITLE=?, DESCRIPTION=?, PRIORITY=?, DUE_DATE=?,
		  TAGS=?, IMAGE_DATA=?, CHECKLIST=?, COLUMN_ID=?, BOARD_ID=?
		WHERE ID=?`,
		t.Title, strOrNil(t.Description), t.Priority,
		dateOrNil(t.DueDate), string(tagsJSON), strOrNil(t.Image),
		string(checkJSON), t.Column, t.Board, id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	t.ID = id
	c.JSON(http.StatusOK, t)
}

func (a *App) DeleteKanbanTask(c *gin.Context) {
	a.DB.Exec("DELETE FROM KANBAN_TASKS WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

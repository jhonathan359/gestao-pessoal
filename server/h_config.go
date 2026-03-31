package main

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func (a *App) GetConfig(c *gin.Context) {
	cfg := Config{}

	err := a.DB.QueryRow(
		"SELECT MONTHLY_INCOME, BUDGET_LIMIT, RESERVE_RATE, CYCLE_DAY FROM CONFIG WHERE ID = 1",
	).Scan(&cfg.MonthlyIncome, &cfg.BudgetLimit, &cfg.ReserveRate, &cfg.CycleDay)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Categorias de despesa
	rows, err := a.DB.Query(
		"SELECT ID, NAME, CAT_TYPE, LIMIT_PERCENT, IMAGE_DATA FROM EXP_CATEGORIES ORDER BY ID",
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()
	for rows.Next() {
		var cat ExpCategory
		var imgBytes []byte
		if err := rows.Scan(&cat.ID, &cat.Name, &cat.Type, &cat.LimitPercent, &imgBytes); err != nil {
			continue
		}
		cat.Image = blobToPtr(imgBytes)
		cfg.Categories = append(cfg.Categories, cat)
	}

	// Categorias de renda
	rows2, err := a.DB.Query("SELECT ID, NAME, IMAGE_DATA FROM INC_CATEGORIES ORDER BY ID")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows2.Close()
	for rows2.Next() {
		var cat IncCategory
		var imgBytes []byte
		rows2.Scan(&cat.ID, &cat.Name, &imgBytes)
		cat.Image = blobToPtr(imgBytes)
		cfg.IncomeCategories = append(cfg.IncomeCategories, cat)
	}

	// Métodos de pagamento
	rows3, err := a.DB.Query("SELECT ID, NAME, IMAGE_DATA FROM PAY_METHODS ORDER BY ID")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows3.Close()
	for rows3.Next() {
		var pm PaymentMethod
		var imgBytes []byte
		rows3.Scan(&pm.ID, &pm.Name, &imgBytes)
		pm.Image = blobToPtr(imgBytes)
		cfg.PaymentMethods = append(cfg.PaymentMethods, pm)
	}

	if cfg.Categories == nil {
		cfg.Categories = []ExpCategory{}
	}
	if cfg.IncomeCategories == nil {
		cfg.IncomeCategories = []IncCategory{}
	}
	if cfg.PaymentMethods == nil {
		cfg.PaymentMethods = []PaymentMethod{}
	}

	c.JSON(http.StatusOK, cfg)
}

func (a *App) UpdateConfig(c *gin.Context) {
	var body struct {
		MonthlyIncome float64 `json:"monthlyIncome"`
		BudgetLimit   float64 `json:"budgetLimit"`
		ReserveRate   float64 `json:"reserveRate"`
		CycleDay      int     `json:"cycleDay"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	_, err := a.DB.Exec(
		"UPDATE CONFIG SET MONTHLY_INCOME=?, BUDGET_LIMIT=?, RESERVE_RATE=?, CYCLE_DAY=? WHERE ID=1",
		body.MonthlyIncome, body.BudgetLimit, body.ReserveRate, body.CycleDay,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// ── Categorias de despesa ──────────────────────────────────────────────────

func (a *App) AddCategory(c *gin.Context) {
	var cat ExpCategory
	if err := c.ShouldBindJSON(&cat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if cat.ID == "" {
		cat.ID = uuid.New().String()
	}
	_, err := a.DB.Exec(
		"INSERT INTO EXP_CATEGORIES (ID, NAME, CAT_TYPE, LIMIT_PERCENT, IMAGE_DATA) VALUES (?,?,?,?,?)",
		cat.ID, cat.Name, cat.Type, cat.LimitPercent, strOrNil(cat.Image),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cat)
}

func (a *App) UpdateCategory(c *gin.Context) {
	id := c.Param("id")
	var cat ExpCategory
	if err := c.ShouldBindJSON(&cat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	a.DB.Exec(
		"UPDATE EXP_CATEGORIES SET NAME=?, CAT_TYPE=?, LIMIT_PERCENT=?, IMAGE_DATA=? WHERE ID=?",
		cat.Name, cat.Type, cat.LimitPercent, strOrNil(cat.Image), id,
	)
	cat.ID = id
	c.JSON(http.StatusOK, cat)
}

func (a *App) DeleteCategory(c *gin.Context) {
	a.DB.Exec("DELETE FROM EXP_CATEGORIES WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// ── Categorias de renda ────────────────────────────────────────────────────

func (a *App) AddIncomeCategory(c *gin.Context) {
	var cat IncCategory
	if err := c.ShouldBindJSON(&cat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if cat.ID == "" {
		cat.ID = uuid.New().String()
	}
	_, err := a.DB.Exec(
		"INSERT INTO INC_CATEGORIES (ID, NAME, IMAGE_DATA) VALUES (?,?,?)",
		cat.ID, cat.Name, strOrNil(cat.Image),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cat)
}

func (a *App) UpdateIncomeCategory(c *gin.Context) {
	id := c.Param("id")
	var cat IncCategory
	if err := c.ShouldBindJSON(&cat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	a.DB.Exec("UPDATE INC_CATEGORIES SET NAME=?, IMAGE_DATA=? WHERE ID=?", cat.Name, strOrNil(cat.Image), id)
	cat.ID = id
	c.JSON(http.StatusOK, cat)
}

func (a *App) DeleteIncomeCategory(c *gin.Context) {
	a.DB.Exec("DELETE FROM INC_CATEGORIES WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// ── Métodos de pagamento ───────────────────────────────────────────────────

func (a *App) AddPaymentMethod(c *gin.Context) {
	var pm PaymentMethod
	if err := c.ShouldBindJSON(&pm); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if pm.ID == "" {
		pm.ID = uuid.New().String()
	}
	_, err := a.DB.Exec(
		"INSERT INTO PAY_METHODS (ID, NAME, IMAGE_DATA) VALUES (?,?,?)",
		pm.ID, pm.Name, strOrNil(pm.Image),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, pm)
}

func (a *App) UpdatePaymentMethod(c *gin.Context) {
	id := c.Param("id")
	var pm PaymentMethod
	if err := c.ShouldBindJSON(&pm); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	a.DB.Exec("UPDATE PAY_METHODS SET NAME=?, IMAGE_DATA=? WHERE ID=?", pm.Name, strOrNil(pm.Image), id)
	pm.ID = id
	c.JSON(http.StatusOK, pm)
}

func (a *App) DeletePaymentMethod(c *gin.Context) {
	a.DB.Exec("DELETE FROM PAY_METHODS WHERE ID=?", c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

package main

import (
	"fmt"
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	db, err := initDB()
	if err != nil {
		log.Fatalf("Erro ao conectar ao Firebird: %v", err)
	}
	defer db.Close()

	if err := createSchema(db); err != nil {
		log.Fatalf("Erro ao criar schema: %v", err)
	}

	if err := seedDefaults(db); err != nil {
		log.Printf("Aviso ao inserir dados padrão: %v", err)
	}

	app := &App{DB: db}

	gin.SetMode(gin.ReleaseMode)
	r := gin.Default()
	r.Use(corsMiddleware())

	api := r.Group("/api")
	{
		// Configuração
		api.GET("/config", app.GetConfig)
		api.PUT("/config", app.UpdateConfig)
		api.POST("/categories", app.AddCategory)
		api.PUT("/categories/:id", app.UpdateCategory)
		api.DELETE("/categories/:id", app.DeleteCategory)
		api.POST("/income-categories", app.AddIncomeCategory)
		api.PUT("/income-categories/:id", app.UpdateIncomeCategory)
		api.DELETE("/income-categories/:id", app.DeleteIncomeCategory)
		api.POST("/payment-methods", app.AddPaymentMethod)
		api.PUT("/payment-methods/:id", app.UpdatePaymentMethod)
		api.DELETE("/payment-methods/:id", app.DeletePaymentMethod)

		// Transações
		api.GET("/transactions", app.ListTransactions)
		api.POST("/transactions", app.CreateTransaction)
		api.POST("/transactions/batch", app.BatchCreateTransactions)
		api.PUT("/transactions/:id", app.UpdateTransaction)
		api.DELETE("/transactions/:id", app.DeleteTransaction)

		// Recorrentes
		api.GET("/recurring", app.ListRecurring)
		api.POST("/recurring", app.CreateRecurring)
		api.PUT("/recurring/:id", app.UpdateRecurring)
		api.DELETE("/recurring/:id", app.DeleteRecurring)

		// Metas
		api.GET("/goals", app.ListGoals)
		api.POST("/goals", app.CreateGoal)
		api.PUT("/goals/:id", app.UpdateGoal)
		api.DELETE("/goals/:id", app.DeleteGoal)

		// Dívidas
		api.GET("/debts", app.ListDebts)
		api.POST("/debts", app.CreateDebt)
		api.PUT("/debts/:id", app.UpdateDebt)
		api.DELETE("/debts/:id", app.DeleteDebt)
		api.POST("/debts/:id/payments", app.AddDebtPayment)
		api.DELETE("/debts/:id/payments/:pid", app.DeleteDebtPayment)

		// Categorias de tempo
		api.GET("/time/categories", app.ListTimeCategories)
		api.POST("/time/categories", app.AddTimeCategory)
		api.PUT("/time/categories/:id", app.UpdateTimeCategory)
		api.DELETE("/time/categories/:id", app.DeleteTimeCategory)

		// Registros de tempo
		api.GET("/time/entries", app.ListTimeEntries)
		api.POST("/time/entries", app.CreateTimeEntry)
		api.PUT("/time/entries/:id", app.UpdateTimeEntry)
		api.DELETE("/time/entries/:id", app.DeleteTimeEntry)

		// Hábitos
		api.GET("/habits", app.ListHabits)
		api.POST("/habits", app.CreateHabit)
		api.PUT("/habits/:id", app.UpdateHabit)
		api.DELETE("/habits/:id", app.DeleteHabit)

		// Logs de hábitos
		api.GET("/habit-logs", app.ListHabitLogs)
		api.POST("/habit-logs/toggle", app.ToggleHabitLog)

		// Planejador semanal
		api.GET("/week-blocks", app.ListWeekBlocks)
		api.POST("/week-blocks", app.CreateWeekBlock)
		api.POST("/week-blocks/batch", app.BatchCreateWeekBlocks)
		api.PUT("/week-blocks/:id", app.UpdateWeekBlock)
		api.DELETE("/week-blocks/:id", app.DeleteWeekBlock)

		// Kanban
		api.GET("/kanban/tasks", app.ListKanbanTasks)
		api.POST("/kanban/tasks", app.CreateKanbanTask)
		api.PUT("/kanban/tasks/:id", app.UpdateKanbanTask)
		api.DELETE("/kanban/tasks/:id", app.DeleteKanbanTask)
	}

	port := os.Getenv("SERVER_PORT")
	if port == "" {
		port = "3001"
	}

	fmt.Printf("Servidor rodando em http://localhost:%s\n", port)
	log.Fatal(r.Run(":" + port))
}

func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type,Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	}
}

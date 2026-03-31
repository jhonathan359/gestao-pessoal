package main

// Config representa a configuração da aplicação
type Config struct {
	MonthlyIncome    float64         `json:"monthlyIncome"`
	BudgetLimit      float64         `json:"budgetLimit"`
	ReserveRate      float64         `json:"reserveRate"`
	CycleDay         int             `json:"cycleDay"`
	Categories       []ExpCategory   `json:"categories"`
	IncomeCategories []IncCategory   `json:"incomeCategories"`
	PaymentMethods   []PaymentMethod `json:"paymentMethods"`
}

type ExpCategory struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	Type         string  `json:"type"`
	LimitPercent float64 `json:"limitPercent"`
	Image        *string `json:"image"`
}

type IncCategory struct {
	ID    string  `json:"id"`
	Name  string  `json:"name"`
	Image *string `json:"image"`
}

type PaymentMethod struct {
	ID    string  `json:"id"`
	Name  string  `json:"name"`
	Image *string `json:"image"`
}

type Transaction struct {
	ID              string  `json:"id"`
	Description     string  `json:"description"`
	Amount          float64 `json:"amount"`
	Type            string  `json:"type"`
	CategoryID      *string `json:"categoryId"`
	PaymentMethodID *string `json:"paymentMethodId"`
	Date            string  `json:"date"`
	CycleStart      *string `json:"cycleStart"`
	Notes           *string `json:"notes"`
	RecurringID     *string `json:"recurringId"`
}

type Recurring struct {
	ID                   string  `json:"id"`
	Description          string  `json:"description"`
	Amount               float64 `json:"amount"`
	Type                 string  `json:"type"`
	CategoryID           *string `json:"categoryId"`
	PaymentMethodID      *string `json:"paymentMethodId"`
	DayOfMonth           int     `json:"dayOfMonth"`
	IsActive             bool    `json:"isActive"`
	Notes                *string `json:"notes"`
	OccurrencesGenerated int     `json:"occurrencesGenerated"`
}

type Goal struct {
	ID            string  `json:"id"`
	Name          string  `json:"name"`
	TargetAmount  float64 `json:"targetAmount"`
	CurrentAmount float64 `json:"currentAmount"`
	Icon          *string `json:"icon"`
	Color         *string `json:"color"`
	Deadline      *string `json:"deadline"`
	Notes         *string `json:"notes"`
	CreatedAt     string  `json:"createdAt"`
}

type DebtPayment struct {
	ID     string  `json:"id"`
	DebtID string  `json:"debtId"`
	Amount float64 `json:"amount"`
	Date   string  `json:"date"`
	Notes  *string `json:"notes"`
}

type Debt struct {
	ID               string        `json:"id"`
	Name             string        `json:"name"`
	Creditor         *string       `json:"creditor"`
	TotalAmount      float64       `json:"totalAmount"`
	RemainingBalance float64       `json:"remainingBalance"`
	InterestRate     float64       `json:"interestRate"`
	PaymentDay       *int          `json:"paymentDay"`
	Notes            *string       `json:"notes"`
	IsActive         bool          `json:"isActive"`
	CreatedAt        string        `json:"createdAt"`
	Payments         []DebtPayment `json:"payments"`
}

type TimeCategory struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Color      string   `json:"color"`
	HourlyRate *float64 `json:"hourlyRate"`
}

type TimeEntry struct {
	ID          string  `json:"id"`
	Description *string `json:"description"`
	CategoryID  *string `json:"categoryId"`
	StartTime   *string `json:"startTime"`
	EndTime     *string `json:"endTime"`
	Duration    *int    `json:"duration"`
	Date        string  `json:"date"`
	Notes       *string `json:"notes"`
	CreatedAt   string  `json:"createdAt"`
}

type Habit struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Description *string `json:"description"`
	Frequency   string  `json:"frequency"`
	Target      int     `json:"target"`
	Color       *string `json:"color"`
	Icon        *string `json:"icon"`
	IsActive    bool    `json:"isActive"`
	Order       int     `json:"order"`
	CreatedAt   string  `json:"createdAt"`
}

type HabitLog struct {
	ID      string  `json:"id"`
	HabitID string  `json:"habitId"`
	Date    string  `json:"date"`
	Notes   *string `json:"notes"`
}

type WeekBlock struct {
	ID         string  `json:"id"`
	Date       string  `json:"date"`
	CategoryID *string `json:"categoryId"`
	Title      *string `json:"title"`
	Color      *string `json:"color"`
	Notes      *string `json:"notes"`
	CreatedAt  string  `json:"createdAt"`
}

type ChecklistItem struct {
	ID   string `json:"id"`
	Text string `json:"text"`
	Done bool   `json:"done"`
}

type KanbanTask struct {
	ID          string          `json:"id"`
	Title       string          `json:"title"`
	Description *string         `json:"description"`
	Priority    string          `json:"priority"`
	DueDate     *string         `json:"dueDate"`
	Tags        []string        `json:"tags"`
	Image       *string         `json:"image"`
	Checklist   []ChecklistItem `json:"checklist"`
	Column      string          `json:"column"`
	Board       string          `json:"board"`
	CreatedAt   string          `json:"createdAt"`
}

package main

import (
	"database/sql"
	"time"
)

// strPtr retorna ponteiro para string, ou nil se vazia
func strPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

// strOrNil retorna o valor da string ou nil para uso em queries
func strOrNil(s *string) interface{} {
	if s == nil {
		return nil
	}
	return *s
}

// intOrNil retorna o valor do int ou nil
func intOrNil(i *int) interface{} {
	if i == nil {
		return nil
	}
	return *i
}

// floatOrNil retorna o valor do float64 ou nil
func floatOrNil(f *float64) interface{} {
	if f == nil {
		return nil
	}
	return *f
}

// dateOrNil parseia uma string de data e retorna time.Time ou nil
func dateOrNil(s *string) interface{} {
	if s == nil || *s == "" {
		return nil
	}
	t, err := time.Parse("2006-01-02", *s)
	if err != nil {
		return nil
	}
	return t
}

// tsOrNil parseia um RFC3339 e retorna time.Time ou nil
func tsOrNil(s *string) interface{} {
	if s == nil || *s == "" {
		return nil
	}
	t, err := time.Parse(time.RFC3339, *s)
	if err != nil {
		// tenta outros formatos
		t, err = time.Parse("2006-01-02T15:04:05", *s)
		if err != nil {
			return nil
		}
	}
	return t
}

// blobToPtr converte []byte de BLOB TEXT para *string
func blobToPtr(b []byte) *string {
	if len(b) == 0 {
		return nil
	}
	s := string(b)
	return &s
}

// nullStr converte sql.NullString para *string
func nullStr(ns sql.NullString) *string {
	if !ns.Valid {
		return nil
	}
	return &ns.String
}

// nullInt64 converte sql.NullInt64 para *int
func nullInt64(ni sql.NullInt64) *int {
	if !ni.Valid {
		return nil
	}
	v := int(ni.Int64)
	return &v
}

// nullFloat64 converte sql.NullFloat64 para *float64
func nullFloat64(nf sql.NullFloat64) *float64 {
	if !nf.Valid {
		return nil
	}
	return &nf.Float64
}

// nullTimeToDate converte *time.Time para ponteiro de string "2006-01-02"
func nullTimeToDate(t *time.Time) *string {
	if t == nil {
		return nil
	}
	s := t.Format("2006-01-02")
	return &s
}

// nullTimeToTS converte *time.Time para ponteiro de string RFC3339
func nullTimeToTS(t *time.Time) *string {
	if t == nil {
		return nil
	}
	s := t.Format(time.RFC3339)
	return &s
}

// fmtDate formata time.Time para "2006-01-02"
func fmtDate(t time.Time) string {
	return t.Format("2006-01-02")
}

// fmtTS formata time.Time para RFC3339
func fmtTS(t time.Time) string {
	return t.Format(time.RFC3339)
}

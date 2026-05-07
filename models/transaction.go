package models

import "time"

type Transaction struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null" json:"user_id"`
	User      User      `gorm:"foreignKey:UserID" json:"user"`
	// Menambahkan default 'pengeluaran' agar database tidak bingung jika data kosong
	Jenis     string    `gorm:"type:enum('pemasukan','pengeluaran');not null;default:'pengeluaran'" json:"jenis"`
	Nominal   float64   `gorm:"type:decimal(15,2);not null;default:0" json:"nominal"`
	Kategori  string    `gorm:"size:50" json:"kategori"`
	Catatan   string    `gorm:"type:text" json:"catatan"`
	Tanggal   time.Time `gorm:"not null" json:"tanggal"`
	CreatedAt time.Time `json:"created_at"`
}
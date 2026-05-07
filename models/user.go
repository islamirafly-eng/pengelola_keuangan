package models

import "time"

type User struct {
	ID        uint      `gorm:"primaryKey"`
	Nama      string    `gorm:"not null"`
	Email     string    `gorm:"unique;not null"`
	Password  string    `gorm:"not null"`
	Role      string    `gorm:"type:enum('admin','user');default:'user'"`
	CreatedAt time.Time
}
package main

import (
	"net/http"
	"os"
	"pengelola_keuangan/config"
	"pengelola_keuangan/models"

	"github.com/gin-gonic/gin"
)

func main() {
	// 1. Koneksi Database
	config.ConnectDatabase()

	// 2. Inisialisasi Gin Router
	r := gin.Default()

	// --- MIDDLEWARE CORS ---
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// --- ENDPOINT AUTENTIKASI ---

	// 1. Register User Baru
	r.POST("/register", func(c *gin.Context) {
		var input models.User
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data tidak valid"})
			return
		}

		// Cek apakah email sudah terdaftar
		var existingUser models.User
		if err := config.DB.Where("email = ?", input.Email).First(&existingUser).Error; err == nil {
			c.JSON(http.StatusConflict, gin.H{"error": "Email sudah terdaftar"})
			return
		}

		// Simpan user baru
		if err := config.DB.Create(&input).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mendaftarkan user"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Registrasi berhasil, silakan login"})
	})

	// 2. Login
	r.POST("/login", func(c *gin.Context) {
		var input struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format input salah"})
			return
		}

		var user models.User
		if err := config.DB.Where("email = ? AND password = ?", input.Email, input.Password).First(&user).Error; err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Email atau Password salah"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"message": "Login berhasil",
			"user_id": user.ID,
			"nama":    user.Nama,
		})
	})

	// 3. Lupa Password (Simulasi Update)
	r.POST("/forgot-password", func(c *gin.Context) {
		var input struct {
			Email       string `json:"email"`
			NewPassword string `json:"new_password"`
		}
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data tidak lengkap"})
			return
		}

		// Update password berdasarkan email
		result := config.DB.Model(&models.User{}).Where("email = ?", input.Email).Update("password", input.NewPassword)

		if result.RowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Email tidak ditemukan"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Password berhasil diperbarui"})
	})

	// --- ENDPOINT TRANSAKSI ---

	r.POST("/transactions", func(c *gin.Context) {
		var input models.Transaction
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format data salah"})
			return
		}
		if err := config.DB.Create(&input).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menyimpan transaksi"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"message": "Transaksi berhasil dicatat!", "data": input})
	})

	r.GET("/transactions", func(c *gin.Context) {
		var transactions []models.Transaction
		userID := c.Query("user_id")
		filter := c.Query("filter")

		query := config.DB.Preload("User")

		if userID != "" {
			query = query.Where("user_id = ?", userID)
		}

		if filter == "daily" {
			query = query.Where("DATE(tanggal) = DATE(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		} else if filter == "monthly" {
			query = query.Where("MONTH(tanggal) = MONTH(CONVERT_TZ(NOW(), '+00:00', '+07:00')) AND YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		} else if filter == "yearly" {
			query = query.Where("YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		}

		query.Order("tanggal DESC, id DESC").Find(&transactions)
		c.JSON(http.StatusOK, gin.H{"data": transactions})
	})

	r.DELETE("/transactions/:id", func(c *gin.Context) {
		id := c.Param("id")
		if err := config.DB.Delete(&models.Transaction{}, id).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus transaksi"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"message": "Transaksi berhasil dihapus"})
	})

	// --- ENDPOINT DASHBOARD ---

	r.GET("/dashboard", func(c *gin.Context) {
		userID := c.Query("user_id")
		filter := c.Query("filter")

		if userID == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "User ID diperlukan"})
			return
		}

		var totalMasuk, totalKeluar float64

		queryMasuk := config.DB.Model(&models.Transaction{}).Where("user_id = ? AND jenis = ?", userID, "pemasukan")
		queryKeluar := config.DB.Model(&models.Transaction{}).Where("user_id = ? AND jenis = ?", userID, "pengeluaran")

		if filter == "daily" {
			queryMasuk = queryMasuk.Where("DATE(tanggal) = DATE(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
			queryKeluar = queryKeluar.Where("DATE(tanggal) = DATE(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		} else if filter == "monthly" {
			queryMasuk = queryMasuk.Where("MONTH(tanggal) = MONTH(CONVERT_TZ(NOW(), '+00:00', '+07:00')) AND YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
			queryKeluar = queryKeluar.Where("MONTH(tanggal) = MONTH(CONVERT_TZ(NOW(), '+00:00', '+07:00')) AND YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		} else if filter == "yearly" {
			queryMasuk = queryMasuk.Where("YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
			queryKeluar = queryKeluar.Where("YEAR(tanggal) = YEAR(CONVERT_TZ(NOW(), '+00:00', '+07:00'))")
		}

		queryMasuk.Select("SUM(nominal)").Row().Scan(&totalMasuk)
		queryKeluar.Select("SUM(nominal)").Row().Scan(&totalKeluar)

		c.JSON(http.StatusOK, gin.H{
			"total_pemasukan":   totalMasuk,
			"total_pengeluaran": totalKeluar,
			"sisa_saldo":        totalMasuk - totalKeluar,
		})
	})

	// --- RUN SERVER ---
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	r.Run(":" + port)
}

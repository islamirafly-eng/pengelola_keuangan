const API_BASE = "http://localhost:8080";
let currentFilter = 'all';
let transactionIdToDelete = null;
let currentAuthMode = 'login';

// Fungsi global untuk merender ulang ikon Lucide
function initIcons() { 
    if (window.lucide) {
        lucide.createIcons(); 
    }
}

// Gunakan DOMContentLoaded agar script menunggu HTML selesai dibuat
document.addEventListener("DOMContentLoaded", function () {
    const userId = localStorage.getItem("active_user_id");
    
    // 1. Jalankan UI Auth awal
    if (typeof updateAuthButtonStyles === "function") {
        updateAuthButtonStyles();
    }
    
    // 2. Cek Status Login
    if (!userId) {
        const loginModal = document.getElementById('login-modal');
        if (loginModal) {
            loginModal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    } else {
        // Isi identitas user
        const userName = localStorage.getItem("user_name") || "User";
        const displayName = document.getElementById('user-display-name');
        const userInitial = document.getElementById('user-initial');
        
        if (displayName) displayName.innerText = userName;
        if (userInitial) userInitial.innerText = userName.charAt(0).toUpperCase();
        
        // 3. Muat Data Dashboard
        if (typeof muatSemuaData === "function") {
            muatSemuaData();
        }
    }

    // 4. Inisialisasi ikon pertama kali
    initIcons();
});
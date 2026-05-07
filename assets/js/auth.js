function updateAuthButtonStyles() {
    const btn = document.getElementById('auth-submit-btn');
    const iconBox = document.getElementById('icon-box');

    if (currentAuthMode === 'register') {
        btn.className = "w-full bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-indigo-500/20 transition-all duration-300 active:scale-95 mt-4";
        iconBox.className = "inline-flex p-4 rounded-3xl bg-indigo-600 shadow-lg shadow-indigo-500/30 mb-6 rotate-0";
    } else if (currentAuthMode === 'forgot') {
        btn.className = "w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-emerald-500/20 transition-all duration-300 active:scale-95 mt-4";
        iconBox.className = "inline-flex p-4 rounded-3xl bg-emerald-500 shadow-lg shadow-emerald-500/30 mb-6 -rotate-6";
    } else {
        btn.className = "w-full bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-blue-600/20 transition-all duration-300 active:scale-95 mt-4";
        iconBox.className = "inline-flex p-4 rounded-3xl bg-blue-600 shadow-lg shadow-blue-500/30 mb-6 rotate-6";
    }
}

function switchAuthMode(mode) {
    currentAuthMode = mode;
    const elements = {
        title: document.getElementById('auth-title'),
        desc: document.getElementById('auth-desc'),
        btnSubmit: document.getElementById('auth-submit-btn'),
        inputNama: document.getElementById('reg-nama'),
        passCont: document.getElementById('pass-container'),
        toggleReg: document.getElementById('toggle-reg-text'),
        btnForgot: document.getElementById('btn-forgot'),
        btnBack: document.getElementById('btn-back-login'),
        icon: document.getElementById('auth-icon')
    };

    elements.inputNama.classList.add('hidden');
    elements.btnBack.classList.add('hidden');
    elements.passCont.classList.remove('hidden');
    elements.toggleReg.classList.remove('hidden');
    elements.btnForgot.classList.remove('hidden');

    if (mode === 'register') {
        elements.title.innerText = "Daftar Akun";
        elements.desc.innerText = "Mari bergabung dengan FinanceFlow";
        elements.btnSubmit.innerText = "Buat Akun Sekarang";
        elements.inputNama.classList.remove('hidden');
        elements.btnForgot.classList.add('hidden');
        elements.toggleReg.classList.add('hidden');
        elements.btnBack.classList.remove('hidden');
        elements.icon.setAttribute('data-lucide', 'user-plus');
    } else if (mode === 'forgot') {
        elements.title.innerText = "Reset Password";
        elements.desc.innerText = "Lengkapi data untuk akses kembali";
        elements.btnSubmit.innerText = "Simpan Password Baru";
        elements.btnForgot.classList.add('hidden');
        elements.toggleReg.classList.add('hidden');
        elements.btnBack.classList.remove('hidden');
        elements.icon.setAttribute('data-lucide', 'shield-check');
        document.getElementById('auth-password').placeholder = "Password Baru";
    } else {
        elements.title.innerText = "FinanceFlow";
        elements.desc.innerText = "Masuk untuk melanjutkan";
        elements.btnSubmit.innerText = "Masuk Sekarang";
        elements.icon.setAttribute('data-lucide', 'zap');
        document.getElementById('auth-password').placeholder = "Password";
    }
    updateAuthButtonStyles();
    initIcons();
}

async function handleAuthSubmit() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const nama = document.getElementById('reg-nama').value;

    if (currentAuthMode === 'login') {
        prosesLogin(email, password);
    } else if (currentAuthMode === 'register') {
        if (!nama || !email || !password) return Swal.fire({icon: 'error', title: 'Kosong!', text: 'Harap isi semua kolom!', customClass: {popup: 'swal-dark-popup'}});
        
        const res = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nama, email, password })
        });

        if (res.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Berhasil!',
                text: 'Akun Anda telah dibuat. Silakan login.',
                confirmButtonColor: '#3b82f6',
                customClass: {popup: 'swal-dark-popup'}
            }).then(() => switchAuthMode('login'));
        } else {
            const err = await res.json();
            Swal.fire({ icon: 'warning', title: 'Gagal', text: err.error || "Pendaftaran gagal", customClass: {popup: 'swal-dark-popup'} });
        }
    } else if (currentAuthMode === 'forgot') {
        if (!email || !password) return Swal.fire({icon: 'warning', text: 'Email dan Password baru wajib diisi!', customClass: {popup: 'swal-dark-popup'}});
        const res = await fetch(`${API_BASE}/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, new_password: password })
        });
        if (res.ok) {
            Swal.fire({ icon: 'success', text: 'Password diperbarui!', customClass: {popup: 'swal-dark-popup'} }).then(() => switchAuthMode('login'));
        } else {
            Swal.fire({ icon: 'error', text: 'Email tidak ditemukan', customClass: {popup: 'swal-dark-popup'} });
        }
    }
}

async function prosesLogin(email, password) {
    try {
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
            localStorage.setItem("active_user_id", data.user_id);
            localStorage.setItem("user_name", data.nama);
            location.reload();
        } else { 
            Swal.fire({ icon: 'error', title: 'Gagal', text: data.error, customClass: {popup: 'swal-dark-popup'} }); 
        }
    } catch (e) { 
        Swal.fire({ icon: 'error', text: 'Koneksi gagal', customClass: {popup: 'swal-dark-popup'} }); 
    }
}

function logout() { localStorage.clear(); location.reload(); }
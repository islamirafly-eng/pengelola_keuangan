// --- DASHBOARD & TRANSACTION LOGIC ---

function setFilter(filter) {
    currentFilter = filter;
    const titles = { 
        'all': 'Ringkasan Semua', 
        'daily': 'Laporan Harian', 
        'monthly': 'Laporan Bulanan', 
        'yearly': 'Laporan Tahunan' 
    };
    
    const titleElement = document.getElementById('view-title');
    if (titleElement) titleElement.innerText = titles[filter];
    
    document.querySelectorAll('.nav-link').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`btn-${filter}`);
    if (activeBtn) activeBtn.classList.add('active');
    
    muatSemuaData();
}

async function muatSemuaData() {
    const userId = localStorage.getItem("active_user_id");
    if (!userId) return;

    try {
        const [resDash, resTrans] = await Promise.all([
            fetch(`${API_BASE}/dashboard?user_id=${userId}&filter=${currentFilter}`),
            fetch(`${API_BASE}/transactions?user_id=${userId}&filter=${currentFilter}`)
        ]);

        if (!resDash.ok || !resTrans.ok) throw new Error("Gagal mengambil data dari server");

        const dash = await resDash.json();
        const trans = await resTrans.json();

        // Update Stats Card
        document.getElementById('total-masuk').innerText = "Rp " + (dash.total_pemasukan || 0).toLocaleString('id-ID');
        document.getElementById('total-keluar').innerText = "Rp " + (dash.total_pengeluaran || 0).toLocaleString('id-ID');
        document.getElementById('sisa-saldo').innerText = "Rp " + (dash.sisa_saldo || 0).toLocaleString('id-ID');

        const tbody = document.getElementById('tabel-body');
        const empty = document.getElementById('empty-state');
        
        if (!tbody) return;
        tbody.innerHTML = '';

        if (!trans.data || trans.data.length === 0) {
            if (empty) empty.classList.remove('hidden');
        } else {
            if (empty) empty.classList.add('hidden');
            trans.data.forEach(item => {
                const isPlus = item.jenis === 'pemasukan';
                const tgl = new Date(item.tanggal);
                tbody.innerHTML += `
                    <tr class="bg-white hover:bg-slate-50 transition-all border border-slate-50 rounded-2xl overflow-hidden shadow-sm">
                        <td class="px-5 py-4 rounded-l-3xl border-l border-y border-slate-50">
                            <p class="text-xs font-black text-slate-800">${tgl.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</p>
                            <p class="text-[9px] text-slate-400 uppercase font-bold">${tgl.getFullYear()}</p>
                        </td>
                        <td class="px-5 py-4 border-y border-slate-50">
                            <p class="text-sm font-extrabold text-slate-700">${item.kategori}</p>
                            <p class="text-[10px] text-slate-400 italic truncate max-w-[120px]">${item.catatan || '-'}</p>
                        </td>
                        <td class="px-5 py-4 border-y border-slate-50 text-right">
                            <p class="text-sm font-black ${isPlus ? 'text-emerald-500' : 'text-rose-500'}">
                                ${isPlus ? '+' : '-'} Rp ${item.nominal.toLocaleString('id-ID')}
                            </p>
                        </td>
                        <td class="px-5 py-4 rounded-r-3xl border-r border-y border-slate-50 text-right">
                            <button onclick="openDeleteModal(${item.id})" class="text-slate-200 hover:text-red-500 transition-colors transform hover:scale-110">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
        }
        // Re-inisialisasi ikon setelah tabel diisi
        if (typeof initIcons === "function") initIcons();

    } catch (error) { 
        console.error("Sync error:", error);
    }
}

async function simpanTransaksi() {
    const userId = localStorage.getItem("active_user_id");
    const nominalInput = document.getElementById('nominal');
    const kategoriInput = document.getElementById('kategori');
    const catatanInput = document.getElementById('catatan');
    const jenisInput = document.getElementById('jenis');

    if (!nominalInput.value || !kategoriInput.value) {
        return Swal.fire({
            text: "Kategori dan Nominal wajib diisi!", 
            icon: 'warning', 
            customClass: {popup: 'swal-dark-popup'}
        });
    }

    // Validasi apakah nominal benar-benar angka (mencegah kasus "35000C")
    const nominalValue = parseFloat(nominalInput.value);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        return Swal.fire({
            text: "Nominal harus berupa angka yang valid!", 
            icon: 'error', 
            customClass: {popup: 'swal-dark-popup'}
        });
    }

    const payload = {
        user_id: parseInt(userId),
        jenis: jenisInput.value,
        nominal: nominalValue,
        kategori: kategoriInput.value,
        catatan: catatanInput.value,
        tanggal: new Date().toISOString() // Menggunakan standar ISO agar backend lebih mudah memproses
    };

    try {
        const res = await fetch(`${API_BASE}/transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            // Reset Form
            nominalInput.value = '';
            kategoriInput.value = '';
            catatanInput.value = '';
            
            // Refresh Data
            await muatSemuaData();
            
            Swal.fire({
                icon: 'success', 
                title: 'Berhasil', 
                text: 'Transaksi telah disimpan!',
                timer: 1500,
                showConfirmButton: false,
                customClass: {popup: 'swal-dark-popup'}
            });
        } else {
            const err = await res.json();
            throw new Error(err.error || "Gagal menyimpan data");
        }
    } catch (error) {
        Swal.fire({
            icon: 'error', 
            title: 'Oops...', 
            text: error.message,
            customClass: {popup: 'swal-dark-popup'}
        });
    }
}

// --- MODAL DELETE LOGIC ---

function openDeleteModal(id) {
    transactionIdToDelete = id;
    const modal = document.getElementById('delete-modal');
    const content = document.getElementById('delete-modal-content');
    if (modal && content) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            content.classList.remove('scale-95', 'opacity-0');
            content.classList.add('scale-100', 'opacity-100');
        }, 10);
    }
}

function closeDeleteModal() {
    const modal = document.getElementById('delete-modal');
    const content = document.getElementById('delete-modal-content');
    if (modal && content) {
        content.classList.remove('scale-100', 'opacity-100');
        content.classList.add('scale-95', 'opacity-0');
        setTimeout(() => { 
            modal.classList.add('hidden'); 
            transactionIdToDelete = null; 
        }, 200);
    }
}

const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
        if (transactionIdToDelete) {
            try {
                const res = await fetch(`${API_BASE}/transactions/${transactionIdToDelete}`, { 
                    method: 'DELETE' 
                });
                
                if (res.ok) {
                    closeDeleteModal();
                    muatSemuaData();
                } else {
                    throw new Error("Gagal menghapus transaksi");
                }
            } catch (error) {
                Swal.fire({icon: 'error', text: error.message, customClass: {popup: 'swal-dark-popup'}});
            }
        }
    });
}
document.addEventListener('DOMContentLoaded', () => {
    // Pencegahan akses sebelum login (Guard Logic)
    (function checkAuth() {
        if (localStorage.getItem('isLoggedIn') !== 'true') {
            window.location.href = 'index.html';
        }
    })();

    const form = document.getElementById('transaction-form');
    const transactionList = document.getElementById('transaction-list');
    const subKategoriSelect = document.getElementById('transaksi-subkategori');
    const username = localStorage.getItem('currentUsername'); // Ambil username hanya sekali

    // Simpan data subkategori (Simulasi DB: Tabel_Kategori)
    const subCategories = {
        needs: ["Makanan Pokok", "Sewa/Cicilan", "Transportasi", "Tagihan"],
        wants: ["Hiburan", "Makan di Luar", "Belanja Non-Esensial", "Hobi"]
    };

    // Fungsi untuk mengisi Dropdown Sub-Kategori
    document.getElementById('transaksi-alokasi').addEventListener('change', (e) => {
        const selectedType = e.target.value;
        subKategoriSelect.innerHTML = '<option value="" disabled selected>Pilih Sub-Kategori</option>';
        if (subCategories[selectedType]) {
            subCategories[selectedType].forEach(cat => {
                subKategoriSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
            });
        }
    });

    //FUNGSI CRUD LOGIC SPESIFIK USER 
    // Mengambil semua transaksi pengguna saat ini (KEY SPESIFIK)
    const getCurrentTransactions = () => {
        const allTransactionsData = localStorage.getItem(`allTransactions_${username}`); // KEY SPESIFIK
        // Asumsi di sini kita menyimpan array langsung
        return allTransactionsData ? JSON.parse(allTransactionsData) : [];
    };

    // Menyimpan transaksi kembali ke localStorage (KEY SPESIFIK)
    const saveTransactions = (transactions) => {
        // Menyimpan array transaksi langsung
        localStorage.setItem(`allTransactions_${username}`, JSON.stringify(transactions)); 
    };

    //KUNCI INTEGRASI: UPDATE BUDGET DASHBOARD 
    const updateDashboardData = (transactions) => {
        // MEMBACA BUDGET DENGAN KEY SPESIFIK USER
        const budgetData = JSON.parse(localStorage.getItem(`budget_${username}`)); 
        
        if (!budgetData) return; 

        let totalSpent = { needs: 0, wants: 0 };

        // LOGIKA PERHITUNGAN TRANSAKSI
        transactions.forEach(t => {
            const nominal = parseFloat(t.nominal); 
            if (t.allocation === 'needs') {
                totalSpent.needs += nominal;
            } else if (t.allocation === 'wants') {
                totalSpent.wants += nominal;
            }
        });

        // Hitung Sisa Budget Baru
        budgetData.sisa.needs = budgetData.nominal.needs - totalSpent.needs;
        budgetData.sisa.wants = budgetData.nominal.wants - totalSpent.wants;

        // Simpan data budget yang sudah di-update kembali menggunakan KEY SPESIFIK
        localStorage.setItem(`budget_${username}`, JSON.stringify(budgetData));
    };


    // [C] CREATE / [U] UPDATE Transaksi
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const nominal = parseFloat(document.getElementById('transaksi-nominal').value);
        const description = document.getElementById('transaksi-deskripsi').value;
        const date = document.getElementById('transaksi-tanggal').value;
        const allocation = document.getElementById('transaksi-alokasi').value;
        const subcategory = document.getElementById('transaksi-subkategori').value;
        const editId = document.getElementById('transaksi-id-edit').value;

        let transactions = getCurrentTransactions();
        
        // ... (Logika C/U) ...
        if (editId) {
             const index = transactions.findIndex(t => t.id === editId);
             if (index !== -1) {
                 transactions[index] = { id: editId, nominal, description, date, allocation, subcategory };
             }
         } else {
             const newId = Date.now().toString(); 
             transactions.push({ id: newId, nominal, description, date, allocation, subcategory });
         }


        saveTransactions(transactions);
        updateDashboardData(transactions); 
        renderTransactions();
        form.reset(); 
        document.getElementById('form-title').textContent = 'Tambah Transaksi Baru';
        document.getElementById('submit-btn').textContent = 'Catat Transaksi';
        document.getElementById('transaksi-id-edit').value = '';
    });

    // [R] READ Transaksi dan Hitung Total
    const renderTransactions = () => {
        const transactions = getCurrentTransactions();
        // ... (Logika render tabel) ...
        transactionList.innerHTML = '';
        let totalSpent = 0;

        transactions.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(t => {
            totalSpent += t.nominal;
            const row = transactionList.insertRow();
            row.innerHTML = `
                <td>${t.date}</td>
                <td>${t.description} (${t.subcategory})</td>
                <td>Rp ${t.nominal.toLocaleString('id-ID')}</td>
                <td><span class="badge ${t.allocation}">${t.allocation.toUpperCase()}</span></td>
                <td>
                    <button onclick="editHandler('${t.id}')" class="aksi-btn edit-btn"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteHandler('${t.id}')" class="aksi-btn delete-btn"><i class="fas fa-trash"></i></button>
                </td>
            `;
        });

        document.getElementById('total-spent-display').textContent = `Rp ${totalSpent.toLocaleString('id-ID')}`;
    };

    // [D] DELETE Handler
    window.deleteHandler = (id) => {
        if (!confirm('Yakin ingin menghapus transaksi ini?')) return;
        let transactions = getCurrentTransactions();
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions(transactions);
        updateDashboardData(transactions); 
        renderTransactions();
    };

    // [U] EDIT Handler (Update setelah edit)
    window.editHandler = (id) => {
        const transactions = getCurrentTransactions();
        const t = transactions.find(t => t.id === id);
        if (!t) return;
        
        document.getElementById('transaksi-nominal').value = t.nominal;
        document.getElementById('transaksi-deskripsi').value = t.description;
        document.getElementById('transaksi-tanggal').value = t.date;
        document.getElementById('transaksi-alokasi').value = t.allocation;
        document.getElementById('transaksi-alokasi').dispatchEvent(new Event('change')); 
        document.getElementById('transaksi-subkategori').value = t.subcategory;
        document.getElementById('transaksi-id-edit').value = t.id;

        document.getElementById('form-title').textContent = 'Edit Transaksi';
        document.getElementById('submit-btn').textContent = 'Simpan Perubahan';
        
        document.getElementById('transaction-input-area').scrollIntoView({ behavior: 'smooth' });
    };

    // Jalankan render saat halaman dimuat
    renderTransactions();
});

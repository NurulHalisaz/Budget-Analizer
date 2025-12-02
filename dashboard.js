(function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
        alert('Anda harus login terlebih dahulu.');
        window.location.href = 'index.html'; 
    }
})();

const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function formatDateKey(dateKey) {
    if (!dateKey || dateKey.length !== 6) return 'Bulan Tidak Valid';
    const year = dateKey.substring(0, 4);
    const monthIndex = parseInt(dateKey.substring(4, 6)) - 1;
    return `${monthNames[monthIndex]} ${year}`;
}

function getDateKeys() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-indexed

    const currentKey = currentYear.toString() + (currentMonth + 1).toString().padStart(2, '0');

    // Hitung bulan lalu
    let prevYear = currentYear;
    let prevMonth = currentMonth - 1;
    if (prevMonth < 0) {
        prevMonth = 11; 
        prevYear -= 1;
    }
    const prevKey = prevYear.toString() + (prevMonth + 1).toString().padStart(2, '0');

    return {
        current: { key: currentKey, name: formatDateKey(currentKey) },
        previous: { key: prevKey, name: formatDateKey(prevKey) }
    };
}

// FUNGSI Mengambil semua transaksi pengguna saat ini
function getCurrentTransactions() {
    const username = localStorage.getItem('currentUsername');
    const transactionsData = localStorage.getItem(`allTransactions_${username}`); 
    if (!transactionsData) return [];
    
    try {
        const parsedData = JSON.parse(transactionsData);
        return Array.isArray(parsedData) ? parsedData : parsedData.transactions || []; 
    } catch (e) {
        console.error("Error parsing transactions data:", e);
        return [];
    }
}


// FUNGSI Perhitungan dan Penyimpanan Budget Awal (C/U)
function calculateAndSaveBudget(income, needsP, wantsP, savingsP, dateKey) {
    const username = localStorage.getItem('currentUsername');
    
    const needs = income * (needsP / 100);
    const wants = income * (wantsP / 100);
    const savings = income * (savingsP / 100);

    const budgetData = {
        income: income,
        perc: { needs: needsP, wants: wantsP, savings: savingsP },
        nominal: { needs: needs, wants: wants, savings: savings },
        sisa: { needs: needs, wants: wants, savings: savings },
        monthKey: dateKey // Penanda bulan
    };
    
    // Menyimpan data ke localStorage menggunakan KEY BULANAN SPESIFIK
    localStorage.setItem(`budget_${username}_${dateKey}`, JSON.stringify(budgetData)); 
    return budgetData;
}

// FUNGSI Rendering Visualisasi (Tidak Berubah)
function renderSummaryCards(data) {
    const targetSummary = document.getElementById('target-summary');
    
    const formatRupiah = (number) => {
        const formatted = Math.abs(number).toLocaleString('id-ID');
        return (number < 0 ? `- Rp ${formatted}` : `Rp ${formatted}`);
    };

    targetSummary.innerHTML = `
        <div class="summary-card card-needs" style="background-color: ${data.sisa.needs < 0 ? '#e74c3c' : ''};">
            <h3>Kebutuhan (${data.perc.needs}%)</h3>
            <p>Target Awal: ${formatRupiah(data.nominal.needs)}</p>
            <p>Sisa Dana: ${formatRupiah(data.sisa.needs)}</p>
        </div>
        <div class="summary-card card-wants" style="background-color: ${data.sisa.wants < 0 ? '#e74c3c' : ''};">
            <h3>Keinginan (${data.perc.wants}%)</h3>
            <p>Target Awal: ${formatRupiah(data.nominal.wants)}</p>
            <p>Sisa Dana: ${formatRupiah(data.sisa.wants)}</p>
        </div>
        <div class="summary-card card-savings">
            <h3>Tabungan (${data.perc.savings}%)</h3>
            <p>Total Alokasi: ${formatRupiah(data.nominal.savings)}</p>
            <p>Progress: Belum Dicatat</p>
        </div>
    `;
}

// FUNGSI MENGHITUNG ULANG SISA BUDGET DARI TRANSAKSI (KUNCI INTEGRASI)
function updateBudgetFromTransactions(budget) {
    if (!budget || !budget.monthKey) return null;
    
    const budgetMonthId = budget.monthKey; 
    
    // 1. Ambil dan filter transaksi yang sesuai dengan periode budget
    const allTransactions = getCurrentTransactions();
    const transactions = allTransactions.filter(t => {
        const txDate = new Date(t.date + 'T00:00:00'); // Penting: pastikan format tanggal
        const txKey = txDate.getFullYear().toString() + (txDate.getMonth() + 1).toString().padStart(2, '0');
        return txKey === budgetMonthId; // Filter berdasarkan Key Bulan
    });

    let totalSpent = { needs: 0, wants: 0 };
    transactions.forEach(t => {
        const nominal = parseFloat(t.nominal);
        if (t.allocation === 'needs') {
            totalSpent.needs += nominal;
        } else if (t.allocation === 'wants') {
            totalSpent.wants += nominal;
        }
    });

    // 2. Hitung Sisa Budget Aktual
    budget.sisa.needs = budget.nominal.needs - totalSpent.needs;
    budget.sisa.wants = budget.nominal.wants - totalSpent.wants;
    
    // 3. Simpan Sisa yang sudah dihitung ke localStorage
    const username = localStorage.getItem('currentUsername'); 
    localStorage.setItem(`budget_${username}_${budget.monthKey}`, JSON.stringify(budget)); 

    return budget;
}

// FUNGSI FUNGSI PEMUATAN DATA UTAMA
function loadDashboardData(monthKey) {
    const username = localStorage.getItem('currentUsername'); 
    const targetSummary = document.getElementById('target-summary');
    const form = document.getElementById('budget-setup-form');
    
    // 1. Update Judul Setup Budget
    document.getElementById('setup-title').textContent = `Setup Budget Bulan ${formatDateKey(monthKey)}`;

    // 2. Baca data budget bulanan
    let savedData = localStorage.getItem(`budget_${username}_${monthKey}`);
    
    if (savedData) {
        let data = JSON.parse(savedData);
        
        // KUNCI INTEGRASI: Hitung Ulang Sisa Dana dari Transaksi bulan ini
        data = updateBudgetFromTransactions(data); 

        // Isi form dengan data yang sudah ada
        document.getElementById('income').value = data.income;
        document.getElementById('needs').value = data.perc.needs;
        document.getElementById('wants').value = data.perc.wants;
        document.getElementById('savings').value = data.perc.savings;

        renderSummaryCards(data);
    } else {
        // Tampilkan pesan jika belum ada data dan reset form
        targetSummary.innerHTML = `<p style="grid-column: 1 / span 3; text-align: center;">Silakan atur budget Anda untuk ${formatDateKey(monthKey)} di bagian Setup Budget.</p>`;
        form.reset(); // Reset form jika tidak ada data
        
        // Set nilai default 50/30/20 jika form direset
        document.getElementById('needs').value = 50;
        document.getElementById('wants').value = 30;
        document.getElementById('savings').value = 20;
    }
}


// FUNGSI Logika Utama Dashboard (Mengatur Event Listeners)
function setupDashboardLogic() {
    const form = document.getElementById('budget-setup-form');
    const errorMsg = document.getElementById('percentage-error');
    const monthSelect = document.getElementById('active-month-select');
    const dateKeys = getDateKeys();
    
    // --- 1. INISIALISASI KONTROL BULAN ---
    monthSelect.innerHTML = `
        <option value="${dateKeys.current.key}">${dateKeys.current.name} (Bulan Ini)</option>
        <option value="${dateKeys.previous.key}">${dateKeys.previous.name} (Bulan Lalu)</option>
    `;
    
    // --- 2. EVENT LISTENER PERUBAHAN BULAN (KUNCI PERBAIKAN) ---
    monthSelect.addEventListener('change', function() {
        loadDashboardData(this.value);
    });

    // --- 3. PEMUATAN DATA AWAL (LOAD BULAN INI) ---
    loadDashboardData(dateKeys.current.key);
    
    // --- 4. EVENT LISTENER UNTUK FORM SUBMIT ---
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const monthKey = monthSelect.value; // Ambil bulan yang sedang aktif
        const income = parseFloat(document.getElementById('income').value);
        const needsPerc = parseFloat(document.getElementById('needs').value);
        const wantsPerc = parseFloat(document.getElementById('wants').value);
        const savingsPerc = parseFloat(document.getElementById('savings').value);

        if (needsPerc + wantsPerc + savingsPerc !== 100) {
            errorMsg.style.display = 'block';
            return;
        }

        errorMsg.style.display = 'none';
        
        // 1. Simpan budget baru
        let newBudget = calculateAndSaveBudget(income, needsPerc, wantsPerc, savingsPerc, monthKey);
        
        // 2. Hitung ulang berdasarkan transaksi lama bulan itu
        newBudget = updateBudgetFromTransactions(newBudget); 
        
        renderSummaryCards(newBudget);
        alert(`Budget untuk ${formatDateKey(monthKey)} berhasil diatur dan disimpan!`);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('.dashboard-wrapper')) {
        setupDashboardLogic();
    }
});
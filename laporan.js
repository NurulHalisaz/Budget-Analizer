document.addEventListener('DOMContentLoaded', () => {
    // Pencegahan akses sebelum login (Guard Logic - Sama dengan file lain)
    (function checkAuth() {
        if (localStorage.getItem('isLoggedIn') !== 'true') {
            window.location.href = 'index.html';
        }
    })();

    const reportForm = document.getElementById('report-filter-form');
    const username = localStorage.getItem('currentUsername');
    const reportPeriodDisplay = document.getElementById('report-period-display');
    
    // --- 1. FUNGSI UTAMA PENGAMBIL DATA (KUNCI PERBAIKAN DI SINI) ---
    
    const getBudgetTarget = () => {
        // Membaca target budget menggunakan KEY SPESIFIK USER
        const budget = localStorage.getItem(`budget_${username}`); 
        return budget ? JSON.parse(budget) : null; 
    };

    const getCurrentTransactions = () => {
        // Membaca transaksi dari KEY SPESIFIK USER
        const allTransactionsData = localStorage.getItem(`allTransactions_${username}`); 
        
        if (!allTransactionsData) {
            return [];
        }
        try {
            const data = JSON.parse(allTransactionsData);
            // KODE INI MENANGANI KEDUA KEMUNGKINAN: array langsung ATAU {transactions: array}
            return Array.isArray(data) ? data : data.transactions || []; 
        } catch (e) {
            console.error("Error parsing transactions data:", e);
            return [];
        }
    };

    // --- 2. LOGIKA FILTERING TANGGAL (Tidak Berubah) ---
    const getTargetPeriod = (period) => {
        const now = new Date();
        let targetYear = now.getFullYear();
        let targetMonth = now.getMonth();

        if (period === 'last') {
            targetMonth -= 1;
            if (targetMonth < 0) {
                targetMonth = 11;
                targetYear -= 1;
            }
        }
        return { year: targetYear, month: targetMonth };
    };

    const filterTransactionsByPeriod = (transactions, year, month) => {
        return transactions.filter(t => {
            const transactionDate = new Date(t.date + 'T00:00:00'); 
            const transactionMonth = transactionDate.getMonth();
            const transactionYear = transactionDate.getFullYear();
            return transactionYear === year && transactionMonth === month;
        });
    };

    // --- 3. LOGIKA ANALISIS DEVIASI (Tidak Berubah) ---

    const analyzeReport = (filteredTransactions, budget) => {
        if (!budget || budget.income === 0) return null;

        const totalIncome = budget.income;
        let actualSpent = { needs: 0, wants: 0 };
        let subCategoryTotals = {};

        // 1. Hitung total aktual yang dihabiskan
        filteredTransactions.forEach(t => {
            const nominal = parseFloat(t.nominal);
            // Pastikan t.allocation nilainya 'needs' atau 'wants'
            if (t.allocation === 'needs') { 
                actualSpent.needs += nominal;
            } else if (t.allocation === 'wants') {
                 actualSpent.wants += nominal;
            }
            subCategoryTotals[t.subcategory] = (subCategoryTotals[t.subcategory] || 0) + nominal;
        });

        // 2. Hitung Persentase Aktual dan Deviasi Nominal
        const deviationData = {
            needs: {
                target: budget.perc.needs,
                // Mengatasi NaN jika totalIncome 0, meskipun sudah dicek di awal
                actual: totalIncome ? (actualSpent.needs / totalIncome) * 100 : 0
            },
            wants: {
                target: budget.perc.wants,
                actual: totalIncome ? (actualSpent.wants / totalIncome) * 100 : 0
            }
        };

        const nominalDeviation = {
            needs: budget.nominal.needs - actualSpent.needs,
            wants: budget.nominal.wants - actualSpent.wants,
        };
        
        const totalActualSpent = actualSpent.needs + actualSpent.wants;

        return { deviationData, nominalDeviation, subCategoryTotals, totalActualSpent };
    };


    // --- 4. LOGIKA RENDERING HASIL (FINAL) ---
    
    const renderReport = (analysis, periodName) => {
        const summaryDiv = document.getElementById('deviation-summary');
        const categoryList = document.getElementById('category-list');
        const chartArea = document.getElementById('deviation-chart-area');
        const analysisTitle = document.getElementById('analysis-title'); 

        // Update Judul
        reportPeriodDisplay.textContent = periodName;
        analysisTitle.textContent = `Analisis Deviasi (${periodName})`;

        if (!analysis) {
            chartArea.innerHTML = "<p>Tidak ada data budget atau transaksi untuk periode ini.</p>";
            summaryDiv.innerHTML = '<div></div>';
            categoryList.innerHTML = '<li>Tidak ada pengeluaran yang tercatat.</li>';
            return;
        }
        
        const { deviationData, nominalDeviation, subCategoryTotals, totalActualSpent } = analysis;
        
        const formatRupiah = (num) => `Rp ${Math.abs(num).toLocaleString('id-ID')}`;
        const isOverspent = (value) => value < 0;

        // A. Render Visualisasi Deviasi (Progress Bars)
        chartArea.innerHTML = `
            <h3>Kebutuhan: Target ${deviationData.needs.target}% | Aktual ${deviationData.needs.actual.toFixed(1)}%</h3>
            <div class="progress-bar-container">
                <div class="progress-bar" 
                     style="width: ${Math.min(100, deviationData.needs.actual)}%; 
                     background-color: ${deviationData.needs.actual > deviationData.needs.target ? '#e74c3c' : '#2ecc71'};">
                     ${deviationData.needs.actual.toFixed(1)}%
                </div>
            </div>

            <h3>Keinginan: Target ${deviationData.wants.target}% | Aktual ${deviationData.wants.actual.toFixed(1)}%</h3>
            <div class="progress-bar-container">
                <div class="progress-bar" 
                     style="width: ${Math.min(100, deviationData.wants.actual)}%; 
                     background-color: ${deviationData.wants.actual > deviationData.wants.target ? '#e74c3c' : '#2ecc71'};">
                     ${deviationData.wants.actual.toFixed(1)}%
                </div>
            </div>
        `;

        // B. Render Deviasi Nominal dan Total Pengeluaran
        summaryDiv.innerHTML = `
            <div>
                <p><strong>Deviasi Kebutuhan:</strong> <span class="nominal-value ${isOverspent(nominalDeviation.needs) ? 'overspent' : ''}">${isOverspent(nominalDeviation.needs) ? 'Defisit' : 'Sisa'} ${formatRupiah(nominalDeviation.needs)}</span></p>
                <p><strong>Deviasi Keinginan:</strong> <span class="nominal-value ${isOverspent(nominalDeviation.wants) ? 'overspent' : ''}">${isOverspent(nominalDeviation.wants) ? 'Defisit' : 'Sisa'} ${formatRupiah(nominalDeviation.wants)}</span></p>
            </div>
            <p style="text-align:right;"><strong>Total Pengeluaran ${periodName}:</strong> <span class="nominal-value" style="color:black; font-size: 1.2em;">${formatRupiah(totalActualSpent)}</span></p>
        `;

        // C. Render Detail Sub-Kategori (Top 5)
        const sortedCategories = Object.entries(subCategoryTotals).sort(([, a], [, b]) => b - a);

        categoryList.innerHTML = '';
        if (sortedCategories.length > 0) {
            sortedCategories.slice(0, 5).forEach(([cat, total]) => {
                categoryList.innerHTML += `<li><span class="category-name">${cat}:</span> <span class="category-nominal">${formatRupiah(total)}</span></li>`;
            });
        } else {
            categoryList.innerHTML = '<li>Tidak ada pengeluaran yang tercatat di bulan ini.</li>';
        }
    };

    // --- 5. EVENT LISTENER FORM FILTER ---
    reportForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const selectedPeriod = document.getElementById('periode-select').value;
        const period = getTargetPeriod(selectedPeriod);
        
        const budget = getBudgetTarget();
        if (!budget) {
            alert("Harap set budget Anda di Dashboard terlebih dahulu.");
            return;
        }

        const transactions = getCurrentTransactions();
        
        const filteredTransactions = filterTransactionsByPeriod(transactions, period.year, period.month);

        // Tentukan nama bulan untuk tampilan
        const monthName = new Date(period.year, period.month, 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' });
        
        const analysisResults = analyzeReport(filteredTransactions, budget);
        renderReport(analysisResults, monthName);
    });

    // Jalankan render awal untuk Bulan Ini saat halaman dimuat
    reportForm.dispatchEvent(new Event('submit')); 
});
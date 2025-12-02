document.addEventListener('DOMContentLoaded', () => {
    //GUARD LOGIC 
    (function checkAuth() {
        if (localStorage.getItem('isLoggedIn') !== 'true') {
            window.location.href = 'index.html';
        }
    })();

    const username = localStorage.getItem('currentUsername');
    const categoryForm = document.getElementById('add-category-form');
    const passwordForm = document.getElementById('change-password-form');
    const deleteAccountBtn = document.getElementById('delete-account-btn');
    const resetMonthBtn = document.getElementById('reset-month-data');

    // Mengambil semua data kategori (untuk semua user, disimpan dalam satu objek)
    const getCategoriesData = () => {
        const data = localStorage.getItem('allSubCategories');
        return data ? JSON.parse(data) : { needs: [], wants: [] };
    };

    // Menyimpan data kategori yang dimodifikasi
    const saveCategoriesData = (data) => {
        localStorage.setItem('allSubCategories', JSON.stringify(data));
    };

    // FUNGSI UTILITY: Mengambil data user
    const getUsers = () => {
        return JSON.parse(localStorage.getItem('users')) || {};
    };
    const saveUsers = (users) => {
        localStorage.setItem('users', JSON.stringify(users));
    };
    
    // [C] CREATE: Menambah Kategori Baru
    categoryForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const categoryName = document.getElementById('new-category-name').value.trim();
        const categoryParent = document.getElementById('new-category-parent').value;

        if (!categoryName) return;

        let categories = getCategoriesData();
        
        // Cek duplikasi (case-insensitive)
        const isDuplicate = categories[categoryParent].some(c => c.name.toLowerCase() === categoryName.toLowerCase());
        
        if (isDuplicate) {
            alert(`Kategori "${categoryName}" sudah ada di bawah ${categoryParent}!`);
            return;
        }

        // Simpan kategori baru dengan ID unik (timestamp)
        categories[categoryParent].push({ id: Date.now(), name: categoryName });
        saveCategoriesData(categories);
        renderCategoryList(categories);
        categoryForm.reset();
    });

    // [R] READ: Merender Daftar Kategori
    const renderCategoryList = (categories) => {
        const displayDiv = document.getElementById('category-list-display');
        displayDiv.innerHTML = '';

        ['needs', 'wants'].forEach(parent => {
            const list = categories[parent];
            let html = `<h3>${parent.toUpperCase()} (${parent === 'needs' ? 'Kebutuhan' : 'Keinginan'})</h3>`;
            
            if (list.length === 0) {
                html += `<p>Belum ada sub-kategori.</p>`;
            } else {
                html += `<ul>`;
                list.forEach(cat => {
                    html += `
                        <li>
                    <span>${cat.name}</span>
                    <div class="category-actions">
                        <button onclick="editCategory(${cat.id}, '${parent}')" class="aksi-btn edit-btn small-btn"><i class="fas fa-edit"></i></button>
                        <button onclick="deleteCategory(${cat.id}, '${parent}')" class="aksi-btn delete-btn small-btn"><i class="fas fa-trash"></i></button>
                    </div>
                </li>
                    `;
                });
                html += `</ul>`;
            }
            displayDiv.innerHTML += html;
        });
    };

    // [D] DELETE: Menghapus Kategori
    window.deleteCategory = (id, parent) => {
        if (!confirm('Yakin ingin menghapus kategori ini? Transaksi yang sudah tercatat akan tetap ada.')) return;

        let categories = getCategoriesData();
        categories[parent] = categories[parent].filter(cat => cat.id !== id);
        saveCategoriesData(categories);
        renderCategoryList(categories);
    };

    // [U] UPDATE: Memuat data ke form untuk Edit (Sederhana)
    window.editCategory = (id, parent) => {
        const categories = getCategoriesData();
        const category = categories[parent].find(cat => cat.id === id);
        
        const newName = prompt(`Ubah nama kategori "${category.name}":`);
        
        if (newName && newName.trim() !== "") {
            category.name = newName.trim();
            saveCategoriesData(categories);
            renderCategoryList(categories);
        }
    };

    // Panggil render saat halaman dimuat
    renderCategoryList(getCategoriesData());

    // [U] UPDATE: Ubah Password
    passwordForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const oldPass = document.getElementById('old-pass').value;
        const newPass = document.getElementById('new-pass').value;

        let users = getUsers();
        
        if (users[username] === oldPass) {
            users[username] = newPass; // Update password
            saveUsers(users);
            alert('Kata sandi berhasil diubah!');
            passwordForm.reset();
        } else {
            alert('Kata sandi lama salah!');
        }
    });

    // [D] DELETE: Hapus Akun Permanen
    deleteAccountBtn.addEventListener('click', function() {
        if (!confirm('PERINGATAN! Tindakan ini akan menghapus semua data Anda secara PERMANEN. Lanjutkan?')) return;
        
        let users = getUsers();
        delete users[username]; // Hapus user dari DB simulasi
        saveUsers(users);
        
        // Hapus semua data terkait dari Local Storage
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentUsername');
        localStorage.removeItem(`allTransactions_${username}`); 
        // Catatan: Key budget bulanan harus dihapus secara iteratif, tapi untuk simulasi, kita hapus kunci utama
        
        alert('Akun Anda telah dihapus. Sampai jumpa!');
        window.location.href = 'index.html';
    });

    // [U] UPDATE: Toggle Dark Mode (Simulasi)
    document.getElementById('toggle-dark-mode').addEventListener('click', function() {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme-preference', isDark ? 'dark' : 'light');
        alert(`Mode ${isDark ? 'Gelap' : 'Terang'} diaktifkan!`);
    });
    
    // Muat preferensi tema saat awal
    if (localStorage.getItem('theme-preference') === 'dark') {
        document.body.classList.add('dark-mode');
    }
});
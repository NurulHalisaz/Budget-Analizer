// Fungsi untuk mengganti formulir dan status tab (Ini benar dan perlu diletakkan di luar DOMContentLoaded)
function showForm(formName) {
    // 1. Kelola Tampilan Formulir
    const forms = document.querySelectorAll('.auth-form');
    forms.forEach(form => {
        form.classList.remove('active-form');
    });
    document.getElementById(formName + '-form').classList.add('active-form');

    // 2. Kelola Status Tombol Tab
    const buttons = document.querySelectorAll('.tab-button');
    buttons.forEach(button => {
        button.classList.remove('active');
    });
    document.getElementById('tab-' + formName).classList.add('active');
}


document.addEventListener('DOMContentLoaded', () => {
    // Pastikan form login aktif saat dimuat
    showForm('login');

    //1. HANDLE REGISTRASI (Simulasi Penyimpanan Akun) 
    document.getElementById('register-form').addEventListener('submit', handleRegister);

    function handleRegister(e) {
        e.preventDefault();
        
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const confirmPass = document.getElementById('reg-confirm-password').value;

        if (password !== confirmPass) {
            alert('Konfirmasi password tidak cocok!');
            return;
        }

        // SIMULASI: Menyimpan akun ke localStorage (pengganti DB)
        const users = JSON.parse(localStorage.getItem('users')) || {};
        if (users[username]) {
            alert('Username sudah terdaftar!');
            return;
        }
        
        // Menyimpan user baru
        users[username] = password; 
        localStorage.setItem('users', JSON.stringify(users));

        alert(`Registrasi ${username} Berhasil! Silakan Login.`);
        showForm('login'); // Pindah ke Login
    }

    //LOGIN (Verifikasi Akun dan Pengalihan)
    document.getElementById('login-form').addEventListener('submit', handleLogin);

    function handleLogin(e) {
        e.preventDefault();

        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        if (!username || !password) {
            alert('Username dan Password harus diisi.');
            return;
        }

        // SIMULASI: Cek Akun di localStorage
        const users = JSON.parse(localStorage.getItem('users')) || {};
        
        if (users[username] && users[username] === password) {
            // LOGIN BERHASIL
            
            // SIMULASI SESSION
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('currentUsername', username);

            alert(`Login Sukses! Selamat datang, ${username}. Mengalihkan ke Dashboard...`);
            
            // PENGALIHAN KE DASHBOARD
            window.location.href = 'dashboard.html'; 

        } else {
            alert('Login Gagal. Username atau Password salah.');
        }
    }
});
async function handleLogin(event) {
  event.preventDefault();
  
  const email = event.target.email ? event.target.email.value : event.target.querySelector('input[type="email"]').value;
  const password = event.target.password ? event.target.password.value : event.target.querySelector('input[type="password"]').value;

  try {
    //login
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (response.ok) {
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));

      if (result.user.role === 'admin') {
        window.location.href = '/pages/admin/dashboard.html';
      } else if (result.user.role === 'siswa') {
        window.location.href = '/pages/siswa/program.html';
      } else if (result.user.role === 'guru') {
        window.location.href = '/pages/guru/jadwal.html';
      }
    } else {
      alert(result.message || 'Login gagal');
    }
  } catch (error) {
    console.error('Login error:', error);
    alert('Terjadi kesalahan saat login');
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = {
    nama: formData.get('nama'),
    email: formData.get('email'),
    password: formData.get('password'),
    jenjang: formData.get('jenjang'),
    no_hp: formData.get('no_hp'),
    alamat: formData.get('alamat')
  };

  try {
    const response = await fetch('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (response.ok) {
      alert('Registrasi berhasil! Silakan login.');
      window.location.href = '/pages/guest/login.html';
    } else {
      alert(result.message || 'Registrasi gagal');
    }
  } catch (error) {
    console.error('Register error:', error);
    alert('Terjadi kesalahan saat registrasi');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.querySelector('form');
  const currentPage = window.location.pathname;

  if (currentPage.includes('login.html') && loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (currentPage.includes('register.html') && loginForm) {
    loginForm.addEventListener('submit', handleRegister);
  }
});
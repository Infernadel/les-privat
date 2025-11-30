// API Helper Functions
const API_URL = 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

function isAuthenticated() {
  return !!getToken();
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/pages/guest/login.html';
}

async function apiCall(endpoint, options = {}) {
  const token = getToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Terjadi kesalahan');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

function checkAuth(requiredRole) {
  const user = getUser();
  
  if (!user) {
    window.location.href = '/pages/guest/login.html';
    return false;
  }

  if (requiredRole && user.role !== requiredRole) {
    alert('Akses ditolak!');
    logout();
    return false;
  }

  return true;
}

function updateHeader() {
  const user = getUser();
  
  // Tunggu sampai DOM ready dan sidebar loaded
  const checkAndUpdate = () => {
    const headerName = document.getElementById('headerUserName');
    
    if (headerName && user) {
      headerName.textContent = user.nama;
    } else if (user) {
      // Retry if element not found yet
      setTimeout(checkAndUpdate, 100);
    }
  };
  
  setTimeout(checkAndUpdate, 100);
}

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
}

function formatDate(dateString) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('id-ID', options);
}
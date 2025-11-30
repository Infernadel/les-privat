async function loadSiswaGuru() {
  checkAuth('guru');

  try {
    const siswaList = await apiCall('/guru/siswa');
    const tbody = document.querySelector('table tbody');

    if (!tbody) return;

    tbody.innerHTML = siswaList.map(s => `
      <tr>
        <td>${s.nama}</td>
        <td>${s.jenjang}</td>
        <td>${s.no_hp}</td>
        <td>${s.alamat}</td>
      </tr>
    `).join('');
    if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

    if (siswaList.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center text-muted">Belum ada siswa</td>
        </tr>
      `;
    }

  } catch (error) {
    console.error('Error loading siswa:', error);
    alert('Gagal memuat data siswa');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('guru/siswa.html')) {
    updateHeader();
    loadSiswaGuru();
  }
});
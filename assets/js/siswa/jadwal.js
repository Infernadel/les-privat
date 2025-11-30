async function loadJadwalSiswa() {
  checkAuth('siswa');

  try {
    const jadwalList = await apiCall('/jadwal-siswa');
    const tbody = document.querySelector('table tbody');

    if (!tbody) return;

    tbody.innerHTML = jadwalList.map(j => `
      <tr>
        <td>${formatDate(j.tanggal)}</td>
        <td>${j.nama_program}</td>
        <td>${j.nama_guru}</td>
        <td>${j.metode}</td>
        <td>${j.lokasi.startsWith('http') ? `<a href="${j.lokasi}" target="_blank">Link Zoom</a>` : j.lokasi}</td>
        <td>${j.jam_mulai}</td>
      </tr>
    `).join('');
    if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

    if (jadwalList.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted">Belum ada jadwal</td>
        </tr>
      `;
    }

  } catch (error) {
    console.error('Error loading jadwal:', error);
    alert('Gagal memuat data jadwal');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('siswa/jadwal.html')) {
    updateHeader();
    loadJadwalSiswa();
  }
});
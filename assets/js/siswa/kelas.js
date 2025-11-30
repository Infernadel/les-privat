async function loadKelasSiswa() {
  checkAuth('siswa');

  try {
    const kelasList = await apiCall('/kelas-saya');
    const tbody = document.querySelector('table tbody');

    if (!tbody) return;

    tbody.innerHTML = kelasList.map(k => `
      <tr>
        <td>${k.nama_program}</td>
        <td>${k.nama_guru}</td>
        <td>${k.hp_guru}</td>
        <td>
          <span class="badge ${k.status === 'aktif' ? 'bg-success' : 'bg-secondary'}">
            ${k.status.charAt(0).toUpperCase() + k.status.slice(1)}
          </span>
        </td>
      </tr>
    `).join('');
    if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

    if (kelasList.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center text-muted">Belum ada kelas yang diambil</td>
        </tr>
      `;
    }

  } catch (error) {
    console.error('Error loading kelas:', error);
    alert('Gagal memuat data kelas');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('siswa/kelas.html')) {
    updateHeader();
    loadKelasSiswa();
  }
});
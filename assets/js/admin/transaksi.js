async function loadTransaksi() {
  checkAuth('admin');

  try {
    const transaksiList = await apiCall('/transaksi');
    const tbody = document.querySelector('table tbody');

    tbody.innerHTML = transaksiList.map((t, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${t.nama_siswa}</td>
        <td>${t.nama_program}</td>
        <td>${formatRupiah(t.harga)}</td>
        <td><span class="badge bg-success">Berhasil</span></td>
        <td>${formatDate(t.tanggal)}</td>
      </tr>
    `).join('');
      if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

  } catch (error) {
    console.error('Error loading transaksi:', error);
    alert('Gagal memuat data transaksi');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/transaksi.html')) {
    updateHeader();
    loadTransaksi();
  }
});
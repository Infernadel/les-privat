// Format tanggal ke format Indonesia (3 Februari 2025)
function formatTanggalIndonesia(tanggal) {
  const date = new Date(tanggal);
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('id-ID', options);
}

async function loadJadwal() {
  checkAuth('admin');

  try {
    const jadwalList = await apiCall('/jadwal');
    const tbody = document.querySelector('table tbody');

    tbody.innerHTML = jadwalList.map((j, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${formatTanggalIndonesia(j.tanggal)}</td>
        <td>${j.jam_mulai}</td>
        <td>${j.mapel}</td>
        <td>${j.nama_guru}</td>
        <td>${j.nama_siswa}</td>
        <td>${j.metode}</td>
        <td>${j.lokasi && j.lokasi.startsWith('http') ? `<a href="${j.lokasi}" target="_blank">Link</a>` : j.lokasi}</td>
        <td>
          <button class="btn btn-sm btn-primary-custom me-2"
            onclick="editJadwalModal(${j.id}, '${j.tanggal}', '${j.jam_mulai}', '${j.metode}', '${(j.lokasi || '').replace(/'/g, "\\'")}')"
            data-bs-toggle="modal" data-bs-target="#modalEditJadwal">
            Edit
          </button>
          <button class="btn btn-sm btn-danger-custom"
            onclick="confirmDeleteJadwal(${j.id})"
            data-bs-toggle="modal" data-bs-target="#modalHapusJadwal">
            Hapus
          </button>
        </td>
      </tr>
    `).join('');
    
    if (window.refreshTableTooltips) {
      window.refreshTableTooltips();
    }

  } catch (error) {
    console.error('Error loading jadwal:', error);
    alert('Gagal memuat data jadwal');
  }
}

function editJadwalModal(id, tanggal, jam, metode, lokasi) {
  document.getElementById('editJadwalId').value = id;
  document.getElementById('editJadwalTanggal').value = tanggal;
  document.getElementById('editJadwalJam').value = jam;
  document.getElementById('editJadwalMetode').value = metode;
  document.getElementById('editJadwalLokasi').value = lokasi;
}

async function handleEditJadwal(event) {
  event.preventDefault();

  const id = document.getElementById('editJadwalId').value;
  const data = {
    tanggal: document.getElementById('editJadwalTanggal').value,
    jam_mulai: document.getElementById('editJadwalJam').value,
    metode: document.getElementById('editJadwalMetode').value,
    lokasi: document.getElementById('editJadwalLokasi').value
  };

  try {
    await apiCall(`/jadwal/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    alert('Jadwal berhasil diupdate');
    bootstrap.Modal.getInstance(document.getElementById('modalEditJadwal')).hide();
    loadJadwal();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDeleteJadwal(id) {
  document.getElementById('hapusJadwalId').value = id;
}

async function handleHapusJadwal() {
  const id = document.getElementById('hapusJadwalId').value;

  try {
    await apiCall(`/jadwal/${id}`, {
      method: 'DELETE'
    });

    alert('Jadwal berhasil dihapus');
    bootstrap.Modal.getInstance(document.getElementById('modalHapusJadwal')).hide();
    loadJadwal();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/jadwal.html')) {
    updateHeader();
    loadJadwal();

    const formEdit = document.getElementById('formEditJadwal');
    if (formEdit) formEdit.addEventListener('submit', handleEditJadwal);
  }
});
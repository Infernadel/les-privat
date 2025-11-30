async function loadKelas() {
  checkAuth('admin');
  updateHeader();

  try {
    const kelasList = await apiCall('/kelas');
    const tbody = document.querySelector('#tableKelas tbody');

    tbody.innerHTML = kelasList.map((k, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${k.nama_program}</td>
        <td>${k.nama_guru}</td>
        <td>${k.nama_siswa}</td>
        <td>
          <span class="badge ${k.status === 'aktif' ? 'bg-success' : 'bg-secondary'}">
            ${k.status.charAt(0).toUpperCase() + k.status.slice(1)}
          </span>
        </td>
        <td>${k.tanggal_daftar}</td>
        <td>
          <button class="btn btn-sm btn-warning me-1"
            onclick="updateStatusModal(${k.id}, '${k.status}')"
            data-bs-toggle="modal" data-bs-target="#modalUpdateStatus">
            Status
          </button>
          <button class="btn btn-sm btn-danger-custom"
            onclick="confirmDeleteKelas(${k.id})"
            data-bs-toggle="modal" data-bs-target="#modalHapusKelas">
            Hapus
          </button>
        </td>
      </tr>
    `).join('');
    if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

  } catch (error) {
    console.error('Error loading kelas:', error);
    alert('Gagal memuat data kelas');
  }
}

function updateStatusModal(id, currentStatus) {
  document.getElementById('updateKelasId').value = id;
  document.getElementById('updateKelasStatus').value = currentStatus;
}

async function handleUpdateStatus() {
  const id = document.getElementById('updateKelasId').value;
  const status = document.getElementById('updateKelasStatus').value;

  try {
    await apiCall(`/kelas/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });

    alert('Status kelas berhasil diupdate');
    bootstrap.Modal.getInstance(document.getElementById('modalUpdateStatus')).hide();
    loadKelas();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDeleteKelas(id) {
  document.getElementById('hapusKelasId').value = id;
}

async function handleHapusKelas() {
  const id = document.getElementById('hapusKelasId').value;

  try {
    await apiCall(`/kelas/${id}`, {
      method: 'DELETE'
    });

    alert('Kelas berhasil dihapus');
    bootstrap.Modal.getInstance(document.getElementById('modalHapusKelas')).hide();
    loadKelas();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/kelas.html')) {
    loadKelas();
  }
});
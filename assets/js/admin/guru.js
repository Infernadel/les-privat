async function loadGuru() {
  checkAuth('admin');
  updateHeader();

  try {
    const guruList = await apiCall('/guru');
    const tbody = document.querySelector('#tableGuru tbody');

    tbody.innerHTML = guruList.map((g, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${g.nama}</td>
        <td>${g.email}</td>
        <td>${g.no_hp}</td>
        <td>${g.mata_pelajaran || '<em class="text-muted">Belum ada program</em>'}</td>
        <td>
          <button class="btn btn-sm btn-primary-custom me-2"
            onclick="editGuruModal(${g.id}, '${g.nama}', '${g.email}', '${g.no_hp}')"
            data-bs-toggle="modal" data-bs-target="#modalEditGuru">
            Edit
          </button>
          <button class="btn btn-sm btn-danger-custom"
            onclick="confirmDeleteGuru(${g.id})"
            data-bs-toggle="modal" data-bs-target="#modalHapusGuru">
            Hapus
          </button>
        </td>
      </tr>
    `).join('');
    if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

  } catch (error) {
    console.error('Error loading guru:', error);
    alert('Gagal memuat data guru');
  }
}

async function handleTambahGuru(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = {
    nama: formData.get('nama'),
    email: formData.get('email'),
    no_hp: formData.get('hp')
  };

  try {
    const result = await apiCall('/guru', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    // Show password info
    alert(`✅ Guru berhasil ditambahkan!\n\nEmail: ${result.email}\nPassword: ${result.defaultPassword}\n\nSilakan beritahu guru untuk login dan ganti password.`);
    
    bootstrap.Modal.getInstance(document.getElementById('modalTambahGuru')).hide();
    event.target.reset();
    loadGuru();
  } catch (error) {
    alert(error.message);
  }
}

function editGuruModal(id, nama, email, hp) {
  document.getElementById('editGuruId').value = id;
  document.getElementById('editGuruNama').value = nama;
  document.getElementById('editGuruEmail').value = email;
  document.getElementById('editGuruHp').value = hp;
}

async function handleEditGuru(event) {
  event.preventDefault();

  const id = document.getElementById('editGuruId').value;
  const formData = new FormData(event.target);
  const data = {
    nama: formData.get('nama'),
    email: formData.get('email'),
    no_hp: formData.get('hp')
  };

  try {
    await apiCall(`/guru/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    alert('Guru berhasil diupdate');
    bootstrap.Modal.getInstance(document.getElementById('modalEditGuru')).hide();
    loadGuru();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDeleteGuru(id) {
  document.getElementById('hapusGuruId').value = id;
}

async function handleHapusGuru() {
  const id = document.getElementById('hapusGuruId').value;

  try {
    await apiCall(`/guru/${id}`, {
      method: 'DELETE'
    });

    alert('Guru berhasil dihapus');
    bootstrap.Modal.getInstance(document.getElementById('modalHapusGuru')).hide();
    loadGuru();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/guru.html')) {
    loadGuru();

    document.getElementById('formTambahGuru').addEventListener('submit', handleTambahGuru);
    document.getElementById('formEditGuru').addEventListener('submit', handleEditGuru);
  }
});
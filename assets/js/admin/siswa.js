async function loadSiswa() {
  checkAuth('admin');

  try {
    const siswaList = await apiCall('/siswa');
    const tbody = document.querySelector('table tbody');

    tbody.innerHTML = siswaList.map((s, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${s.nama}</td>
        <td>${s.jenjang}</td>
        <td>${s.email}</td>
        <td>${s.no_hp}</td>
        <td>${s.alamat}</td>
        <td>
          <button class="btn btn-sm btn-primary-custom me-2"
            onclick="editSiswaModal(${s.id}, '${s.nama}', '${s.jenjang}', '${s.email}', '${s.no_hp}', '${s.alamat.replace(/'/g, "\\'")}')"
            data-bs-toggle="modal" data-bs-target="#modalEditSiswa">
            Edit
          </button>
          <button class="btn btn-sm btn-danger-custom"
            onclick="confirmDeleteSiswa(${s.id})"
            data-bs-toggle="modal" data-bs-target="#modalHapusSiswa">
            Hapus
          </button>
        </td>
      </tr>
    `).join('');
      if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }


  } catch (error) {
    console.error('Error loading siswa:', error);
    alert('Gagal memuat data siswa');
  }
}

async function handleTambahSiswa(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = {
    nama: formData.get('nama'),
    email: formData.get('email'),
    jenjang: formData.get('jenjang'),
    no_hp: formData.get('hp'),
    alamat: formData.get('alamat')
  };

  try {
    const result = await apiCall('/siswa', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    // Show password info
    alert(`✅ Siswa berhasil ditambahkan!\n\nEmail: ${result.email}\nPassword: ${result.defaultPassword}\n\nSilakan beritahu siswa untuk login dan ganti password.`);
    
    bootstrap.Modal.getInstance(document.getElementById('modalTambahSiswa')).hide();
    event.target.reset();
    loadSiswa();
  } catch (error) {
    alert(error.message);
  }
}

function editSiswaModal(id, nama, jenjang, email, hp, alamat) {
  document.getElementById('editSiswaId').value = id;
  document.getElementById('editSiswaNama').value = nama;
  document.getElementById('editSiswaJenjang').value = jenjang;
  document.getElementById('editSiswaEmail').value = email;
  document.getElementById('editSiswaHp').value = hp;
  document.getElementById('editSiswaAlamat').value = alamat;
}

async function handleEditSiswa(event) {
  event.preventDefault();

  const id = document.getElementById('editSiswaId').value;
  const formData = new FormData(event.target);
  const data = {
    nama: formData.get('nama'),
    email: formData.get('email'),
    jenjang: formData.get('jenjang'),
    no_hp: formData.get('hp'),
    alamat: formData.get('alamat')
  };

  try {
    await apiCall(`/siswa/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    alert('Siswa berhasil diupdate');
    bootstrap.Modal.getInstance(document.getElementById('modalEditSiswa')).hide();
    loadSiswa();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDeleteSiswa(id) {
  document.getElementById('hapusSiswaId').value = id;
}

async function handleHapusSiswa() {
  const id = document.getElementById('hapusSiswaId').value;

  try {
    await apiCall(`/siswa/${id}`, {
      method: 'DELETE'
    });

    alert('Siswa berhasil dihapus');
    bootstrap.Modal.getInstance(document.getElementById('modalHapusSiswa')).hide();
    loadSiswa();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/siswa.html')) {
    updateHeader();
    loadSiswa();

    document.getElementById('formTambahSiswa').addEventListener('submit', handleTambahSiswa);
    document.getElementById('formEditSiswa').addEventListener('submit', handleEditSiswa);
  }
});
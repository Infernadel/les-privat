async function loadProgram() {
  checkAuth('admin');

  try {
    const programList = await apiCall('/program');
    const guruList = await apiCall('/guru');
    const tbody = document.querySelector('table tbody');

    tbody.innerHTML = programList.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${p.nama_program}</td>
        <td>${p.nama_guru || '-'}</td>
        <td>${formatRupiah(p.harga)}</td>
        <td>${p.deskripsi}</td>
        <td>
          <button class="btn btn-sm btn-primary-custom me-2"
            onclick="editProgramModal(${p.id}, '${p.nama_program}', ${p.guru_id}, ${p.harga}, '${p.deskripsi.replace(/'/g, "\\'")}')"
            data-bs-toggle="modal" data-bs-target="#modalEditProgram">
            Edit
          </button>
          <button class="btn btn-sm btn-danger-custom"
            onclick="confirmDeleteProgram(${p.id})"
            data-bs-toggle="modal" data-bs-target="#modalHapusProgram">
            Hapus
          </button>
        </td>
      </tr>
    `).join('');
      if (window.refreshTableTooltips) {
        window.refreshTableTooltips();
     }

    populateGuruDropdowns(guruList);

  } catch (error) {
    console.error('Error loading program:', error);
    alert('Gagal memuat data program');
  }
}

function populateGuruDropdowns(guruList) {
  const tambahInput = document.querySelector('#formTambahProgram input[name="guru"]');
  const editInput = document.getElementById('editProgramGuru');

  if (tambahInput) {
    const datalist = document.createElement('datalist');
    datalist.id = 'guruList';
    datalist.innerHTML = guruList.map(g => `<option value="${g.id}">${g.nama}</option>`).join('');
    document.body.appendChild(datalist);
    tambahInput.setAttribute('list', 'guruList');
  }

  if (editInput) {
    editInput.setAttribute('list', 'guruList');
  }
}

async function handleTambahProgram(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = {
    nama_program: formData.get('nama'),
    guru_id: parseInt(formData.get('guru')),
    harga: parseFloat(formData.get('harga')),
    deskripsi: formData.get('deskripsi')
  };

  try {
    await apiCall('/program', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    alert('Program berhasil ditambahkan');
    bootstrap.Modal.getInstance(document.getElementById('modalTambahProgram')).hide();
    event.target.reset();
    loadProgram();
  } catch (error) {
    alert(error.message);
  }
}

function editProgramModal(id, nama, guruId, harga, desc) {
  document.getElementById('editProgramId').value = id;
  document.getElementById('editProgramNama').value = nama;
  document.getElementById('editProgramGuru').value = guruId;
  document.getElementById('editProgramHarga').value = harga;
  document.getElementById('editProgramDesc').value = desc;
}

async function handleEditProgram(event) {
  event.preventDefault();

  const id = document.getElementById('editProgramId').value;
  const data = {
    nama_program: document.getElementById('editProgramNama').value,
    guru_id: parseInt(document.getElementById('editProgramGuru').value),
    harga: parseFloat(document.getElementById('editProgramHarga').value),
    deskripsi: document.getElementById('editProgramDesc').value
  };

  try {
    await apiCall(`/program/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    alert('Program berhasil diupdate');
    bootstrap.Modal.getInstance(document.getElementById('modalEditProgram')).hide();
    loadProgram();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDeleteProgram(id) {
  document.getElementById('hapusProgramId').value = id;
}

async function handleHapusProgram() {
  const id = document.getElementById('hapusProgramId').value;

  try {
    await apiCall(`/program/${id}`, {
      method: 'DELETE'
    });

    alert('Program berhasil dihapus');
    bootstrap.Modal.getInstance(document.getElementById('modalHapusProgram')).hide();
    loadProgram();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin/program.html')) {
    updateHeader();
    loadProgram();

    document.getElementById('formTambahProgram').addEventListener('submit', handleTambahProgram);
    document.getElementById('formEditProgram').addEventListener('submit', handleEditProgram);
  }
});
let siswaList = [];
let programList = [];

// Format tanggal ke format Indonesia (3 Februari 2025)
function formatTanggalIndonesia(tanggal) {
  const date = new Date(tanggal);
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('id-ID', options);
}

async function loadJadwal() {
  checkAuth('guru');

  try {
    const jadwalList = await apiCall('/guru/jadwal');
    const tbody = document.querySelector('table tbody');

    tbody.innerHTML = jadwalList.map((j, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${formatTanggalIndonesia(j.tanggal)}</td>
        <td>${j.jam_mulai}</td>
        <td>${j.nama_siswa}</td>
        <td>${j.nama_program}</td>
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

async function loadSiswaAndProgram() {
  try {
    // Load semua siswa yang aktif di kelas yang diajar guru
    const allKelas = await apiCall('/kelas');
    const user = JSON.parse(localStorage.getItem('user'));
    
    // Filter kelas yang guru_id nya sesuai
    const myKelas = allKelas.filter(k => k.guru_id === user.id && k.status === 'aktif');
    
    // Get unique siswa
    const uniqueSiswa = [...new Map(myKelas.map(k => [k.siswa_id, {
      id: k.siswa_id,
      nama: k.nama_siswa
    }])).values()];
    
    // Load program yang diajar oleh guru ini
    const allPrograms = await apiCall('/program');
    programList = allPrograms.filter(p => p.guru_id === user.id);
    
    // Populate dropdown siswa
    const siswaSelect = document.getElementById('tambahSiswa');
    siswaSelect.innerHTML = '<option value="">Pilih Siswa</option>' + 
      uniqueSiswa.map(s => `<option value="${s.id}">${s.nama}</option>`).join('');
    
    // Populate dropdown program
    const programSelect = document.getElementById('tambahProgram');
    programSelect.innerHTML = '<option value="">Pilih Program</option>' + 
      programList.map(p => `<option value="${p.id}">${p.nama_program}</option>`).join('');
    
  } catch (error) {
    console.error('Error loading siswa/program:', error);
  }
}

async function handleTambahJadwal(event) {
  event.preventDefault();

  const data = {
    siswa_id: parseInt(document.getElementById('tambahSiswa').value),
    program_id: parseInt(document.getElementById('tambahProgram').value),
    tanggal: document.getElementById('tambahTanggal').value,
    jam_mulai: document.getElementById('tambahJam').value,
    metode: document.getElementById('tambahMetode').value,
    lokasi: document.getElementById('tambahLokasi').value
  };

  try {
    await apiCall('/guru/jadwal', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    alert('Jadwal berhasil ditambahkan');
    bootstrap.Modal.getInstance(document.getElementById('modalTambahJadwal')).hide();
    event.target.reset();
    loadJadwal();
  } catch (error) {
    alert(error.message);
  }
}

function editJadwalModal(id, tanggal, jam, metode, lokasi) {
  document.getElementById('editJadwalId').value = id;
  document.getElementById('editTanggal').value = tanggal;
  document.getElementById('editJam').value = jam;
  document.getElementById('editMetode').value = metode;
  document.getElementById('editLokasi').value = lokasi;
}

async function handleEditJadwal(event) {
  event.preventDefault();

  const id = document.getElementById('editJadwalId').value;
  const data = {
    tanggal: document.getElementById('editTanggal').value,
    jam_mulai: document.getElementById('editJam').value,
    metode: document.getElementById('editMetode').value,
    lokasi: document.getElementById('editLokasi').value
  };

  try {
    await apiCall(`/guru/jadwal/${id}`, {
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
    await apiCall(`/guru/jadwal/${id}`, {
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
  if (window.location.pathname.includes('guru/jadwal.html')) {
    updateHeader();
    loadJadwal();
    loadSiswaAndProgram();

    const formTambah = document.getElementById('formTambahJadwal');
    if (formTambah) formTambah.addEventListener('submit', handleTambahJadwal);

    const formEdit = document.getElementById('formEditJadwal');
    if (formEdit) formEdit.addEventListener('submit', handleEditJadwal);
  }
});
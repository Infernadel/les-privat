let kelasSayaList = [];

async function loadProgramList() {
  try {
    const programList = await apiCall('/program');
    
    // Load kelas siswa jika user adalah siswa
    const user = getUser();
    if (user && user.role === 'siswa') {
      kelasSayaList = await apiCall('/kelas-saya');
    }
    
    const container = document.querySelector('.row.g-4');

    if (!container) return;

    container.innerHTML = programList.map(p => `
      <div class="col-md-4 d-flex justify-content-center">
        <div class="card p-4 shadow-sm"
             style="max-width: 450px; border-radius: 16px; border-top: 3px solid #bcd8ff; background: white;">

          <div class="d-flex gap-3">
            <img src="https://placehold.co/142x142"
                 class="rounded-3"
                 style="width: 140px; height: 140px; object-fit: cover;">

            <div>
              <h3 class="fw-bold"
                  style="color: #1b75cf; font-size: 24px; margin-bottom: 6px; font-family: 'Merriweather', serif;">
                ${p.nama_program}
              </h3>

              <p style="color: #9b6fe5; font-size: 18px; margin: 0; font-family: 'Merriweather', serif;">
                ${p.nama_guru || 'Guru'}
              </p>
            </div>
          </div>

          <p class="mt-3"
             style="font-size: 15px; color: #333; font-family: 'Merriweather Sans', sans-serif;">
            ${p.deskripsi}
          </p>

          <div class="d-flex justify-content-between align-items-center mt-3">
            <span style="color: #d00000; font-size: 20px; font-weight: 600; font-family: 'Merriweather Sans', sans-serif;">
              ${formatRupiah(p.harga)}
            </span>

            ${getCheckoutButton(p.id, p.nama_program)}
          </div>
        </div>
      </div>
    `).join('');

  } catch (error) {
    console.error('Error loading programs:', error);
  }
}

function getCheckoutButton(programId, namaProgram) {
  const user = getUser();
  if (user && user.role === 'siswa') {
    // Cek apakah program sudah diambil
    const isTaken = kelasSayaList.some(k => k.program_id === programId);
    
    if (isTaken) {
      return `<button class="btn fw-bold" disabled style="background-color: #6c757d; color: white; padding: 6px 18px; border-radius: 12px; font-size: 14px;">✓ Sudah Diambil</button>`;
    }
    
    return `<button onclick="ambilProgram(${programId}, '${namaProgram.replace(/'/g, "\\'")}')
" class="btn fw-bold" style="background-color: #1b75cf; color: white; padding: 6px 18px; border-radius: 12px; font-size: 14px;">Ambil Kelas</button>`;
  }
  return `<a href="/pages/guest/login.html" class="btn fw-bold" style="background-color: #1b75cf; color: white; padding: 6px 18px; border-radius: 12px; font-size: 14px;">Login Dulu</a>`;
}

async function ambilProgram(programId, namaProgram) {
  const confirmation = confirm(`Apakah Anda yakin ingin mengambil program "${namaProgram}"?`);
  if (!confirmation) return;

  try {
    await apiCall('/checkout', {
      method: 'POST',
      body: JSON.stringify({
        program_id: programId
      })
    });

    alert('Program berhasil diambil! Kelas Anda sudah aktif.');
    loadProgramList(); // Reload untuk update status tombol
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const isGuestHome = window.location.pathname.includes('guest/home.html');
  const isSiswaProgram = window.location.pathname.includes('siswa/program.html');

  if (isGuestHome || isSiswaProgram) {
    if (isSiswaProgram) {
      checkAuth('siswa');
      updateHeader();
    }
    loadProgramList();
  }
});
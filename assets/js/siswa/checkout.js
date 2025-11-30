// Load program detail for checkout
async function loadCheckoutDetail() {
  checkAuth('siswa');
  updateHeader();

  try {
    // Get program_id from URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const programId = urlParams.get('id');

    if (!programId) {
      alert('Program tidak ditemukan!');
      window.location.href = '/pages/siswa/program.html';
      return;
    }

    // Fetch program detail
    const program = await apiCall(`/program/${programId}`);

    // Display program detail
    const detailContainer = document.getElementById('programDetail');
    detailContainer.innerHTML = `
      <div class="border rounded p-4 bg-light">
        <h5 class="fw-bold mb-3" style="font-family: 'Merriweather', serif; color: #1b75cf;">
          ${program.nama_program}
        </h5>
        <p class="text-muted mb-2" style="font-family: 'Merriweather Sans', sans-serif;">
          <strong>Guru:</strong> ${program.nama_guru}
        </p>
        <p class="text-muted mb-3" style="font-family: 'Merriweather Sans', sans-serif;">
          ${program.deskripsi}
        </p>
        <hr>
        <div class="d-flex justify-content-between align-items-center">
          <span class="text-muted" style="font-family: 'Merriweather Sans', sans-serif;">Total Pembayaran:</span>
          <h4 class="fw-bold mb-0" style="color: #d00000; font-family: 'Merriweather Sans', sans-serif;">
            ${formatRupiah(program.harga)}
          </h4>
        </div>
      </div>
    `;

    // Store program_id for checkout
    window.selectedProgramId = programId;

  } catch (error) {
    console.error('Error loading program:', error);
    alert('Gagal memuat detail program');
    window.location.href = '/pages/siswa/program.html';
  }
}

// Handle checkout process
async function handleCheckout() {
  if (!window.selectedProgramId) {
    alert('Program tidak valid!');
    return;
  }

  if (!confirm('Apakah Anda yakin ingin melanjutkan pembayaran?')) {
    return;
  }

  try {
    await apiCall('/checkout', {
      method: 'POST',
      body: JSON.stringify({ program_id: window.selectedProgramId })
    });

    // Redirect to success page
    window.location.href = '/pages/siswa/success.html';

  } catch (error) {
    console.error('Checkout error:', error);
    alert('Checkout gagal: ' + error.message);
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('siswa/checkout.html')) {
    loadCheckoutDetail();
  }
});
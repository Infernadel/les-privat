let chartJenjang, chartProgram, chartTransaksi;
let laporanData = {};

async function loadDashboard() {
  checkAuth('admin');
  updateHeader();

  try {
    // Fetch main statistics
    const stats = await apiCall('/admin/laporan');
    laporanData = stats;

    // Update stat cards
    document.querySelector('.total-siswa').textContent = stats.totalSiswa;
    document.querySelector('.total-guru').textContent = stats.totalGuru;
    document.querySelector('.kelas-aktif').textContent = stats.kelasAktif;
    document.querySelector('.pendapatan').textContent = formatRupiah(stats.totalPendapatan);

    // Fetch additional data for charts
    const siswaList = await apiCall('/siswa');
    const programList = await apiCall('/program');
    const transaksiList = await apiCall('/transaksi');

    // Render charts
    renderChartJenjang(siswaList);
    renderChartProgram(transaksiList);
    renderChartTransaksi(transaksiList);
    renderTableSummary(stats);

  } catch (error) {
    console.error('Error loading dashboard:', error);
    alert('Gagal memuat data dashboard');
  }
}

// Chart 1: Distribusi Siswa per Jenjang
function renderChartJenjang(siswaList) {
  const jenjangCount = siswaList.reduce((acc, siswa) => {
    acc[siswa.jenjang] = (acc[siswa.jenjang] || 0) + 1;
    return acc;
  }, {});

  const ctx = document.getElementById('chartJenjang').getContext('2d');
  
  if (chartJenjang) chartJenjang.destroy();
  
  chartJenjang = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(jenjangCount),
      datasets: [{
        data: Object.values(jenjangCount),
        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 14 },
            padding: 15
          }
        }
      }
    }
  });
}

// Chart 2: Program Terpopuler
function renderChartProgram(transaksiList) {
  const programCount = transaksiList.reduce((acc, t) => {
    acc[t.nama_program] = (acc[t.nama_program] || 0) + 1;
    return acc;
  }, {});

  const sortedPrograms = Object.entries(programCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const ctx = document.getElementById('chartProgram').getContext('2d');
  
  if (chartProgram) chartProgram.destroy();
  
  chartProgram = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sortedPrograms.map(p => p[0]),
      datasets: [{
        label: 'Jumlah Siswa',
        data: sortedPrograms.map(p => p[1]),
        backgroundColor: '#1b75cf',
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 }
        }
      }
    }
  });
}

// Chart 3: Trend Transaksi per Bulan (Fixed - kiri ke kanan)
function renderChartTransaksi(transaksiList) {
  const monthlyData = {};
  
  transaksiList.forEach(t => {
    const date = new Date(t.tanggal);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'short' });
    
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = {
        label: monthLabel,
        value: 0
      };
    }
    monthlyData[monthKey].value += parseFloat(t.harga);
  });

  // Sort by month key (YYYY-MM) untuk urutan yang benar
  const sortedData = Object.keys(monthlyData)
    .sort()
    .map(key => monthlyData[key]);

  const months = sortedData.map(d => d.label);
  const values = sortedData.map(d => d.value);

  const ctx = document.getElementById('chartTransaksi').getContext('2d');
  
  if (chartTransaksi) chartTransaksi.destroy();
  
  chartTransaksi = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Pendapatan (Rp)',
        data: values,
        borderColor: '#28a745',
        backgroundColor: 'rgba(40, 167, 69, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return 'Rp' + value.toLocaleString('id-ID');
            }
          }
        }
      }
    }
  });
}

// Render table summary
function renderTableSummary(stats) {
  const tbody = document.getElementById('tableSummary');
  const total = stats.totalSiswa + stats.totalGuru + stats.kelasAktif;

  tbody.innerHTML = `
    <tr>
      <td><strong>Total Siswa</strong></td>
      <td>${stats.totalSiswa}</td>
      <td>${((stats.totalSiswa / total) * 100).toFixed(1)}%</td>
    </tr>
    <tr>
      <td><strong>Total Guru</strong></td>
      <td>${stats.totalGuru}</td>
      <td>${((stats.totalGuru / total) * 100).toFixed(1)}%</td>
    </tr>
    <tr>
      <td><strong>Kelas Aktif</strong></td>
      <td>${stats.kelasAktif}</td>
      <td>${((stats.kelasAktif / total) * 100).toFixed(1)}%</td>
    </tr>
    <tr>
      <td><strong>Total Transaksi</strong></td>
      <td>${stats.totalTransaksi}</td>
      <td>-</td>
    </tr>
    <tr class="table-info">
      <td><strong>Total Pendapatan</strong></td>
      <td colspan="2"><strong>${formatRupiah(stats.totalPendapatan)}</strong></td>
    </tr>
  `;
}

// Download Excel
async function downloadExcel() {
  try {
    const stats = laporanData;
    
    // Create CSV content
    let csv = 'LAPORAN BISNIS LES PRIVATKU\n\n';
    csv += 'Kategori,Jumlah\n';
    csv += `Total Siswa,${stats.totalSiswa}\n`;
    csv += `Total Guru,${stats.totalGuru}\n`;
    csv += `Total Program,${stats.totalProgram}\n`;
    csv += `Kelas Aktif,${stats.kelasAktif}\n`;
    csv += `Total Transaksi,${stats.totalTransaksi}\n`;
    csv += `Total Pendapatan,${stats.totalPendapatan}\n`;
    csv += `Jadwal Terdaftar,${stats.jadwalTerdaftar}\n`;

    // Download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `laporan_les_privat_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert('File Excel berhasil didownload!');
  } catch (error) {
    alert('Gagal download Excel: ' + error.message);
  }
}

// Download PDF (simple version)
async function downloadPDF() {
  try {
    // Create HTML content for PDF
    const stats = laporanData;
    
    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Laporan Les PrivatKu</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { color: #1b75cf; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #1b75cf; color: white; }
          .total { font-weight: bold; background-color: #f0f0f0; }
        </style>
      </head>
      <body>
        <h1>Laporan Bisnis Les PrivatKu</h1>
        <p><strong>Tanggal:</strong> ${new Date().toLocaleDateString('id-ID', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>
        
        <table>
          <thead>
            <tr>
              <th>Kategori</th>
              <th>Jumlah</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Total Siswa</td><td>${stats.totalSiswa}</td></tr>
            <tr><td>Total Guru</td><td>${stats.totalGuru}</td></tr>
            <tr><td>Total Program</td><td>${stats.totalProgram}</td></tr>
            <tr><td>Kelas Aktif</td><td>${stats.kelasAktif}</td></tr>
            <tr><td>Total Transaksi</td><td>${stats.totalTransaksi}</td></tr>
            <tr class="total"><td>Total Pendapatan</td><td>Rp${stats.totalPendapatan.toLocaleString('id-ID')}</td></tr>
            <tr><td>Jadwal Terdaftar</td><td>${stats.jadwalTerdaftar}</td></tr>
          </tbody>
        </table>
      </body>
      </html>
    `;

    // Open in new window for printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(content);
    printWindow.document.close();
    
    // Wait a bit then print
    setTimeout(() => {
      printWindow.print();
    }, 500);

    alert('Silakan gunakan Print to PDF di dialog print!');
  } catch (error) {
    alert('Gagal download PDF: ' + error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('dashboard.html')) {
    loadDashboard();
  }
});
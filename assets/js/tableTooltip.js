// Add tooltip to truncated table cells
function addTableTooltips() {
  document.querySelectorAll('table td').forEach(cell => {
    const cellText = cell.textContent.trim();
    
    // Skip jika cell kosong atau badge/button
    if (!cellText || cell.querySelector('.badge') || cell.querySelector('button') || cell.querySelector('a')) {
      return;
    }

    // Cek apakah teks ter-truncate (overflow)
    if (cell.scrollWidth > cell.clientWidth) {
      cell.setAttribute('data-bs-toggle', 'tooltip');
      cell.setAttribute('data-bs-placement', 'top');
      cell.setAttribute('title', cellText);
      
      // Initialize Bootstrap tooltip
      new bootstrap.Tooltip(cell);
    }
  });
}

// Run after table loaded
document.addEventListener('DOMContentLoaded', () => {
  // Tunggu sampai tabel ter-render
  setTimeout(addTableTooltips, 500);
});

// Re-run after data refresh
window.refreshTableTooltips = function() {
  // Destroy existing tooltips first
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(element => {
    const tooltip = bootstrap.Tooltip.getInstance(element);
    if (tooltip) {
      tooltip.dispose();
    }
  });
  
  // Re-add tooltips
  setTimeout(addTableTooltips, 100);
};
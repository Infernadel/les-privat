const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function resetPasswords() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'les_privat_db'
  });

  console.log('🔄 Mereset password...\n');

  // Hash passwords
  const adminHash = await bcrypt.hash('admin123', 10);
  const guruHash = await bcrypt.hash('guru123', 10);
  const siswaHash = await bcrypt.hash('siswa123', 10);

  // Update database
  await connection.execute(
    'UPDATE users SET password_hash = ? WHERE email = ?',
    [adminHash, 'admin@lesprivat.com']
  );
  console.log('✅ Admin password reset: admin123');

  await connection.execute(
    'UPDATE users SET password_hash = ? WHERE role = ?',
    [guruHash, 'guru']
  );
  console.log('✅ Semua Guru password reset: guru123');

  await connection.execute(
    'UPDATE users SET password_hash = ? WHERE role = ?',
    [siswaHash, 'siswa']
  );
  console.log('✅ Siswa password reset: siswa123');

  await connection.end();
  console.log('\n✨ Selesai! Silakan login ulang.');
}

resetPasswords().catch(console.error);
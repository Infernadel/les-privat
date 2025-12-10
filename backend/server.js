const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'les_privat_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// JWT Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Token tidak ditemukan' });

  jwt.verify(token, process.env.JWT_SECRET || 'secret_key_les_privat', (err, user) => {
    if (err) return res.status(403).json({ message: 'Token tidak valid' });
    req.user = user;
    next();
  });
};

// Role Middleware
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    next();
  };
};

// ==================== AUTH ROUTES ====================

// Register Siswa
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nama, email, password, jenjang, no_hp, alamat } = req.body;

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    const [userResult] = await pool.query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, hashedPassword, 'siswa']
    );

    const userId = userResult.insertId;

    await pool.query(
      'INSERT INTO siswa (user_id, jenjang, no_hp, alamat) VALUES (?, ?, ?, ?)',
      [userId, jenjang, no_hp, alamat]
    );

    res.status(201).json({ message: 'Registrasi berhasil' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Email atau password salah' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ message: 'Email atau password salah' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret_key_les_privat',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== PROGRAM ROUTES ====================

app.get('/api/program', async (req, res) => {
  try {
    const [programs] = await pool.query(`
      SELECT p.*, u.nama as nama_guru 
      FROM program p
      LEFT JOIN guru g ON p.guru_id = g.user_id
      LEFT JOIN users u ON g.user_id = u.id
    `);
    res.json(programs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.get('/api/program/:id', async (req, res) => {
  try {
    const [programs] = await pool.query(`
      SELECT p.*, u.nama as nama_guru, g.no_hp as hp_guru
      FROM program p
      LEFT JOIN guru g ON p.guru_id = g.user_id
      LEFT JOIN users u ON g.user_id = u.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (programs.length === 0) {
      return res.status(404).json({ message: 'Program tidak ditemukan' });
    }

    res.json(programs[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.post('/api/program', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama_program, harga, deskripsi, guru_id } = req.body;

    const [result] = await pool.query(
      'INSERT INTO program (nama_program, harga, deskripsi, guru_id) VALUES (?, ?, ?, ?)',
      [nama_program, harga, deskripsi, guru_id]
    );

    res.status(201).json({ message: 'Program berhasil ditambahkan', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.put('/api/program/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama_program, harga, deskripsi, guru_id } = req.body;

    await pool.query(
      'UPDATE program SET nama_program = ?, harga = ?, deskripsi = ?, guru_id = ? WHERE id = ?',
      [nama_program, harga, deskripsi, guru_id, req.params.id]
    );

    res.json({ message: 'Program berhasil diupdate' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.delete('/api/program/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM program WHERE id = ?', [req.params.id]);
    res.json({ message: 'Program berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== CHECKOUT ROUTES ====================

app.post('/api/checkout', authenticateToken, authorizeRole('siswa'), async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { program_id } = req.body;
    const siswa_id = req.user.id;

    // CEK DUPLIKAT - Siswa tidak bisa beli program yang sama 2x
    const [existing] = await connection.query(
      'SELECT id FROM kelas_siswa WHERE siswa_id = ? AND program_id = ? AND status = "aktif"',
      [siswa_id, program_id]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Anda sudah mengambil program ini!' });
    }

    const [programs] = await connection.query('SELECT * FROM program WHERE id = ?', [program_id]);
    if (programs.length === 0) {
      throw new Error('Program tidak ditemukan');
    }

    const program = programs[0];

    // Create transaction
    await connection.query(
      'INSERT INTO transaksi (siswa_id, program_id, harga, tanggal_transaksi) VALUES (?, ?, ?, NOW())',
      [siswa_id, program_id, program.harga]
    );

    // Create kelas_siswa
    await connection.query(
      'INSERT INTO kelas_siswa (siswa_id, program_id, status) VALUES (?, ?, ?)',
      [siswa_id, program_id, 'aktif']
    );

    // Create default jadwal (3 hari dari sekarang)
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 3);
    const dateStr = defaultDate.toISOString().split('T')[0];

    await connection.query(
      'INSERT INTO jadwal (siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [siswa_id, program.guru_id, program_id, dateStr, '00:00:00', 'TBA', 'Akan diinfokan']
    );

    await connection.commit();

    res.json({ message: 'Checkout berhasil! Kelas Anda sudah aktif.' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ message: error.message || 'Terjadi kesalahan server' });
  } finally {
    connection.release();
  }
});

// ==================== SISWA ROUTES ====================

app.get('/api/kelas-saya', authenticateToken, authorizeRole('siswa'), async (req, res) => {
  try {
    const [kelas] = await pool.query(`
      SELECT ks.*, p.nama_program, u.nama as nama_guru, g.no_hp as hp_guru, ks.status, p.id as program_id
      FROM kelas_siswa ks
      JOIN program p ON ks.program_id = p.id
      JOIN guru g ON p.guru_id = g.user_id
      JOIN users u ON g.user_id = u.id
      WHERE ks.siswa_id = ?
    `, [req.user.id]);
    res.json(kelas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.get('/api/jadwal-siswa', authenticateToken, authorizeRole('siswa'), async (req, res) => {
  try {
    const [jadwal] = await pool.query(`
      SELECT j.*, p.nama_program, u.nama as nama_guru, j.tanggal, j.jam_mulai, j.metode, j.lokasi
      FROM jadwal j
      JOIN program p ON j.program_id = p.id
      JOIN users u ON j.guru_id = u.id
      WHERE j.siswa_id = ?
      ORDER BY j.tanggal ASC, j.jam_mulai ASC
    `, [req.user.id]);
    res.json(jadwal);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.get('/api/siswa', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [siswa] = await pool.query(`
      SELECT u.id, u.nama, u.email, s.jenjang, s.no_hp, s.alamat
      FROM users u
      JOIN siswa s ON u.id = s.user_id
      WHERE u.role = 'siswa'
      ORDER BY u.created_at DESC
    `);
    res.json(siswa);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.post('/api/siswa', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama, email, jenjang, no_hp, alamat } = req.body;

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash('siswa123', 10);

    const [userResult] = await pool.query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, hashedPassword, 'siswa']
    );

    const userId = userResult.insertId;

    await pool.query(
      'INSERT INTO siswa (user_id, jenjang, no_hp, alamat) VALUES (?, ?, ?, ?)',
      [userId, jenjang, no_hp, alamat]
    );

    res.status(201).json({ 
      message: 'Siswa berhasil ditambahkan',
      id: userId,
      email: email,
      defaultPassword: 'siswa123'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.put('/api/siswa/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama, email, jenjang, no_hp, alamat } = req.body;
    const userId = req.params.id;

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? AND id != ?', 
      [email, userId]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah digunakan oleh siswa lain' });
    }

    await pool.query(
      'UPDATE users SET nama = ?, email = ? WHERE id = ?', 
      [nama, email, userId]
    );

    await pool.query(
      'UPDATE siswa SET jenjang = ?, no_hp = ?, alamat = ? WHERE user_id = ?',
      [jenjang, no_hp, alamat, userId]
    );

    res.json({ message: 'Siswa berhasil diupdate' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.delete('/api/siswa/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM siswa WHERE user_id = ?', [req.params.id]);
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== GURU ROUTES ====================

app.get('/api/guru', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [guru] = await pool.query(`
      SELECT u.id, u.nama, u.email, g.no_hp, 
             GROUP_CONCAT(p.nama_program SEPARATOR ', ') as mata_pelajaran
      FROM users u
      JOIN guru g ON u.id = g.user_id
      LEFT JOIN program p ON g.user_id = p.guru_id
      WHERE u.role = 'guru'
      GROUP BY u.id, u.nama, u.email, g.no_hp
      ORDER BY u.created_at DESC
    `);
    res.json(guru);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.post('/api/guru', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama, email, no_hp } = req.body;

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash('guru123', 10);

    const [userResult] = await pool.query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, hashedPassword, 'guru']
    );

    await pool.query(
      'INSERT INTO guru (user_id, no_hp) VALUES (?, ?)',
      [userResult.insertId, no_hp]
    );

    res.status(201).json({ 
      message: 'Guru berhasil ditambahkan',
      id: userResult.insertId,
      email: email,
      defaultPassword: 'guru123'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.put('/api/guru/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { nama, email, no_hp } = req.body;

    await pool.query('UPDATE users SET nama = ?, email = ? WHERE id = ?', [nama, email, req.params.id]);
    await pool.query('UPDATE guru SET no_hp = ? WHERE user_id = ?', [no_hp, req.params.id]);

    res.json({ message: 'Guru berhasil diupdate' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.delete('/api/guru/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM guru WHERE user_id = ?', [req.params.id]);
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Guru berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

app.get('/api/guru/siswa', authenticateToken, authorizeRole('guru'), async (req, res) => {
  try {
    const [siswa] = await pool.query(`
      SELECT DISTINCT u.nama, s.jenjang, s.no_hp, s.alamat
      FROM kelas_siswa ks
      JOIN program p ON ks.program_id = p.id
      JOIN users u ON ks.siswa_id = u.id
      JOIN siswa s ON u.id = s.user_id
      WHERE p.guru_id = ? AND ks.status = 'aktif'
    `, [req.user.id]);
    res.json(siswa);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Lanjut di Part 2...

// ==================== JADWAL ROUTES (GURU) ====================

app.get('/api/guru/jadwal', authenticateToken, authorizeRole('guru'), async (req, res) => {
  try {
    const [jadwal] = await pool.query(`
      SELECT j.id, j.tanggal, us.nama as nama_siswa, p.nama_program, j.metode, j.lokasi, j.jam_mulai
      FROM jadwal j
      JOIN users us ON j.siswa_id = us.id
      JOIN program p ON j.program_id = p.id
      WHERE j.guru_id = ?
      ORDER BY j.tanggal ASC, j.jam_mulai ASC
    `, [req.user.id]);
    res.json(jadwal);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});


// GET KELAS YANG DIAJAR GURU
app.get('/api/guru/kelas', authenticateToken, authorizeRole('guru'), async (req, res) => {
  try {
    const [kelas] = await pool.query(`
      SELECT ks.id, ks.siswa_id, ks.program_id, ks.status,
             p.nama_program, p.guru_id,
             us.nama as nama_siswa,
             ug.nama as nama_guru
      FROM kelas_siswa ks
      JOIN program p ON ks.program_id = p.id
      JOIN users us ON ks.siswa_id = us.id
      JOIN guru g ON p.guru_id = g.user_id
      JOIN users ug ON g.user_id = ug.id
      WHERE p.guru_id = ?
      ORDER BY ks.created_at DESC
    `, [req.user.id]);
    res.json(kelas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Helper function untuk cek bentrok jadwal
async function checkJadwalBentrok(connection, guruId, siswaId, tanggal, jamMulai, excludeJadwalId = null) {
  let query = `
    SELECT id FROM jadwal 
    WHERE ((guru_id = ? OR siswa_id = ?) 
    AND tanggal = ? AND jam_mulai = ?)
  `;
  let params = [guruId, siswaId, tanggal, jamMulai];

  if (excludeJadwalId) {
    query += ' AND id != ?';
    params.push(excludeJadwalId);
  }

  const [bentrok] = await connection.query(query, params);
  return bentrok.length > 0;
}

// TAMBAH JADWAL (GURU)
app.post('/api/guru/jadwal', authenticateToken, authorizeRole('guru'), async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { siswa_id, program_id, tanggal, jam_mulai, metode, lokasi } = req.body;
    const guru_id = req.user.id;

    // Validasi jam_mulai tidak boleh TBA jika ingin tambah manual
    if (jam_mulai === 'TBA' || jam_mulai === '00:00:00') {
      await connection.release();
      return res.status(400).json({ message: 'Jam mulai harus ditentukan!' });
    }

    // Cek bentrok
    const isBentrok = await checkJadwalBentrok(connection, guru_id, siswa_id, tanggal, jam_mulai);
    if (isBentrok) {
      await connection.release();
      return res.status(400).json({ 
        message: 'Jadwal bentrok! Guru atau siswa sudah ada jadwal di waktu yang sama.' 
      });
    }

    await connection.query(
      'INSERT INTO jadwal (siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi]
    );

    await connection.release();
    res.status(201).json({ message: 'Jadwal berhasil ditambahkan' });
  } catch (error) {
    await connection.release();
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE JADWAL (GURU)
app.put('/api/guru/jadwal/:id', authenticateToken, authorizeRole('guru'), async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { tanggal, jam_mulai, metode, lokasi } = req.body;
    const jadwalId = req.params.id;
    const guru_id = req.user.id;

    // Get existing jadwal data
    const [existing] = await connection.query(
      'SELECT siswa_id FROM jadwal WHERE id = ? AND guru_id = ?',
      [jadwalId, guru_id]
    );

    if (existing.length === 0) {
      await connection.release();
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }

    const siswa_id = existing[0].siswa_id;

    // Skip check jika jam masih TBA
    if (jam_mulai !== 'TBA' && jam_mulai !== '00:00:00') {
      // Cek bentrok (exclude jadwal yang sedang di-edit)
      const isBentrok = await checkJadwalBentrok(connection, guru_id, siswa_id, tanggal, jam_mulai, jadwalId);
      if (isBentrok) {
        await connection.release();
        return res.status(400).json({ 
          message: 'Jadwal bentrok! Guru atau siswa sudah ada jadwal di waktu yang sama.' 
        });
      }
    }

    await connection.query(
      'UPDATE jadwal SET tanggal = ?, jam_mulai = ?, metode = ?, lokasi = ? WHERE id = ? AND guru_id = ?',
      [tanggal, jam_mulai, metode, lokasi, jadwalId, guru_id]
    );

    await connection.release();
    res.json({ message: 'Jadwal berhasil diupdate' });
  } catch (error) {
    await connection.release();
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// HAPUS JADWAL (GURU)
app.delete('/api/guru/jadwal/:id', authenticateToken, authorizeRole('guru'), async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM jadwal WHERE id = ? AND guru_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }

    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== JADWAL ROUTES (ADMIN) ====================

app.get('/api/jadwal', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [jadwal] = await pool.query(`
      SELECT j.id, j.tanggal, j.jam_mulai, p.nama_program as mapel, 
             ug.nama as nama_guru, us.nama as nama_siswa, j.metode, j.lokasi
      FROM jadwal j
      JOIN program p ON j.program_id = p.id
      JOIN users ug ON j.guru_id = ug.id
      JOIN users us ON j.siswa_id = us.id
      ORDER BY j.tanggal ASC, j.jam_mulai ASC
    `);
    res.json(jadwal);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// TAMBAH JADWAL (ADMIN)
app.post('/api/jadwal', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi } = req.body;

    // Skip check jika jam TBA
    if (jam_mulai !== 'TBA' && jam_mulai !== '00:00:00') {
      const isBentrok = await checkJadwalBentrok(connection, guru_id, siswa_id, tanggal, jam_mulai);
      if (isBentrok) {
        await connection.release();
        return res.status(400).json({ 
          message: 'Jadwal bentrok! Guru atau siswa sudah ada jadwal di waktu yang sama.' 
        });
      }
    }

    await connection.query(
      'INSERT INTO jadwal (siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi]
    );

    await connection.release();
    res.status(201).json({ message: 'Jadwal berhasil ditambahkan' });
  } catch (error) {
    await connection.release();
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE JADWAL (ADMIN)
app.put('/api/jadwal/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { tanggal, jam_mulai, metode, lokasi } = req.body;
    const jadwalId = req.params.id;

    // Get existing jadwal
    const [existing] = await connection.query(
      'SELECT guru_id, siswa_id FROM jadwal WHERE id = ?',
      [jadwalId]
    );

    if (existing.length === 0) {
      await connection.release();
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }

    const { guru_id, siswa_id } = existing[0];

    // Skip check jika jam TBA
    if (jam_mulai !== 'TBA' && jam_mulai !== '00:00:00') {
      const isBentrok = await checkJadwalBentrok(connection, guru_id, siswa_id, tanggal, jam_mulai, jadwalId);
      if (isBentrok) {
        await connection.release();
        return res.status(400).json({ 
          message: 'Jadwal bentrok! Guru atau siswa sudah ada jadwal di waktu yang sama.' 
        });
      }
    }

    await connection.query(
      'UPDATE jadwal SET tanggal = ?, jam_mulai = ?, metode = ?, lokasi = ? WHERE id = ?',
      [tanggal, jam_mulai, metode, lokasi, jadwalId]
    );

    await connection.release();
    res.json({ message: 'Jadwal berhasil diupdate' });
  } catch (error) {
    await connection.release();
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// DELETE JADWAL (ADMIN)
app.delete('/api/jadwal/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM jadwal WHERE id = ?', [req.params.id]);
    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== KELAS ROUTES (ADMIN) ====================

app.get('/api/kelas', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [kelas] = await pool.query(`
      SELECT ks.id, p.nama_program, ug.nama as nama_guru, us.nama as nama_siswa, ks.status,
             DATE_FORMAT(ks.created_at, '%d %M %Y') as tanggal_daftar
      FROM kelas_siswa ks
      JOIN program p ON ks.program_id = p.id
      JOIN guru g ON p.guru_id = g.user_id
      JOIN users ug ON g.user_id = ug.id
      JOIN users us ON ks.siswa_id = us.id
      ORDER BY ks.created_at DESC
    `);
    res.json(kelas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE STATUS KELAS (ADMIN)
app.put('/api/kelas/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;

    await pool.query(
      'UPDATE kelas_siswa SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    res.json({ message: 'Status kelas berhasil diupdate' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// DELETE KELAS (ADMIN)
app.delete('/api/kelas/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM kelas_siswa WHERE id = ?', [req.params.id]);
    res.json({ message: 'Kelas berhasil dihapus' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== TRANSAKSI ROUTES ====================

app.get('/api/transaksi', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [transaksi] = await pool.query(`
      SELECT t.id, u.nama as nama_siswa, p.nama_program, t.harga, 
             DATE_FORMAT(t.tanggal_transaksi, '%Y-%m-%d') as tanggal
      FROM transaksi t
      JOIN users u ON t.siswa_id = u.id
      JOIN program p ON t.program_id = p.id
      ORDER BY t.tanggal_transaksi DESC
    `);
    res.json(transaksi);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== LAPORAN/DASHBOARD ROUTES ====================

app.get('/api/admin/laporan', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const [totalSiswa] = await pool.query('SELECT COUNT(*) as count FROM siswa');
    const [totalGuru] = await pool.query('SELECT COUNT(*) as count FROM guru');
    const [totalProgram] = await pool.query('SELECT COUNT(*) as count FROM program');
    const [totalTransaksi] = await pool.query('SELECT COUNT(*) as count FROM transaksi');
    const [totalPendapatan] = await pool.query('SELECT SUM(harga) as total FROM transaksi');
    const [kelasAktif] = await pool.query("SELECT COUNT(*) as count FROM kelas_siswa WHERE status = 'aktif'");
    const [jadwalTerdaftar] = await pool.query('SELECT COUNT(*) as count FROM jadwal');

    res.json({
      totalSiswa: totalSiswa[0].count,
      totalGuru: totalGuru[0].count,
      totalProgram: totalProgram[0].count,
      totalTransaksi: totalTransaksi[0].count,
      totalPendapatan: totalPendapatan[0].total || 0,
      kelasAktif: kelasAktif[0].count,
      jadwalTerdaftar: jadwalTerdaftar[0].count
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// ==================== START SERVER ====================

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
});
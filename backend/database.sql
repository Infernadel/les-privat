-- ============================================
-- DATABASE FINAL - 5 PROGRAM + VARIASI BULAN
-- ============================================

CREATE DATABASE les_privat_db;
USE les_privat_db;

-- ============================================
-- CREATE TABLES
-- ============================================

CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'guru', 'siswa') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE siswa (
  user_id INT PRIMARY KEY,
  jenjang ENUM('SD', 'SMP', 'SMA') NOT NULL,
  no_hp VARCHAR(15) NOT NULL,
  alamat TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE guru (
  user_id INT PRIMARY KEY,
  no_hp VARCHAR(15) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE program (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_program VARCHAR(100) NOT NULL,
  harga DECIMAL(10, 2) NOT NULL,
  deskripsi TEXT,
  guru_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(user_id) ON DELETE SET NULL
);

CREATE TABLE kelas_siswa (
  id INT PRIMARY KEY AUTO_INCREMENT,
  siswa_id INT NOT NULL,
  program_id INT NOT NULL,
  status ENUM('aktif', 'selesai') DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (program_id) REFERENCES program(id) ON DELETE CASCADE,
  UNIQUE KEY unique_siswa_program (siswa_id, program_id, status)
);

CREATE TABLE transaksi (
  id INT PRIMARY KEY AUTO_INCREMENT,
  siswa_id INT NOT NULL,
  program_id INT NOT NULL,
  harga DECIMAL(10, 2) NOT NULL,
  tanggal_transaksi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (program_id) REFERENCES program(id) ON DELETE CASCADE
);

CREATE TABLE jadwal (
  id INT PRIMARY KEY AUTO_INCREMENT,
  siswa_id INT NOT NULL,
  guru_id INT NOT NULL,
  program_id INT NOT NULL,
  tanggal DATE NOT NULL,
  jam_mulai TIME NOT NULL,
  metode ENUM('Online', 'Offline', 'TBA') DEFAULT 'TBA',
  lokasi VARCHAR(255) DEFAULT 'Akan diinfokan',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (guru_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (program_id) REFERENCES program(id) ON DELETE CASCADE
);

-- ============================================
-- INSERT DATA
-- ============================================

-- 1. ADMIN (Password: admin123)
INSERT INTO users (nama, email, password_hash, role) VALUES 
('Admin Les Privat', 'admin@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'admin');

-- 2. GURU (Password: guru123)
INSERT INTO users (nama, email, password_hash, role) VALUES 
('Robert Robertson', 'robert@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'guru'),
('Andika Pratama', 'andika@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'guru'),
('Kevin Wijaya', 'kevin@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'guru'),
('Siti Nurhaliza', 'siti@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'guru'),
('Budi Santoso', 'budi.guru@lesprivat.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'guru');

INSERT INTO guru (user_id, no_hp) VALUES 
(2, '081298765432'),
(3, '081298765433'),
(4, '081298765434'),
(5, '081298765435'),
(6, '081298765436');

-- 3. PROGRAM (HANYA 5 PROGRAM)
INSERT INTO program (nama_program, harga, deskripsi, guru_id) VALUES 
('Matematika ', 250000, 'Lulusan Magister Matematika ITS. Membantu siswa memahami konsep Aljabar, Geometri, dan Statistika melalui penjelasan sederhana dan contoh soal yang aplikatif.', 2),
('Bahasa Inggris', 250000, 'Lulusan Pendidikan Bahasa Inggris ITS. Mengajar grammar, speaking, dan persiapan ujian melalui praktik langsung dan evaluasi bertahap untuk meningkatkan kemampuan berbahasa.', 3),
('Komputer Dasar', 200000, 'Lulusan Magister Ilmu Komputer. Mengajarkan komputer dasar, Microsoft Office, dan pengenalan pemrograman untuk pemula secara bertahap dengan metode yang mudah dipahami.', 4),
('Fisika', 275000, 'Pengalaman 5 tahun mengajar Fisika. Fokus pada pemahaman konsep dan penyelesaian soal dengan metode yang mudah dipahami serta pendekatan praktikal.', 5),
('Kimia', 275000, 'Guru kimia berpengalaman. Mengajarkan kimia organik dan anorganik dengan pendekatan praktis dan eksperimen sederhana untuk memudahkan pemahaman siswa.', 6);

-- 4. SISWA (Password: siswa123)
INSERT INTO users (nama, email, password_hash, role) VALUES 
('Dita Ramadhani', 'dita@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Ahmad Fauzi', 'ahmad@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Siti Aisyah', 'siti.siswa@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Budi Santoso', 'budi.siswa@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Rina Wati', 'rina@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Andi Wijaya', 'andi@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Dewi Lestari', 'dewi@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Fajar Ramadhan', 'fajar@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Gita Savitri', 'gita@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Hendra Gunawan', 'hendra@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Indah Permata', 'indah@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Joko Susilo', 'joko@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Kartika Sari', 'kartika@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Linda Wijayanti', 'linda@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Made Suryawan', 'made@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Nina Anggraini', 'nina@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Oki Setiawan', 'oki@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Putri Maharani', 'putri@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Rudi Hartono', 'rudi@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa'),
('Sari Indah', 'sari@mail.com', '$2a$10$8rqLmEZKqIh4e4YXqkHvE.xVKzLhLqGJK5qI6vN7lJ8JxQZLqGJK6', 'siswa');

INSERT INTO siswa (user_id, jenjang, no_hp, alamat) VALUES 
(7, 'SMA', '08123456789', 'Jl. Merdeka No.1, Surabaya'),
(8, 'SMP', '08123456790', 'Jl. Diponegoro No.5, Surabaya'),
(9, 'SD', '08123456791', 'Jl. Sudirman No.10, Sidoarjo'),
(10, 'SMA', '08123456792', 'Jl. Ahmad Yani No.15, Surabaya'),
(11, 'SMP', '08123456793', 'Jl. Gatot Subroto No.20, Gresik'),
(12, 'SD', '08123456794', 'Jl. Pahlawan No.25, Surabaya'),
(13, 'SMA', '08123456795', 'Jl. Pemuda No.30, Sidoarjo'),
(14, 'SD', '08123456796', 'Jl. Veteran No.35, Surabaya'),
(15, 'SMP', '08123456797', 'Jl. Majapahit No.40, Mojokerto'),
(16, 'SMA', '08123456798', 'Jl. Airlangga No.45, Surabaya'),
(17, 'SD', '08123456799', 'Jl. Raya Darmo No.50, Surabaya'),
(18, 'SMA', '08123456800', 'Jl. HR Muhammad No.55, Surabaya'),
(19, 'SMP', '08123456801', 'Jl. Basuki Rahmat No.60, Surabaya'),
(20, 'SD', '08123456802', 'Jl. Tunjungan No.65, Surabaya'),
(21, 'SMA', '08123456803', 'Jl. Embong Malang No.70, Surabaya'),
(22, 'SMP', '08123456804', 'Jl. Ketintang No.75, Surabaya'),
(23, 'SD', '08123456805', 'Jl. Ngagel No.80, Surabaya'),
(24, 'SMA', '08123456806', 'Jl. Rungkut No.85, Surabaya'),
(25, 'SMP', '08123456807', 'Jl. Mulyosari No.90, Surabaya'),
(26, 'SD', '08123456808', 'Jl. Tenggilis No.95, Surabaya');

-- ============================================
-- 5. TRANSAKSI (Bulan Juli – Oktober 2025)
-- ============================================

INSERT INTO transaksi (siswa_id, program_id, harga, tanggal_transaksi) VALUES 
-- JULI 2025
(7, 1, 250000, '2025-07-05 10:30:00'),
(8, 1, 250000, '2025-07-10 14:20:00'),
(9, 2, 250000, '2025-07-14 09:15:00'),
(10, 2, 250000, '2025-07-18 11:45:00'),
(11, 3, 200000, '2025-07-22 13:30:00'),

-- AGUSTUS 2025
(12, 4, 275000, '2025-08-03 15:00:00'),
(13, 1, 250000, '2025-08-07 10:00:00'),
(14, 3, 200000, '2025-08-12 16:30:00'),
(15, 5, 275000, '2025-08-16 09:00:00'),
(16, 2, 250000, '2025-08-20 14:00:00'),

-- SEPTEMBER 2025
(17, 2, 250000, '2025-09-04 11:00:00'),
(18, 1, 250000, '2025-09-08 13:00:00'),
(19, 3, 200000, '2025-09-13 10:30:00'),
(20, 4, 275000, '2025-09-18 15:30:00'),

-- OKTOBER 2025
(21, 1, 250000, '2025-10-02 10:00:00'),
(22, 2, 250000, '2025-10-06 14:30:00'),
(23, 3, 200000, '2025-10-10 09:45:00'),
(24, 4, 275000, '2025-10-14 13:15:00');


INSERT INTO kelas_siswa (siswa_id, program_id, status) VALUES 
(7, 1, 'aktif'),
(8, 1, 'aktif'),
(9, 2, 'aktif'),
(10, 2, 'aktif'),
(11, 3, 'aktif'),
(12, 4, 'aktif'),
(13, 1, 'aktif'),
(14, 3, 'aktif'),
(15, 5, 'aktif'),
(16, 2, 'aktif'),
(17, 2, 'aktif'),
(18, 1, 'aktif'),
(19, 3, 'aktif'),
(20, 4, 'aktif');

-- ============================================
-- 6. JADWAL (Bulan Juli – Oktober 2025)
-- ============================================

INSERT INTO jadwal (siswa_id, guru_id, program_id, tanggal, jam_mulai, metode, lokasi) VALUES 
-- JULI 2025
(7, 2, 1, '2025-07-03', '14:00:00', 'Online', 'https://zoom.us/j/123456789'),
(8, 2, 1, '2025-07-04', '15:00:00', 'Online', 'https://zoom.us/j/123456790'),
(9, 3, 2, '2025-07-05', '16:00:00', 'Offline', 'Jl. Sudirman No.10, Sidoarjo'),
(10, 3, 2, '2025-07-06', '14:00:00', 'Online', 'https://zoom.us/j/123456791'),

-- AGUSTUS 2025
(11, 4, 3, '2025-08-07', '10:00:00', 'Offline', 'Jl. Gatot Subroto No.20, Gresik'),
(12, 5, 4, '2025-08-08', '13:00:00', 'Online', 'https://zoom.us/j/123456792'),
(13, 2, 1, '2025-08-09', '09:00:00', 'Online', 'https://zoom.us/j/123456793'),
(14, 4, 3, '2025-08-10', '11:00:00', 'Offline', 'Jl. Veteran No.35, Surabaya'),

-- SEPTEMBER 2025
(15, 6, 5, '2025-09-11', '14:00:00', 'Online', 'https://zoom.us/j/123456794'),
(16, 3, 2, '2025-09-12', '15:00:00', 'Online', 'https://zoom.us/j/123456795'),
(17, 3, 2, '2025-09-13', '10:00:00', 'Offline', 'Jl. Raya Darmo No.50, Surabaya'),
(18, 2, 1, '2025-09-14', '16:00:00', 'Online', 'https://zoom.us/j/123456796'),

-- OKTOBER 2025
(19, 4, 3, '2025-10-02', '09:00:00', 'Online', 'https://zoom.us/j/123456797'),
(20, 5, 4, '2025-10-05', '14:00:00', 'Offline', 'Jl. Tunjungan No.65, Surabaya'),
(21, 2, 1, '2025-10-07', '15:30:00', 'Online', 'https://zoom.us/j/123456798'),
(22, 3, 2, '2025-10-10', '10:30:00', 'Offline', 'Jl. Ketintang No.75, Surabaya');
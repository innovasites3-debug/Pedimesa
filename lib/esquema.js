import { consultar } from './db.js';

const FIN = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
const SENTENCIAS = [
  `CREATE TABLE IF NOT EXISTS planes (
    codigo VARCHAR(20) PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    max_usuarios INT NULL,
    max_mesas INT NULL,
    max_sucursales INT NULL
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS locales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    plan VARCHAR(20) NOT NULL,
    estado ENUM('prueba','activa','pago_pendiente','suspendida','cancelada') NOT NULL DEFAULT 'prueba',
    prueba_hasta DATETIME NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plan) REFERENCES planes(codigo)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NULL,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(190) NOT NULL UNIQUE,
    clave VARCHAR(255) NOT NULL,
    rol ENUM('superadmin','dueno','mozo','cocina') NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (local_id) REFERENCES locales(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS sesiones (
    token CHAR(64) PRIMARY KEY,
    usuario_id INT NOT NULL,
    vence DATETIME NOT NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS intentos_login (
    id INT AUTO_INCREMENT PRIMARY KEY,
    correo VARCHAR(190) NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX por_correo (correo, fecha)
  ) ${FIN}`,
  `INSERT IGNORE INTO planes (codigo, nombre, max_usuarios, max_mesas, max_sucursales) VALUES
    ('estandar', 'Estándar', 3, 15, 1),
    ('premium', 'Premium', 10, NULL, 1),
    ('empresa', 'Empresa', NULL, NULL, NULL)`,
];

export async function crearEsquema() {
  for (const sql of SENTENCIAS) await consultar(sql);
}

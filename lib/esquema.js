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
  `CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    FOREIGN KEY (local_id) REFERENCES locales(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NOT NULL,
    categoria_id INT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    descripcion VARCHAR(400) NOT NULL DEFAULT '',
    precio DECIMAL(12,2) NOT NULL,
    disponible TINYINT(1) NOT NULL DEFAULT 1,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (local_id) REFERENCES locales(id),
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS variantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    extra DECIMAL(12,2) NOT NULL DEFAULT 0,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS fotos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    datos MEDIUMBLOB NOT NULL,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS mesas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NOT NULL,
    nombre VARCHAR(40) NOT NULL,
    token CHAR(32) NOT NULL UNIQUE,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (local_id) REFERENCES locales(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NOT NULL,
    mesa_id INT NOT NULL,
    clave CHAR(32) NOT NULL UNIQUE,
    estado ENUM('nuevo','preparacion','entregado','cobrado','cancelado') NOT NULL DEFAULT 'nuevo',
    nota VARCHAR(300) NOT NULL DEFAULT '',
    total DECIMAL(12,2) NOT NULL,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX por_estado (local_id, estado),
    FOREIGN KEY (local_id) REFERENCES locales(id),
    FOREIGN KEY (mesa_id) REFERENCES mesas(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS pedido_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    variante VARCHAR(80) NOT NULL DEFAULT '',
    cantidad INT NOT NULL,
    precio DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS avisos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    local_id INT NOT NULL,
    mesa_id INT NOT NULL,
    tipo ENUM('mozo','cuenta') NOT NULL,
    atendido TINYINT(1) NOT NULL DEFAULT 0,
    creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX pendientes (local_id, atendido),
    FOREIGN KEY (local_id) REFERENCES locales(id),
    FOREIGN KEY (mesa_id) REFERENCES mesas(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS marcas (
    local_id INT PRIMARY KEY,
    principal CHAR(7) NULL,
    lateral CHAR(7) NULL,
    logo MEDIUMBLOB NULL,
    version INT NOT NULL DEFAULT 0,
    FOREIGN KEY (local_id) REFERENCES locales(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS local_funciones (
    local_id INT NOT NULL,
    funcion VARCHAR(30) NOT NULL,
    PRIMARY KEY (local_id, funcion),
    FOREIGN KEY (local_id) REFERENCES locales(id)
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS ajustes (
    clave VARCHAR(40) PRIMARY KEY,
    valor TEXT NOT NULL
  ) ${FIN}`,
  `CREATE TABLE IF NOT EXISTS suscripciones (
    huella CHAR(64) PRIMARY KEY,
    sesion CHAR(64) NOT NULL,
    datos TEXT NOT NULL,
    FOREIGN KEY (sesion) REFERENCES sesiones(token) ON DELETE CASCADE
  ) ${FIN}`,
  `INSERT IGNORE INTO planes (codigo, nombre, max_usuarios, max_mesas, max_sucursales) VALUES
    ('estandar', 'Estándar', 3, 15, 1),
    ('premium', 'Premium', 10, NULL, 1),
    ('empresa', 'Empresa', NULL, NULL, NULL)`,
];

export async function crearEsquema() {
  for (const sql of SENTENCIAS) await consultar(sql);
  const [{ n }] = await consultar(
    `SELECT COUNT(*) AS n FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'usuarios' AND column_name = 'debe_cambiar'`,
  );
  if (!n) await consultar('ALTER TABLE usuarios ADD COLUMN debe_cambiar TINYINT(1) NOT NULL DEFAULT 0');
}

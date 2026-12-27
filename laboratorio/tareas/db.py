import sqlite3

from flask import current_app, g

ESQUEMA = """
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    nombre TEXT NOT NULL UNIQUE,
    clave_hash TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario', 'admin'))
);
CREATE TABLE IF NOT EXISTS tareas (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    hecha INTEGER NOT NULL DEFAULT 0 CHECK (hecha IN (0, 1))
);
"""


def crear_esquema(ruta):
    conexion = sqlite3.connect(ruta)
    try:
        conexion.executescript(ESQUEMA)
        conexion.commit()
    finally:
        conexion.close()


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["BASE_DATOS"])
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


def cerrar_db(_error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()

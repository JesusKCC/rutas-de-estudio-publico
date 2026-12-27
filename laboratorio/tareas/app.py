import os
import secrets
import sqlite3
from pathlib import Path
from functools import wraps

import click
from flask import Flask, g, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from db import cerrar_db, crear_esquema, get_db

RAIZ = Path(__file__).resolve().parent


def crear_app(configuracion=None):
    app = Flask(__name__)
    app.config.update(
        BASE_DATOS=str(RAIZ / "tareas.db"),
        SECRET_KEY=os.environ.get("TAREAS_CLAVE") or secrets.token_hex(32),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
    )
    if configuracion:
        app.config.update(configuracion)
    crear_esquema(app.config["BASE_DATOS"])
    app.teardown_appcontext(cerrar_db)
    registrar_rutas(app)
    registrar_comandos(app)
    return app


def leer_json():
    """Devuelve el cuerpo JSON si es un objeto; si no, un diccionario vacío."""
    datos = request.get_json(silent=True)
    return datos if isinstance(datos, dict) else {}


def usuario_actual():
    if "usuario" not in g:
        uid = session.get("usuario_id")
        g.usuario = None
        if uid is not None:
            g.usuario = get_db().execute(
                "SELECT id, nombre, rol FROM usuarios WHERE id = ?", (uid,)
            ).fetchone()
    return g.usuario


def requiere_sesion(vista):
    @wraps(vista)
    def envoltorio(*args, **kwargs):
        if usuario_actual() is None:
            return jsonify({"error": "Inicia sesión"}), 401
        return vista(*args, **kwargs)
    return envoltorio


def requiere_administrador(vista):
    @wraps(vista)
    def envoltorio(*args, **kwargs):
        usuario = usuario_actual()
        if usuario is None:
            return jsonify({"error": "Inicia sesión"}), 401
        if usuario["rol"] != "admin":
            return jsonify({"error": "Se necesita el rol admin"}), 403
        return vista(*args, **kwargs)
    return envoltorio


def registrar_rutas(app):
    @app.post("/api/registro")
    def registro():
        datos = leer_json()
        nombre = str(datos.get("nombre", "")).strip()
        clave = str(datos.get("clave", ""))
        if not nombre or len(clave) < 8:
            return jsonify({"error": "Nombre obligatorio y clave de 8 caracteres o más"}), 400
        db = get_db()
        try:
            db.execute(
                "INSERT INTO usuarios (nombre, clave_hash) VALUES (?, ?)",
                (nombre, generate_password_hash(clave)),
            )
            db.commit()
        except sqlite3.IntegrityError:
            return jsonify({"error": "Ese nombre ya existe"}), 409
        return jsonify({"nombre": nombre}), 201

    @app.post("/api/sesion")
    def iniciar_sesion():
        datos = leer_json()
        fila = get_db().execute(
            "SELECT id, clave_hash, rol FROM usuarios WHERE nombre = ?",
            (str(datos.get("nombre", "")),),
        ).fetchone()
        if fila is None or not check_password_hash(fila["clave_hash"], str(datos.get("clave", ""))):
            return jsonify({"error": "Usuario o clave incorrectos"}), 401
        session.clear()
        session["usuario_id"] = fila["id"]
        session["rol"] = fila["rol"]
        return jsonify({"ok": True})

    @app.post("/api/cierre")
    def cerrar_sesion():
        session.clear()
        return jsonify({"ok": True})

    @app.get("/api/tareas")
    @requiere_sesion
    def listar_tareas():
        usuario = usuario_actual()
        db = get_db()
        if usuario["rol"] == "admin":
            filas = db.execute(
                "SELECT t.id, t.titulo, t.hecha, u.nombre AS usuario "
                "FROM tareas t JOIN usuarios u ON u.id = t.usuario_id ORDER BY t.id"
            ).fetchall()
        else:
            filas = db.execute(
                "SELECT id, titulo, hecha FROM tareas WHERE usuario_id = ? ORDER BY id",
                (usuario["id"],),
            ).fetchall()
        return jsonify([dict(f) for f in filas])

    @app.post("/api/tareas")
    @requiere_sesion
    def crear_tarea():
        datos = leer_json()
        titulo = str(datos.get("titulo", "")).strip()
        if not titulo:
            return jsonify({"error": "El título no puede estar vacío"}), 400
        db = get_db()
        cursor = db.execute(
            "INSERT INTO tareas (usuario_id, titulo) VALUES (?, ?)",
            (usuario_actual()["id"], titulo),
        )
        db.commit()
        return jsonify({"id": cursor.lastrowid, "titulo": titulo, "hecha": 0}), 201

    @app.patch("/api/tareas/<int:tarea_id>")
    @requiere_sesion
    def actualizar_tarea(tarea_id):
        usuario = usuario_actual()
        datos = leer_json()
        if not isinstance(datos.get("hecha"), bool):
            return jsonify({"error": "El campo hecha debe ser true o false"}), 400
        hecha = 1 if datos["hecha"] else 0
        db = get_db()
        cursor = db.execute(
            "UPDATE tareas SET hecha = ? WHERE id = ? AND (usuario_id = ? OR ? = 'admin')",
            (hecha, tarea_id, usuario["id"], usuario["rol"]),
        )
        db.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "No encontrada"}), 404
        return jsonify({"id": tarea_id, "hecha": hecha})

    @app.delete("/api/tareas/<int:tarea_id>")
    @requiere_sesion
    def borrar_tarea(tarea_id):
        usuario = usuario_actual()
        db = get_db()
        cursor = db.execute(
            "DELETE FROM tareas WHERE id = ? AND (usuario_id = ? OR ? = 'admin')",
            (tarea_id, usuario["id"], usuario["rol"]),
        )
        db.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "No encontrada"}), 404
        return "", 204

    @app.get("/api/admin/usuarios")
    @requiere_administrador
    def listar_usuarios():
        filas = get_db().execute("SELECT id, nombre, rol FROM usuarios ORDER BY id").fetchall()
        return jsonify([dict(f) for f in filas])


def registrar_comandos(app):
    @app.cli.command("crear-admin")
    @click.argument("nombre")
    def crear_admin(nombre):
        """Crea un usuario con el rol administrador. La clave se pide sin mostrarla."""
        clave = click.prompt("Clave", hide_input=True, confirmation_prompt=True)
        db = get_db()
        db.execute(
            "INSERT INTO usuarios (nombre, clave_hash, rol) VALUES (?, ?, 'admin')",
            (nombre, generate_password_hash(clave)),
        )
        db.commit()
        click.echo(f"Administrador «{nombre}» creado.")


if __name__ == "__main__":
    crear_app().run(host="127.0.0.1", port=5000)

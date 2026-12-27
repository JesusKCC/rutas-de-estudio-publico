import sqlite3

import pytest
from werkzeug.security import check_password_hash, generate_password_hash

from app import crear_app


@pytest.fixture
def app(tmp_path):
    return crear_app({"BASE_DATOS": str(tmp_path / "prueba.db"), "TESTING": True})


@pytest.fixture
def cliente(app):
    return app.test_client()


def registrar(cliente, nombre, clave="clave-segura-1"):
    return cliente.post("/api/registro", json={"nombre": nombre, "clave": clave})


def entrar(cliente, nombre, clave="clave-segura-1"):
    return cliente.post("/api/sesion", json={"nombre": nombre, "clave": clave})


def test_sin_sesion_no_se_ven_tareas(cliente):
    assert cliente.get("/api/tareas").status_code == 401


def test_registro_y_duplicado(cliente):
    assert registrar(cliente, "ana").status_code == 201
    assert registrar(cliente, "ana").status_code == 409


def test_clave_corta_rechazada(cliente):
    assert registrar(cliente, "beto", "corta").status_code == 400


def test_contrasena_guardada_como_hash(app, cliente):
    registrar(cliente, "ana", "clave-segura-1")
    with app.app_context():
        conexion = sqlite3.connect(app.config["BASE_DATOS"])
        (hash_guardado,) = conexion.execute(
            "SELECT clave_hash FROM usuarios WHERE nombre = 'ana'"
        ).fetchone()
        conexion.close()
    assert hash_guardado != "clave-segura-1"
    assert check_password_hash(hash_guardado, "clave-segura-1")


def test_login_incorrecto_no_revela_nada(cliente):
    registrar(cliente, "ana")
    assert entrar(cliente, "ana", "otra-clave-x").status_code == 401
    assert entrar(cliente, "nadie", "clave-segura-1").status_code == 401


def test_usuario_crea_y_lista_sus_tareas(cliente):
    registrar(cliente, "ana")
    entrar(cliente, "ana")
    assert cliente.post("/api/tareas", json={"titulo": "Leer HTTP"}).status_code == 201
    lista = cliente.get("/api/tareas").get_json()
    assert [t["titulo"] for t in lista] == ["Leer HTTP"]


def test_consulta_parametrizada_guarda_el_texto_tal_cual(cliente):
    registrar(cliente, "ana")
    entrar(cliente, "ana")
    maliciosa = "x'); DROP TABLE tareas; --"
    cliente.post("/api/tareas", json={"titulo": maliciosa})
    lista = cliente.get("/api/tareas").get_json()
    assert lista[0]["titulo"] == maliciosa


def test_usuario_no_toca_tareas_ajenas(cliente):
    registrar(cliente, "ana")
    registrar(cliente, "beto")
    entrar(cliente, "ana")
    tarea = cliente.post("/api/tareas", json={"titulo": "Privada"}).get_json()
    cliente.post("/api/cierre")
    entrar(cliente, "beto")
    assert cliente.get("/api/tareas").get_json() == []
    assert cliente.patch(f"/api/tareas/{tarea['id']}", json={"hecha": True}).status_code == 404
    assert cliente.delete(f"/api/tareas/{tarea['id']}").status_code == 404


def test_usuario_no_entra_en_rutas_de_administracion(cliente):
    registrar(cliente, "ana")
    entrar(cliente, "ana")
    assert cliente.get("/api/admin/usuarios").status_code == 403


def test_administrador_ve_todas_las_tareas(app, cliente):
    registrar(cliente, "ana")
    entrar(cliente, "ana")
    cliente.post("/api/tareas", json={"titulo": "De Ana"})
    cliente.post("/api/cierre")
    with app.app_context():
        conexion = sqlite3.connect(app.config["BASE_DATOS"])
        conexion.execute(
            "INSERT INTO usuarios (nombre, clave_hash, rol) VALUES ('root', ?, 'admin')",
            (generate_password_hash("clave-segura-1"),),
        )
        conexion.commit()
        conexion.close()
    entrar(cliente, "root")
    lista = cliente.get("/api/tareas").get_json()
    assert lista[0]["usuario"] == "ana"
    assert cliente.get("/api/admin/usuarios").status_code == 200


def test_comando_crear_admin(app):
    runner = app.test_cli_runner()
    resultado = runner.invoke(args=["crear-admin", "root"], input="clave-admin-1\nclave-admin-1\n")
    assert resultado.exit_code == 0
    conexion = sqlite3.connect(app.config["BASE_DATOS"])
    (rol,) = conexion.execute("SELECT rol FROM usuarios WHERE nombre = 'root'").fetchone()
    conexion.close()
    assert rol == "admin"


def test_json_que_no_es_objeto_no_rompe_la_app(cliente):
    assert cliente.post("/api/registro", json=["ana"]).status_code == 400
    assert cliente.post("/api/sesion", json="ana").status_code == 401
    registrar(cliente, "ana")
    entrar(cliente, "ana")
    assert cliente.post("/api/tareas", json=[1, 2]).status_code == 400

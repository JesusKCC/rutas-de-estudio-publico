# tareas

Gestor de tareas del nivel 1 de Seguridad de Apps. Usa Flask y SQLite (`sqlite3`), con inicio de sesión y dos roles: `usuario` y `admin`.

La app escucha solo en `127.0.0.1`, puerto 5000. Úsala solo en tu laboratorio.

## Arrancar en Linux (ubuntu o kali)

    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    flask --app "app:crear_app" run --port 5000

## Arrancar en Windows (PowerShell)

    py -m venv .venv
    .venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    flask --app "app:crear_app" run --port 5000

## Crear un administrador

    flask --app "app:crear_app" crear-admin NOMBRE

El comando pide la clave sin mostrarla.

## Pruebas

    python -m pytest -v

## Notas

- La clave de las cookies sale de la variable `TAREAS_CLAVE`. Si no existe, se genera al arrancar y las sesiones se pierden al reiniciar.
- `tareas.db` se crea al arrancar. No la subas a Git.

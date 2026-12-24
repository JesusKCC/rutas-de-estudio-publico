# Crea en el escritorio el acceso "Ciberruta".
# Abre index.html en una ventana propia de Edge y guarda el progreso en .\perfil-estudio,
# separado del navegador de diario (borrar el historial no lo afecta).
# Uso: powershell -ExecutionPolicy Bypass -File scripts\crear-acceso.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent

$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
          "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
        Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'No se ha podido localizar Microsoft Edge.' }

# Icono: la línea de ruta con la posición actual en ámbar.
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 256, 256
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([System.Drawing.ColorTranslator]::FromHtml('#0B5D5E'))
$blanco = [System.Drawing.ColorTranslator]::FromHtml('#F3F5F4')
$pincel = New-Object System.Drawing.SolidBrush $blanco
$ambar = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#F0B429'))
$trazo = New-Object System.Drawing.Pen $blanco, 16
$g.DrawLine($trazo, 128, 44, 128, 212)
$g.FillEllipse($pincel, 100, 24, 56, 56)
$g.FillEllipse($ambar, 88, 88, 80, 80)
$g.FillEllipse($pincel, 100, 176, 56, 56)
$png = New-Object System.IO.MemoryStream
$bmp.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

# Un .ico puede contener directamente un PNG: cabecera de 22 bytes + datos.
$datos = $png.ToArray()
$ico = New-Object System.IO.MemoryStream
$w = New-Object System.IO.BinaryWriter $ico
$w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]1)
$w.Write([byte[]](0, 0, 0, 0)); $w.Write([uint16]1); $w.Write([uint16]32)
$w.Write([uint32]$datos.Length); $w.Write([uint32]22); $w.Write($datos)
$w.Flush()
$rutaIco = Join-Path $raiz 'ciberruta.ico'
[System.IO.File]::WriteAllBytes($rutaIco, $ico.ToArray())

$pagina = ([Uri](Join-Path $raiz 'index.html')).AbsoluteUri
$perfil = Join-Path $raiz 'perfil-estudio'
$destino = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Ciberruta.lnk'

$acceso = (New-Object -ComObject WScript.Shell).CreateShortcut($destino)
$acceso.TargetPath = $edge
$acceso.Arguments = "--app=`"$pagina`" --user-data-dir=`"$perfil`" --no-first-run --no-default-browser-check"
$acceso.WorkingDirectory = $raiz
$acceso.IconLocation = "$rutaIco,0"
$acceso.Description = 'Ciberruta: estudiar ciberseguridad'
$acceso.Save()
Write-Output "Acceso creado: $destino"

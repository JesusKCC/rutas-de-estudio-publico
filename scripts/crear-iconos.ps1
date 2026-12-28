# Dibuja los iconos de la aplicacion movil en .\iconos, con el mismo motivo que ciberruta.ico.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\crear-iconos.ps1
$ErrorActionPreference = 'Stop'
$destino = Join-Path (Split-Path $PSScriptRoot -Parent) 'iconos'
New-Item -ItemType Directory -Force $destino | Out-Null
Add-Type -AssemblyName System.Drawing
$html = { param($c) [System.Drawing.ColorTranslator]::FromHtml($c) }

function New-Icono($nombre, $lado, $escala) {
  $bmp = New-Object System.Drawing.Bitmap $lado, $lado
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear((& $html '#0B5D5E'))
  # Lienzo de 256 centrado; la escala deja margen para que Android recorte la forma
  $g.TranslateTransform($lado / 2, $lado / 2)
  $g.ScaleTransform($lado / 256 * $escala, $lado / 256 * $escala)
  $g.TranslateTransform(-128, -128)
  $blanco = New-Object System.Drawing.SolidBrush (& $html '#F3F5F4')
  $ambar = New-Object System.Drawing.SolidBrush (& $html '#F0B429')
  $trazo = New-Object System.Drawing.Pen (& $html '#F3F5F4'), 16
  $g.DrawLine($trazo, 128, 44, 128, 212)
  $g.FillEllipse($blanco, 100, 24, 56, 56)
  $g.FillEllipse($ambar, 88, 88, 80, 80)
  $g.FillEllipse($blanco, 100, 176, 56, 56)
  $bmp.Save((Join-Path $destino $nombre), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

New-Icono 'icono-192.png' 192 0.9
New-Icono 'icono-512.png' 512 0.9
New-Icono 'icono-relleno-512.png' 512 0.72
New-Icono 'icono-apple-180.png' 180 0.8

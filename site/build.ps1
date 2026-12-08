# Zabalí rozšíření do site/eduhack.zip (uvnitř složka EduHack/, kterou uživatel vybere v "Načíst rozbalené").
# .NET místo Compress-Archive: PS 5.1 ukládá cesty s '\', což na macOS/Linuxu rozbije rozbalení.
$root = Split-Path $PSScriptRoot -Parent
$zip = Join-Path $PSScriptRoot 'eduhack.zip'
$files = 'manifest.json', 'settings.js', 'content.js', 'bypass.js', 'popup.html', 'popup.js',
         'logo16.png', 'logo48.png', 'logo128.png'

Remove-Item $zip -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  foreach ($f in $files) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $root $f), "EduHack/$f", 'Optimal') | Out-Null
  }
} finally { $archive.Dispose() }
Copy-Item (Join-Path $root 'logo128.png') (Join-Path $PSScriptRoot 'logo.png')
Write-Output "site/eduhack.zip hotovo"

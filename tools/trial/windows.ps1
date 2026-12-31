# For one trial only: what people see on a Windows computer that has downloaded the app.
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force pictures | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Photograph($name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bitmap = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $bitmap.Save((Join-Path (Resolve-Path pictures) "$name.jpg"), [System.Drawing.Imaging.ImageFormat]::Jpeg)
  Write-Output "$name $($b.Width)x$($b.Height)"
}
(Get-CimInstance Win32_OperatingSystem).Caption
$setup = (Get-ChildItem apps/play/src-tauri/target -Recurse -Filter '*-setup.exe' | Select-Object -First 1).FullName
$file = Join-Path $env:USERPROFILE 'Downloads\Zero1-Play-Windows.exe'
New-Item -ItemType Directory -Force (Split-Path $file) | Out-Null
Copy-Item $setup $file
Set-Content -Path $file -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3`r`nHostUrl=https://github.com/"
Get-AuthenticodeSignature $file | Format-List Status, StatusMessage
$explorer = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer'
Get-ItemProperty $explorer -Name SmartScreenEnabled -ErrorAction SilentlyContinue | Format-List SmartScreenEnabled
Set-ItemProperty $explorer -Name SmartScreenEnabled -Value 'Warn'
New-Item -Force 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' | Out-Null
Set-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name EnableSmartScreen -Value 1 -Type DWord
Set-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name ShellSmartScreenLevel -Value 'Warn'
Start-Process explorer.exe -ArgumentList "`"$file`""
Start-Sleep 20
Photograph 'w1-start'
$keys = New-Object -ComObject WScript.Shell
Get-Process | Where-Object { $_.MainWindowTitle } | ForEach-Object { "$($_.ProcessName): $($_.MainWindowTitle)" }
# The pages of the installer, one after the other.
foreach ($page in 1..6) {
  $keys.SendKeys('{ENTER}')
  Start-Sleep 5
  Photograph "w2-page-$page"
}
Start-Sleep 10
Photograph 'w3-end'
Get-Process | Where-Object { $_.MainWindowTitle } | ForEach-Object { "$($_.ProcessName): $($_.MainWindowTitle)" }
Get-ChildItem "$env:USERPROFILE\Desktop", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs" -Recurse -Filter '*Zero1*' | ForEach-Object FullName
exit 0

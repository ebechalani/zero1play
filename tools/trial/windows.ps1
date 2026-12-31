# For one trial only: how the app starts on a Windows computer, and what its installer shows.
param($installers)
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
function Look($name) {
  Photograph $name
  Get-Process | Where-Object { $_.MainWindowTitle } | ForEach-Object { "  window $($_.ProcessName): $($_.MainWindowTitle)" }
  Get-CimInstance Win32_Process -Filter "Name='zero1-play.exe'" | ForEach-Object { "  $($_.ProcessId) $($_.CommandLine)" }
  Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' } | ForEach-Object { "  $($_.ProcessId) $($_.CommandLine)" }
  Get-NetTCPConnection -State Listen -LocalPort 9222 -ErrorAction SilentlyContinue | ForEach-Object { "  listens $($_.LocalAddress):$($_.LocalPort) $($_.OwningProcess)" }
}
"administrator: " + ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
foreach ($place in 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients', 'HKCU:\Software\Microsoft\EdgeUpdate\Clients') {
  "WebView2 in ${place}: " + (Get-ItemProperty "$place\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" -ErrorAction SilentlyContinue).pv
}
$setup = (Get-ChildItem $installers -Recurse -Filter '*-setup.exe' | Select-Object -First 1).FullName
Measure-Command { Start-Process $setup -ArgumentList '/S' -Wait } | ForEach-Object { "installed in $($_.TotalSeconds) seconds" }
$folder = Join-Path $env:LOCALAPPDATA 'Zero1 Play'
Get-ChildItem $folder | ForEach-Object { "$($_.Name) $($_.Length)" }
$program = Join-Path $folder 'zero1-play.exe'

"--- plain"
Start-Process $program
Start-Sleep 20
Look 'w1-plain'
taskkill /IM zero1-play.exe
Start-Sleep 5

"--- asked by a variable"
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9222'
Start-Process $program
Start-Sleep 20
Look 'w2-variable'
taskkill /IM zero1-play.exe
Start-Sleep 5
Remove-Item Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS

"--- asked by the settings of the computer"
$policy = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
New-Item -Force $policy | Out-Null
Set-ItemProperty $policy -Name 'zero1-play.exe' -Value '--remote-debugging-port=9222'
Start-Process $program
Start-Sleep 20
Look 'w3-settings'
taskkill /IM zero1-play.exe
Start-Sleep 5

"--- complaints of Windows"
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Level = 1, 2; StartTime = (Get-Date).AddMinutes(-10) } -ErrorAction SilentlyContinue | Select-Object -First 5 | ForEach-Object { "$($_.TimeCreated) $($_.ProviderName) $($_.Message)".Substring(0, 400) }

"--- the installer"
Start-Process (Join-Path $folder 'uninstall.exe') -ArgumentList '/S' -Wait
Start-Sleep 5
Start-Process $setup
Start-Sleep 6
Photograph 'w4-page-0'
$keys = New-Object -ComObject WScript.Shell
foreach ($page in 1..6) {
  $keys.SendKeys('{ENTER}')
  Start-Sleep 6
  Photograph "w4-page-$page"
}
Get-ChildItem "$env:USERPROFILE\Desktop", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs" -Recurse -Filter '*Zero1*' | ForEach-Object FullName
exit 0

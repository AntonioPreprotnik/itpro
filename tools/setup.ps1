# Checks every tool ITpro needs, installs what is missing or too old, and connects Blender and Godot to Claude Code.
# Claude Code runs it, not the person. Safe to run again: it changes only what isn't right yet.
#   powershell -ExecutionPolicy RemoteSigned -File tools/setup.ps1              check and install
#   powershell -ExecutionPolicy RemoteSigned -File tools/setup.ps1 -Check       only look
#   powershell -ExecutionPolicy RemoteSigned -File tools/setup.ps1 -Templates   also what the Windows export needs (1.2 GB)
param([switch]$Check, [switch]$Templates)
$ErrorActionPreference = 'Continue'
$GodotMcp = 'godot-mcp-runtime@4.0.1'
$BlenderMcp = 'mcp-for-blender@2.7.1'
$root = Split-Path -Parent $PSScriptRoot
$script:bad = @()
$script:restart = $false

function Say($state, $name, $text) { Write-Output ('{0,-5} {1,-14} {2}' -f $state, $name, $text) }

# A program installed a moment ago isn't in the PATH of this window yet
function Update-Path {
  $new = @([Environment]::GetEnvironmentVariable('Path', 'Machine'), [Environment]::GetEnvironmentVariable('Path', 'User')) | Where-Object { $_ }
  if ($new) { $env:Path = (@($env:Path) + $new) -join [IO.Path]::PathSeparator }
}

# First number like 1.2.3 in a text, or null
function Get-Number($text) { if ("$text" -match '(\d+)\.(\d+)(\.(\d+))?') { return [version]$Matches[0] } }

function Get-Output($exe, $arguments) {
  if (-not $exe -or -not (Get-Command $exe -ErrorAction SilentlyContinue)) { return $null }
  return (& $exe @arguments 2>$null | Out-String)
}

function Find-Godot {
  $found = @($env:GODOT_PATH, [Environment]::GetEnvironmentVariable('GODOT_PATH', 'User'))
  # The real file, not the link of winget: Godot looks for its C# parts in its own folder
  foreach ($base in "$env:LOCALAPPDATA/Microsoft/WinGet/Packages", "$env:ProgramFiles/WinGet/Packages") {
    $found += Get-ChildItem -Path "$base/GodotEngine.GodotEngine.Mono*" -Recurse -Filter 'Godot_v*_console.exe' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
  }
  $best = $null
  foreach ($exe in $found | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique) {
    $text = Get-Output $exe @('--version')
    if ($text -notmatch 'mono') { continue }
    $n = Get-Number $text
    if (-not $best -or $n -gt $best.Number) { $best = @{ Path = $exe; Number = $n; Text = $text.Trim() } }
  }
  return $best
}

function Find-Blender {
  $found = @($env:BLENDER_PATH, [Environment]::GetEnvironmentVariable('BLENDER_PATH', 'User'))
  $found += Get-ChildItem -Path "$env:ProgramFiles/Blender Foundation" -Recurse -Depth 1 -Filter 'blender.exe' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
  $best = $null
  foreach ($exe in $found | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique) {
    $n = Get-Number (Get-Output $exe @('--version'))
    if ($n -and (-not $best -or $n -gt $best.Number)) { $best = @{ Path = $exe; Number = $n; Text = "$n" } }
  }
  return $best
}

function Find-Sdk {
  $all = "$(Get-Output 'dotnet' @('--list-sdks'))" -split "`n" | ForEach-Object { Get-Number $_ } | Where-Object { $_ } | Sort-Object
  if ($all) { $n = @($all)[-1]; return @{ Path = 'dotnet'; Number = $n; Text = "$n" } }
}

function Find-Program($exe, $arguments) {
  $n = Get-Number (Get-Output $exe $arguments)
  if ($n) { return @{ Path = $exe; Number = $n; Text = "$n" } }
}

function Need($name, $id, $least, $find) {
  $have = & $find
  if ($have -and $have.Number -ge [version]$least) { Say 'ok' $name $have.Text; return $have }
  $why = 'missing'; if ($have) { $why = "$($have.Text) is too old, needs $least" }
  if ($Check) { Say 'NO' $name $why; $script:bad += $name; return }
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { Say 'NO' $name "$why. winget is missing: install 'App Installer' from the Microsoft Store"; $script:bad += $name; return }
  Say '...' $name "$why, installing $id"
  $log = & winget install --id $id --exact --source winget --silent --disable-interactivity --accept-package-agreements --accept-source-agreements 2>&1 | Out-String
  Update-Path
  $have = & $find
  if ($have -and $have.Number -ge [version]$least) { Say 'ok' $name "$($have.Text), just installed"; $script:restart = $true; return $have }
  Say 'NO' $name "installing $id did not work"; $script:bad += $name
  $log -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_.Length -gt 5 -and $_ -match '[A-Za-z]{3}' } | Select-Object -Last 4 | ForEach-Object { "      winget: $_" }
}

function Save-Variable($name, $value) {
  if ($Check -or -not $value -or [Environment]::GetEnvironmentVariable($name, 'User') -eq $value) { return }
  [Environment]::SetEnvironmentVariable($name, $value, 'User'); $script:restart = $true
}

# ---------- programs ----------
Update-Path
# Need writes its lines and gives the program back, so split the two
function Run-Need { $r = Need @args; foreach ($x in @($r)) { if ($x -is [string]) { Write-Host $x } else { $x } } }

$null    = Run-Need 'Git' 'Git.Git' '2.30' { Find-Program 'git' @('--version') }
$null    = Run-Need 'Git LFS' 'GitHub.GitLFS' '3.0' { Find-Program 'git' @('lfs', 'version') }
$null    = Run-Need 'Node.js' 'OpenJS.NodeJS.LTS' '20.0' { Find-Program 'node' @('--version') }
$null    = Run-Need '.NET SDK' 'Microsoft.DotNet.SDK.10' '10.0' { Find-Sdk }
$null    = Run-Need 'uv' 'astral-sh.uv' '0.4' { Find-Program 'uv' @('--version') }
$godot   = Run-Need 'Godot .NET' 'GodotEngine.GodotEngine.Mono' '4.8' { Find-Godot }
$blender = Run-Need 'Blender' 'BlenderFoundation.Blender' '4.2' { Find-Blender }

if ($godot) { Save-Variable 'GODOT_PATH' $godot.Path }
if ($blender) { Save-Variable 'BLENDER_PATH' $blender.Path }

# ---------- Git LFS in this repository ----------
if (-not $Check -and $script:bad -notcontains 'Git LFS') { Push-Location $root; & git lfs install --local 2>$null | Out-Null; Pop-Location }

# ---------- add-on for Blender ----------
if ($blender) {
  $folder = "$env:APPDATA/Blender Foundation/Blender/$($blender.Number.Major).$($blender.Number.Minor)/scripts/addons"
  $python = @'
import addon_utils, bpy
ok = False
for m in addon_utils.modules(refresh=True):
    if addon_utils.module_bl_info(m).get('name') in ('MCP for Blender', 'Blender MCP'):
        ok = addon_utils.check(m.__name__)[0]
        if not ok and SWITCH_ON:
            ok = addon_utils.enable(m.__name__, default_set=True) is not None
            bpy.ops.wm.save_userpref()
        break
print('ITPRO_ADDON', ok)
'@
  function Test-Addon($switchOn) {
    $file = Join-Path ([IO.Path]::GetTempPath()) 'itpro_addon.py'
    [IO.File]::WriteAllText($file, $python.Replace('SWITCH_ON', $switchOn))
    return ("$(Get-Output $blender.Path @('--background', '--python', $file))" -match 'ITPRO_ADDON True')
  }
  if (Test-Addon 'False') { Say 'ok' 'Blender add-on' 'switched on' }
  elseif ($Check) { Say 'NO' 'Blender add-on' 'missing or switched off'; $script:bad += 'Blender add-on' }
  elseif (Get-Process blender -ErrorAction SilentlyContinue) { Say 'NO' 'Blender add-on' 'Blender is open. Close it and run this again'; $script:bad += 'Blender add-on' }
  else {
    & uvx $BlenderMcp install-addon --addons-dir $folder 2>$null | Out-Null
    if (Test-Addon 'True') { Say 'ok' 'Blender add-on' 'just installed' } else { Say 'NO' 'Blender add-on' 'installing did not work'; $script:bad += 'Blender add-on' }
  }
}

# ---------- connections for Claude Code ----------
# .mcp.json holds paths of this PC, so Git ignores it
$file = Join-Path $root '.mcp.json'
if ($godot -and $blender) {
  $want = [ordered]@{ mcpServers = [ordered]@{
      godot   = [ordered]@{ command = 'cmd'; args = @('/c', 'npx', '-y', $GodotMcp); env = [ordered]@{ GODOT_PATH = $godot.Path } }
      blender = [ordered]@{ command = 'cmd'; args = @('/c', 'uvx', $BlenderMcp); env = [ordered]@{ BLENDER_MCP_SAFE_MODE = '1'; DISABLE_TELEMETRY = 'true' } }
      context7 = [ordered]@{ type = 'http'; url = 'https://mcp.context7.com/mcp' }
    } } | ConvertTo-Json -Depth 6
  $have = ''; if (Test-Path $file) { $have = [IO.File]::ReadAllText($file) }
  if ($have -eq $want) { Say 'ok' 'Connections' '.mcp.json' }
  elseif ($Check) { Say 'NO' 'Connections' '.mcp.json is missing or different'; $script:bad += 'Connections' }
  else { [IO.File]::WriteAllText($file, $want); $script:restart = $true; Say 'ok' 'Connections' '.mcp.json just written' }
}

# ---------- C# check for Claude Code ----------
# Shows mistakes right after an edit. The game can be built without it, so a failure here never stops the setup
function Find-CsharpLs {
  $list = "$(Get-Output 'dotnet' @('tool', 'list', '--global'))"
  if ($list -match '(?m)^csharp-ls\s+(\S+)') { return $Matches[1] }
}
$plugin = 'csharp-lsp@claude-plugins-official'
$sdk = Find-Sdk
if ($sdk -and $sdk.Number -ge [version]'10.0') {
  Push-Location $root
  $new = $false
  if (-not $Check -and -not (Find-CsharpLs)) { & dotnet tool install --global csharp-ls 2>$null | Out-Null; Update-Path; $new = $true }
  $server = Find-CsharpLs
  $hasClaude = [bool](Get-Command claude -ErrorAction SilentlyContinue)
  # The list also names plugins that are installed only for another folder
  function Test-Plugin {
    try { $all = "$(Get-Output 'claude' @('plugin', 'list', '--json'))" | ConvertFrom-Json } catch { return $false }
    $here = "$root" -replace '\\', '/'
    return [bool]($all | Where-Object { $_.id -eq $plugin -and $_.installPath -and ($_.scope -eq 'user' -or ("$($_.projectPath)" -replace '\\', '/') -eq $here) })
  }
  $have = $hasClaude -and (Test-Plugin)
  if ($hasClaude -and $server -and -not $Check -and -not $have) {
    & claude plugin marketplace add anthropics/claude-plugins-official 2>$null | Out-Null
    & claude plugin install $plugin --scope project 2>$null | Out-Null
    $have = Test-Plugin; $new = $true
  }
  if ($server -and $have) { Say 'ok' 'C# check' "csharp-ls $server"; if ($new) { $script:restart = $true } }
  elseif (-not $server) { Say '-' 'C# check' 'csharp-ls is missing. Not needed, dotnet build finds the same mistakes' }
  elseif (-not $hasClaude) { Say '-' 'C# check' 'the command claude is missing here, so the plugin was not installed. Not needed, dotnet build finds the same mistakes' }
  else { Say '-' 'C# check' 'the plugin is missing. Not needed, dotnet build finds the same mistakes' }
  Pop-Location
}

# ---------- templates for the Windows export ----------
if ($Templates -and $godot -and $godot.Text -match '^(\d+\.\d+(\.\d+)?)\.([a-z0-9]+)\.mono') {
  $v = $Matches[1]; $state = $Matches[3]; $target = "$env:APPDATA/Godot/export_templates/$v.$state.mono"
  if (Test-Path "$target/version.txt") { Say 'ok' 'Templates' "$v.$state" }
  elseif ($Check) { Say 'NO' 'Templates' 'missing'; $script:bad += 'Templates' }
  else {
    Say '...' 'Templates' 'downloading 1.2 GB'
    $temp = Join-Path ([IO.Path]::GetTempPath()) 'itpro_templates'
    New-Item -ItemType Directory -Force $temp, $target | Out-Null
    & curl.exe -L --fail --silent --show-error -o "$temp/t.zip" "https://github.com/godotengine/godot/releases/download/$v-$state/Godot_v$v-${state}_mono_export_templates.tpz"
    & tar.exe -xf "$temp/t.zip" -C $temp
    Copy-Item "$temp/templates/*" $target -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item $temp -Recurse -Force
    if (Test-Path "$target/version.txt") { Say 'ok' 'Templates' "$v.$state, just installed" } else { Say 'NO' 'Templates' 'download did not work'; $script:bad += 'Templates' }
  }
}

Write-Output ''
if ($script:bad) { Write-Output "NOT READY: $($script:bad -join ', ')"; exit 1 }
if ($script:restart) { Write-Output 'READY AFTER A RESTART of Claude Code (close the window or app completely, open it again)'; exit 0 }
Write-Output 'READY'

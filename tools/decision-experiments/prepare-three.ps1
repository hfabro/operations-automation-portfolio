$ErrorActionPreference = 'Stop'
$packageDir = Join-Path (Resolve-Path "$PSScriptRoot/../..") 'tmp/three-0.187.0'
New-Item -ItemType Directory -Force -Path $packageDir | Out-Null
$archive = Join-Path $packageDir 'three.tgz'
Invoke-WebRequest -Uri 'https://registry.npmjs.org/three/-/three-0.187.0.tgz' -OutFile $archive
$sha = [System.Security.Cryptography.SHA512]::Create()
$stream = [System.IO.File]::OpenRead($archive)
try { $integrity = [Convert]::ToBase64String($sha.ComputeHash($stream)) } finally { $stream.Dispose(); $sha.Dispose() }
if ($integrity -ne 'Qiu7R+Cmh8CstZsY1uJOSWnVlfo7ZtNLV7mF8Jltk3LB3AtDu9cRZlcnRKkAk8Y4z6KKw35z7Y7Urd7jWY8etA==') {
  throw 'Three.js archive integrity check failed.'
}
tar -xf $archive -C $packageDir package/build/three.module.js package/build/three.core.js package/LICENSE
if ($LASTEXITCODE -ne 0) { throw 'Unable to extract the verified Three.js modules.' }
Remove-Item -LiteralPath $archive
Get-Item -LiteralPath "$packageDir/package/build/three.module.js","$packageDir/package/build/three.core.js" | Select-Object Name,Length

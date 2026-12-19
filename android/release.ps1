# Run with PowerShell 7. The password is protected by Windows DPAPI for this user.
$ErrorActionPreference = "Stop"
$keys = Join-Path $HOME ".android/tahano-release"
$store = Join-Path $keys "tahano.p12"
$secret = Join-Path $keys "password.dpapi"
if (!(Test-Path $keys)) {
    New-Item -ItemType Directory $keys | Out-Null
    $random = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(36))
    $random | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret
    $env:TAHANO_PASSWORD = $random
    & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -alias tahano -keystore $store -storetype PKCS12 -keyalg RSA -keysize 3072 -validity 12000 -storepass:env TAHANO_PASSWORD -dname "CN=Tahano Dai Chien"
    if ($LASTEXITCODE) { throw "keytool failed" }
}
if (!(Test-Path $store)) { throw "Restore the existing signing key first." }
Push-Location $PSScriptRoot
try {
    $env:TAHANO_STORE = $store
    $env:TAHANO_PASSWORD = Get-Content $secret | ConvertTo-SecureString | ConvertFrom-SecureString -AsPlainText
    ./gradlew.bat assembleDebug assembleRelease --console plain --max-workers=3
    if ($LASTEXITCODE) { throw "Gradle failed" }
} finally {
    Remove-Item Env:TAHANO_PASSWORD,Env:TAHANO_STORE -ErrorAction SilentlyContinue
    Pop-Location
}

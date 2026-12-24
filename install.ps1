$ErrorActionPreference = 'Stop'
$tmp = Join-Path $env:TEMP ('infographic-cards-' + [guid]::NewGuid().ToString('N'))
try {
  git clone --depth 1 https://github.com/RZX00/infographic-cards.git $tmp
  $targets = @(
    (Join-Path $HOME '.claude\skills'),
    (Join-Path $HOME '.agents\skills'),
    (Join-Path $HOME '.codex\skills')
  )
  foreach ($t in $targets) {
    if ((Test-Path $t) -or ($t -like '*\.claude\skills')) {
      New-Item -ItemType Directory -Force -Path $t | Out-Null
      $dst = Join-Path $t 'infographic-cards'
      if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
      Copy-Item -Recurse -Force (Join-Path $tmp 'skills\infographic-cards') $dst
      Write-Host "Installed to $dst"
    }
  }
} finally {
  if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
}

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

# Builds the Google Play store graphics from the phone captures in play/raw/:
# the 1024x500 feature graphic and the 16:9 (1920x1080) phone screenshots.
#
#   node tools/make-play-screenshots.js
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/make-play-assets.ps1

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$playDir = Join-Path $repoRoot 'play'
$rawDir = Join-Path $playDir 'raw'
$iconPath = Join-Path $repoRoot 'assets\icon-512.png'
New-Item -ItemType Directory -Path $playDir -Force | Out-Null

$navy = [System.Drawing.Color]::FromArgb(11, 37, 69)
$indigo = [System.Drawing.Color]::FromArgb(76, 29, 149)
$violet = [System.Drawing.Color]::FromArgb(124, 58, 237)
$gold = [System.Drawing.Color]::FromArgb(245, 166, 35)
$ice = [System.Drawing.Color]::FromArgb(207, 224, 238)
$white = [System.Drawing.Color]::White

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  return @($bmp, $g)
}

function Fill-BrandBackground($g, [int]$w, [int]$h) {
  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, $navy, $indigo, 28.0
  $g.FillRectangle($brush, $rect)
  $brush.Dispose()

  # A soft violet glow in the upper right, so the background is not flat.
  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glow.AddEllipse(($w - 760), (-220), 900, 900)
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush $glow
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(90, 124, 58, 237)
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 124, 58, 237))
  $g.FillEllipse($glowBrush, ($w - 760), (-220), 900, 900)
  $glowBrush.Dispose()
  $glow.Dispose()
}

function New-RoundedPath([int]$x, [int]$y, [int]$w, [int]$h, [int]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc(($x + $w - $d), $y, $d, $d, 270, 90)
  $p.AddArc(($x + $w - $d), ($y + $h - $d), $d, $d, 0, 90)
  $p.AddArc($x, ($y + $h - $d), $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Draw-Text($g, [string]$text, [string]$fontName, [float]$size, [System.Drawing.FontStyle]$style, [System.Drawing.Color]$color, [int]$x, [int]$y) {
  $font = New-Object System.Drawing.Font $fontName, $size, $style, ([System.Drawing.GraphicsUnit]::Pixel)
  $brush = New-Object System.Drawing.SolidBrush $color
  $g.DrawString($text, $font, $brush, $x, $y)
  $brush.Dispose()
  $font.Dispose()
}

# ------------------------------------------------------------------ feature graphic
$w = 1024
$h = 500
$canvas = New-Canvas $w $h
$bmp = $canvas[0]
$g = $canvas[1]
Fill-BrandBackground $g $w $h

# The app icon on a light tile, so it reads against the dark background.
$tile = New-RoundedPath 70 80 340 340 86
$tileBrush = New-Object System.Drawing.SolidBrush $white
$g.FillPath($tileBrush, $tile)
$tileBrush.Dispose()
$icon = [System.Drawing.Image]::FromFile($iconPath)
$g.DrawImage($icon, (New-Object System.Drawing.Rectangle 90, 100, 300, 300))
$icon.Dispose()

Draw-Text $g 'Ethiopian Grade 12' 'Segoe UI' 44 ([System.Drawing.FontStyle]::Bold) $white 460 120
Draw-Text $g 'Entrance Exam' 'Segoe UI' 52 ([System.Drawing.FontStyle]::Bold) $gold 460 172
Draw-Text $g 'Free practice for Ethiopia''s university entrance exam' 'Segoe UI' 21 ([System.Drawing.FontStyle]::Regular) $ice 460 246

# A thin gold rule and the four things the app offers.
$rule = New-Object System.Drawing.SolidBrush $gold
$g.FillRectangle($rule, 460, 292, 90, 3)
$rule.Dispose()
Draw-Text $g '10 subjects   •   Mock exams   •   Revision and adaptive practice' 'Segoe UI' 17 ([System.Drawing.FontStyle]::Regular) $ice 460 306
Draw-Text $g 'Works offline   •   No sign-up   •   Free, no ads' 'Segoe UI' 17 ([System.Drawing.FontStyle]::Regular) $gold 460 336

$featurePath = Join-Path $playDir 'feature-graphic-1024x500.png'
$bmp.Save($featurePath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Output "wrote play/feature-graphic-1024x500.png"

# ------------------------------------------------------------------ phone screenshots
$shots = @(
  @{ raw = '01-home.png'; out = 'phone-01-home.png' },
  @{ raw = '02-question.png'; out = 'phone-02-question.png' },
  @{ raw = '03-dashboard.png'; out = 'phone-03-dashboard.png' },
  @{ raw = '04-mock-exam.png'; out = 'phone-04-mock-exam.png' }
)

foreach ($s in $shots) {
  $rawPath = Join-Path $rawDir $s.raw
  if (-not (Test-Path $rawPath)) {
    Write-Output ("skipped " + $s.out + " (missing " + $s.raw + ")")
    continue
  }
  $canvas = New-Canvas 1920 1080
  $bmp = $canvas[0]
  $g = $canvas[1]
  Fill-BrandBackground $g 1920 1080

  $shot = [System.Drawing.Image]::FromFile($rawPath)
  $phoneH = 1000
  $phoneW = [int][Math]::Round($phoneH * $shot.Width / $shot.Height)
  $phoneX = [int][Math]::Round((1920 - $phoneW) / 2)
  $phoneY = 40

  # A soft shadow behind the phone, then the screen itself in a rounded frame.
  for ($i = 8; $i -ge 1; $i--) {
    $shadow = New-RoundedPath ($phoneX - $i) ($phoneY - $i + 6) ($phoneW + 2 * $i) ($phoneH + 2 * $i) (36 + $i)
    $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(10, 0, 0, 0))
    $g.FillPath($shadowBrush, $shadow)
    $shadowBrush.Dispose()
    $shadow.Dispose()
  }

  $frame = New-RoundedPath $phoneX $phoneY $phoneW $phoneH 36
  $g.SetClip($frame)
  $g.DrawImage($shot, (New-Object System.Drawing.Rectangle $phoneX, $phoneY, $phoneW, $phoneH))
  $g.ResetClip()
  $border = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(70, 255, 255, 255)), 3
  $g.DrawPath($border, $frame)
  $border.Dispose()
  $frame.Dispose()
  $shot.Dispose()

  $outPath = Join-Path $playDir $s.out
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Output ("wrote play/" + $s.out)
}

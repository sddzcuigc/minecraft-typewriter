$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$out=Join-Path $PSScriptRoot '../dist/courses'
$temp=Join-Path $env:TEMP ('writing-lessons-'+[guid]::NewGuid())
New-Item -ItemType Directory $temp | Out-Null
$raw=Get-Content (Join-Path $out 'lessons.js') -Raw -Encoding utf8
$lessons=ConvertFrom-Json ($raw.Substring($raw.IndexOf('=')+1).Trim().TrimEnd(';'))
$token=New-Object -ComObject SAPI.SpObjectToken
$token.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech\Voices\Tokens\TTS_MS_ZH-CN_HUIHUI_11.0')
$voice=New-Object -ComObject SAPI.SpVoice
$voice.Voice=$token
$voice.Rate=1
$face='Microsoft YaHei'
function Brush($hex){ [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($hex)) }
$ink=Brush '#193b35'
$green=Brush '#2b776b'
$white=Brush '#ffffff'
$gold=Brush '#eec667'
$stages='一起想','看示范','拆开看','轮到你'
for($i=0;$i -lt $lessons.Count;$i++){
 $unit=$lessons[$i]
 $clips=@()
 for($j=0;$j -lt 4;$j++){
  $base=Join-Path $temp "$i-$j"
  $speech=$unit[2+$j]
  $stream=New-Object -ComObject SAPI.SpFileStream
  $stream.Open("$base.wav",3,$false)
  $voice.AudioOutputStream=$stream
  [void]$voice.Speak($speech)
  $stream.Close()
  $bmp=[Drawing.Bitmap]::new(960,600)
  $g=[Drawing.Graphics]::FromImage($bmp)
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#f8f4e9'))
  $g.TextRenderingHint=[Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.FillRectangle($ink,0,0,960,103)
  $g.DrawString('崔护作文提分班   /   表达微课',[Drawing.Font]::new($face,18),$white,46,13)
  $g.DrawString($unit[0],[Drawing.Font]::new($face,25,[Drawing.FontStyle]::Bold),$white,45,48)
  $g.FillRectangle($gold,49,154,10,35)
  $g.DrawString($stages[$j],[Drawing.Font]::new($face,21,[Drawing.FontStyle]::Bold),$green,72,150)
  $g.DrawString($speech,[Drawing.Font]::new($face,25),$ink,[Drawing.RectangleF]::new(49,221,862,281))
  for($k=0;$k -lt 4;$k++){ $brush=if($k -le $j){$green}else{$gold};$g.FillRectangle($brush,(50+215*$k),539,203,5) }
  $g.DrawString($unit[1],[Drawing.Font]::new($face,15),$green,48,555)
  $bmp.Save("$base.png");$g.Dispose();$bmp.Dispose()
  & ffmpeg -loglevel error -y -loop 1 -framerate 5 -i "$base.png" -i "$base.wav" -c:v libx264 -threads 2 -preset ultrafast -tune stillimage -pix_fmt yuv420p -c:a aac -b:a 64k -shortest "$base.mp4"
  if($LASTEXITCODE){throw '片段编码失败'}
  if($j -eq 0){Copy-Item "$base.png" (Join-Path $out "cover-$($i+1).png") -Force}
  $clips+="file '$($base.Replace('\','/')).mp4'"
 }
 $list=Join-Path $temp "$i.txt"
 [IO.File]::WriteAllLines($list,$clips,[Text.UTF8Encoding]::new($false))
 & ffmpeg -loglevel error -y -f concat -safe 0 -i $list -c copy -movflags +faststart (Join-Path $out "lesson-$($i+1).mp4")
 if($LASTEXITCODE){throw '整课编码失败'}
 Write-Output "完成第 $($i+1) 课"
}

Add-Type -AssemblyName System.Drawing
$bitmap = [System.Drawing.Bitmap]::new(1800, 1200)
$g = [System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode = 'AntiAlias'
$g.TextRenderingHint = 'AntiAliasGridFit'
$g.Clear([System.Drawing.ColorTranslator]::FromHtml('#F6F8FC'))
function Brush($hex) { [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml($hex)) }
function Label($text, $x, $y, $w, $h, $size = 22, $color = '#253247', $bold = $false) {
    $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
    $font = [System.Drawing.Font]::new('Malgun Gothic', $size, $style, [System.Drawing.GraphicsUnit]::Pixel)
    $b = Brush $color
    $g.DrawString($text, $font, $b, [System.Drawing.RectangleF]::new($x, $y, $w, $h))
    $font.Dispose(); $b.Dispose()
}
function Box($x, $y, $w, $h, $color = '#FFFFFF', $border = '#DCE3ED') {
    $b = Brush $color
    $g.FillRectangle($b, $x, $y, $w, $h)
    $pen = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml($border), 2)
    $g.DrawRectangle($pen, $x, $y, $w, $h)
    $b.Dispose(); $pen.Dispose()
}
function Arrow($x1, $y1, $x2, $y2, $color = '#6481A7') {
    $pen = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml($color), 4)
    $pen.CustomEndCap = [System.Drawing.Drawing2D.AdjustableArrowCap]::new(5, 6)
    $g.DrawLine($pen, $x1, $y1, $x2, $y2)
    $pen.Dispose()
}

Label '스펙모아.zip | 나에게 맞는 공고는 어떻게 고를까?' 60 36 1680 70 42 '#15243A' $true
Label '같은 가상 공고라도, 등록한 스펙이 다르면 추천 순위가 달라집니다.' 64 113 1650 45 26 '#54657D'

Box 60 208 350 180 '#EAF2FF' '#B8D1F4'
Label '입력 1. 내 스펙' 84 228 300 44 29 '#0757B5' $true
Label "프로젝트 · 기술 · 자격증`n학력 · 경력 · 어학 등" 84 286 300 85 24
Box 60 418 350 180 '#E7F5F0' '#AAD6C7'
Label '입력 2. 가상 공고 40개' 84 438 310 44 27 '#14654D' $true
Label "10개 직무의 필수·우대 조건`n발표용 데이터셋 사용" 84 496 310 85 23

Arrow 410 298 480 350
Arrow 410 508 480 435
Box 485 208 410 390
Label '1. 조건을 하나씩 비교' 509 228 370 48 29 '#0757B5' $true
Label "고정 가상 공고 40개`n`n자유 본문 ↔ 공고 업무 내용`n내 기술 ↔ 요구 기술`n학력·자격증 ↔ 필수·우대" 509 292 365 225 24
Label '입력하지 않은 정보는 “미확인”' 509 544 365 40 22 '#AE5E13' $true
Arrow 902 403 960 403

Box 965 208 390 390
Label '2. 근거로 점수 계산' 989 228 350 48 29 '#0757B5' $true
Label '필수 조건 확인 비율' 989 301 290 38 24
Label '20점' 1247 301 90 38 25 '#0757B5' $true
Label '우대 조건 확인 비율' 989 360 290 38 24
Label '10점' 1247 360 90 38 25 '#14654D' $true
Label '기술·키워드 일치 비율' 989 419 290 38 23
Label '20점' 1247 419 90 38 25 '#8255AE' $true
Label '본문 표현 유사도' 989 471 290 38 24
Label '50점' 1247 471 90 38 25 '#0757B5' $true
Label "AI 의미 분석 아님 / 합격 확률 아님" 989 542 350 48 19 '#66758B'
Arrow 1362 403 1420 403

Box 1425 208 315 390 '#EEF3FF' '#B8D1F4'
Label '3. 추천 결과' 1449 228 270 48 29 '#0757B5' $true
Label "1위  관련 공고 A`n2위  관련 공고 B`n3위  관련 공고 C" 1449 298 270 130 25 '#253247' $true
Label "추천 이유 + 근거 스펙`n확인할 조건도 함께 제공" 1449 463 270 100 22

Box 60 634 1680 74 '#FFF6E8' '#E8D1AB'
Label '정렬 원칙: 필수조건 미달은 후순위 · 관련 근거가 약하면 점수 0의 탐색용 공고로 안내 · 미입력은 미확인' 82 655 1640 40 23 '#81501E' $true

Label '예시 | 같은 공고 데이터, 다른 추천 결과' 64 744 1600 50 30 '#15243A' $true
Box 60 808 530 150
Label '사용자 A' 82 826 480 35 23 '#0757B5' $true
Label 'NestJS · PostgreSQL → 백엔드 공고 우선' 82 872 490 70 24
Box 635 808 530 150
Label '사용자 B' 657 826 480 35 23 '#14654D' $true
Label 'Flutter · Dart → 모바일 공고 우선' 657 872 490 70 24
Box 1210 808 530 150
Label '사용자 C' 1232 826 480 35 23 '#8255AE' $true
Label 'Python · SQL → 데이터 공고 우선' 1232 872 490 70 24

Box 60 1000 1680 143 '#F0EDF8' '#D5C8E9'
Label '향후 Gemini의 역할: 추천 이유를 이해하기 쉽게 설명' 84 1018 1600 40 27 '#694295' $true
Label '서버가 계산한 순위·근거를 바탕으로 설명만 보강합니다. AI가 없는 스펙이나 합격 확률을 만들어내지 않습니다.' 84 1065 1600 40 23
Label '현재: 추천 엔진 + 앱 조회 연결 구현 / 클라우드 배포 전     |     향후: Gemini 설명 보강     |     스펙 수정·삭제 → 재계산' 64 1160 1680 30 19 '#54657D'

$output = Join-Path $PSScriptRoot 'recommendation_flow.png'
$bitmap.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bitmap.Dispose()
Write-Output $output

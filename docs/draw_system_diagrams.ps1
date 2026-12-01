Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
function Color($hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }
function Canvas($height) {
    $script:bitmap = [System.Drawing.Bitmap]::new(2200, $height)
    $script:g = [System.Drawing.Graphics]::FromImage($bitmap)
    $g.SmoothingMode = 'AntiAlias'
    $g.TextRenderingHint = 'AntiAliasGridFit'
    $g.Clear((Color '#FFFFFF'))
}
function Text($value, $x, $y, $w, $h, $size = 30, $ink = '#202B36', $bold = $false, $mono = $false) {
    $family = if ($mono) { 'Consolas' } else { 'Malgun Gothic' }
    $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
    $font = [System.Drawing.Font]::new($family, $size, $style, [System.Drawing.GraphicsUnit]::Pixel)
    $brush = [System.Drawing.SolidBrush]::new((Color $ink))
    $format = [System.Drawing.StringFormat]::new()
    $format.Trimming = 'None'
    $format.FormatFlags = 'LineLimit'
    $area = [System.Drawing.RectangleF]::new($x, $y, $w, $h)
    $measured = $g.MeasureString($value, $font, [System.Drawing.SizeF]::new($w, 10000), $format)
    if ($measured.Height -gt $h + 1) { throw "Text exceeds diagram area: $value" }
    $g.DrawString($value, $font, $brush, $area, $format)
    $font.Dispose(); $brush.Dispose(); $format.Dispose()
}
function Box($x, $y, $w, $h, $fill = '#F5F7FA', $stroke = '#CDD5DD') {
    $b = [System.Drawing.SolidBrush]::new((Color $fill))
    $p = [System.Drawing.Pen]::new((Color $stroke), 2)
    $g.FillRectangle($b, $x, $y, $w, $h)
    $g.DrawRectangle($p, $x, $y, $w, $h)
    $b.Dispose(); $p.Dispose()
}
function Arrow($x1, $y1, $x2, $y2, $ink = '#426B93') {
    $p = [System.Drawing.Pen]::new((Color $ink), 4)
    $cap = [System.Drawing.Drawing2D.AdjustableArrowCap]::new(5, 6)
    $p.CustomEndCap = $cap
    $g.DrawLine($p, $x1, $y1, $x2, $y2)
    $p.Dispose(); $cap.Dispose()
}
function Rule($y) {
    $p = [System.Drawing.Pen]::new((Color '#DDE3E9'), 2)
    $g.DrawLine($p, 60, $y, 2140, $y)
    $p.Dispose()
}
function Source($path, $pattern, $lines = 1) {
    $content = Get-Content (Join-Path $root $path) -Encoding utf8
    $found = @($content | Select-String -SimpleMatch $pattern)
    if ($found.Count -lt 1) { throw "Missing code excerpt: $path $pattern" }
    ($content | Select-Object -Skip ($found[0].LineNumber - 1) -First $lines) -join "`n"
}
function Save($name) {
    $target = Join-Path $PSScriptRoot $name
    $bitmap.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bitmap.Dispose()
    Write-Output $target
}

Canvas 1400
Text '스펙모아.zip 시스템 구조' 60 40 2080 80 54 '#202B36' $true
Text '배포 환경' 60 155 600 55 36 '#245C91' $true
Box 60 260 470 350 '#EDF4FC' '#A9C6E5'
Text '사용자 휴대폰' 90 285 410 55 36 '#245C91' $true
Text "Flutter 앱`n`n로그인 · 스펙 입력`n공고 조회 · 학습 기록" 90 360 410 200 31
Box 865 260 470 350 '#EDF4FC' '#A9C6E5'
Text 'Render' 895 285 410 55 36 '#245C91' $true
Text "NestJS 서버`n`n로그인 확인 · 요청 처리`nTypeORM으로 DB 조회" 895 360 410 200 31
Box 1670 260 470 350 '#EDF6F1' '#B4D2C0'
Text 'Supabase' 1700 285 410 55 36 '#236743' $true
Text "PostgreSQL 데이터베이스`n`n사용자별 스펙 · 학습 기록`n채용공고 등 저장" 1700 360 410 200 29
Arrow 545 340 845 340
Text "① 요청 보내기`nHTTPS + 로그인 토큰" 550 265 295 70 25 '#245C91'
Arrow 845 525 545 525
Text "④ 처리 결과 받기`nJSON → 앱 화면" 550 540 295 75 25 '#245C91'
Arrow 1350 340 1650 340 '#43825C'
Text "② 데이터 조회·저장`nPostgreSQL 연결 + TLS" 1355 265 295 70 24 '#236743'
Arrow 1650 525 1350 525 '#43825C'
Text '③ 저장된 데이터 반환' 1355 540 295 60 25 '#236743'
Text '앱은 DB에 직접 접속하지 않습니다. DB 비밀번호와 Gemini 키는 서버에서만 사용합니다.' 60 665 2080 65 30
Rule 775
Text '현재 발표용 APK · 로컬 실행' 60 815 1300 60 36 '#245C91' $true
Box 60 955 470 265 '#EDF4FC' '#A9C6E5'
Text '연결된 휴대폰' 90 980 410 55 34 '#245C91' $true
Text "Flutter 앱`nAPI 주소: 127.0.0.1:3102" 90 1060 410 100 28
Box 865 930 470 315 '#F5F7FA'
Text '개발 PC' 895 955 410 55 34 '#245C91' $true
Text "NestJS 서버 + 로컬 PostgreSQL`n`n별도 발표 DB · 가상 공고 40개`n저장된 스펙을 읽어 추천 요청" 895 1028 410 190 27
Box 1670 955 470 265 '#F1EFF8' '#C7BEDD'
Text 'Google Gemini' 1700 980 410 55 34 '#654A8A' $true
Text "동의한 추천 요청만 분석`n추천 순서 · 이유 반환" 1700 1060 410 110 29
Arrow 545 1050 845 1050
Text "USB 연결`nadb reverse" 580 940 260 100 28 '#245C91'
Arrow 845 1160 545 1160
Arrow 1350 1050 1650 1050 '#80649C'
Text "스펙 + 공고 전송`nHTTPS" 1380 940 265 100 28 '#654A8A'
Arrow 1650 1160 1350 1160 '#80649C'
Text '이번 APK는 PC·USB 연결이 필요합니다. 최신 Gemini 기능은 아직 Render에 배포하지 않았습니다.' 60 1300 2080 65 30
Save 'system_architecture.png'

Canvas 1570
Text '사용자별 채용공고 추천' 60 40 2080 80 54 '#202B36' $true
Box 60 155 900 125 '#EDF4FC' '#A9C6E5'
Text '입력: 로그인한 사용자의 스펙' 85 170 850 50 32 '#245C91' $true
Text '프로젝트 본문 · 기술 · 자격증 · 학력 · 경력 · 어학' 85 226 850 43 27
Box 1020 155 1120 125 '#EDF6F1' '#B4D2C0'
Text '비교 대상: 가상 공고 40개' 1045 170 1070 50 32 '#236743' $true
Text '공고 본문 · 요구 기술 · 필수 조건 · 우대 조건' 1045 226 1070 43 27
Text '① 추천순 목록: 서버가 점수를 계산' 60 325 2080 60 36 '#245C91' $true
Box 60 420 630 350 '#EDF4FC' '#A9C6E5'
Text '서버 · 항목별 비교' 85 440 580 50 32 '#245C91' $true
Text "본문 표현 유사도: 최대 50점`n필수 조건: 20점 / 우대 조건: 10점`n기술·키워드: 20점" 85 510 580 140 27
Text 'job-recommendation.ts' 85 640 580 35 22 '#52616F'
Text (Source 'server/src/jobs/job-recommendation.ts' 'const weights =') 85 683 580 80 21 '#245C91' $false $true
Arrow 705 580 755 580
Box 770 420 650 350 '#EDF4FC' '#A9C6E5'
Text '서버 · 정렬 규칙' 795 440 600 50 32 '#245C91' $true
Text "1. 필수 조건 미충족 공고는 뒤로`n2. 관련도 점수가 높은 공고 먼저`n3. 동점이면 미확인 조건이 적은 순" 795 515 600 145 29
Text '외부 AI 호출 없음 · 토큰 사용 없음' 795 680 600 50 27 '#245C91' $true
Arrow 1435 580 1485 580
Box 1500 420 640 350 '#F5F7FA'
Text '앱 · 추천순 목록' 1525 440 590 50 32 '#245C91' $true
Text "계산한 순서와 비교 근거 표시`n스펙 수정·삭제 시 다시 계산`n`n전체 공고는 별도 기본 목록으로 표시" 1525 515 590 200 29
Rule 805
Text '② AI 추천: Gemini가 순서를 정하고 서버가 근거 검사' 60 845 2080 60 36 '#654A8A' $true
Box 60 950 530 430 '#EDF4FC' '#A9C6E5'
Text '서버 · 입력 준비' 85 970 480 50 32 '#245C91' $true
Text "사용자가 전송에 동의`n본인 DB 스펙만 읽기`n식별 정보 제외·가명 ID로 변환`n공고 40개와 함께 전송" 85 1045 480 205 28
Text 'personal-job-ai.service.ts' 85 1270 480 38 22 '#52616F'
Text 'personalAiInput(specs, jobs, now)' 85 1320 480 40 23 '#245C91' $false $true
Arrow 605 1130 655 1130 '#80649C'
Box 670 950 650 430 '#F1EFF8' '#C7BEDD'
Text 'Gemini · 추천 선택' 695 970 600 50 32 '#654A8A' $true
Text "스펙과 공고의 직무 관련성 판단`n관련 있는 공고 최대 3개 선택`n적합한 순서 + 원문 인용 + 이유 반환" 695 1045 600 150 28
Text 'gemini.client.ts · 실제 지시문' 695 1230 600 38 22 '#52616F'
Text "Return at most 3 relevant supplied jobs,`nbest fit first; return an empty list`nif none has supporting evidence." 695 1280 600 95 23 '#654A8A' $false $true
Arrow 1335 1130 1385 1130 '#80649C'
Box 1400 950 740 430 '#EDF4FC' '#A9C6E5'
Text '서버 · 검사 후 앱으로 반환' 1425 970 690 50 32 '#245C91' $true
Text "원문에 없는 인용·없는 공고 제거`n남은 결과는 Gemini 순서 유지`n기존 조건 비교도 함께 표시`n같은 입력은 15분간 저장 결과 사용" 1425 1045 690 205 28
Text 'personal-job-ai.service.ts · 실제 코드' 1425 1250 690 38 22 '#52616F'
Text (Source 'server/src/jobs/personal-job-ai.service.ts' 'validateRecommendations({ recommendations: result.recommendations }, input);' 1) 1425 1300 690 75 21 '#245C91' $false $true
Text '두 방식의 점수·순위를 합산하지 않습니다. 추천은 합격 확률이 아닙니다.' 60 1455 2080 70 32 '#202B36' $true
Save 'recommendation_flow.png'

param(
    [switch]$SkipBuild,
    [switch]$SkipPush
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$publicDir = Join-Path $root 'public'
$configPath = Join-Path $root '.publish.json'
$site = 'https://larkzhh.xyz'
$remoteRoot = '/var/www/blog'
$backupDir = '/var/www/backups'

$cfg = $null
if (Test-Path $configPath) {
    $cfg = Get-Content $configPath -Raw | ConvertFrom-Json
    if ($cfg.site) { $site = $cfg.site }
}

$start = Get-Date
$ts = Get-Date -Format 'yyyyMMdd-HHmmss'

if (-not $SkipBuild) {
    Write-Host '== 构建 ==' -ForegroundColor Cyan
    npx hexo generate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "hexo generate 失败（退出码 $LASTEXITCODE）" }
}

$sitemapPath = Join-Path $publicDir 'sitemap.xml'
if (-not (Test-Path $sitemapPath)) { throw '找不到 public/sitemap.xml，构建可能失败' }
$urls = [regex]::Matches((Get-Content $sitemapPath -Raw), '<loc>([^<]+)</loc>') |
    ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique

$archive = Join-Path $env:TEMP "site-$ts.tgz"
Push-Location $publicDir
tar -czf $archive .
$tarExit = $LASTEXITCODE
Pop-Location
if ($tarExit -ne 0) { throw '打包失败' }

$sizeMB = [Math]::Round((Get-Item $archive).Length / 1MB, 1)
Write-Host ("== 部署 == {0} 个页面，压缩包 {1} MB" -f $urls.Count, $sizeMB) -ForegroundColor Cyan
scp -q $archive "blog:/tmp/site-$ts.tgz"
if ($LASTEXITCODE -ne 0) { throw '上传失败' }
Remove-Item $archive -Force -ErrorAction SilentlyContinue

ssh blog "set -e
mkdir -p $backupDir
tar -czf $backupDir/blog-$ts.tar.gz -C $remoteRoot . 2>/dev/null || true
tar -xzf /tmp/site-$ts.tgz -C $remoteRoot
rm -f /tmp/site-$ts.tgz
ls -t $backupDir/*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm -f
echo DEPLOYED"
if ($LASTEXITCODE -ne 0) { throw '服务器端解压失败' }

Write-Host '== 健康检查 ==' -ForegroundColor Cyan
$healthy = $false
foreach ($attempt in 1..3) {
    try {
        $resp = Invoke-WebRequest -Uri "$site/" -Method Head -TimeoutSec 15 -UseBasicParsing
        if ($resp.StatusCode -eq 200) { $healthy = $true; break }
    } catch { Start-Sleep -Seconds 2 }
}

if (-not $healthy) {
    Write-Host '健康检查失败，回滚' -ForegroundColor Red
    ssh blog "set -e
latest=\$(ls -t $backupDir/blog-*.tar.gz | head -1)
[ -n \"\$latest\" ] && tar -xzf \$latest -C $remoteRoot
echo ROLLED_BACK_TO \$latest"
    throw '部署后站点不可用，已回滚到上一个备份'
}

if (-not $SkipPush) {
    Write-Host '== 提交搜索引擎 ==' -ForegroundColor Cyan

    if ($cfg -and $cfg.baiduToken) {
        try {
            $r = Invoke-RestMethod -Uri "http://data.zz.baidu.com/urls?site=$site&token=$($cfg.baiduToken)" -Method Post -Body ($urls -join "`n") -ContentType 'text/plain' -TimeoutSec 20
            Write-Host ("百度: 成功 {0} 条，剩余配额 {1}" -f $r.success, $r.remain)
        } catch { Write-Host "百度提交失败: $($_.Exception.Message)" -ForegroundColor Yellow }
    } else {
        Write-Host '百度: 未配置 baiduToken，跳过'
    }

    if ($cfg -and $cfg.indexNowKey) {
        try {
            $payload = @{
                host        = ([Uri]$site).Host
                key         = $cfg.indexNowKey
                keyLocation = "$site/$($cfg.indexNowKey).txt"
                urlList     = @($urls)
            } | ConvertTo-Json
            Invoke-RestMethod -Uri 'https://api.indexnow.org/indexnow' -Method Post -Body $payload -ContentType 'application/json' -TimeoutSec 20 | Out-Null
            Write-Host ("IndexNow: 已提交 {0} 条" -f $urls.Count)
        } catch { Write-Host "IndexNow 提交失败: $($_.Exception.Message)" -ForegroundColor Yellow }
    } else {
        Write-Host 'IndexNow: 未配置 indexNowKey，跳过'
    }
}

Write-Host ''
Write-Host ("完成：{0}s" -f [Math]::Round(((Get-Date) - $start).TotalSeconds, 1)) -ForegroundColor Green

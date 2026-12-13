# 볼탱이 포차 요리왕 — AWS 서버리스 랭킹 API 원클릭 배포 스크립트 (ap-northeast-2 서울 리전)
# 실행 전 `aws login`으로 세션 인증 후 실행하세요.
$ErrorActionPreference = "Stop"
$Region = "ap-northeast-2"
$TableName = "BoltaengRankings"
$RoleName = "boltaeng-rank-lambda-role"
$FnName = "boltaeng-rank-api"
$ApiName = "boltaeng-rank-http"
$ServerDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ServerDir

Write-Host "[1/5] AWS 인증 확인..."
$AccountId = (aws sts get-caller-identity --query Account --output text)
if (-not $AccountId) { throw "AWS 로그인이 필요합니다. 먼저 'aws login'을 실행하세요." }
Write-Host "AWS Account: $AccountId ($Region)"

Write-Host "[2/5] DynamoDB 테이블($TableName) 생성/확인..."
$exists = aws dynamodb list-tables --region $Region --query "TableNames[?@=='$TableName']" --output text
if (-not $exists) {
  aws dynamodb create-table --region $Region --table-name $TableName `
    --attribute-definitions AttributeName=playerId,AttributeType=S `
    --key-schema AttributeName=playerId,KeyType=HASH `
    --billing-mode PAY_PER_REQUEST | Out-Null
  aws dynamodb wait table-exists --region $Region --table-name $TableName
}

Write-Host "[3/5] IAM Role($RoleName) 생성/확인..."
$RoleArn = "arn:aws:iam::${AccountId}:role/${RoleName}"
$roleCheck = aws iam get-role --role-name $RoleName 2>$null
if (-not $roleCheck) {
  $trust = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
  $trustFile = Join-Path $ServerDir "trust.json"
  Set-Content -Path $trustFile -Value $trust -Encoding ascii
  aws iam create-role --role-name $RoleName --assume-role-policy-document "file://$trustFile" | Out-Null
  aws iam attach-role-policy --role-name $RoleName --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole | Out-Null
  aws iam attach-role-policy --role-name $RoleName --policy-arn arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess | Out-Null
  Start-Sleep -Seconds 8
}

Write-Host "[4/5] Lambda 함수($FnName) 패키징 & 배포..."
$ZipPath = Join-Path $ServerDir "lambda.zip"
if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
Compress-Archive -Path (Join-Path $ServerDir "index.mjs") -DestinationPath $ZipPath
$fnCheck = aws lambda get-function --region $Region --function-name $FnName 2>$null
if (-not $fnCheck) {
  aws lambda create-function --region $Region --function-name $FnName `
    --runtime nodejs20.x --role $RoleArn --handler index.handler `
    --zip-file "fileb://$ZipPath" --environment "Variables={TABLE_NAME=$TableName}" | Out-Null
} else {
  aws lambda update-function-code --region $Region --function-name $FnName --zip-file "fileb://$ZipPath" | Out-Null
}
$FnArn = (aws lambda get-function --region $Region --function-name $FnName --query Configuration.FunctionArn --output text)

Write-Host "[5/5] HTTP API Gateway($ApiName) 생성 & game.js 자동 연동..."
$ApiId = (aws apigatewayv2 get-apis --region $Region --query "Items[?Name=='$ApiName'].ApiId | [0]" --output text)
if (-not $ApiId -or $ApiId -eq "None") {
  $ApiId = (aws apigatewayv2 create-api --region $Region --name $ApiName --protocol-type HTTP --target $FnArn --query ApiId --output text)
  aws lambda add-permission --region $Region --function-name $FnName `
    --statement-id "apigw-invoke-$ApiId" --action lambda:InvokeFunction `
    --principal apigateway.amazonaws.com `
    --source-arn "arn:aws:execute-api:${Region}:${AccountId}:${ApiId}/*/*" 2>$null | Out-Null
}
$ApiEndpoint = "https://${ApiId}.execute-api.${Region}.amazonaws.com"
Write-Host "=== AWS 랭킹 API 배포 완료: $ApiEndpoint ==="

# 게임 클라이언트의 랭킹 API 주소 교체 (www/index.html의 meta 태그)
$IndexHtml = Join-Path $ProjectDir "www\index.html"
$content = Get-Content $IndexHtml -Raw -Encoding UTF8
$updated = $content -replace '<meta name="pocha-rank-api" content="[^"]*">', "<meta name=`"pocha-rank-api`" content=`"$ApiEndpoint`">"
Set-Content -Path $IndexHtml -Value $updated -Encoding UTF8
Write-Host "www/index.html 랭킹 API 주소 업데이트 완료: $ApiEndpoint"

+++
date = '2026-09-20T10:00:00+07:00'
draft = false
title = 'Otomatisasi AWS Security Hub — Proyek Belajar Free Tier'
description = 'Catatan belajar dari membangun pipeline otomatisasi Security Hub menggunakan AWS Free Tier. Membahas EventBridge, Step Functions, Lambda, dan pengayaan temuan dari sudut pandang siswa.'
type = 'post'
layout = 'single'
image = '/images/project-cloud-audit.webp'
tags = ['AWS', 'Security Hub', 'Otomatisasi', 'Serverless', 'Free Tier', 'Pembelajaran']
categories = ['Keamanan Cloud', 'Otomatisasi', 'Pembelajaran']
+++

## Pendahuluan

Sebagai siswa yang mempelajari keamanan cloud, saya membangun pipeline otomatisasi Security Hub sepenuhnya dengan **AWS Free Tier** untuk memahami cara kerja agregasi temuan, pengayaan data, dan remediasi otomatis dalam skala besar. Artikel ini mendokumentasikan arsitektur proyek belajar dan hal-hal penting yang saya pelajari.

## Ringkasan Arsitektur

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SECURITY HUB LEARNING PIPELINE                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  [Security Hub] ──► [EventBridge] ──► [Step Functions] ──► [Actions]  │
│       │                │                    │                          │
│       ▼                ▼                    ▼                          │
│  Single Acct     Rule per          Orchestration:                    │
│  (Free Tier)     finding type      • Enrichment (ASFF → normalized)   │
│                                    • Deduplication (finding hash)     │
│                                    • Prioritization (CVSS + context)  │
│                                    • Auto-remediation (SSM/Config)    │
│                                    • Notification (SNS/Email)         │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Sumber Daya Free Tier yang Digunakan

| Layanan | Batas Free Tier | Penggunaan Saya |
|---------|-----------------|----------|
| Security Hub | 10K findings/month | ~500 findings |
| EventBridge | 1M events/month | ~2K events |
| Step Functions | 4K state transitions | ~500 transitions |
| Lambda | 1M requests, 400K GB-sec | ~10K requests |
| DynamoDB | 25 GB storage | ~100 MB |
| SNS | 1M publishes | ~100 publishes |
| **Perkiraan Biaya** | **$0/bulan** | **$0/bulan** |

## Komponen Inti

### 1. Penyiapan Security Hub (Satu Akun)

```bash
# Enable Security Hub with default standards
aws securityhub enable-security-hub --enable-default-standards

# Check enabled standards (CIS AWS Foundations, PCI DSS, etc.)
aws securityhub get-enabled-standards

# Enable specific controls
aws securityhub batch-enable-standards --standards-subscription-requests \
  StandardsArn=arn:aws:securityhub:ap-southeast-1::standards/cis-aws-foundations/v/1.2.0
```

### 2. Aturan EventBridge untuk Mengarahkan Temuan

```json
{
  "Name": "SecurityHub-Learning-Triage",
  "EventPattern": {
    "source": ["aws.securityhub"],
    "detail-type": ["Security Hub Findings - Imported"],
    "detail": {
      "findings": {
        "Severity": { "Label": ["CRITICAL", "HIGH", "MEDIUM"] },
        "Workflow": { "Status": ["NEW", "NOTIFIED"] }
      }
    }
  },
  "Targets": [{
    "Arn": "arn:aws:states:ap-southeast-1:123456789012:stateMachine:SecurityHub-Learning-Triage",
    "Id": "TriageStateMachine"
  }]
}
```

### 3. Step Functions — State Machine Triage (Versi Pembelajaran)

```json
{
  "Comment": "Security Hub Finding Triage - Learning Project",
  "StartAt": "ParseFinding",
  "States": {
    "ParseFinding": {
      "Type": "Pass",
      "Parameters": {
        "FindingId.$": "$.detail.findings[0].Id",
        "AccountId.$": "$.detail.findings[0].AwsAccountId",
        "Region.$": "$.detail.findings[0].Region",
        "Severity.$": "$.detail.findings[0].Severity.Label",
        "Title.$": "$.detail.findings[0].Title",
        "Types.$": "$.detail.findings[0].Types",
        "Resources.$": "$.detail.findings[0].Resources"
      },
      "Next": "GenerateFindingHash"
    },
    "GenerateFindingHash": {
      "Type": "Task",
      "Resource": "arn:aws:lambda:ap-southeast-1:123456789012:function:SecurityHub-GenerateHash",
      "Next": "CheckDuplicate"
    },
    "CheckDuplicate": {
      "Type": "Task",
      "Resource": "arn:aws:lambda:ap-southeast-1:123456789012:function:SecurityHub-CheckDuplicate",
      "Next": "IsDuplicate"
    },
    "IsDuplicate": {
      "Type": "Choice",
      "Choices": [
        { "Variable": "$.isDuplicate", "BooleanEquals": true, "Next": "LogDuplicate" }
      ],
      "Default": "EnrichFinding"
    },
    "EnrichFinding": {
      "Type": "Parallel",
      "Branches": [
        { "StartAt": "GetResourceTags", "States": { "GetResourceTags": { "Type": "Task", "Resource": "arn:aws:lambda:ap-southeast-1:123456789012:function:SecurityHub-GetResourceTags", "End": true } } },
        { "StartAt": "CalculateRiskScore", "States": { "CalculateRiskScore": { "Type": "Task", "Resource": "arn:aws:lambda:ap-southeast-1:123456789012:function:SecurityHub-RiskScore", "End": true } } }
      ],
      "Next": "NotifyResults"
    },
    "NotifyResults": {
      "Type": "Task",
      "Resource": "arn:aws:lambda:ap-southeast-1:123456789012:function:SecurityHub-SNSNotify",
      "End": true
    },
    "LogDuplicate": {
      "Type": "Pass",
      "Result": "Duplicate finding skipped",
      "End": true
    }
  }
}
```

### 4. Fungsi Lambda Utama (Python)

#### Deduplicasi Temuan

```python
# SecurityHub-GenerateHash
import hashlib
import json

def lambda_handler(event, context):
    finding = event
    # Normalize: sort keys, remove volatile fields
    normalized = {
        "Title": finding["Title"],
        "Description": finding.get("Description", ""),
        "Types": sorted(finding["Types"]),
        "ResourceIds": sorted([r["Id"] for r in finding["Resources"]]),
        "GeneratorId": finding.get("GeneratorId", "")
    }
    finding_hash = hashlib.sha256(
        json.dumps(normalized, sort_keys=True).encode()
    ).hexdigest()[:16]
    return {**finding, "FindingHash": finding_hash}
```

```python
# SecurityHub-CheckDuplicate
import boto3

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('SecurityHub-FindingCache')

def lambda_handler(event, context):
    finding_hash = event["FindingHash"]
    
    response = table.get_item(Key={'FindingHash': finding_hash})
    if 'Item' in response:
        return {**event, "isDuplicate": True}
    
    # Store with TTL (30 days)
    table.put_item(Item={
        'FindingHash': finding_hash,
        'FindingId': event["FindingId"],
        'Timestamp': event.get("FirstObserved", ""),
        'TTL': int(__import__('time').time()) + (30 * 24 * 60 * 60)
    })
    return {**event, "isDuplicate": False}
```

#### Penilaian Risiko (Disederhanakan untuk Pembelajaran)

```python
# SecurityHub-RiskScore
SEVERITY_SCORES = {
    "CRITICAL": 10,
    "HIGH": 7,
    "MEDIUM": 4,
    "LOW": 1,
    "INFORMATIONAL": 0.5
}

CONTEXT_MULTIPLIERS = {
    "internet_facing": 1.5,
    "production_tag": 1.3,
    "encrypted_false": 1.4,
    "public_access": 1.6
}

def lambda_handler(event, context):
    finding = event
    base_score = SEVERITY_SCORES.get(finding["Severity"], 1)
    
    # Check resource tags for context
    context_score = base_score
    for resource in finding.get("Resources", []):
        tags = resource.get("Tags", {})
        if tags.get("Environment") == "production":
            context_score *= CONTEXT_MULTIPLIERS["production_tag"]
        if tags.get("InternetFacing") == "true":
            context_score *= CONTEXT_MULTIPLIERS["internet_facing"]
    
    # Priority bands
    if context_score >= 9: priority = "P0"
    elif context_score >= 7: priority = "P1"
    elif context_score >= 4: priority = "P2"
    else: priority = "P3"
    
    return {**finding, "RiskScore": round(context_score, 1), "Priority": priority}
```

#### Notifikasi SNS

```python
# SecurityHub-SNSNotify
import boto3
import json

sns = boto3.client('sns')

def lambda_handler(event, context):
    finding = event
    
    message = f"""
Security Hub Finding - {finding.get('Priority', 'P3')}

Title: {finding['Title']}
Severity: {finding['Severity']}
Risk Score: {finding.get('RiskScore', 'N/A')}
Account: {finding['AccountId']}
Region: {finding['Region']}
Resources: {len(finding['Resources'])} affected
Finding ID: {finding['FindingId']}
"""
    
    sns.publish(
        TopicArn='arn:aws:sns:ap-southeast-1:123456789012:SecurityHub-Learning-Alerts',
        Subject=f"[{finding.get('Priority', 'P3')}] Security Hub: {finding['Title'][:80]}",
        Message=message
    )
    
    return {"status": "notified"}
```

## Deployment (Templat SAM)

```yaml
# template.yaml
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: Security Hub Learning Automation

Globals:
  Function:
    Runtime: python3.11
    Timeout: 30
    Environment:
      Variables:
        TABLE_NAME: SecurityHub-FindingCache
        SNS_TOPIC_ARN: !Ref AlertTopic

Resources:
  FindingCacheTable:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: SecurityHub-FindingCache
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: FindingHash
          AttributeType: S
      KeySchema:
        - AttributeName: FindingHash
          KeyType: HASH
      TimeToLiveSpecification:
        AttributeName: TTL
        Enabled: true

  AlertTopic:
    Type: AWS::SNS::Topic
    Properties:
      TopicName: SecurityHub-Learning-Alerts

  GenerateHashFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/generate_hash/
      Handler: app.lambda_handler

  CheckDuplicateFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/check_duplicate/
      Handler: app.lambda_handler
      Policies:
        - DynamoDBReadPolicy:
            TableName: !Ref FindingCacheTable
        - DynamoDBWritePolicy:
            TableName: !Ref FindingCacheTable

  RiskScoreFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/risk_score/
      Handler: app.lambda_handler

  SNSNotifyFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/sns_notify/
      Handler: app.lambda_handler
      Policies:
        - SNSPublishMessagePolicy:
            TopicName: !GetAtt AlertTopic.TopicName

  TriageStateMachine:
    Type: AWS::Serverless::StateMachine
    Properties:
      DefinitionUri: statemachine/triage.asl.json
      Role: !GetAtt StateMachineRole.Arn
      Events:
        SecurityHubFindings:
          Type: EventBridgeRule
          Properties:
            Pattern:
              source:
                - "aws.securityhub"
              detail-type:
                - "Security Hub Findings - Imported"

  StateMachineRole:
    Type: AWS::IAM::Role
    Properties:
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal:
              Service: states.amazonaws.com
            Action: sts:AssumeRole
      Policies:
        - PolicyName: LambdaInvoke
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              - Effect: Allow
                Action: lambda:InvokeFunction
                Resource: "*"
```

## Perintah Deployment

```bash
# Build and deploy
sam build
sam deploy --guided \
  --stack-name securityhub-learning \
  --region ap-southeast-1 \
  --capabilities CAPABILITY_IAM

# Berlangganan ke topik SNS untuk menerima notifikasi email
aws sns subscribe \
  --topic-arn arn:aws:sns:ap-southeast-1:123456789012:SecurityHub-Learning-Alerts \
  --protocol email \
  --notification-endpoint your-email@example.com
```

## Hal yang Saya Pelajari

1. **Format ASFF cukup panjang** — Menormalkan temuan ke skema yang lebih rapi memudahkan proses berikutnya
2. **Deduplicasi sangat penting** — Temuan yang sama dapat muncul di beberapa standar (CIS, PCI, AFSBP); hashing mengurangi banyak notifikasi berulang
3. **Konteks sangat berpengaruh** — Temuan "MEDIUM" pada resource produksi yang menghadap internet bisa lebih penting daripada "HIGH" pada resource pengembangan yang terisolasi
4. **Step Functions membantu debugging visual** — Melihat alur eksekusi di console membantu saya memahami logika terdistribusi
5. **Free Tier cukup untuk belajar** — Semua layanan digunakan dalam batas gratis, tanpa biaya

## Tantangan yang Dihadapi

| Tantangan | Solusi |
|-----------|----------|
| Aturan EventBridge tidak terpanggil | Memastikan `detail-type` cocok persis: "Security Hub Findings - Imported" |
| Lambda timeout saat memproses banyak temuan | Menaikkan timeout menjadi 60 detik; memproses kumpulan temuan besar dengan paginasi |
| Throttling DynamoDB | Beralih ke PAY_PER_REQUEST; menambahkan exponential backoff |
| Riwayat eksekusi Step Functions | Dibatasi hingga 25 ribu event; menggunakan `ResultPath` untuk meneruskan data yang diperlukan saja |
| Email SNS tidak masuk | Mengonfirmasi langganan melalui tautan email; memeriksa folder spam |

## Langkah Pembelajaran Berikutnya

- [ ] Menambahkan pengayaan intelijen ancaman (paket gratis AlienVault OTX, AbuseIPDB)
- [ ] Menerapkan remediasi otomatis untuk temuan yang aman ditangani (blokir akses publik S3, batasi SSH pada security group)
- [ ] Membuat dashboard sederhana (QuickSight atau HTML statis + Lambda + API Gateway)
- [ ] Menambahkan simulasi lintas akun (assume role ke akun anggota)
- [ ] Mengintegrasikan Prowler untuk pemeriksaan CIS tambahan
- [ ] Mempelajari CDK sebagai alternatif SAM untuk infrastructure-as-code

## Sumber Belajar

- [AWS Security Hub User Guide](https://docs.aws.amazon.com/securityhub/latest/userguide/)
- [ASFF (AWS Security Finding Format)](https://docs.aws.amazon.com/securityhub/latest/userguide/securityhub-findings-format.html)
- [Step Functions Developer Guide](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- [EventBridge Event Patterns](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-event-patterns.html)
- [Prowler - Free Security Auditing](https://github.com/prowler-cloud/prowler)
- [AWS Free Tier](https://aws.amazon.com/free/)

---

*Ini adalah proyek pembelajaran yang sepenuhnya dibuat menggunakan AWS Free Tier. Ada pertanyaan? [Hubungi saya](../../contact/) atau lihat [repositori GitHub](https://github.com/aidilazazi).*

+++
date = '2026-09-20T10:00:00+07:00'
draft = false
title = 'AWS Security Hub Automation — Free Tier Learning Project'
description = 'Learning notes from building a Security Hub automation pipeline using AWS Free Tier. Covers EventBridge, Step Functions, Lambda, and finding enrichment - written from a student perspective.'
type = 'post'
layout = 'single'
image = '/images/project-cloud-audit.webp'
tags = ['AWS', 'Security Hub', 'Automation', 'Serverless', 'Free Tier', 'Learning']
categories = ['Cloud Security', 'Automation', 'Learning']
+++

## Introduction

As a student learning cloud security, I built a Security Hub automation pipeline entirely within **AWS Free Tier** to understand how findings aggregation, enrichment, and auto-remediation work at scale. This post documents my learning project architecture and key takeaways.

## Architecture Overview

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

## Free Tier Resources Used

| Service | Free Tier Limit | My Usage |
|---------|-----------------|----------|
| Security Hub | 10K findings/month | ~500 findings |
| EventBridge | 1M events/month | ~2K events |
| Step Functions | 4K state transitions | ~500 transitions |
| Lambda | 1M requests, 400K GB-sec | ~10K requests |
| DynamoDB | 25 GB storage | ~100 MB |
| SNS | 1M publishes | ~100 publishes |
| **Estimated Cost** | **$0/month** | **$0/month** |

## Core Components

### 1. Security Hub Setup (Single Account)

```bash
# Enable Security Hub with default standards
aws securityhub enable-security-hub --enable-default-standards

# Check enabled standards (CIS AWS Foundations, PCI DSS, etc.)
aws securityhub get-enabled-standards

# Enable specific controls
aws securityhub batch-enable-standards --standards-subscription-requests \
  StandardsArn=arn:aws:securityhub:ap-southeast-1::standards/cis-aws-foundations/v/1.2.0
```

### 2. EventBridge Rules for Finding Routing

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

### 3. Step Functions — Triage State Machine (Learning Version)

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

### 4. Key Lambda Functions (Python)

#### Finding Deduplication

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

#### Risk Scoring (Simplified for Learning)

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

#### SNS Notification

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

## Deployment (SAM Template)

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

## Deploy Commands

```bash
# Build and deploy
sam build
sam deploy --guided \
  --stack-name securityhub-learning \
  --region ap-southeast-1 \
  --capabilities CAPABILITY_IAM

# Subscribe to SNS topic for email notifications
aws sns subscribe \
  --topic-arn arn:aws:sns:ap-southeast-1:123456789012:SecurityHub-Learning-Alerts \
  --protocol email \
  --notification-endpoint your-email@example.com
```

## What I Learned

1. **ASFF format is verbose** — Normalizing findings to a clean schema makes everything downstream easier
2. **Deduplication is critical** — Same finding appears across standards (CIS, PCI, AFSBP); hashing saves massive noise
3. **Context changes everything** — A "MEDIUM" finding on a production internet-facing resource > "HIGH" on isolated dev resource
4. **Step Functions = visual debugging** — Seeing execution flow in console helped me understand distributed logic
5. **Free Tier is sufficient for learning** — All services used well within limits; zero cost

## Challenges Faced

| Challenge | Solution |
|-----------|----------|
| EventBridge rule not triggering | Checked `detail-type` exact match: "Security Hub Findings - Imported" |
| Lambda timeout on large findings | Increased timeout to 60s; paginate large finding batches |
| DynamoDB throttling | Switched to PAY_PER_REQUEST; added exponential backoff |
| Step Functions execution history | Limited to 25K events; used `ResultPath` to pass only needed data |
| SNS email not arriving | Confirmed subscription via email link; checked spam folder |

## Next Steps for Learning

- [ ] Add threat intel enrichment (AlienVault OTX, AbuseIPDB free tiers)
- [ ] Implement auto-remediation for safe findings (S3 block public, SG restrict SSH)
- [ ] Build a simple dashboard (QuickSight or static HTML + Lambda + API Gateway)
- [ ] Add cross-account simulation (assume role into member account)
- [ ] Integrate with Prowler for additional CIS checks
- [ ] Learn CDK for infrastructure-as-code instead of SAM

## Resources

- [AWS Security Hub User Guide](https://docs.aws.amazon.com/securityhub/latest/userguide/)
- [ASFF (AWS Security Finding Format)](https://docs.aws.amazon.com/securityhub/latest/userguide/securityhub-findings-format.html)
- [Step Functions Developer Guide](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- [EventBridge Event Patterns](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-event-patterns.html)
- [Prowler - Free Security Auditing](https://github.com/prowler-cloud/prowler)
- [AWS Free Tier](https://aws.amazon.com/free/)

---

*This was a learning project built entirely on AWS Free Tier. Questions? [Contact me](../../contact/) or check the [GitHub repo](https://github.com/aidilazazi).*
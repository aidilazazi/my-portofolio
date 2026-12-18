+++
date = '2026-09-15T10:00:00+07:00'
draft = false
title = 'AWS Cloud Practitioner Lab — Free Tier Security Practice'
description = 'Learning AWS security fundamentals using Free Tier: IAM, S3, CloudTrail, Config, Security Hub. Hands-on labs for cloud security basics.'
type = 'project'
layout = 'single'
image = '/images/project-cloud-audit.webp'
tags = ['AWS', 'Cloud Security', 'Free Tier', 'IAM', 'S3', 'Security Hub', 'Learning']
categories = ['Cloud Security', 'Learning', 'Home Lab']
+++

## Overview

Self-paced learning project using **AWS Free Tier** to practice cloud security fundamentals. Covers IAM best practices, S3 security, logging/monitoring setup, and basic compliance checks — all within Free Tier limits.

## Lab Environment

- **Account**: Personal AWS Free Tier (12 months free)
- **Regions**: ap-southeast-1 (Singapore), us-east-1 (N. Virginia)
- **Budget**: $0/month (Free Tier only)
- **Tools**: AWS Console, AWS CLI, CloudShell

## Learning Modules Completed

### Module 1: IAM Foundations
```bash
# Create admin user (not root)
aws iam create-user --user-name admin-aidil
aws iam attach-user-policy --user-name admin-aidil --policy-arn arn:aws:iam::aws:policy/AdministratorAccess
# Enable MFA (virtual)
aws iam enable-mfa-device --user-name admin-aidil --serial-number arn:aws:iam::123456789012:mfa/admin-aidil --authentication-code1 123456 --authentication-code2 789012

# Create least-privilege role for EC2
aws iam create-role --role-name EC2-SSM-Role --assume-role-policy-document file://trust-policy.json
aws iam attach-role-policy --role-name EC2-SSM-Role --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
```

**Key concepts**: Root account protection, least privilege, MFA, roles vs users, permission boundaries

### Module 2: S3 Security Hardening
```bash
# Create bucket with secure defaults
aws s3api create-bucket --bucket aidil-secure-lab --region ap-southeast-1 --create-bucket-configuration LocationConstraint=ap-southeast-1

# Block ALL public access
aws s3api put-public-access-block --bucket aidil-secure-lab --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# Enable default encryption (SSE-S3)
aws s3api put-bucket-encryption --bucket aidil-secure-lab --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

# Enable versioning
aws s3api put-bucket-versioning --bucket aidil-secure-lab --versioning-configuration Status=Enabled

# Bucket policy: deny unencrypted puts
aws s3api put-bucket-policy --bucket aidil-secure-lab --policy file://deny-unencrypted.json
```

**Key concepts**: Block Public Access, default encryption, versioning, bucket policies, access points

### Module 3: Logging & Monitoring Setup
```bash
# CloudTrail (multi-region)
aws cloudtrail create-trail --name aidil-security-trail --s3-bucket-name aidil-secure-lab --is-multi-region-trail --enable-log-file-validation
aws cloudtrail start-logging --name aidil-security-trail

# CloudWatch Logs for CloudTrail
aws logs create-log-group --log-group-name /aws/cloudtrail/aidil-security-trail
aws cloudtrail put-event-selectors --trail-name aidil-security-trail --event-selectors 'ReadWriteType=All,IncludeManagementEvents=true,DataResources=[{Type=AWS::S3::Object,Values=["arn:aws:s3:::aidil-secure-lab/"]}]'

# Config (recording all resources)
aws configservice put-configuration-recorder --configuration-recorder name=default,roleARN=arn:aws:iam::123456789012:role/aws-config-role --recording-group allSupported=true,includeGlobalResourceTypes=true
aws configservice put-delivery-channel --delivery-channel name=default,s3BucketName=aidil-secure-lab
aws configservice start-configuration-recorder --configuration-recorder-name default
```

**Key concepts**: CloudTrail multi-region, log validation, Config rules, S3 delivery

### Module 4: Security Hub & Foundational Standards
```bash
# Enable Security Hub
aws securityhub enable-security-hub --enable-default-standards

# Check enabled standards
aws securityhub get-enabled-standards

# Run Prowler (free alternative) for CIS checks
git clone https://github.com/prowler-cloud/prowler
cd prowler
pip install -r requirements.txt
python prowler.py -f ap-southeast-1 --cis
```

**Key concepts**: Security Hub standards (CIS, PCI, NIST), finding aggregation, Prowler automation

### Module 5: Network Security Basics
```bash
# VPC Flow Logs
aws ec2 create-flow-logs --resource-type VPC --resource-ids vpc-12345678 --traffic-type ALL --log-destination-type cloud-watch-logs --log-group-name /aws/vpc/flowlogs --deliver-logs-permission-arn arn:aws:iam::123456789012:role/flowlogs-role

# Security Group: restrict SSH to my IP only
MY_IP=$(curl -s ifconfig.me)/32
aws ec2 authorize-security-group-ingress --group-id sg-12345678 --protocol tcp --port 22 --cidr $MY_IP

# Remove 0.0.0.0/0 from SSH
aws ec2 revoke-security-group-ingress --group-id sg-12345678 --protocol tcp --port 22 --cidr 0.0.0.0/0
```

**Key concepts**: Flow logs, security groups, NACLs, VPC endpoints

## Free Tier Resources Used

| Service | Free Tier Limit | Usage |
|---------|-----------------|-------|
| EC2 | 750 hrs/mo (t2.micro) | 1 instance for SSM testing |
| S3 | 5 GB storage | 2 buckets (<100 MB) |
| CloudTrail | 1 trail free | 1 multi-region trail |
| Config | 10K config items/mo | ~2K items |
| Security Hub | 10K findings/mo | ~500 findings |
| CloudWatch Logs | 5 GB ingestion | ~500 MB |
| Lambda | 1M requests | Prowler automation |

## Key Learnings

1. **Root account = danger** — Never use root; create admin user + MFA immediately
2. **S3 Block Public Access** — Single setting prevents entire class of breaches
3. **CloudTrail multi-region** — Essential for global services (IAM, CloudFront, Route53)
4. **Config rules = continuous compliance** — Automated drift detection
5. **Security Hub = central view** — Aggregates GuardDuty, Inspector, Config, IAM Access Analyzer
6. **Free Tier is sufficient for learning** — All core security services available

## Challenges & Solutions

| Challenge | Solution |
|-----------|----------|
| Free Tier limits (e.g., Config 10K items) | Filter resource types; use `resourceTypes` in recorder |
| CloudTrail log volume | Use event selectors for data events only on critical buckets |
| Security Hub noise | Suppress rules for known-acceptable findings; use insight filters |
| CLI vs Console parity | Practice both; CLI for automation, Console for exploration |

## Next Steps

- [ ] Enable GuardDuty (30-day free trial)
- [ ] Set up IAM Access Analyzer for external access detection
- [ ] Practice incident response: simulate compromised key → rotate → investigate
- [ ] Learn Terraform for IaC security (checkov, tfsec)
- [ ] Explore AWS Well-Architected Tool for workload reviews

## Resources

- [AWS Free Tier](https://aws.amazon.com/free/)
- [AWS Security Best Practices](https://aws.amazon.com/security/security-learning/)
- [Prowler](https://github.com/prowler-cloud/prowler) — Free CIS/PCI/NIST checks
- [CloudSploit](https://cloudsploit.com/) — Free cloud security scanning
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)

---

*Related: [AWS Security Hub Automation](../../posts/aws-security-hub-automation/)*
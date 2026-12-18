+++
date = '2026-09-15T10:00:00+07:00'
draft = false
title = 'Lab AWS Cloud Practitioner — Praktik Keamanan Free Tier'
description = 'Mempelajari dasar keamanan AWS menggunakan Free Tier: IAM, S3, CloudTrail, Config, dan Security Hub. Lab praktik untuk memahami dasar keamanan cloud.'
type = 'project'
layout = 'single'
image = '/images/project-cloud-audit.webp'
tags = ['AWS', 'Keamanan Cloud', 'Free Tier', 'IAM', 'S3', 'Security Hub', 'Pembelajaran']
categories = ['Keamanan Cloud', 'Pembelajaran', 'Home Lab']
+++

## Ringkasan

Proyek belajar mandiri menggunakan **AWS Free Tier** untuk mempraktikkan dasar-dasar keamanan cloud. Materinya mencakup praktik terbaik IAM, keamanan S3, pengaturan pencatatan/pemantauan, dan pemeriksaan kepatuhan dasar — semuanya dalam batas Free Tier.

## Lingkungan Lab

- **Akun**: AWS Free Tier pribadi (gratis selama 12 bulan)
- **Wilayah**: ap-southeast-1 (Singapura), us-east-1 (Virginia Utara)
- **Anggaran**: $0/bulan (hanya Free Tier)
- **Perangkat**: AWS Console, AWS CLI, CloudShell

## Modul Pembelajaran yang Diselesaikan

### Modul 1: Dasar-Dasar IAM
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

**Konsep utama**: Perlindungan akun root, hak akses minimum, MFA, perbedaan role dan user, batas izin

### Modul 2: Penguatan Keamanan S3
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

**Konsep utama**: Block Public Access, enkripsi default, versioning, kebijakan bucket, access point

### Modul 3: Pengaturan Pencatatan & Pemantauan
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

**Konsep utama**: CloudTrail multi-region, validasi log, aturan Config, pengiriman ke S3

### Modul 4: Security Hub & Standar Dasar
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

**Konsep utama**: Standar Security Hub (CIS, PCI, NIST), agregasi temuan, otomatisasi Prowler

### Modul 5: Dasar Keamanan Jaringan
```bash
# VPC Flow Logs
aws ec2 create-flow-logs --resource-type VPC --resource-ids vpc-12345678 --traffic-type ALL --log-destination-type cloud-watch-logs --log-group-name /aws/vpc/flowlogs --deliver-logs-permission-arn arn:aws:iam::123456789012:role/flowlogs-role

# Security Group: restrict SSH to my IP only
MY_IP=$(curl -s ifconfig.me)/32
aws ec2 authorize-security-group-ingress --group-id sg-12345678 --protocol tcp --port 22 --cidr $MY_IP

# Remove 0.0.0.0/0 from SSH
aws ec2 revoke-security-group-ingress --group-id sg-12345678 --protocol tcp --port 22 --cidr 0.0.0.0/0
```

**Konsep utama**: Flow log, security group, NACL, endpoint VPC

## Sumber Daya Free Tier yang Digunakan

| Layanan | Batas Free Tier | Penggunaan |
|---------|-----------------|-------|
| EC2 | 750 hrs/mo (t2.micro) | 1 instance for SSM testing |
| S3 | 5 GB storage | 2 buckets (<100 MB) |
| CloudTrail | 1 trail free | 1 multi-region trail |
| Config | 10K config items/mo | ~2K items |
| Security Hub | 10K findings/mo | ~500 findings |
| CloudWatch Logs | 5 GB ingestion | ~500 MB |
| Lambda | 1M requests | Prowler automation |

## Pelajaran Utama

1. **Akun root berisiko** — Jangan gunakan akun root; segera buat user admin dan aktifkan MFA
2. **S3 Block Public Access** — Satu pengaturan dapat mencegah berbagai jenis kebocoran
3. **CloudTrail multi-region** — Penting untuk layanan global (IAM, CloudFront, Route53)
4. **Aturan Config = kepatuhan berkelanjutan** — Mendeteksi perubahan konfigurasi secara otomatis
5. **Security Hub = tampilan terpusat** — Menggabungkan temuan GuardDuty, Inspector, Config, dan IAM Access Analyzer
6. **Free Tier cukup untuk belajar** — Semua layanan keamanan inti tersedia

## Tantangan & Solusi

| Tantangan | Solusi |
|-----------|----------|
| Batas Free Tier (misalnya Config 10 ribu item) | Saring jenis resource; gunakan `resourceTypes` pada recorder |
| Volume log CloudTrail | Gunakan event selector untuk data event hanya pada bucket penting |
| Banyaknya temuan Security Hub | Sembunyikan temuan yang sudah diketahui dapat diterima; gunakan filter insight |
| Perbedaan CLI dan Console | Latih keduanya; CLI untuk otomatisasi, Console untuk eksplorasi |

## Langkah Berikutnya

- [ ] Aktifkan GuardDuty (uji coba gratis 30 hari)
- [ ] Siapkan IAM Access Analyzer untuk mendeteksi akses eksternal
- [ ] Latih respons insiden: simulasikan kunci yang bocor → rotasi → investigasi
- [ ] Pelajari Terraform untuk keamanan IaC (checkov, tfsec)
- [ ] Pelajari AWS Well-Architected Tool untuk meninjau workload

## Sumber Belajar

- [AWS Free Tier](https://aws.amazon.com/free/)
- [AWS Security Best Practices](https://aws.amazon.com/security/security-learning/)
- [Prowler](https://github.com/prowler-cloud/prowler) — Free CIS/PCI/NIST checks
- [CloudSploit](https://cloudsploit.com/) — Free cloud security scanning
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)

---

*Terkait: [Otomatisasi AWS Security Hub](../../posts/aws-security-hub-automation/)*
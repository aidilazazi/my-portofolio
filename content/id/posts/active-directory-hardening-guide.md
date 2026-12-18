+++
date = '2026-10-25T10:00:00+07:00'
draft = false
title = 'Panduan Penguatan Active Directory — Catatan Praktik Home Lab'
description = 'Catatan belajar dari membangun home lab Active Directory dan mempraktikkan teknik penguatan keamanan. Membahas administrasi bertingkat, delegasi, pemantauan, dan otomatisasi dengan PowerShell dari sudut pandang siswa.'
type = 'post'
layout = 'single'
image = '/images/project-ad-assessment.webp'
tags = ['Active Directory', 'Penguatan', 'Blue Team', 'PowerShell', 'Home Lab', 'Pembelajaran']
categories = ['Panduan', 'Blue Team', 'Pembelajaran']
+++

## Pendahuluan

Sebagai siswa keamanan siber yang membangun home lab, saya mendokumentasikan teknik penguatan AD yang saya praktikkan. Panduan ini mencerminkan proses belajar saya — dengan prioritas pada langkah yang paling berdampak untuk memutus jalur serangan di lingkungan lab.

## Hierarki Penguatan

Tidak semua kontrol memiliki dampak yang sama. Tentukan prioritas berdasarkan **dampaknya dalam memutus jalur serangan**:

```
┌─────────────────────────────────────────────────────────────┐
│  TIER 0: Identity Crown Jewels (Domain Controllers, AD)    │
├─────────────────────────────────────────────────────────────┤
│  TIER 1: Server Infrastructure (Apps, Databases, PKI)      │
├─────────────────────────────────────────────────────────────┤
│  TIER 2: Endpoints & Identity (Workstations, Users)        │
└─────────────────────────────────────────────────────────────┘
```

**Aturan**: Jika tingkat yang lebih tinggi berhasil dikompromikan, seluruh tingkat di bawahnya juga berisiko. Lindungi Tier 0 terlebih dahulu.

---

## Fase 1: Langkah Cepat (Minggu 1–2)

### 1.1 Hapus Delegasi Tanpa Batas

```powershell
# Find computers with unconstrained delegation
Get-ADComputer -Filter {TrustedForDelegation -eq $true} -Properties TrustedForDelegation |
  Select-Object Name, DNSHostName, OperatingSystem

# Remove where not strictly required (print servers, legacy apps)
Set-ADComputer -Identity "SERVER01" -TrustedForDelegation $false
```

**Pengecualian**: Hanya domain controller dan server yang telah mendapat persetujuan khusus (dengan alternatif constrained delegation).

### 1.2 Aktifkan Pre-Authentication untuk Semua Akun

```powershell
# Find accounts with pre-auth disabled (AS-REP roasting targets)
Get-ADUser -Filter {DoesNotRequirePreAuth -eq $true} -Properties DoesNotRequirePreAuth |
  Select-Object SamAccountName, DistinguishedName

# Enable pre-auth
Set-ADUser -Identity "svc_account" -DoesNotRequirePreAuth $false
```

### 1.3 Batasi Domain Admin ke Jumlah Minimum

```powershell
# Current Domain Admins
Get-ADGroupMember -Identity "Domain Admins" -Recursive |
  Select-Object Name, ObjectClass, DistinguishedName

# Target: 2-3 accounts max (break-glass + 1-2 daily admins)
# Move daily admins to Tier 0 admin group with time-bound access
```

### 1.4 Terapkan LAPS di Semua Sistem

```powershell
# Verify LAPS deployment coverage
Get-ADComputer -Filter {ms-Mcs-AdmPwd -ne "$null"} -Properties ms-Mcs-AdmPwd |
  Measure-Object

# Deploy via GPO to remaining systems
# Computer Config → Admin Templates → LAPS → Enable local admin password management
```

---

## Fase 2: Penguatan Struktural (Bulan 1–2)

### 2.1 Terapkan Administrasi Bertingkat

```
┌──────────────────────────────────────────────────────────────┐
│  TIER 0 ADMINS (3-5 accounts)                                │
│  • Domain Controllers, AD Schema, Config, DNS                │
│  • PAW (Privileged Access Workstation) required              │
│  • No email, web browsing, standard apps                     │
├──────────────────────────────────────────────────────────────┤
│  TIER 1 ADMINS (Server/Application teams)                    │
│  • Member servers, applications, databases                   │
│  • Separate admin accounts from user accounts                │
├──────────────────────────────────────────────────────────────┤
│  TIER 2 ADMINS (Helpdesk, Endpoint team)                     │
│  • Workstations, printers, local admin via LAPS              │
│  • No server or DC access                                    │
└──────────────────────────────────────────────────────────────┘
```

**Penerapan**:
1. Create OU structure: `OU=Admin Accounts,OU=Tier 0`, `OU=Tier 1`, `OU=Tier 2`
2. Create groups: `G_Tier0_Admins`, `G_Tier1_ServerAdmins`, `G_Tier2_Helpdesk`
3. Konfigurasikan GPO: pembatasan logon, penerapan PAW, dan Credential Guard

### 2.2 Constrained Delegation with Resource-Based Kerberos Constrained Delegation (RBCD)

```powershell
# Instead of traditional constrained delegation (admin-controlled),
# use RBCD (resource-controlled) — more secure, auditable

# On target resource (e.g., SQL Server computer object):
$webServer = Get-ADComputer -Identity "WEB01"
$sqlServer = Get-ADComputer -Identity "SQL01"

# Allow WEB01 to delegate to SQL01 for specific services
Set-ADComputer -Identity $sqlServer -PrincipalsAllowedToDelegateToAccount $webServer
```

### 2.3 Grup Protected Users & Kebijakan Autentikasi

```powershell
# Add high-value accounts to Protected Users group
Add-ADGroupMember -Identity "Protected Users" -Members "admin_tier0_01", "admin_tier0_02"

# Create Authentication Policy Silo for Tier 0
New-ADAuthenticationPolicy -Name "Tier0_AuthPolicy" -AllowedToAuthenticateFrom "PAW_Computers" -Enforce $true
New-ADAuthenticationPolicySilo -Name "Tier0_Silo" -AuthenticationPolicy "Tier0_AuthPolicy" -Enforce $true
Add-ADGroupMember -Identity "Tier0_Silo" -Members "G_Tier0_Admins"
```

---

## Fase 3: Pemantauan & Deteksi (Bulan 2–3)

### 3.1 Aktifkan Kebijakan Audit Keamanan Lanjutan

```powershell
# Critical audit settings via GPO
# Computer Config → Windows Settings → Security Settings → Advanced Audit Policy

# Account Logon
Audit Credential Validation = Success, Failure
Audit Kerberos Authentication Service = Success, Failure
Audit Kerberos Service Ticket Operations = Success, Failure

# Account Management
Audit Computer Account Management = Success, Failure
Audit Security Group Management = Success, Failure

# Detailed Tracking
Audit Process Creation = Success (include command line)
Audit PNP Activity = Success, Failure

# DS Access
Audit Directory Service Access = Success, Failure
Audit Directory Service Changes = Success, Failure
```

### 3.2 Terapkan Microsoft Defender for Identity (MDI)

```powershell
# MDI sensor deployment via GPO or SCCM
# Key detections enabled:
# - Reconnaissance (LDAP enumeration, BloodHound)
# - Credential Theft (DCSync, DCShadow, Pass-the-Hash)
# - Lateral Movement (SMB, WMI, RDP, Pass-the-Ticket)
# - Persistence (Golden Ticket, Skeleton Key, AdminSDHolder)
# - Domain Dominance (DCSync, Trust manipulation)
```

### 3.3 Baseline BloodHound & Deteksi Perubahan Konfigurasi

```powershell
# Run SharpHound weekly, compare to baseline
# Alert on:
# - New Domain Admins
# - New unconstrained delegation
# - New GPOs linked to Domain Controllers OU
# - Changes to AdminSDHolder
# - New trust relationships

# Automation script (run as scheduled task):
$baseline = Import-Clixml "C:\BloodHound\baseline.xml"
$current = Import-Clixml "C:\BloodHound\current.xml"
$diff = Compare-Object $baseline $current -Property "ObjectType", "Properties"
if ($diff) { Send-Alert -Message "AD drift detected: $($diff.Count) changes" }
```

---

## Fase 4: Otomatisasi & Keberlanjutan (Kuartal 1–2)

### 4.1 Privileged Access Management (PAM)

```powershell
# Microsoft Entra ID PIM (cloud) or MIM (on-prem) for JIT access
# Key principles:
# - Zero standing privileges for Tier 0
# - Time-bound elevation (max 4 hours)
# - Approval workflow for sensitive roles
# - Session recording for Tier 0 activities
```

### 4.2 Playbook Remediasi Otomatis

```powershell
# Example: Auto-remediate Domain Admin additions
# Event ID 4728 (member added to security group)
# Trigger: Azure Sentinel / Defender for Identity → Logic App / Runbook

param($GroupName, $MemberName)
if ($GroupName -eq "Domain Admins") {
    # Alert SOC
    Send-TeamsAlert -Title "Domain Admins Modified" -Body "$MemberName added to Domain Admins"
    
    # Auto-revert if not approved within 15 min
    Start-Sleep 900
    $approval = Check-ApprovalTicket -Group "Domain Admins" -Member $MemberName
    if (-not $approval) {
        Remove-ADGroupMember -Identity "Domain Admins" -Members $MemberName -Confirm:$false
        Send-TeamsAlert -Title "Auto-Reverted" -Body "$MemberName removed from Domain Admins (no approval)"
    }
}
```

### 4.3 Pipeline Penilaian Berkelanjutan

```yaml
# .github/workflows/ad-assessment.yml
name: Weekly AD Security Assessment
on:
  schedule:
    - cron: '0 2 * * 1'  # Weekly Monday 2 AM
jobs:
  bloodhound:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run SharpHound
        run: .\SharpHound.exe -c All -d $env:DOMAIN --output .\output
      - name: Analyze with BloodHound.py
        run: |
          python bloodhound_analyzer.py --input output --baseline baseline.json --alert-webhook $WEBHOOK
      - name: Upload Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: bloodhound-results
          path: output/
```

---

## Referensi Cepat: 20 Pemeriksaan Penguatan Utama

| # | Pemeriksaan | Prioritas | Verifikasi |
|---|-------|----------|--------------|
| 1 | No unconstrained delegation (except DCs) | P0 | `Get-ADComputer -Filter {TrustedForDelegation}` |
| 2 | Pre-auth enabled for all accounts | P0 | `Get-ADUser -Filter {DoesNotRequirePreAuth}` |
| 3 | Domain Admins ≤ 3 accounts | P0 | `Get-ADGroupMember "Domain Admins"` |
| 4 | LAPS deployed 100% | P0 | `Get-ADComputer -Filter {ms-Mcs-AdmPwd -ne "$null"}` |
| 5 | Tiered admin model implemented | P1 | Review OU/group structure |
| 6 | Protected Users group populated | P1 | `Get-ADGroupMember "Protected Users"` |
| 7 | RBCD used over traditional delegation | P1 | Audit `msDS-AllowedToActOnBehalfOfOtherIdentity` |
| 8 | Advanced audit policy enabled | P1 | `auditpol /get /category:*` |
| 9 | MDI/ATP sensors deployed | P1 | Portal verification |
| 10 | BloodHound baseline established | P1 | Weekly diff reports |
| 11 | SCPs/Guardrails for cloud AD (Entra) | P2 | Azure portal |
| 12 | PAM/JIT for Tier 0 access | P2 | PIM/MIM verification |
| 13 | AdminSDHolder ACLs hardened | P2 | `dsacls "CN=AdminSDHolder,CN=System,DC=domain,DC=com"` |
| 14 | KRBTGT password rotated 2x/year | P2 | Rotation schedule documented |
| 15 | Trust relationships reviewed | P2 | `Get-ADTrust -Filter *` |
| 16 | GPOs on DCs OU restricted | P3 | `Get-GPO -All | Where {$_.GpoStatus -ne "AllSettingsDisabled"}` |
| 17 | Service accounts use gMSA | P3 | `Get-ADServiceAccount -Filter *` |
| 18 | Password policy: 14+ chars, no expiration | P3 | Fine-grained password policies |
| 19 | SMB signing required on all systems | P3 | Registry/GP verification |
| 20 | LDAP signing/channel binding required | P3 | `ldapserverintegrity` registry |

---

## Sumber & Perangkat

- **BloodHound** + **SharpHound** — Analisis jalur serangan
- **PingCastle** — Penilaian kesehatan AD (jalankan setiap bulan)
- **AD ACL Scanner** — Audit izin
- **GPOADmin** — Pelacakan perubahan GPO
- **DSInternals** — Kualitas kata sandi, KRBTGT, DPAPI
- **ForestDruid** — Pemetaan trust
- **ADRecon** — Pengumpulan data AD secara menyeluruh

---

## Ringkasan

Penguatan AD bukan proyek sekali jalan — ini merupakan upaya berkelanjutan. Mulai dari Fase 1 (memutus jalur serangan dengan cepat), bangun kontrol struktural pada Fase 2, tingkatkan visibilitas pada Fase 3, lalu otomatisasikan keberlanjutan pada Fase 4.

**Kontrol yang paling efektif**: Hilangkan hak Domain Admin yang selalu aktif. Terapkan administrasi bertingkat dengan akses JIT. Langkah lainnya menjadi lapisan pertahanan tambahan.

---

*Ada pertanyaan atau masukan? [Hubungi saya](../../contact/) atau mulai diskusi di [GitHub](https://github.com/aidilazazi).*

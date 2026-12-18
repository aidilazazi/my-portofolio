+++
date = '2026-10-25T10:00:00+07:00'
draft = false
title = 'Active Directory Hardening Guide — Home Lab Practice Notes'
description = 'Learning notes from building an Active Directory home lab and practicing hardening techniques. Covers tiered administration, delegation, monitoring, and automation with PowerShell - written from a student perspective.'
type = 'post'
layout = 'single'
image = '/images/project-ad-assessment.webp'
tags = ['Active Directory', 'Hardening', 'Blue Team', 'PowerShell', 'Home Lab', 'Learning']
categories = ['Guides', 'Blue Team', 'Learning']
+++

## Introduction

As a cybersecurity student building my home lab, I documented the AD hardening techniques I practiced. This guide reflects my learning journey — prioritized by what I found most impactful for disrupting attack paths in a lab environment.

## The Hardening Hierarchy

Not all controls are equal. Prioritize by **impact on attack path disruption**:

```
┌─────────────────────────────────────────────────────────────┐
│  TIER 0: Identity Crown Jewels (Domain Controllers, AD)    │
├─────────────────────────────────────────────────────────────┤
│  TIER 1: Server Infrastructure (Apps, Databases, PKI)      │
├─────────────────────────────────────────────────────────────┤
│  TIER 2: Endpoints & Identity (Workstations, Users)        │
└─────────────────────────────────────────────────────────────┘
```

**Rule**: Compromise of a higher tier = compromise of all lower tiers. Protect Tier 0 first.

---

## Phase 1: Immediate Wins (Week 1-2)

### 1.1 Eliminate Unconstrained Delegation

```powershell
# Find computers with unconstrained delegation
Get-ADComputer -Filter {TrustedForDelegation -eq $true} -Properties TrustedForDelegation |
  Select-Object Name, DNSHostName, OperatingSystem

# Remove where not strictly required (print servers, legacy apps)
Set-ADComputer -Identity "SERVER01" -TrustedForDelegation $false
```

**Exception**: Only domain controllers and specifically approved servers (with constrained delegation alternatives).

### 1.2 Enable Pre-Authentication for All Accounts

```powershell
# Find accounts with pre-auth disabled (AS-REP roasting targets)
Get-ADUser -Filter {DoesNotRequirePreAuth -eq $true} -Properties DoesNotRequirePreAuth |
  Select-Object SamAccountName, DistinguishedName

# Enable pre-auth
Set-ADUser -Identity "svc_account" -DoesNotRequirePreAuth $false
```

### 1.3 Reduce Domain Admins to Minimum

```powershell
# Current Domain Admins
Get-ADGroupMember -Identity "Domain Admins" -Recursive |
  Select-Object Name, ObjectClass, DistinguishedName

# Target: 2-3 accounts max (break-glass + 1-2 daily admins)
# Move daily admins to Tier 0 admin group with time-bound access
```

### 1.4 Deploy LAPS Everywhere

```powershell
# Verify LAPS deployment coverage
Get-ADComputer -Filter {ms-Mcs-AdmPwd -ne "$null"} -Properties ms-Mcs-AdmPwd |
  Measure-Object

# Deploy via GPO to remaining systems
# Computer Config → Admin Templates → LAPS → Enable local admin password management
```

---

## Phase 2: Structural Hardening (Month 1-2)

### 2.1 Implement Tiered Administration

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

**Implementation**:
1. Create OU structure: `OU=Admin Accounts,OU=Tier 0`, `OU=Tier 1`, `OU=Tier 2`
2. Create groups: `G_Tier0_Admins`, `G_Tier1_ServerAdmins`, `G_Tier2_Helpdesk`
3. Configure GPOs: Logon restrictions, PAW enforcement, credential guard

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

### 2.3 Protected Users Group & Authentication Policies

```powershell
# Add high-value accounts to Protected Users group
Add-ADGroupMember -Identity "Protected Users" -Members "admin_tier0_01", "admin_tier0_02"

# Create Authentication Policy Silo for Tier 0
New-ADAuthenticationPolicy -Name "Tier0_AuthPolicy" -AllowedToAuthenticateFrom "PAW_Computers" -Enforce $true
New-ADAuthenticationPolicySilo -Name "Tier0_Silo" -AuthenticationPolicy "Tier0_AuthPolicy" -Enforce $true
Add-ADGroupMember -Identity "Tier0_Silo" -Members "G_Tier0_Admins"
```

---

## Phase 3: Monitoring & Detection (Month 2-3)

### 3.1 Enable Advanced Security Audit Policy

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

### 3.2 Deploy Microsoft Defender for Identity (MDI)

```powershell
# MDI sensor deployment via GPO or SCCM
# Key detections enabled:
# - Reconnaissance (LDAP enumeration, BloodHound)
# - Credential Theft (DCSync, DCShadow, Pass-the-Hash)
# - Lateral Movement (SMB, WMI, RDP, Pass-the-Ticket)
# - Persistence (Golden Ticket, Skeleton Key, AdminSDHolder)
# - Domain Dominance (DCSync, Trust manipulation)
```

### 3.3 BloodHound Baseline & Drift Detection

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

## Phase 4: Automation & Sustainability (Quarter 1-2)

### 4.1 Privileged Access Management (PAM)

```powershell
# Microsoft Entra ID PIM (cloud) or MIM (on-prem) for JIT access
# Key principles:
# - Zero standing privileges for Tier 0
# - Time-bound elevation (max 4 hours)
# - Approval workflow for sensitive roles
# - Session recording for Tier 0 activities
```

### 4.2 Automated Remediation Playbooks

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

### 4.3 Continuous Assessment Pipeline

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

## Quick Reference: Top 20 Hardening Checks

| # | Check | Priority | Verification |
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

## Resources & Tools

- **BloodHound** + **SharpHound** — Attack path analysis
- **PingCastle** — AD health assessment (run monthly)
- **AD ACL Scanner** — Permission auditing
- **GPOADmin** — GPO change tracking
- **DSInternals** — Password quality, KRBTGT, DPAPI
- **ForestDruid** — Trust mapping
- **ADRecon** — Comprehensive AD data collection

---

## Summary

AD hardening is not a one-time project — it's a continuous discipline. Start with Phase 1 (immediate attack path disruption), build structural controls in Phase 2, establish visibility in Phase 3, and automate sustainability in Phase 4.

**The single most effective control**: Eliminate standing Domain Admin privileges. Implement tiered administration with JIT access. Everything else is defense-in-depth.

---

*Questions or additions? [Contact me](../../contact/) or open a discussion on [GitHub](https://github.com/aidilazazi).*
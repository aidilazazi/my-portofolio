+++
date = '2026-11-15T10:00:00+07:00'
weight = 1
draft = false
title = 'DILZTOOLS — Python SQL Injection Utility'
description = 'Python utility for practicing UNION-based SQL Injection: column count detection, data type compatibility testing. Built for PortSwigger Web Security Academy labs.'
type = 'project'
layout = 'single'
image = 'proyek/dilztools.png'
tags = ['Python', 'SQL Injection', 'Security Tools', 'PortSwigger', 'Learning']
categories = ['Security Tools', 'Programming']
+++

## Overview

**DILZTOOLS** is a Python utility I built to practice and automate UNION-based SQL Injection techniques. It helps with column count detection, data type compatibility testing, and payload generation for learning purposes.

**Repository**: [github.com/aidilazazi/dilztools](https://github.com/aidilazazi/dilztools)

## Features

- **Column Count Detection** — Automated ORDER BY and UNION NULL techniques
- **Data Type Compatibility** — Tests which columns accept string, integer, or other types
- **Payload Generation** — Creates valid UNION payloads for data extraction
- **PortSwigger Lab Integration** — Tested against Web Security Academy SQLi labs

## Technical Details

### Core Functionality

```python
# Column count detection via ORDER BY
def detect_columns(url, param, max_cols=20):
    for i in range(1, max_cols + 1):
        payload = f"' ORDER BY {i}--"
        if not is_error(response):
            return i
    return None

# Data type probing via UNION SELECT
def probe_types(url, param, col_count):
    types = ['NULL', '1', "'a'", 'VERSION()']
    # Test each column with different types
```

### Learning Outcomes

- Deep understanding of UNION-based SQLi mechanics
- Database fingerprinting through version queries
- Data extraction techniques (schema, tables, columns)
- WAF bypass basics (encoding, comments, case variation)

## Testing Environment

- **PortSwigger Web Security Academy** — SQL Injection labs (Apprentice to Practitioner)
- **Local DVWA** — Damn Vulnerable Web App for safe practice
- **Custom PHP/MySQL test apps** — Built for specific technique validation

## Skills Demonstrated

- Python scripting for security automation
- SQL injection methodology (manual + automated)
- Web application security testing workflow
- Git/GitHub version control and documentation

## Future Improvements

- [ ] Add time-based blind SQLi support
- [ ] Implement WAF evasion techniques
- [ ] Add PostgreSQL/Oracle/MSSQL specific payloads
- [ ] Create CLI interface with argparse
- [ ] Package as pip-installable tool

## References

- [PortSwigger SQL Injection Cheatsheet](https://portswigger.net/web-security/sql-injection/cheat-sheet)
- [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [MySQL UNION Syntax](https://dev.mysql.com/doc/refman/8.0/en/union.html)

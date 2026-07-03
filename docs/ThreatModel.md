# VulnBank Threat Model

This document outlines the threat model for **VulnBank**. As an AppSec training platform, it is designed to analyze vulnerabilities, security threats, and secure coding practices.

## Scope of Analysis

The application models a consumer banking system containing:
- User accounts (credentials, profiles).
- Financial transactions (transfers, deposits).
- Statements and receipts (file upload/downloads).
- Administrative dashboards.

## System Boundaries and Trust Levels

1. **Anonymous User**: Accesses the landing page and public marketing content.
2. **Authenticated Customer**: Accesses transfer dashboards, statement downloads, profile updates.
3. **Database (SQLite)**: Contains core application data. Operates inside the server environment.
4. **Administrator**: Accesses user administration controls, configurations, and transaction audits.

## Primary Threat Vectors (OWASP Top 10 Context)

- **A01:2021-Broken Access Control**: Direct Object Reference or IDOR, allowing customers to view other users' statements.
- **A03:2021-Injection**: SQL Injection via search parameters, query inputs, or form fields. Cross-Site Scripting (XSS) via unescaped client profiles or inputs.
- **A05:2021-Security Misconfiguration**: Debug flags left active in production, exposed database paths, default session secrets.
- **A07:2021-Identification and Authentication Failures**: Brute force vulnerabilities, weak hashing, lack of session invalidation on logout.
- **A08:2021-Software and Data Integrity Failures**: Insecure file uploads allowing execution of server-side code (Remote Code Execution).

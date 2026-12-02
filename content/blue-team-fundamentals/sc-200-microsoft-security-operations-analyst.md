---
title: "SC-200 — Microsoft Security Operations Analyst Notes"
date: "2025-07-01"
tags:
  - "SC-200"
  - "Microsoft Sentinel"
  - "Defender XDR"
  - "KQL"
note: "Microsoft Defender XDR, KQL hunting, custom detections, Entra sign-in investigation, and SOC analyst workflows."
dir: auto
---

# Week 1
### What is Microsoft Defender XDR?
The cybersecurity landscape is rapidly evolving, and traditional tools often struggle to keep up with modern threats. **Microsoft Defender XDR** offers a robust solution by acting as a **security command center** for Microsoft 365 environments. It unifies data from multiple sources—**endpoints, emails, applications, and user identities**—to provide a comprehensive view of your organization's security posture.

- **Endpoints**: XDR monitors devices like laptops and servers to detect threats such as malware, unauthorized access, and unusual file changes.

- **Emails**: It analyzes sender details, attachments, and content to catch phishing and spam threats.

- **Applications**: It tracks usage to identify unauthorized apps, suspicious activities, and software vulnerabilities.

- **User identities**: XDR reviews login patterns and account behavior to spot compromised or suspicious accounts.

By correlating this data, XDR identifies complex attack patterns that isolated tools might miss. In essence, Microsoft Defender XDR serves as the **central nervous system** of your security operations, enabling **proactive threat detection and coordinated defense**. Further capabilities will be explored in future videos.

#### Key Benefits of Microsoft Defender XDR

One of the most significant advantages of XDR is its **ability to unify security data from multiple sources**—such as endpoints, email, user identities, and cloud applications—into a **single platform**. Unlike traditional security tools that operate in isolation and only analyze data within their specific domain, XDR **breaks down these silos** and provides a **centralized, correlated view of all activity across the network**.

This unified approach results in **three major improvements**:

1. **Correlated Threat Detection**
- XDR **connects seemingly unrelated events** from different sources to uncover complex attack patterns.

- Example: It may detect a suspicious login from one location and later correlate it with unusual file access behavior by the same user—something siloed tools might not catch.

- This correlation gives security professionals **better context and situational awareness**, allowing them to see the **full scope of an attack**.

2. **Advanced Analytics & Machine Learning**
- XDR uses **behavioral analytics and machine learning** to detect anomalies.

- It can identify activities that **deviate from normal user behavior** or exceed security thresholds (like a user accessing hundreds of files suddenly).

- These techniques allow XDR to **spot threats early**, even if the attacker is using novel or stealthy methods.

- As a result, threats that would normally go undetected are caught before they cause major harm.

2. **Faster and More Effective Incident Response**
- XDR **automates key tasks** such as:
    - **Prioritizing alerts** so analysts focus on what matters most.

    - **Triggering automated responses** (like isolating a device or disabling a compromised account).

- It provides a **unified investigation interface**, helping teams quickly analyze incidents, determine root causes, and act.

- This significantly **reduces response time**, enabling organizations to **contain and remediate threats before they escalate**.

### Alert Configuration & Notifications - Incidents
#### Why Configure Alerts?
1. **Prioritize Threats**: Focus on critical alerts that need immediate attention.

2. **Enable Timely Response**: Fast notifications help reduce potential damage.

3. **Eliminate Noise**: Filter out irrelevant alerts to reduce alert fatigue.

#### Steps to Configure Alerts
1. **Navigate** to **security.microsoft.com**.

2. Go to **Investigation and Response &gt; Incidents and Alerts**.

3. Click on **Settings** (bottom right corner).

4. Under **Defender XDR &gt; General**, go to **Email notifications**.

#### Create an Alert Notification Rule
- **Name the Rule** (e.g., “Top Threats”).

- **Set Frequency** and choose to include:

    - Organization name

    - Portal links

- **Choose Sources** (e.g., Defender for Cloud Apps, Entra ID).

- **Set Severity Level** (e.g., Medium).

- **Customize by Device Group or Threat Type**.

#### Set Recipients
- Add email addresses (e.g., **soc@wizlabs.com**).

- Optionally, use **distribution lists** or **security groups**.

- Click **Submit** to finalize the rule

### Automated Investigation & Response (AIR)
#### What Is AIR?
**Automated Investigation and Response (AIR)** is like a **digital SOC analyst** built into Microsoft Defender XDR.
It helps detect, investigate, and respond to threats **automatically**, enhancing the overall efficiency of a Security Operations Center (SOC).
#### Key Benefits of AIR
1. **Amplifies SOC Capacity**
    - Handles **repetitive tasks** so human analysts can focus on complex threats.

2. **Accelerates Incident Response**
    - Operates at **machine speed**, responding within seconds or minutes.

3. **Enhances Threat Hunting**
    - Correlates data across systems to **uncover hidden patterns** and early signs of attack.

4. **Ensures Consistency and Reliability**
    - Follows **predefined playbooks**, ensuring uniform response regardless of analyst experience.

5. **Reduces Alert Fatigue**
    - Filters **false positives** and automates **routine responses** so analysts can prioritize real threats.

#### Suppressing Alerts
The goal is to **reduce noise**—for example, if a known script or tool used by your IT team always triggers a warning but you know it's safe, you can stop it from showing up in the alert list.

**Two suppression scopes**
You can choose where you want to apply the suppression:
1. **Suppress on this device**
    - The alert will be suppressed **only on the specific device** where it appeared.

    - Useful when the activity is allowed on one machine (e.g., a testing server) but not across the whole network.

2. **Suppress in my organization**
    - The alert will be suppressed **across all devices** in your network.

    - Useful when the tool or activity is common and known to be safe everywhere (e.g., a trusted in-house admin tool).

**Important Note**
- Suppression **only affects future alerts**, **not the ones already in the alert queue**.

	- That means once a suppression rule is created, it will **only stop similar alerts from appearing moving forward**, but won’t remove the ones already generated before the rule was made.

## Microsoft Defender XDR – KQL & Custom Detection

#### Purpose
Use **Kusto Query Language (KQL)** for:
- Threat hunting across Defender data sources

- Building **custom detection rules** that automatically trigger alerts or actions

#### Data Types in Advanced Hunting

| Data Type   | Description                         | Update Frequency                            |
| ----------- | ----------------------------------- | ------------------------------------------- |
| Event data  | Alerts, security events, activities | Near real-time                              |
| Entity data | Devices, users, identities          | Every 15 minutes (partial), 24 hours (full) |
| Time zone   | All timestamps are in **UTC**       |                                             |

#### Common Data Tables (Schema)

| Table Name              | Description                                        |
| ----------------------- | -------------------------------------------------- |
| AlertEvidence           | Files, IPs, URLs, users, or devices tied to alerts |
| AlertInfo               | Metadata on alerts across Defender products        |
| CloudAppEvents          | Office 365 and cloud service events                |
| DeviceEvents            | General device activity (AV, Exploit Guard, etc.)  |
| DeviceProcessEvents     | Process creation and behavior                      |
| DeviceFileEvents        | File system changes                                |
| DeviceLogonEvents       | Logon and authentication attempts                  |
| DeviceRegistryEvents    | Registry reads/writes                              |
| DeviceNetworkEvents     | Network connection events                          |
| EmailEvents             | Email delivery and filtering data                  |
| EmailAttachmentInfo     | Details on attachments                             |
| EmailUrlInfo            | URLs extracted from emails                         |
| IdentityDirectoryEvents | AD domain controller events                        |
| IdentityInfo            | Account metadata from Entra ID and other sources   |
| IdentityLogonEvents     | Auth attempts via AD or online services            |

### KQL Syntax Cheatsheet

#### Basic Query

``` kusto
DeviceEvents
| where Timestamp > ago(1d)
| where ActionType == "AntivirusDetection"
| project Timestamp, DeviceName, FileName, ActionType

```
### Filtering

```kusto
| where FileName endswith ".exe" | where AccountName == "admin"
```
### Summarize and Grouping

```ksuto
DeviceProcessEvents | summarize count() by FileName
```
### Sorting

```kusto
| sort by Timestamp desc
```

### Aggregation with Conditions

```kusto
DeviceEvents | where ActionType == "AntivirusDetection" | summarize count() by DeviceId | where count_ > 5
```

### Join Example

```kusto
DeviceEvents | join kind=inner (DeviceLogonEvents) on DeviceId
```

#### Custom Detection Rules
1. **Write a Query**
    - Must return: `Timestamp`, `DeviceId`, and `ReportId`

    - Test first in Advanced Hunting before using

2. **Sample Query for Detection Rule**

```kusto
DeviceEvents | where Timestamp > ago(7d) | where ActionType == "AntivirusDetection" | summarize (Timestamp, ReportId) = arg_max(Timestamp, ReportId), count() by DeviceId | where count_ > 5
```

3. **Configure Rule**
    - Name, description, MITRE mapping

    - Set frequency: hourly, every 3/12/24 hours, or Continuous near real-time (NRT)

    - Choose impacted entities (e.g., DeviceId or AccountName)

    - Select actions (e.g., isolate device, quarantine file)

4. **Actions on Devices**
    - Isolate device

    - Collect investigation package

    - Run antivirus scan

    - Initiate automated investigation

5. **Actions on Files**
    - Block or allow file

    - Quarantine file

6. **Scope and Review**
    - Choose all devices or specific groups

    - Save and enable the rule

---
## Microsoft Entra Sign-in Log Investigation

#### Purpose

Investigate user sign-in activity to analyze authentication attempts, detect suspicious behavior, and review Conditional Access policy outcomes.

#### Where to Access Sign-in Logs

| Platform                                  | Table Name            | Usage                                                          |
| ----------------------------------------- | --------------------- | -------------------------------------------------------------- |
| Microsoft Defender XDR (Advanced Hunting) | `AADSignInEventsBeta` | Used in Microsoft 365 Defender Advanced Hunting                |
| Microsoft Entra ID Log Analytics          | `SigninLogs`          | Used in Azure Monitor / Log Analytics                          |
| Azure Portal (GUI)                        | Sign-in Logs blade    | Navigate to **Microsoft Entra ID &gt; Monitoring &gt; Sign-in Logs** |

#### Key Sign-in Details Available

- Date and time of sign-in
- Username and application name
- Sign-in status (success or failure)
- IP address and location
- Device and browser information
- Conditional Access policy results

### Useful KQL Examples

#### Sign-ins by user over last 7 days

```kusto
SigninLogs
| where TimeGenerated > ago(7d)
| summarize count() by UserPrincipalName
```

#### Failed sign-ins with reason

```kusto
SigninLogs
| where TimeGenerated > ago(1d)
| where ResultType != 0
| project TimeGenerated, UserPrincipalName, AppDisplayName, IPAddress, ResultDescription
```

#### Sign-ins blocked by Conditional Access

```kusto
SigninLogs
| where TimeGenerated > ago(1d)
| where ConditionalAccessStatus == "failure"
| project UserPrincipalName, AppDisplayName, ConditionalAccessStatus, ConditionalAccessPolicies
```

#### Sign-in count by location

```kusto
SigninLogs
| where TimeGenerated > ago(3d)
| summarize count() by CountryOrRegion, City, UserPrincipalName
```

### Common Columns in Sign-in Logs

| Column                         | Description                                      |
| ------------------------------ | ------------------------------------------------ |
| TimeGenerated                  | Timestamp of the sign-in (in UTC)                |
| UserPrincipalName              | User's login name                                |
| AppDisplayName                 | Targeted application                             |
| IPAddress                      | Source IP address                                |
| ResultType / ResultDescription | Sign-in outcome details                          |
| ConditionalAccessStatus        | Whether Conditional Access allowed or blocked it |
| ConditionalAccessPolicies      | Applied policies and their results               |
| DeviceDetail                   | Device and browser information                   |
| LocationDetails                | City, region, and country                        |

#### Notes

- Use `SigninLogs` in Azure Log Analytics for large-scale correlation and dashboarding.
- Use `AADSignInEventsBeta` in Microsoft Defender for threat hunting and cross-correlation with device or alert data.
- All time-based data is recorded in UTC.

---
### Threat Analytics
**Threat Analytics** in Microsoft Defender XDR provides **expert threat intelligence** to help security teams quickly detect, assess, and respond to **emerging threats**, including:
- Advanced threat actors

- Critical vulnerabilities

- Malware and attack techniques

Access it from the **Threat Intelligence** section or **Threat Analytics dashboard** in the Microsoft Defender portal.

#### Key Focus Areas
- **High Impact**: Threats with the most potential damage

- **High Exposure**: Threats you're most vulnerable to, based on severity and affected devices

#### Dashboard Sections
- **Latest Threats** – Recently updated reports

- **High Impact Threats** – Ranked by active/resolved alerts

- **Highest Exposure** – Based on severity and number of vulnerable devices

#### Threat Report Breakdown
- **Overview**: Summarizes threat, impact, and exposure

- **Related Incidents**: Lists linked active incidents

- **Impacted Assets**: Shows affected devices/mailboxes

- **Prevented Emails**: Threat emails blocked or junked

- **Exposure & Mitigations**: Recommended security actions (patches, configurations, protection)

#### Tags & Filters
Filter reports by:
- **Threat Tags**: Ransomware, Phishing, Vulnerability, Activity Group
- **Report Type**: Tools, techniques, etc.

#### Analyst Report
- Detailed expert analysis
- Includes MITRE ATT&CK mapping, attack chain, response guidance, and hunting queries

#### Email Notifications
Set up alert rules to get notified for:
- All new/updated reports
- Specific tags or types

**Note**: Notification rule names must use only English letters and numbers—no spaces or symbols.

---

### Configure Microsoft Defender Portal – Cheat Sheet

#### Access Settings

- Go to **Microsoft Defender portal**
- Navigate to:
    **Settings &gt; Microsoft Defender XDR &gt; Email notifications**

#### Types of Email Notifications

|Notification Type|Triggered When|
|---|---|
|Incidents|A new incident is created|
|Threat Analytics|A new threat analytics report is published|

### Configure Incident Email Notifications
1. Go to:
    **Settings &gt; Microsoft Defender XDR &gt; Email notifications &gt; Incidents**

2. To add a new rule:

    - Select **Add incident email notification**

    - Enter **name** and **description**, then Next

    - Choose **device and alert criteria**, then Next

    - Enter **recipient email address**, then Next

    - Click **Create rule**

### Configure Threat Analytics Email Notifications
1. Go to:
    **Settings &gt; Microsoft Defender XDR &gt; Email notifications &gt; Threat Analytics**

2. To add a new rule:

    - Select **Create a notification rule**

    - Enter **name** and **description**, then Next

    - Choose **threat analytics criteria**, then Next

    - Enter **recipient email address**, then Next

    - Click **Create rule**

---
### Data Loss Prevention (DLP) in Microsoft 365

#### What is DLP?
DLP is a set of **strategies, technologies, and processes** used to:

- Detect and prevent **unauthorized or accidental disclosure** of sensitive information

- Identify, monitor, and protect confidential data wherever it resides or moves

#### Why DLP Matters in Microsoft 365
Microsoft 365 holds critical data such as:

- Emails, documents, financial records, customer information

**DLP helps you:**
- **Protect sensitive data** (PII, financial, IP)

- **Prevent accidental data leaks**

- **Detect malicious insider threats**

- **Comply with regulations** (GDPR, HIPAA, PCI DSS)

#### How DLP Works in Microsoft 365

1. Content Discovery & Classification
- **Sensitivity Labels**: Mark data as Confidential, Public, etc.

- **EDM (Exact Data Match)**: Detects specific patterns like credit card numbers or SSNs

- **Content Inspection**: Scans emails/docs using keywords, regex, or ML

2. **Policy Enforcement**
- **Policy Tips**: Real-time user guidance to avoid violations

- **Blocking**: Prevents sending/sharing sensitive data via email, Teams, etc.

- **Quarantine/Isolation**: Flags data for admin or security team review

3. **Monitoring & Reporting**
- **Activity Explorer**: Tracks data sharing and movement

- **Alerts**: Triggered by violations or suspicious actions

- **Reports**: Support audits, policy compliance, and investigation

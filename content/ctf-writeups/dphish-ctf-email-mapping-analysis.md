---
title: "dPhish CTF — Full Email Mapping and Analysis"
date: "2026-09-19"
tags:
  - "dPhish"
  - "CTF"
  - "Phishing"
  - "Email Analysis"
  - "Campaign Mapping"
note: "A practical dPhish CTF campaign-mapping workflow: grouping alerts, classifying attacks, following the chain, extracting IOCs, and avoiding common mistakes."
dir: auto
---

## dphish CTF – Practice Environment
---
### 1. Overview
- Total alerts in portal: 38
- Multi-alert campaigns: 11
- Single / outlier alerts: 3
- Main detection engine: Atomic
- Most alerts are already SLA breached
---
### 2. Campaign Mapping Table
First of all we need to know emails campaigns, we have 36 mail separated to 11 campaigns, and 3 mail didn't have any follower.

|#|Campaign|Alerts|Count|Type|
|---|---|---|---|---|
|1|Check-4327.../ZOHG (ClickApp / payment)|mail4, 22, 25, 35|4|Payment / Fake service|
|2|FW: David has shared a secure document|mail10, 19, 27, 30|4|Secure document share|
|3|Deploy key for the build host|mail11, 20, 28, 31|4|Credential / Access|
|4|CRA Notice of Collection|mail1, 17, 23|3|Government impersonation|
|5|Re: Attention: Review & E-endorsement|mail3, 18, 24|3|E-sign / Document|
|6|Team Invoice|mail5, 13, 32|3|Invoice|
|7|Procurement Compliance Agreement (homoglyph)|mail9, 21, 26, 29|**4**|Procurement + Homoglyph|
|8|united scientific equipment|mail2, 14|2|Business inquiry|
|9|RE: Urgent Invoice & Down Payment|mail7, 15|2|BEC / Invoice|
|10|FW: Technical Question for Gerdau|mail8, 16|2|Business / Reply-chain|
|11|Credentials handover (API key)|mail37, 38|2|Credential leak / API key|
|12|**Others (single)**|mail6, mail34, mail36|3|See below|

---
### 3. Single Alerts
what is others columns?

|Mail|Title|From|Notes|
|---|---|---|---|
|**mail6**|Important Notice for [brad@malware-traffic-analysis.net](mailto:brad@malware-traffic-analysis.net)|Email Service &lt;[no_reply@verify.com](mailto:no_reply@verify.com)&gt;|Credential / ownership confirmation phishing|
|**mail34**|Re: Re: [subject line information removed]|&lt;-&gt;|Heavily stripped subject – needs deep look|
|**mail36**|⚠️ Warning: ✅ Final notice : malware-traffic-analysis.net™|malware-traffic-analysis.net Support &lt;[sues@mwifi.com](mailto:sues@mwifi.com)&gt;|High-urgency credential confirmation (same target as mail6)|

---
### 4. Detailed Campaign Analysis

#### 4.1 Campaign: Check-4327.../ZOHG (ClickApp / Adobe Document Cloud)

**Alerts:** mail4, mail22, mail25, mail35
**Count:** 4
**Verdict:** **True Positive – Phishing (HTML Smuggling)**
**Severity:** Critical
**Risk Score range:** 47 – 54

---
##### Summary

All four alerts are the **same phishing email** (or near-identical copies) targeting the same recipient.
The attacker impersonates **Adobe Document Cloud / Adobe Sign** and delivers an **HTML attachment** that uses HTML smuggling techniques.

##### Key Indicators

| Field             | Value                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Subject**       | Check-4327-01928220192019-6180/ZOHG                                                                                    |
| **From**          | no-reply@clickapp.ec (also seen: no-reply@clicapp.cc, no-reply@licapp.cc) -classic lookalike / typo-squatting pattern- |
| **To**            | mike.bellsmith@gescan.com                                                                                              |
| **Date**          | Sat, 18 Jul 2026 15:25:56 +0000                                                                                        |
| **Message-ID**    | &lt;0100019f75d58a18-7b866fcb-f6b3-49b4-a914-8c8424fd857f-000000@email.amazonses.com&gt;                                     |
| **Sending infra** | Amazon SES (a8-50.smtp-out.amazonses.com)                                                                              |
| **Auth**          | SPF: Softfail / DKIM: Fail / DMARC: Fail                                                                               |
| **Attachment**    | SecureMessageAtt.html (HTML smuggling)                                                                                 |
| **Theme**         | Fake Adobe Document Cloud – “Document Attached – please download and open via Adobe Cloud”                             |

##### Why it is phishing (Technical reasons)

- **Authentication completely failed** (SPF softfail + DKIM fail + DMARC fail)
- Reply-To: Not visible in the exported JSON/raw data.
	- However, the Atomic engine triggered the rules “Reply-To Mismatch” and “DMARC Fail with Reply-To Mismatch”, which confirms that a Reply-To header was present and did not align with the From / Return-Path.
- **HTML attachment** from untrusted sender
- **HTML smuggling** technique detected (recipient email address embedded inside the HTML)
- **YARA signature** matched on the attachment
- **Final URL differs from input** + Redirect detected
- Brand impersonation of Adobe Document Cloud / Adobe Sign
- Suspicious lookalike domains: clickapp.ec, clicapp.cc, licapp.cc

##### Triggered Atomic Rules (main ones)
- DKIM Failure with Attachments
- DMARC Fail with Reply-To Mismatch
- Attachment: Any HTML File (Untrusted Sender)
- HTML smuggling containing recipient email address
- Reply-To Mismatch
- Final URL Differs From Input (Any Redirect)
- Redirect Present — Forwarding Detected
- Attachment matches a YARA signature
- All email authentications failed (SPF, DKIM, DMARC)

##### IOCs to collect

**Domains / Emails:**
- clickapp.ec
- clicapp.cc
- licapp.cc
- no-reply@clickapp.ec
- no-reply@clicapp.cc
- no-reply@licapp.cc
- adobesign@adobesign.com (mentioned in body – social engineering)

##### Infrastructure
- **Sending service:** Amazon SES
- **SMTP host:** a8-50.smtp-out.amazonses.com
- **Message-ID domain:** email.amazonses.com

> Amazon SES is a legitimate email delivery service; its presence alone is not malicious. In this case, it was used as the delivery infrastructure for the suspicious campaign.

**Attachment:**
- SecureMessageAtt.html (HTML smuggling payload)

**Target:**
- mike.bellsmith@gescan.com

##### Social Engineering Indicators
- Fake Adobe Document Cloud / Adobe Sign branding
- “Document Attached – please download and open via Adobe Cloud” lure
- adobesign@adobesign.com referenced in the message body
- Lookalike sender domains: clickapp.ec, clicapp.cc, licapp.cc

---
#### 4.2 Campaign: FW: David has shared a secure document

**Alerts:** mail10, mail19, mail27, mail30
**Count:** 4
**Verdict:** **True Positive – Phishing**
**Severity:** Critical (3) / High (1)
**Risk Score range:** 38 – 45

---
##### Summary

The four alerts appear to be **duplicate detections of the same email**, sharing the same Message-ID and timestamp.
The message uses a document-sharing social engineering lure (“David has shared a secure document with you”) and directs the recipient to a phishing HTML page hosted on Google Firebase Storage.

##### Key Indicators

| Field            | Value                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------- |
| **Subject**      | FW: David has shared a secure document with you.                                       |
| **From**         | Maplecrest [Kati A. Carrigan] &lt;maplecrest@ncaltc.com&gt; (also observed with ncalttc.com) |
| **To**           | support@netsurit.com                                                                   |
| **Date**         | Fri, 17 Jul 2026 14:37:55 +0000                                                        |
| **Message-ID**   | &lt;f628fa905f9f4982acf7853aadb724ac@ncaltc.com&gt;                                          |
| **Auth**         | SPF: Pass                                                                              |
| **Lure**         | Document-sharing notification + “Preview Document”                                     |
| **Landing page** | HTML page hosted on Google Firebase Storage (GENERAL PAGE.html)                        |

##### Why it is phishing

**High-confidence indicators:**
- YARA signature match on content/attachment
- Credential-harvesting language
- External sender combined with urgency language
- Final URL differs from input + redirect detected
- Encoded content in HTML / URL percent-encoding
- Suspicious file entropy (possible obfuscation)
- Document-sharing social engineering lure
- Sender domain variation observed (ncaltc.com / ncalttc.com)

**Supporting observations:**
- SPF passed (sending infrastructure was authorized for the sender domain; this does **not** establish that the email itself is legitimate)
- HTTP 403 response - flagged by Atomic as a potential cloaking indicator
- The phishing URL was wrapped by Microsoft Outlook SafeLinks. The underlying destination remains the Firebase Storage HTML page.
- Page hosted on legitimate infrastructure (Google Firebase Storage) that can be abused for phishing

##### Triggered Atomic Rules
- Attachment matches a YARA signature
- Suspicious File Entropy – Possible Obfuscation Detected
- HTTP 403 Forbidden - Cloaking Indicator
- Final URL Differs From Input (Any Redirect)
- Redirect Present - Forwarding Detected
- URL Contains Encoded Characters (%XX)
- Encoded Content in HTML
- External Sender with URL and Urgency Language
- Credential Harvesting Language

##### IOCs

**Confirmed observed:**
- maplecrest@ncaltc.com
- maplecrest@ncalttc.com (domain variation)
- ncaltc.com / ncalttc.com
- Message-ID: f628fa905f9f4982acf7853aadb724ac@ncaltc.com
- Target: support@netsurit.com
- Firebase Storage URL:
    https://firebasestorage.googleapis.com/v0/b/sugar-afabf.firebasestorage.app/o/GENERAL%20PAGE.html

---
#### 4.3 Campaign: Deploy key for the build host

**Alerts:** mail11, mail20, mail28, mail31
**Count:** 4
**Verdict:** **True Positive – Sensitive Data Exposure (DLP)**
**Severity:** High
**Risk Score:** 70 (all four)

---
##### Summary

The four alerts appear to be **duplicate detections of the same email**, sharing the same Message-ID and timestamp.
The message body contains a full **RSA private key** (SSH/deploy key) in clear text. Atomic detected it via DLP rules.

No classic phishing indicators (malicious URLs, HTML attachments, brand impersonation, or credential-harvesting language) were observed. This is consistent with either an accidental internal data leak or a simulated DLP test.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|Deploy key for the build host|
|**From**|Corporate Systems &lt;systems@meridian-supplies-test.com&gt;|
|**To**|partner@kohert.site|
|**Date**|Thu, 06 Aug 2026 07:06:40 +0000|
|**Message-ID**|&lt;dlp_private_key@meridian-supplies-test.com&gt;|
|**Auth**|No authentication data available (in the export)|
|**Content**|Clear-text RSA private key in the email body|

**Body content (observed):**

```
Hi,

Deploy key for the new build host is below.

-----BEGIN RSA PRIVATE KEY-----
[Private Key]
-----END RSA PRIVATE KEY-----

Regards,
Ops
```

##### Why it was detected

**High-confidence indicators:**
- DLP: SSH Private Key
- DLP: Private Key
- Full -----BEGIN RSA PRIVATE KEY----- block present in the body
- High risk score (70)

**Supporting observations:**
- Same Message-ID and timestamp across all four alerts → duplicate detections of one email
- No malicious URLs or attachments observed
- Detection is driven by sensitive data exposure, not by traditional phishing techniques

##### Triggered Atomic Rules
- DLP: SSH Private Key (High)
- DLP: Private Key (High)

##### IOCs / Observables

**Confirmed observed:**
- systems@meridian-supplies-test.com
- meridian-supplies-test.com
- Message-ID: dlp_private_key@meridian-supplies-test.com
- Target: partner@kohert.site
- Content: RSA private key (SSH/deploy key) in email body

##### Final Verdict
- This is a **Data Loss Prevention (DLP)** finding, not classic phishing.
- Even if the email was sent by a legitimate employee, the private key must be treated as **compromised**.

---
**Campaign 4 Analysis – Ready for your writeup**

#### 4.4 Campaign: CRA Notice of Collection

**Alerts:** mail1, mail17, mail23
**Count:** 3
**Verdict:** **Suspicious / Likely True Positive – Government Impersonation**
**Severity:** Critical
**Risk Score:** 46
**Portal status note:** mail1 is marked **False Positive**; mail17 and mail23 remain **Open**

---

##### Summary

The three alerts appear to be **duplicate detections of the same email**, sharing the same Message-ID and timestamp.
The message impersonates the **Canada Revenue Agency (CRA)** and claims there is a new “Notice of Collection”. A PDF attachment is included.

Display name is “Canada Revenue Agency”, but the actual sending address belongs to an unrelated domain (covenantfamilychurchtulsa.com).

---

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|New CRA Correspondence: Notice of Collection / New correspondence from the CRA: Notice of Collection|
|**From (display)**|Canada Revenue Agency|
|**From (address)**|hosting@covenantfamilychurchtulsa.com|
|**To**|tao.sun@bd.com|
|**Date**|Fri, 17 Jul 2026 18:12:00 +0200|
|**Message-ID**|&lt;UD9M7S15TTU4.5XLLEFGL8O5K2@vmi3320289&gt;|
|**Sending server**|vmi3320289.contaboserver.net|
|**Attachment**|CRA- Document shared with you-2026-7-17.pdf|
|**Auth (reported)**|SPF: Pass / DKIM: Pass / DMARC: Pass (in some views)|

---

##### Why it is suspicious

**High-confidence indicators:**
- Brand impersonation of Canada Revenue Agency (CRA)
- Sender domain (covenantfamilychurchtulsa.com) has no relationship to CRA
- Attachment matches a YARA signature
- Critical / Suspicious file entropy (possible encryption or obfuscation)
- External URL references inside a one-page PDF
- Final URL differs from input + redirect detected
- Message sent by suspicious mail server (contaboserver.net)

**Supporting observations:**
- Bilingual CRA-style language (English + French)
- Urgency: “This correspondence requires your attention”
- PDF named to look like an official CRA document
- One alert was closed as False Positive in the portal (worth noting, but the technical indicators remain strong)

**Observed URLs of interest:**
- https://fillingconfirmation.vercel.app
- https://qualifiedschooluniform.com/

---

##### Triggered Atomic Rules
- Message sent by suspicious mail server
- External URL references in a one-page PDF Document
- Attachment matches a YARA signature
- Critical File Entropy – Probable Encrypted or Packed Payload
- Suspicious File Entropy – Possible Obfuscation Detected
- Final URL Differs From Input (Any Redirect)
- Redirect Present — Forwarding Detected

---

##### IOCs

**Confirmed observed:**
- hosting@covenantfamilychurchtulsa.com
- covenantfamilychurchtulsa.com
- Message-ID: UD9M7S15TTU4.5XLLEFGL8O5K2@vmi3320289
- Sending host: vmi3320289.contaboserver.net
- Target: tao.sun@bd.com
- Attachment: CRA- Document shared with you-2026-7-17.pdf
- URLs: fillingconfirmation.vercel.app, qualifiedschooluniform.com

---
#### 4.5 Campaign: Re: Attention: Review & E-endorsement/Sign

**Alerts:** mail3, mail18, mail24
**Count:** 3
**Verdict:** **True Positive – Credential Phishing (Fake e-Sign)**
**Severity:** Medium → High
**Risk Score range:** 33 – 45

---

##### Summary

The three alerts appear to be **duplicate detections of the same email**, sharing the same Message-ID and timestamp.
The message pretends to be an internal e-signature request for a contract and pushes the recipient to sign a document via an external link.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|Re: Attention: Review & E-endorsement/Sign|
|**From (display)**|Integr8fuels E-sign|
|**From (address)**|reception@sncf.ca|
|**To**|ferry.v@integr8fuels.com|
|**Date**|21 Jul 2026 01:09:25 -0700|
|**Message-ID**|&lt;20260721010925.D2266FCE3E61446A@169.58.22.65&gt;|
|**Auth**|SPF: permerror / DKIM: pass / DMARC: bestguesspass|
|**Attachment**|Contract_Agreement__Integr8fuels.pdf|
|**Phishing link**|https://noannualfee.com.au/e-sign/?relatives=...|

**Body theme (observed):**

- “Contract Document for your review”
- “Internal · please sign”
- “Ready for e-signature”
- “Sign document →”

##### Why it is phishing

**High-confidence indicators:**
- Credential Phishing: Suspicious eSign Document Notification
- Fake Reply Email (subject starts with “Re:” but appears to be an initial message)
- External e-sign link on an unrelated domain (noannualfee.com.au)
- Sender domain (sncf.ca) does not match the claimed organization (Integr8fuels)
- Message sent by suspicious mail server

**Supporting observations:**
- Display name tries to look internal (“Integr8fuels E-sign”)
- SPF permerror
- Classic document / e-signature social engineering

##### Triggered Atomic Rules
- Credential Phishing: Suspicious eSign Document Notification
- Fake Reply Email
- Message sent by suspicious mail server
- Phishing Detected by Machine Learning Classifier
- High Overall Phishing Intent

##### IOCs

**Confirmed observed:**
- reception@sncf.ca
- sncf.ca
- Message-ID: 20260721010925.D2266FCE3E61446A@169.58.22.65
- Target: ferry.v@integr8fuels.com
- Attachment: Contract_Agreement__Integr8fuels.pdf
- Phishing URL: https://noannualfee.com.au/e-sign/?relatives=ZmVycnkudkBpbnRlZ3I4ZnVlbHMuY29t

---
#### 4.6 Campaign: Team Invoice

**Alerts:** mail5, mail13, mail32
**Count:** 3
**Verdict:** **True Positive – Suspicious / Malware Delivery**
**Severity:** High
**Risk Score range:** 59 – 66

---
##### Summary

The three alerts appear to be duplicate detections of the same email, sharing the same Message-ID and timestamp.

The message claims to provide a team invoice and directs the recipient to a download link. The link leads to a suspicious PowerShell file.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|Team Invoice|
|**From**|abdullah ayman &lt;abdullah.ayman@phishboat.com&gt; (also seen as phishboot.com)|
|**To**|abdullah.ayman@dphish.com|
|**Date**|Mon, 7 Sep 2026 08:54:35 +0000|
|**Message-ID**|&lt;64ba2eb7880846f6a2b62931e0fa6c21@phishboat.com&gt;|
|**Auth**|N/A / No authentication data available|
|**Lure**|“You can download your invoice from the following url”|
|**Suspicious URL**|https://cem.mesoptik.com/update.ps1|

##### Why it is suspicious

**High-confidence indicators:**
- Threat Intelligence IOC / Match Detected
- URL Downloading Files / Suspicious Files
- Downloaded Executable / Archive File
- Domain Reputation Issues

**Supporting observations:**
- Credential harvesting language with URLs
- Financial transaction language
- Sender domain looks simulated (phishboat.com / phishboot.com)

##### Triggered Atomic Rules
- Downloaded Executable / Archive File
- Threat Intelligence Match Detected
- Threat Intelligence IOC Detected
- URL Downloading Files
- URL Downloading Suspicious Files
- Domain Reputation Issues
- Credential Harvesting Language
- Financial Transaction Language

##### IOCs

**Confirmed observed:**

- abdullah.ayman@phishboat.com
- abdullah.ayman@phishboot.com
- phishboat.com / phishboot.com
- cem.mesoptik.com
- URL: https://cem.mesoptik.com/update.ps1
- Target: abdullah.ayman@dphish.com
- Message-ID: 64ba2eb7880846f6a2b62931e0fa6c21@phishboat.com

---

#### 4.7 Campaign: Procurement Compliance Agreement (Homoglyph)

**Alerts:** mail9, mail21, mail26, mail29
**Count:** 4
**Verdict:** **True Positive – Phishing (Homoglyph + Document lure)**
**Severity:** Critical
**Risk Score range:** 40 – 51

---
##### Summary

The four alerts belong to the same campaign. Several copies use **homoglyph characters** in the subject to evade simple keyword detection while still looking like “Procurement Compliance Agreement” to a human.

The message pretends to send a procurement/settlement document and includes a link to an external “secure send” page.

##### Key Indicators

| Field                   | Value                                                             |
| ----------------------- | ----------------------------------------------------------------- |
| **Subject (normal)**    | Procurement Compliance Agreement                                  |
| **Subject (homoglyph)** | Рro𐐽𐓶rеmеnt Сomрliаnꮯе Ꭺgrееmеnt                                |
| **From**                | Park Sang-Su &lt;sspark@eewkhpc.co.kr&gt; (lookalike variants observed) |
| **Attachment**          | Procurement Settlement-Capitalelectricsupply.pdf                  |
| **Link**                | https://absolutetitle.com/securesend                              |
| **Auth**                | All authentications failed (SPF / DKIM / DMARC)                   |

##### Why it is phishing

**High-confidence indicators:**
- Homoglyph subject (evasion technique)
- All email authentications failed
- Credential harvesting language + urgency
- External secure-send link on unrelated domain
- YARA match / PDF with external URL references (in some copies)

**Supporting observations:**
- Procurement / settlement social engineering
- Shortened or protected URLs in body

##### Triggered Atomic Rules
- All email authentications failed (SPF, DKIM, DMARC)
- Shortened URLs in Body
- Credential Harvesting Language
- High Urgency Language
- External Sender with URL and Urgency Language
- Phishing Detected by Machine Learning Classifier
- Attachment matches a YARA signature (some copies)
- Final URL Differs From Input / Redirect Present (some copies)

##### IOCs

**Confirmed observed:**
- sspark@eewkhpc.co.kr (and variants)
- eewkhpc.co.kr
- absolutetitle.com
- Attachment: Procurement Settlement-Capitalelectricsupply.pdf
- URL: https://absolutetitle.com/securesend

---

#### 4.8 Campaign: united scientific equipment

**Alerts:** mail2, mail14
**Count:** 2
**Verdict:** **Suspicious / Likely True Positive**
**Severity:** Critical
**Risk Score range:** ~45

---
##### Summary

Two related alerts with the same subject and sender pattern. The message appears as a business inquiry about scientific equipment. Full body and attachment details are limited in the export, but the portal scored them as Critical with a phishing verdict.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|united scientific equipment|
|**From**|Yan Ting &lt;yanting@united.com.sg&gt;|
|**Severity**|Critical|

##### Why it is suspicious

- Critical severity + phishing verdict from Atomic
- Two related alerts sharing the same theme/sender

##### IOCs

**Confirmed observed:**

- yanting@united.com.sg
- united.com.sg

---

#### 4.9 Campaign: RE: Urgent Invoice & Down Payment

**Alerts:** mail7, mail15
**Count:** 2
**Verdict:** **True Positive – Phishing / Malware Delivery**
**Severity:** Critical
**Risk Score range:** 48 – 54

---
##### Summary

The two alerts appear to be related detections of the same invoice/BEC-style email. The sender asks the recipient to confirm a proforma invoice and a 30% down payment. A malicious executable is attached.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|RE: Urgent: Confirmation Required for Invoice & Down Payment Details|
|**From**|Sedra Al Jundi &lt;acct@etsdc.com&gt; / cert@etsdc.com|
|**Attachment**|KTMBE25040170.exe|
|**Auth**|SPF Softfail / authentication failures|

**Body theme (observed):**
- Confirm receipt of proforma invoice
- 30% down payment already remitted
- Request to confirm account details for remaining payment

##### Why it is phishing

**High-confidence indicators:**
- Executable attachment (.exe)
- Urgent financial / invoice language
- “RE:” used to simulate an existing conversation
- Authentication failures

##### Triggered Atomic Rules
- Related to authentication failures, phishing intent, and malicious attachment behavior

##### IOCs

**Confirmed observed:**
- acct@etsdc.com
- cert@etsdc.com
- etsdc.com
- Attachment: KTMBE25040170.exe

---

#### 4.10 Campaign: FW: Technical Question for Gerdau

**Alerts:** mail8, mail16
**Count:** 2
**Verdict:** **True Positive – Phishing (Suspicious Attachment)**
**Severity:** Critical
**Risk Score:** 58

---
##### Summary

The two alerts appear to be related detections of the same email. The message presents itself as a technical/commercial follow-up about a Gerdau Midlothian order and includes a compressed attachment.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|FW: Technical Question for Gerdau Midlothian order|
|**From**|Bilgi &lt;bilgi@gok-sel.com.tr&gt;|
|**To**|john.smith@company.com|
|**Attachment**|Technical Question for Gerdau Midlothian order .zip|
|**Auth**|SPF Softfail + all authentications failed|

**Body theme (observed):**
- Quote for manufacturing and shipping a gauge
- Request to review and confirm to proceed with the order

##### Why it is phishing

**High-confidence indicators:**
- Suspicious compressed attachment
- All email authentications failed (SPF, DKIM, DMARC)
- High Overall Phishing Intent
- Phishing Detected by Machine Learning Classifier

##### Triggered Atomic Rules
- Suspicious compressed attachments in email
- Empty Observable Fields with Attachments
- All email authentications failed (SPF, DKIM, DMARC)
- Phishing Detected by Machine Learning Classifier
- High Overall Phishing Intent

##### IOCs

**Confirmed observed:**
- bilgi@gok-sel.com.tr
- gok-sel.com.tr
- Target: john.smith@company.com
- Attachment: Technical Question for Gerdau Midlothian order .zip

---

#### 4.11 Campaign: Credentials handover (API Key)

**Alerts:** mail37, mail38
**Count:** 2
**Verdict:** **True Positive – Sensitive Data Exposure (DLP)**
**Severity:** High
**Risk Score:** 70

---
##### Summary

Two related alerts detecting a Google API key exposed in the email. This is a Data Loss Prevention (DLP) finding, similar in nature to the earlier private-key campaign.

##### Key Indicators

|Field|Value|
|---|---|
|**Subject**|Credentials handover AIzaSyB1cD3fGh5jKl7nOp9rStUvWxYz0123456|
|**From**|Mohamed Abo elmagd &lt;mohamed.aboelmagd@dphish.com&gt;|
|**To**|support@owndomain.online|
|**Triggered rule**|DLP: Google API Key|
|**Auth**|DKIM: None|

##### Why it is high risk

**High-confidence indicators:**
- Clear-text Google API key present (visible in subject)
- DLP: Google API Key rule fired
- High risk score (70)

**Supporting observations:**
- No classic phishing links or malicious attachments required
- Detection is driven by sensitive data exposure

##### Triggered Atomic Rules
- DLP: Google API Key

##### IOCs / Observables

**Confirmed observed:**
- mohamed.aboelmagd@dphish.com
- support@owndomain.online
- Google API key pattern in subject: AIzaSyB1cD3fGh5jKl7nOp9rStUvWxYz0123456

##### Final Verdict
This is a **sensitive data exposure** case, not classic phishing.

---
## 5. Analyst Playbook & Decision

After reviewing the alerts and grouping them into campaigns, I used the following approach to analyze new emails and make a final decision.

### 5.1 Start With the Main Question

Before checking every technical detail, I first ask:

**What is the sender trying to make the recipient do?**

For example:

- Click a link or sign in → possible credential phishing
- Open an attachment → possible malware delivery
- Pay an invoice → possible BEC or financial fraud
- Share credentials or sensitive information → possible data exposure
- Review or sign a document → possible document-based phishing

This gives me an initial direction before going deeper.

### 5.2 Check the Sender and Authentication

I compare:

- Display name
- Actual sender address
- Reply-To address
- Sender domain
- SPF
- DKIM
- DMARC
- Message-ID and sending infrastructure

Authentication results are useful, but I do not treat them as the final verdict.

For example, an email can have **SPF Pass** and still be malicious if the attacker is using a legitimate or compromised mail service.

### 5.3 Look at the Strongest Evidence First

I give more weight to evidence that directly shows malicious behavior.

Strong indicators include:

- Malicious or suspicious attachment
- Credential-harvesting page
- Malicious URL or redirect
- YARA match
- Executable, script, or suspicious archive
- Confirmed malicious IOC
- Private key or API key detected by DLP

Other indicators such as urgency, external senders, unusual subjects, or failed authentication are useful, but normally need to be combined with stronger evidence.

## 5.4 Classify the Attack

After collecting the main evidence, I decide what type of incident I am looking at.

The main categories I found in these campaigns were:

- Credential phishing
- Malware delivery
- BEC / financial fraud
- Impersonation
- Sensitive data exposure

An alert can also belong to more than one category. For example, an invoice email could be both phishing and malware delivery.

## 5.5 Follow the Attack Chain

Instead of looking at each indicator separately, I try to understand how the attack works.

For example:

**Fake sender → document lure → link → redirect → fake login page**

or:

**Invoice → attachment → executable/script → external connection**

or:

**Internal-looking email → private/API key → DLP detection**

This helps me understand the actual purpose of the email instead of just collecting suspicious indicators.

## 5.6 Do Not Stop at the First URL

When an email contains a URL, I check where it finally leads.

A link may go through:

**Email URL → redirect → another domain → final landing page**

The first domain is not always the most important IOC.

The same applies to legitimate services such as Firebase, Amazon SES, or Microsoft Safe Links. The service itself can be legitimate while the content hosted or delivered through it is malicious.

## 5.7 When the Evidence Looks Conflicting

Sometimes different indicators point in different directions.

For example:

- SPF = Pass
- DKIM = Pass
- Sender looks legitimate
- But the attachment is malicious

In this case, I focus on the evidence that is directly related to the behavior of the email.

Authentication mainly tells me whether the sending server was authorized to send for that domain. It does **not** prove that the email content is safe.

## 5.8 Extract the Important IOCs

I do not need to collect every piece of information from the email.

I prioritize:

**High priority**

- Malicious URLs/domains
- IP addresses
- Hashes
- Malicious attachments
- C2 infrastructure
- Sender/Reply-To involved in the attack

**Supporting information**

- Message-ID
- Redirect domains
- Hosting infrastructure
- Attachment names
- Suspicious sender domains

Other information such as the subject, display name, and target can help with campaign correlation.

## 5.9 Correlate Before Treating an Alert as New

If several alerts have the same:

- Message-ID
- Timestamp
- Sender
- Subject
- Attachment
- URL
- Campaign characteristics

I check whether they are actually the same campaign or duplicate delivery.

This was important in Section 4 because several campaigns appeared in multiple alerts. Treating every alert as a completely different attack would waste investigation time.

## 5.10 Common Mistakes to Avoid

During the analysis, I need to avoid:

- Treating every alert as a separate campaign
- Trusting SPF/DKIM/DMARC without checking the content
- Trusting the display name
- Stopping at the first URL
- Assuming legitimate hosting means legitimate content
- Assuming a high severity automatically means phishing
- Collecting every IOC without understanding its relevance
- Spending too much time reading the whole email before identifying the main action

## 5.11 My Quick Decision Process

For a new alert, my process is:

**1. WHO?**
Who sent it, and does the identity make sense?

**2. WHAT?**
What is the sender asking the recipient to do?

**3. HOW?**
How is the attack delivered — link, attachment, script, document, or request for sensitive information?

**4. WHERE?**
Where does the URL, attachment, or connection lead?

**5. IMPACT?**
What could happen if the recipient follows the request?

Then I make the final assessment:

**Verdict → Severity → Reason → Key IOCs**

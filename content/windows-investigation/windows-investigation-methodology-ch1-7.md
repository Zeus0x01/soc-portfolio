# Windows Threat Investigation Methodology — Chapters 1–7

**Consolidated edition.** Each chapter is self-contained, and each one carries its own correlation notes that hand evidence to the chapters that follow: email → authentication → process → PowerShell → persistence and lateral movement → response.

---

## How to Use This Book Under Pressure

This is a reference, not a novel. In an incident you need one answer in thirty seconds — not fifteen chapters.

| Tier | What you open | Time | Purpose |
|---|---|---|---|
| **1. Locate** | Pivot Table below | 30 sec | Turn the artifact in your hand into a chapter + step ID |
| **2. Triage** | The **⚡ Fast path** box at the top of each chapter | 15–30 min | Minimum viable investigation: the few queries that produce a decision |
| **3. Go deep** | The numbered Steps | as needed | Only when the Fast Path leaves a Gap |

**Every heading carries a stable ID** (`C7-S4A`). Use Ctrl+F, or link it in Obsidian as `[[#Step 4 — Investigate Service Persistence · C7-S4]]`. All cross-references in the book use the same IDs.

**The rule of the book:** every step ends in one of three states.

- **Confirmed** — evidence supports it, from at least two independent artifacts.
- **Lead** — worth pursuing, not proven.
- **Gap** — telemetry is missing. A Gap is a finding, not an absence of activity.

Never promote a Lead to Confirmed without a second artifact.

### Pivot Table — Start Here

| What you have in your hand | Go to | What you get |
|---|---|---|
| Suspicious email / attachment / link | `C1-S2A` → `C1-S4A` | Sender alignment, redirect chain, execution status |
| Mailbox behaving oddly (forwarding, hidden mail) | `C1-S7` | Inbox rules, delegates, external forwarding |
| 4625 burst / account lockout | `C3-S4` | Failure pattern, source, whether it later succeeded |
| 4648 / `runas` / PsExec credentials | `C3-S3A` | Which account, to which destination |
| 4672 on an unexpected session | `C3-S3` | Privileges granted inside that session |
| 4688 with a strange parent | `C5-S4` → `C5-S6` | Full process tree |
| `powershell.exe -enc` / 4104 | `C6-S7A` → `C6-S3A` | Decoded content and what it did |
| 7045 — new service | `C7-S4` | Service, creator, first execution |
| 4698 / 106 / 200 — task | `C7-S3` | Task content, author, execution |
| 4657 on a Run key | `C7-S2` | Value written, and what ran after logon |
| 5861 — WMI | `C7-S5` | Filter + consumer, persistence proof |
| 4624 Type 3 / 10 from an odd source | `C7-S6` → `C7-S7` | Source host, session, what followed |
| 5140 / 5145 | `C7-S8` | Share and file-level access |
| 1102 / 104 / missing logs | `C7-S12` | What was destroyed, what remains |

**If the artifact is not in this table**, start at `C7-S1` — it tells you what telemetry actually exists on the host, which is usually the real blocker.

---

## Chapter 1 & 2 — Email Analysis Methodology

> **⚡ Fast path — 15 دقيقة**
>
> 1. `C1-S2A` — اقرأ `Authentication-Results` والـ **alignment**، مش الـ pass لوحده.
> 2. `C1-S3A` — `curl -sSIL` على كل URL، وسجّل آخر hop.
> 3. `C1-S4A` — هاش المرفق + سلسلة العمليات من الـ sandbox، وبعدها تأكيد التنفيذ على الجهاز.
> 4. `C1-S8` — verdict + حالة التنفيذ.
>
> **Exit:** verdict + **executed / not executed / unverified** + الحساب اللي تفاعل + الهاش.
> **العمق:** `C1-S6` (BEC) و`C1-S7` (inbox rules) لو الحساب نفسه مخترق.


### 1. Initial Triage · C1-S1

- Check sender, recipient, subject, timestamp, and attachments.
- Identify suspicious requests, urgency, and sender impersonation.
- Review the email gateway verdict and delivery status.

### 2. Header & Spoofing Analysis · C1-S2

- Inspect `From`, `Reply-To`, `Return-Path`, and `Received`.
- Identify the connecting SMTP IP from trusted `Received` headers.
- Check SPF, DKIM, and DMARC results.
- Compare sender domains and investigate suspicious IPs/domains.

#### Authentication Alignment (SPF, DKIM, DMARC) · C1-S2A

| Control | What it validates | What "pass" actually proves | Limitation |
|---|---|---|---|
| **SPF** | The sending IP is authorized for the **envelope** domain (`Return-Path` / `MAIL FROM`) | That IP was allowed by that domain's policy | Says nothing about the `From:` header; breaks on forwarding |
| **DKIM** | A signature over selected headers and body, keyed to the `d=` domain | The message was signed by that domain and not altered in transit | Only the signing domain is validated; lookalike domains sign their own mail |
| **DMARC** | **Alignment** of `From:` with SPF or DKIM, plus the published policy | The visible sender domain authorized the message | Depends on SPF/DKIM results; `p=none` only reports, it does not block |

**Reading order:**

1. Take `Authentication-Results` as recorded by **your** gateway — never trust a header added by the sender.
2. Check alignment: does the SPF domain or the DKIM `d=` domain match the `From:` domain (or a documented relay)?
3. Review `Received-SPF` and the actual `Return-Path`.
4. If DMARC fails while SPF passes for a *different* domain, the visible `From:` is spoofed — SPF authenticated the envelope, not the sender the user sees.

```
# DNS-side verification
nslookup -type=txt <domain>
nslookup -type=txt _dmarc.<domain>
nslookup -type=txt selector1._domainkey.<domain>

# Header extraction from the saved message
Select-String -Path .\message.eml -Pattern '^(Authentication-Results|Received-SPF|DKIM-Signature|From|Return-Path|Reply-To):'
```

**Important:**

- **Pass is not legitimacy.** An attacker-owned lookalike domain passes its own SPF, DKIM, and DMARC perfectly.
- **Fail is not automatically malicious.** Mailing lists, forwarders, and some SaaS senders break SPF while DKIM survives.
- `Reply-To` on a free mail domain while `From:` is corporate is a BEC indicator — an authentication *pass* does not clear it.

**بمعنى أبسط:** الـ SPF/DKIM/DMARC مش بيثبتوا إن المرسل كويس، بيثبتوا إن الدومين اللي ظاهر هو اللي بعت. لو المهاجم عنده دومين شبه اسم شركتك، هيعدّي الثلاثة براحته — والتحقيق الحقيقي يبدأ من "هل الدومين ده بتاعنا أصلًا؟".

### 3. URL Analysis · C1-S3

- Extract URLs and inspect domains, reputation, and redirects.
- Identify phishing pages, credential harvesting, and malicious downloads.
- Use an isolated analysis environment or approved URL sandbox.

#### Redirect Chain Analysis · C1-S3A

The URL in the email and the URL that finally loads are **two different artifacts**. Record both.

```
# Show every hop without executing page content
curl -sSIL --max-redirs 10 "URL"
```

**Actions:**

1. Extract every URL: body text, HTML `href`, button targets, attachment-embedded links, and QR codes.
2. Resolve shorteners and redirectors with redirects displayed, not blindly followed.
3. For each hop record: status code, `Location`, host, resolved IP, ASN, and TLS certificate issuer/age.
4. Look for open redirects on trusted domains (`?url=`, `?redirect=`, `?next=`), `<meta http-equiv="refresh">`, and JavaScript `location.href` chains.
5. Re-request with a different User-Agent and from a different network — attackers serve benign pages to sandboxes and security scanners (cloaking).
6. Capture the landing page: title, form `action`, credential fields, favicon hash, and certificate.

**Important:**

- A trusted domain in the first hop does not make the chain safe — only the final host matters.
- Gateway link rewriting may already have replaced the original URL; use the rewritten URL and its decode, not the visible text.
- A blank or parked final page can mean the campaign has been taken down — preserve the chain evidence before it disappears.

### 4. Attachment Analysis · C1-S4

- Identify file type and calculate its SHA-256 hash.
- Check file reputation and inspect suspicious content.
- Use a sandbox to analyze process trees, DNS requests, HTTP traffic, and dropped files.
- Investigate suspicious chains such as `EXCEL.EXE → CMD.EXE → PowerShell`.

#### Attachment Execution Correlation · C1-S4A

The hash proves *what* the file is; execution correlation proves *whether it ran* and *under which account*.

| Check | Evidence |
|---|---|
| File opened | 4688 `NewProcessName` = mail client, followed by a child process |
| Mark-of-the-Web | `Zone.Identifier` alternate data stream (`Get-Item -Stream *`) |
| Macro execution | `WINWORD.EXE` / `EXCEL.EXE` → `cmd.exe`, `powershell.exe`, `wscript.exe`, `mshta.exe` |
| Container abuse | `.iso` / `.img` mounted → child process from the new drive letter |
| Dropped payload | Sysmon 11 `TargetFilename`, then hash the dropped file |
| Callback | Sysmon 3 / 22, proxy and DNS logs |

```
index="YOUR_INDEX" (EventID=4688 OR EventID=1)
| search ParentImage="*\\WINWORD.EXE" OR ParentImage="*\\EXCEL.EXE" OR CommandLine="*ATTACHMENT_NAME*"
| table _time host User Image ParentImage ProcessGuid CommandLine
| sort 0 _time
```

**If Sysmon is unavailable:** 4688 plus command-line auditing still shows the chain, without `ProcessGuid`. If neither is available, record a **Gap** — a hash and a sandbox report alone do not prove execution on the endpoint.

**Correlation:** the process chain produced by the sandbox is the entry point to **Chapter 5**. Search the endpoint for the attachment name, the child process of `WINWORD.EXE` / `EXCEL.EXE`, or the dropped file hash — the email is not closed until execution is confirmed or marked as unverified.

### 5. Impact Assessment · C1-S5

- Check whether the email reached recipients and whether anyone clicked or opened it.
- Correlate email gateway, endpoint, network, and authentication logs.
- Investigate credential theft, malware execution, and account compromise.

**Correlation with the following chapters:**

- **Chapter 5 (Process):** confirm execution — 4688 / Sysmon 1 for the attachment name, the URL host in `CommandLine`, or a child of the mail application.
- **Chapter 6 (PowerShell):** if the payload is script-based, the decoded content lives in 4104, not in the email.
- **Chapter 3 & 4 (Authentication):** identify which account opened the file and whether that session held elevated privileges (4672).
- **Chapter 7 (Persistence & Movement):** if the payload persisted, the Run key / task / service / WMI object is the next artifact to find.

**بمعنى أبسط:** الإيميل بيقولك إيه اللي وصل، لكنه مش بيثبت إنه اتنفذ. التحقيق ما يخلصش عند "attachment خبيث" — لازم تعرف: مين فتحه، وإيه اللي اتشغّل بعده، وهل ثبت حاجة على الجهاز.

### 6. BEC Investigation Scenarios · C1-S6

Business Email Compromise rarely needs malware. The email is the attack, and the evidence lives in the mailbox — not on the endpoint.

| Scenario | What it looks like | Primary evidence |
|---|---|---|
| **CEO fraud / urgent payment** | Display-name impersonation, urgency, secrecy, "do not call" | Header alignment, external domain, payment detail change |
| **Invoice / vendor fraud** | A known supplier, new bank details, "updated remittance" | Domain age, `Reply-To`, whether the thread is genuinely old |
| **Thread hijack** | A reply inside a real conversation, often with only a link or attachment | `Message-ID` chain, `Received` path, send time vs. the account's normal hours |
| **Payroll diversion** | HR or finance asked to change direct-deposit details | Sender domain, mailbox rule, sign-in logs for the requester's account |
| **Credential phishing follow-up** | "Password expires today", link to a fake portal | URL chain, then sign-in logs *after* the click |
| **Gift card / mobile-only request** | "I'm in a meeting, get me cards, text me" | Display name, external domain, absence of any internal trace |

**Investigation workflow:**

1. Confirm whether the mailbox **actually sent** the message — check message trace and Sent Items, not only the headers.
2. Pull sign-in logs for the sending account around the send time: new location, new device, unusual user agent, MFA prompts satisfied.
3. Check inbox rules, forwarding, delegates, and OAuth app consents on that mailbox (Section 7).
4. Compare the recipient set and timing with the account's normal behaviour.
5. Decide whether the account was used by its owner or by an attacker — the answer changes the entire response.

```
# Exchange Online: who did this mailbox actually send to?
Get-MessageTrace -StartDate (Get-Date).AddDays(-2) -EndDate (Get-Date) -SenderAddress victim@contoso.com

# Mailbox configuration changes around the send
Search-UnifiedAuditLog -StartDate (Get-Date).AddDays(-7) -EndDate (Get-Date) `
  -UserIds victim@contoso.com `
  -Operations New-InboxRule,Set-InboxRule,UpdateInboxRules,Set-Mailbox,Add-MailboxPermission
```

**Important:**

- A BEC email can pass SPF, DKIM, and DMARC when it comes from an attacker-owned lookalike domain, or from the real compromised mailbox.
- The absence of malware does not make it less severe — the objective is a payment or credential change.
- Keep the distinction between **spoofed sender** (no mailbox access) and **compromised mailbox** (attacker inside the real account). They have different containment steps.

**بمعنى أبسط:** في الـ BEC مفيش malware تشوفه. الدليل في المailbox نفسه: مين بعت، من فين، وإيه القواعد اللي اتغيرت. لو الحساب نفسه مخترق، المشكلة أكبر من إيميل واحد.

### 7. Mailbox Rule Abuse & Suspicious Inbox Rules · C1-S7

Attackers create inbox rules to hide the evidence of their activity and to keep receiving mail after the password is reset.

**Suspicious rule characteristics:**

- **Forward** or **Redirect** to an external address (especially a free mail domain).
- **MoveToFolder** to `RSS Feeds`, `Archive`, `Conversation History`, or a newly created folder named like a default one.
- **MarkAsRead** combined with **DeleteMessage** — the reply is hidden before the user ever sees it.
- Subject or sender filters targeting finance vocabulary: `invoice`, `payment`, `wire`, `bank`, `password`, `MFA`.
- A rule created from a new IP or device, or outside the user's normal hours.
- A rule whose name mimics a default Outlook rule.

```
Get-InboxRule -Mailbox victim@contoso.com |
  Select-Object Name, Enabled, ForwardTo, RedirectTo, MoveToFolder, DeleteMessage,
                MarkAsRead, SubjectContainsWords, FromAddressContainsWords, Description

Get-Mailbox -Identity victim@contoso.com |
  Select-Object ForwardingAddress, ForwardingSmtpAddress, DeliverToMailboxAndForward

Get-MailboxPermission -Identity victim@contoso.com |
  Where-Object { $_.IsInherited -eq $false }
```

**Audit events to search:** `New-InboxRule`, `Set-InboxRule`, `UpdateInboxRules`, `Set-Mailbox`, `Add-MailboxPermission`, `Add-MailboxFolderPermission`.

**Actions:**

1. Export every rule with its full condition and action list before disabling anything — the rule content is evidence.
2. Determine when the rule was created and from where.
3. Check whether mail was already forwarded out and to which address.
4. Remove the rule, remove forwarding, revoke sessions, reset the password, and re-check MFA methods.
5. Review delegate permissions and OAuth consents — a rule is only one persistence path.

**Important:**

- Client-side rules only run when Outlook is open; server-side rules run regardless. Check both.
- A forwarding rule is data exfiltration, not just a nuisance — treat forwarded mail as exposed data.

**Correlation:** if the mailbox was accessed from a workstation, carry the source IP and account into **Chapter 3 & 4** (logon session) and **Chapter 7** (movement). BEC that reaches an endpoint becomes a normal intrusion investigation from that point on.

### 8. Verdict & Response · C1-S8

- Classify the email: Benign, Spam, Phishing, Spoofing, BEC, or Inconclusive.
- Quarantine malicious emails and search for related messages.
- Block confirmed malicious indicators and contain compromised accounts or endpoints.
- Document evidence, findings, and actions taken.

**Carry forward:** the verdict must state the execution status explicitly — **executed**, **not executed**, or **unverified (gap)** — plus the account that interacted and the file hash. Those three items are what Chapter 5 and Chapter 7 will pivot on.

### References · C1-REF

For full analysis and playbook read this [[Phishing Investigation - Wallet Verification Scam full analysis]]

and for attack campaign read this [[Full mails mapping & Analysis]]

---

### Mitigation · C1-MITIG

- Enforce SPF + DKIM + DMARC (start `p=none` → `quarantine` → `reject`)
- Block high-risk attachments at gateway (`.exe`, `.js`, `.vbs`, `.iso`, `.img`, double extensions)
- Quarantine or strip macros from Office documents
- Enable link rewriting / time-of-click protection
- Alert on first-time external senders + look-alike domains matching internal brands
- Monitor BEC patterns (CEO/CFO language + bank detail / payment changes)
- Alert on new inbox rules that forward or redirect to external domains, and on new mailbox delegates or external forwarding
- Alert on `New-InboxRule` / `Set-InboxRule` / `UpdateInboxRules` audit events outside normal change windows
- User awareness focused on urgency + brand impersonation

---

### Artifacts · C1-ART

**Email**
- Full `.eml` / raw headers
- From / Return-Path / Reply-To
- Authentication-Results (SPF, DKIM, DMARC + alignment)
- Received chain → originating IP
- Message-ID
- Subject + body
- URLs (original + final after redirects)
- Attachment name + SHA-256 hash

**Infrastructure**

- Originating IP + ASN
- Sending domain age / registration
- Final landing page URL + IP
- Redirect chain

**If user interacted**

- Proxy / DNS / firewall logs
- Endpoint process creation
- Browser history / form submissions

---

### MITRE ATT&CK · C1-MITRE

| Technique                | ID        | Notes                            |
| ------------------------ | --------- | -------------------------------- |
| Phishing                 | T1566     | Parent                           |
| Spearphishing Attachment | T1566.001 | Weaponized file                  |
| Spearphishing Link       | T1566.002 | Credential / malware link        |
| Phishing for Information | T1598     | Recon                            |
| Impersonation            | T1656     | Brand / executive spoofing (BEC) |

---

## Chapter 3 & 4 — Windows Authentication Investigation Methodology

> **⚡ Fast path — 20 دقيقة**
>
> 1. `C3-S2` — 4624/4625 في نافذة الـ alert، مع `LogonType`.
> 2. `C3-S3` — الـ `LogonId`، و`C3-S3A` لو فيه 4648.
> 3. `C3-S4` — عدّ الـ 4625 بالحساب/المصدر، ودوّر على نجاح بعدها.
> 4. `C3-S7` — الـ timeline.
>
> **Exit:** الحساب + المصدر + نوع الـ logon + نجاح/فشل + الوجهة (لو 4648).
> **العمق:** `C3-S5` (NTLM/Kerberos) و`C3-S6` (تغييرات الحسابات والجروبات).

**Goal:** Investigate Windows authentication activity, correlate logon sessions, identify authentication failures, and trace account and group changes using the available Windows Security logs.

### Step 1 — Validate the Dataset · C3-S1

Confirm the index, available events, and field names before starting the investigation.

```
index="YOUR_INDEX" (EventID=4624 OR EventID=4625)
| head 5
| table *
```

**Record:**

- Correct index and host field.
- Available event identifiers.
- Account, Logon ID, Logon Type, and authentication source fields.
- Available status and failure code fields.
- Available subject and target account fields.

**Actions:**

1. Confirm that the expected Windows Security events are available.
2. Inspect the raw events to understand their original structure.
3. Identify the extracted field names.
4. Check whether your environment uses `EventID` or `EventCode`.
5. Identify which authentication fields are available for each event type.

**Important:**

- Field names may differ depending on the Splunk Windows Add-on, sourcetype, and extraction configuration.
- Not every event contains the same account, source, or Logon ID fields.
- Do not assume that a field appearing in Event 4624 will also exist in Event 4625.

**بمعنى أبسط:** قبل التحقيق، لازم تعرف الـDataset عندك بيسجل إيه فعلًا. مش كل Windows Security Event بيحتوي على نفس المعلومات، وبالتالي لازم تبني الـQueries على الحقول الموجودة عندك مش على افتراضات.

**Output:** Validated authentication dataset and available investigation fields.

### Step 2 — Establish the Authentication Timeline · C3-S2

Search for successful and failed logons.

```
index="YOUR_INDEX" (EventID=4624 OR EventID=4625)
| table _time host EventID TargetUserName TargetDomainName SubjectUserName TargetLogonId LogonType IpAddress WorkstationName Status SubStatus
| sort 0 _time
```

**Actions:**

1. Identify the account and host involved.
2. Record the timestamp, Logon Type, and available source information.
3. For failed attempts, record `Status` and `SubStatus`.
4. Look for repeated attempts against the same or multiple accounts.
5. Identify relevant successful logons following failed attempts.
6. Compare authentication activity across different hosts when relevant.

**Investigation Notes:**

- Event ID 4624 records a successful logon.
- Event ID 4625 records a failed logon.
- `TargetUserName` identifies the account being logged on.
- `LogonType` describes the type of logon.
- `IpAddress` and `WorkstationName` may help identify the authentication source, depending on the logon type and available telemetry.
- `Status` and `SubStatus` provide additional information about authentication failures.
- Event 4648 records **explicit credential use** (runas, `-Credential`, PsExec `-u/-p`) — it is investigated separately in Step 3, and it is often the earliest evidence of lateral movement.

**Useful Logon Types:**

|Logon Type|Description|
|---|---|
|2|Interactive logon|
|3|Network logon|
|4|Batch logon|
|5|Service logon|
|7|Unlock|
|8|NetworkCleartext|
|9|NewCredentials|
|10|RemoteInteractive (RDP)|
|11|CachedInteractive|

**الهدف هنا:** نحدد مين حاول يعمل Authentication، وعلى أي جهاز، وهل العملية نجحت أو فشلت. الـLogon Type مهم جدًا لأنه بيساعدنا نفهم طبيعة الاتصال؛ مثلًا Type 10 مرتبط بالـRDP، بينما Type 3 بيشير إلى Network Logon.

لكن لازم تفسر الـLogon Type في سياق الجهاز والخدمة المستخدمة، مش بمعزل عن باقي الأدلة.

**Output:** An authentication timeline with the relevant accounts, hosts, timestamps, and outcomes.

### Step 3 — Correlate the Logon Session · C3-S3

Take the `TargetLogonId` from a relevant Event 4624 and search for events associated with the same session.

```
index="YOUR_INDEX" host="HOSTNAME" (EventID=4624 OR EventID=4672 OR EventID=4634 OR EventID=4647)
| table _time EventID TargetUserName SubjectUserName TargetLogonId SubjectLogonId LogonType PrivilegeList
| sort 0 _time
```

**Actions:**

1. Identify the initial successful logon.
2. Record its `TargetLogonId`.
3. Match the appropriate Logon ID fields across related events.
4. Review Event 4672 when present.
5. Look for corresponding logoff events.
6. Record the earliest and latest relevant timestamps.
7. Document the session activity.

**Event IDs to Correlate:**

|Event ID|Purpose|
|---|---|
|4624|Successful logon|
|4672|Special privileges assigned to a new logon|
|4634|Logon session terminated|
|4647|User initiated logoff|

**Important:**

- Event 4624 uses `TargetLogonId`.
- Event 4672 and 4647 commonly use `SubjectLogonId`.
- Event 4634 uses `TargetLogonId`.
- Confirm the correct field mapping in the raw events.
- Logon IDs should be correlated on the same host.
- A logoff event may not be available in the collected dataset.
- A Logon ID is not globally unique across all machines and sessions.

**بمعنى أبسط:** الـLogon ID بيمثل Session معينة على الجهاز. بدل ما تتابع كل الأحداث الخاصة بالمستخدم بشكل عشوائي، بتاخد الـLogon ID من Event 4624 وتستخدمه علشان تعرف إيه اللي حصل داخل نفس الـSession.

مثال:

- 4624: المستخدم عمل Logon بنجاح.
- 4672: الـSession حصلت على Special Privileges.
- 4634: الـSession انتهت.

كده بتقدر تعيد بناء جزء من دورة حياة الـLogon Session.

**Correlation — where the session leads:** the same `LogonId` is the join key for the rest of the book. Process creation events (4688) carry `SubjectLogonId`, and share access (5140/5145) carries `SubjectLogonId` as well, so a single logon can be expanded into everything that happened inside it — first in **Chapter 5** (what executed), then in **Chapter 7** (what persisted and where it moved).

```
index="YOUR_INDEX" (EventID=4624 OR EventID=4672 OR EventID=4688 OR EventID=5140 OR EventID=5145)
| eval SessionId=coalesce(TargetLogonId, SubjectLogonId)
| search SessionId="SUSPECT_LOGON_ID"
| table _time host EventID SessionId TargetUserName SubjectUserName LogonType NewProcessName ShareName RelativeTargetName
| sort 0 _time
```

#### Explicit Credentials — Event 4648 · C3-S3A

Event 4648 records a logon attempt where a process supplied credentials **other than** those of the current session. It is the event that exposes `runas`, `Invoke-Command -Credential`, scheduled tasks with stored credentials, and PsExec with `-u` / `-p`.

| Field | Meaning |
|---|---|
| `SubjectUserName` / `SubjectLogonId` | the session that launched the process |
| `TargetUserName` / `TargetDomainName` | the account whose credentials were supplied |
| `TargetServerName` | the destination host, when the process declared one |
| `ProcessName` / `ProcessId` | the process that supplied the credentials |
| `IpAddress` | source address, when recorded |
| `LogonGuid` | correlates with the resulting logon on the target |

```
index="YOUR_INDEX" EventID=4648
| table _time host SubjectUserName SubjectLogonId TargetUserName TargetDomainName TargetServerName ProcessName IpAddress ProcessId
| sort 0 _time
```

**Actions:**

1. Treat 4648 as an **attempt**, not a success — confirm the actual logon on the destination (4624) for the same account and time window.
2. Use `TargetServerName` as the pivot to the destination host.
3. Use `SubjectLogonId` to tie the attempt back to the launching session (Step 3).
4. Read `ProcessName` — it tells you which tool performed the explicit logon.
5. Look for the follow-on behavior: 5140/5145 on the target (share access), 7045 (remote service), 4688 (execution).

```
index="YOUR_INDEX" (EventID=4648 OR EventID=4624)
| eval Account=coalesce(TargetUserName, SubjectUserName)
| table _time host EventID Account TargetServerName IpAddress ProcessName LogonType
| sort 0 _time
```

**Important:**

- 4648 is generated by *Audit Logon* and may be absent in environments that only audit success without explicit-credential coverage — absence is a logging gap, not proof of innocence.
- A single 4648 on an admin workstation can be routine `runas`; the finding is the **destination plus the activity that follows**.
- Explicit credentials across hosts, shortly before a service install or share access, is a strong lateral-movement indicator and should be carried into **Chapter 7** Step 9.

**بمعنى أبسط:** 4648 بيقولك "عملية استخدمت Credentials مختلفة عن الجلسة الحالية" — مش إنها نجحت. لازم تأكدها بـ 4624 على الجهاز الهدف، وتشوف بعدها إيه اللي حصل: share؟ service؟ تنفيذ؟

**Output:** A session timeline supported by correlated events, plus explicit-credential activity and its destination where 4648 is available.

### Step 4 — Investigate Failed Authentication · C3-S4

Review failed logons and identify relevant patterns.

```
index="YOUR_INDEX" EventID=4625
| table _time host TargetUserName TargetDomainName LogonType IpAddress WorkstationName Status SubStatus
| sort 0 _time
```

To identify repeated attempts by account and source:

```
index="YOUR_INDEX" EventID=4625
| stats count earliest(_time) AS first_attempt latest(_time) AS last_attempt values(Status) AS statuses values(SubStatus) AS substatuses by host TargetUserName IpAddress
| sort - count
```

**Actions:**

1. Group related failures by account, host, and source.
2. Review the failure codes.
3. Compare attempt frequency and timing.
4. Identify repeated attempts against multiple accounts.
5. Check for subsequent successful logons.
6. Search for Event 4740 if an account lockout is suspected.

**Investigation Notes:**

- Repeated failures against one account may indicate brute-force activity.
- Failures against multiple accounts from one source may indicate password spraying.
- A successful logon following repeated failures deserves further investigation.
- Event 4740 records an account lockout.
- The `CallerComputerName` field in Event 4740 may help identify the computer associated with the lockout.
- Status and SubStatus values should be interpreted together where available.

**Common Failure Codes:**

|Status / SubStatus|Meaning|
|---|---|
|0xC0000064|User does not exist|
|0xC000006A|Incorrect password|
|0xC000006D|Bad username or authentication information|
|0xC000006E|Account restriction|
|0xC0000072|Account disabled|
|0xC0000234|Account locked out|
|0xC0000193|Account expired|
|0xC0000071|Password expired|

**مهم:** متعتبرش كل Failed Logon هجوم. ممكن يكون المستخدم كتب Password غلط، أو فيه Service بيستخدم Credentials قديمة، أو جهاز بيحاول يعمل Authentication باستخدام بيانات غير محدثة.

اللي يهمنا هو الـPattern: عدد المحاولات، توقيتها، الحسابات المستهدفة، المصدر، وهل حصل Successful Logon بعدها.

**Correlation:** a successful logon after a failure burst is not the end of the investigation — it is the **start of Chapter 7**. That session is where persistence gets written and where movement to other hosts begins. Carry forward the account, the source IP, and the exact success timestamp.

**Output:** A summary of failed authentication activity and any patterns requiring further investigation.

### Step 5 — Correlate Authentication Validation Events · C3-S5

When the relevant logs are available, examine NTLM and Kerberos validation activity.

```
index="YOUR_INDEX" (EventID=4776 OR EventID=4768 OR EventID=4769 OR EventID=4771)
| table _time host EventID TargetUserName TargetDomainName IpAddress WorkstationName Status FailureCode
| sort 0 _time
```

**Actions:**

1. Identify the authentication mechanism and event type.
2. Record the account, timestamp, host, and available client information.
3. Review failure codes where applicable.
4. Correlate with endpoint authentication events using the available account, source, host, and time information.
5. Verify which events were recorded on the endpoint and which were recorded on the authenticating authority.
6. Investigate repeated authentication failures and unusual ticket requests.

**Authentication Events:**

|Event ID|Purpose|Authentication|
|---|---|---|
|4776|NTLM credential validation|NTLM|
|4768|Kerberos TGT requested|Kerberos|
|4769|Kerberos service ticket requested|Kerberos|
|4771|Kerberos pre-authentication failed|Kerberos|

**Important:**

- Event 4776 records NTLM credential validation activity, commonly on the system authoritative for the credentials, such as a Domain Controller for domain accounts.
- Event 4776 commonly provides a workstation name rather than a client IP address.
- Events 4768, 4769, and 4771 are associated with Kerberos activity on Domain Controllers.
- Field availability varies by event type and data source.
- Do not assume `TargetUserName`, `IpAddress`, or `FailureCode` will be extracted under the same names across all four events.
- A ticket request or authentication failure is not automatically evidence of malicious activity.

**بمعنى أبسط:** هنا بننقل التحقيق من مجرد معرفة إن Authentication حصلت أو فشلت، إلى فهم الـAuthentication Protocol نفسه.

مثلًا:

- NTLM: نراجع Event 4776.
- Kerberos: نراجع TGT requests وService Ticket requests وPre-authentication failures.

وده بيساعدنا نفهم هل المشكلة مرتبطة بالـCredentials، أو Kerberos Authentication، أو نشاط غير معتاد على الـDomain Controller.

**نقطة مهمة:** متتوقعش إن كل Event هيديك IP Address. مثلًا Event 4776 ممكن يسجل اسم الـWorkstation بدل الـIP، فلازم تستخدم المعلومات المتاحة وتربطها بأحداث تانية.

**Correlation:** 4776 on the domain controller plus 4624 Type 3 on the target is the pair that proves NTLM-based movement. When 4776 gives you a workstation name instead of an IP, use that name in **Chapter 7** to identify the source host rather than guessing from the IP alone.

**Output:** Correlated authentication evidence where the available fields support the relationship.

### Step 6 — Investigate Account and Group Changes · C3-S6

Search for account lifecycle and group membership events.

```
index="YOUR_INDEX" (EventID=4720 OR EventID=4722 OR EventID=4724 OR EventID=4725 OR EventID=4726 OR EventID=4738 OR EventID=4767 OR EventID=4728 OR EventID=4729 OR EventID=4732 OR EventID=4733 OR EventID=4756 OR EventID=4757)
| table _time host EventID SubjectUserName SubjectDomainName TargetUserName TargetDomainName MemberName MemberSid GroupName
| sort 0 _time
```

**Actions:**

1. Identify the initiating account.
2. Determine which account or group was affected.
3. Record the timestamp and host.
4. Correlate account creation with subsequent group membership changes.
5. Review related authentication events when relevant.
6. Investigate unexpected privilege changes.
7. Distinguish confirmed changes from relationships that still need verification.

**Account Management Events:**

|Event ID|Purpose|
|---|---|
|4720|User account created|
|4722|User account enabled|
|4724|Attempt to reset an account password|
|4725|User account disabled|
|4726|User account deleted|
|4738|User account changed|
|4767|User account unlocked|

**Group Membership Events:**

|Event ID|Purpose|
|---|---|
|4728|Member added to a security-enabled global group|
|4729|Member removed from a security-enabled global group|
|4732|Member added to a security-enabled local group|
|4733|Member removed from a security-enabled local group|
|4756|Member added to a security-enabled universal group|
|4757|Member removed from a security-enabled universal group|

**Investigation Notes:**

- `SubjectUserName` identifies the account that initiated the action.
- `TargetUserName` may identify the affected account.
- `MemberName` and `MemberSid` may identify the account added to or removed from a group.
- Field availability and naming depend on the event and extraction configuration.
- Event 4724 indicates an attempted password reset, not necessarily a successful password change.
- Pay particular attention to unexpected additions to privileged groups such as Domain Admins and local Administrators.

**الهدف هنا:** نعرف مين عمل التغيير، وإيه الحساب أو الـGroup اللي اتأثر بالتغيير.

مثال:

1. Event 4720: تم إنشاء Account جديد.
2. Event 4732 أو 4728: الحساب اتضاف إلى Group.
3. Event 4624: الحساب الجديد عمل Logon.

لو الأحداث دي مرتبطة بنفس الحساب والتوقيت والسياق، ممكن تكون عندك سلسلة نشاط تستحق التحقيق، خصوصًا لو الحساب اتضاف إلى Privileged Group بدون سبب واضح.

**Correlation:** a new privileged account is a **persistence** mechanism as much as a lateral-movement enabler. Carry the new account name into **Chapter 7** Step 6 (its logons) and Step 11 (its session activity), and check whether it was used on hosts the creator never normally touches.

**Output:** An account and group change timeline, including the initiating identity and affected account or group where available.

### Step 7 — Build the Final Timeline · C3-S7

Combine the results from the preceding steps into one chronological view.

|Timestamp|Host|Event ID|Account|Activity|Supporting Evidence|
|---|---|---|---|---|---|
|Observed time|Observed host|Event ID|Account|Observed activity|Relevant fields|

**Actions:**

1. Arrange relevant events chronologically.
2. Identify the initial authentication activity.
3. Include related Logon ID events.
4. Add failed authentication patterns.
5. Include NTLM or Kerberos validation events where relevant.
6. Add account and group changes.
7. Identify relationships between the events.
8. Separate confirmed findings from assumptions.

**مهم:** مش لازم كل Investigation تمشي بنفس التسلسل. ممكن تبدأ من Failed Logons، أو من Account Creation، أو من Privileged Group Modification، وبعدها تعمل Pivot لباقي الأحداث.

اختار نقطة البداية بناءً على الـAlert أو الـInvestigation Question، وبعدها وسّع نطاق البحث باستخدام الأدلة اللي ظهرت.

### Final Checklist · C3-CHECK

- [ ] Dataset and field names validated.
- [ ] Authentication events identified.
- [ ] Relevant Logon IDs correlated.
- [ ] Explicit credential use (4648) reviewed and correlated with the destination host.
- [ ] Session events reviewed where available.
- [ ] Failed authentication patterns investigated.
- [ ] Authentication validation events correlated where possible.
- [ ] NTLM and Kerberos activity reviewed where relevant.
- [ ] Account and group changes reviewed.
- [ ] Initiating and affected accounts identified where available.
- [ ] Timeline assembled from observed evidence.
- [ ] Findings and unconfirmed assumptions clearly separated.

### Final Assessment · C3-ASSESS

Summarize what the collected logs establish, the evidence supporting each conclusion, and what remains unconfirmed.

The final assessment should answer:

- Which account was involved?
- Which host recorded the authentication activity?
- Was the logon successful or unsuccessful?
- What was the Logon Type?
- Was the Logon ID correlated with other session events?
- Was Event 4648 present, and to which destination did the explicit credentials point?
- Were there repeated authentication failures?
- Was NTLM or Kerberos involved?
- Were any accounts created, modified, disabled, or unlocked?
- Were any group memberships changed?
- Was there evidence of unexpected privilege assignment?
- What is confirmed, and what still requires further investigation?
- **Where does this session lead next** — which processes ran inside it (Chapter 5), and did it reach another host (Chapter 7)?

**Final Principle:** Authentication events should not be investigated in isolation. Correlate logon activity, session information, authentication validation, and account changes to reconstruct the sequence of events and establish what actually happened.

---

### References · C3-REF

- **Windows Security Auditing:** Authentication, logon, account management, and group membership events.
- **Microsoft Event Documentation:** Event IDs 4624, 4625, 4672, 4634, 4647, 4776, 4768, 4769, 4771, and account management events.
- **Effective Threat Investigation for SOC Analyst:** Windows authentication investigation and event correlation examples.

---

---

## Chapter 5 — Suspicious Process Execution Investigation Methodology

> **⚡ Fast path — 20 دقيقة**
>
> 1. `C5-S2` — 4688 في النافذة، و`SubjectLogonId`.
> 2. `C5-S3A` — تنفيذ من `AppData` / `Temp` / `ProgramData`.
> 3. `C5-S4` — parent-child غريب.
> 4. `C5-S6B` + `C5-S6C` — ارجع للأب، واتقدّم للأبناء.
>
> **Exit:** سلسلة كاملة (أب → طفل → تنفيذ) أو **Gap** موثّق.
> **العمق:** `C5-S5` (LOTL) و`C5-S7` (مدة التنفيذ) و`C5-S8` (→ Chapter 6).

**Goal:** Investigate suspicious Windows process execution, identify abnormal process behavior, reconstruct parent-child relationships, detect Living Off The Land (LOTL) activity, and correlate process creation and termination events to understand the full execution chain.

### Step 1 — Validate the Dataset · C5-S1

Confirm the index, available events, and extracted fields before starting the investigation.

```
index="YOUR_INDEX" EventID=4688
| head 5
| table *
```

**Record:**

- Correct index and host field.
- Available Event IDs (4688 and 4689).
- Process name and process path fields.
- New Process ID and Creator Process ID.
- Creator Process Name, if extracted.
- Process Command Line.
- Account and Logon ID fields.

**Actions:**

1. Confirm that the expected Windows Security events are available.
2. Inspect the raw event to understand the original XML structure.
3. Identify which fields are extracted automatically and which are aliases or custom extractions.
4. Confirm whether the dataset uses `EventID` or `EventCode`.

**Important:**

- Field names may differ depending on the Splunk Windows Add-on and extraction configuration.
- In Event ID 4688, `NewProcessId` identifies the newly created process, while `ProcessId` in the original event represents the creator process ID.
- `CreatorProcessId` and `CreatorProcessName` may be custom field extractions or aliases, not guaranteed default field names.
- PID values may appear in hexadecimal in Security events and as decimal in Sysmon; a `0x1a4` vs `420` mismatch makes a join return nothing while looking correct. Normalize the base before correlating.
- Always inspect the actual events before using the queries.

**بمعنى أبسط:** قبل ما تبدأ تربط العمليات ببعض، لازم تعرف الـSplunk عندك بيعرض البيانات إزاي. متفترضش إن كل الحقول اللي موجودة في Query جاهزة عندك بنفس الاسم.

**Output:** Validated dataset and available process investigation fields.

### Step 2 — Establish the Process Execution Timeline · C5-S2

Identify processes created on the affected host.

```
index="YOUR_INDEX" EventID=4688
| table _time host SubjectUserName SubjectLogonId NewProcessId NewProcessName ProcessId CreatorProcessName ProcessCommandLine MandatoryLabel
| sort 0 _time
```

**Actions:**

1. Identify the affected host.
2. Record the process name and full executable path.
3. Identify the account responsible for the process creation.
4. Record `NewProcessId` and the creator `ProcessId`.
5. Review the parent process name, if available.
6. Inspect command-line arguments when available.
7. Identify unusual process execution sequences.

**Investigation Notes:**

- `SubjectUserName` identifies the security context associated with the process creation event.
- `SubjectLogonId` can help correlate the activity with other authentication events.
- `MandatoryLabel` provides information about the process integrity level when available.
- A process created under SYSTEM or an administrative account is not automatically malicious.

**الهدف هنا:** بناء خط زمني يوضح إيه العمليات اللي اتنفذت، على أي جهاز، وتحت أي حساب، وبأي ترتيب. لسه مش بنحكم إن فيه اختراق؛ إحنا بنحدد النشاط اللي محتاج تحقيق.

**Correlation:** `SubjectLogonId` is the same key used in **Chapter 3 & 4**. Pivot from any suspicious process back to its logon session to learn the source address and whether the session was privileged, and forward to **Chapter 7** to see whether that session created persistence.

**Output:** A chronological process execution timeline.

### Step 3 — Identify Suspicious Process Execution · C5-S3

Investigate processes that deviate from expected Windows behavior.

#### A. Process Name and Path Analysis · C5-S3A

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\Users\\*" OR NewProcessName="*\\AppData\\*" OR NewProcessName="*\\Temp\\*" OR NewProcessName="*\\ProgramData\\*"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName ProcessCommandLine
| sort 0 _time
```

**Actions:**

1. Identify processes executing from user-writable directories.
2. Compare the executable name with its actual path.
3. Look for lookalike process names:
   - `svch0st.exe`
   - `scvhost.exe`
   - `lssas.exe`
4. Compare the process path with its expected Windows location.
5. Investigate suspicious process instances.

**Investigation Notes:**

- Execution from `AppData`, `Temp`, or `ProgramData` can be suspicious, but these locations are also used by legitimate applications.
- Attackers may use filenames that resemble legitimate Windows processes.
- A familiar process name does not guarantee that the executable is legitimate.
- Verify the full path, digital signature, hash, and execution context when additional endpoint evidence is available.

#### B. Standard Process Baseline · C5-S3B

|Process|Expected Path|Expected Parent|
|---|---|---|
|smss.exe|System32|System|
|csrss.exe|System32|smss.exe|
|wininit.exe|System32|smss.exe|
|services.exe|System32|wininit.exe|
|svchost.exe|System32|services.exe|
|lsass.exe|System32|wininit.exe|
|winlogon.exe|System32|smss.exe|
|explorer.exe|Windows directory|Session-dependent|

**Important:**

Parent relationships can vary in how they appear in collected telemetry. Some parent processes may not be visible in the available dataset.

**خلي بالك:** الـBaseline ده مرجع للمقارنة، مش Rule ثابتة. بعض العمليات بتختلف حسب إصدار Windows، ونوع الـSession، وطريقة جمع الـTelemetry. أي اختلاف يستحق الفحص، لكنه مش دليل اختراق لوحده.

**Output:** A list of suspicious processes based on name, path, and parent-process anomalies.

### Step 4 — Investigate Suspicious Parent-Child Relationships · C5-S4

Identify abnormal process relationships that may indicate malicious execution.

```
index="YOUR_INDEX" EventID=4688
| table _time host NewProcessName ProcessId NewProcessId CreatorProcessName ProcessCommandLine SubjectUserName
| sort 0 _time
```

**Actions:**

1. Identify the process that created the suspicious child.
2. Review the parent-child relationship.
3. Investigate Office applications spawning command interpreters:
   - `winword.exe → cmd.exe`
   - `excel.exe → powershell.exe`
   - `winword.exe → wscript.exe`
   - `winword.exe → mshta.exe`
   - `winword.exe → rundll32.exe`
4. Investigate unexpected system process relationships.
5. Review the child process command line.
6. Determine whether the behavior is legitimate or suspicious.

**Investigation Notes:**

- A parent-child relationship helps identify how execution started.
- Office applications spawning interpreters or script engines deserve investigation.
- Review the parent process path, user context, command line, and subsequent child processes.
- A suspicious parent-child relationship is an investigation lead, not proof of compromise.

**مثال:** لو لقيت `winword.exe` بيشغّل `powershell.exe`، متكتفيش بتسجيل العلاقة. اسأل: هل المستخدم فتح مستند؟ هل فيه Macro أو Script؟ إيه الـCommand Line؟ وهل PowerShell نفّذ Download أو Spawn لعملية تانية؟

**Correlation:** if the child command line contains a persistence primitive — `reg add ...\CurrentVersion\Run`, `schtasks /create`, `sc create`, `New-Service` — the investigation moves to **Chapter 7** Step 2–4. If it launches a script engine, the content moves to **Chapter 6**.

```
index="YOUR_INDEX" EventID=4688
| search CommandLine="*CurrentVersion\\Run*" OR CommandLine="*schtasks*" OR CommandLine="*sc create*" OR CommandLine="*New-Service*"
| table _time host SubjectUserName NewProcessName CommandLine
| sort 0 _time
```

**Output:** Identified suspicious parent-child relationships and supporting evidence.

### Step 5 — Investigate Living Off The Land (LOTL) · C5-S5

Identify legitimate Windows utilities potentially abused by attackers.

**Common binaries:**

`powershell.exe`, `cmd.exe`, `rundll32.exe`, `net.exe`, `net1.exe`, `wmic.exe`, `reg.exe`, `schtasks.exe`, `ipconfig.exe`, `mshta.exe`, `certutil.exe`

#### A. Identify Relevant Executables · C5-S5A

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\powershell.exe" OR NewProcessName="*\\cmd.exe" OR NewProcessName="*\\rundll32.exe" OR NewProcessName="*\\net.exe" OR NewProcessName="*\\net1.exe" OR NewProcessName="*\\wmic.exe" OR NewProcessName="*\\schtasks.exe" OR NewProcessName="*\\mshta.exe" OR NewProcessName="*\\certutil.exe"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName ProcessCommandLine
| sort 0 _time
```

#### B. Investigate Command-Line Arguments · C5-S5B

|Command Pattern|Investigation Purpose|
|---|---|
|`net.exe user` / `net1.exe user`|Local/Domain account enumeration|
|`ipconfig /all`|Network configuration discovery|
|`schtasks /create`|Scheduled task creation|
|`powershell -enc`|Encoded PowerShell execution|
|`powershell -ep bypass`|Execution policy modification|
|`powershell -w hidden`|Hidden PowerShell execution|
|`certutil -urlcache`|Potential file download activity|
|`certutil -decode`|File decoding|
|`mshta`|Script execution via HTA|

**Actions:**

1. Identify the executable.
2. Review the complete command line.
3. Identify suspicious switches and parameters.
4. Determine the purpose of the executed command.
5. Correlate the execution with its parent process.
6. Investigate subsequent process activity.

**Investigation Notes:**

- `-enc` or `-EncodedCommand` may indicate encoded PowerShell commands. Decode the content offline before analyzing it.
- `-ep bypass` is not proof of malicious activity. PowerShell Execution Policy is not a security boundary.
- `certutil.exe` has legitimate administrative uses; investigate the URL, destination path, and surrounding activity.
- `schtasks /create` may indicate persistence, but legitimate software also creates scheduled tasks.
- Check whether the utility was launched by an expected application or an unusual parent process.

**الفرق المهم هنا:** مش بنبحث عن أدوات Malware بس. بنبحث عن أدوات Windows الشرعية اللي ممكن المهاجم يستخدمها لتنفيذ أوامر، تحميل ملفات، اكتشاف الحسابات، أو إنشاء Persistence.

**Output:** Suspicious LOLBIN execution with its command-line evidence and execution context.

### Step 6 — Reconstruct the Process Tree · C5-S6

Reconstruct the execution chain from the initial suspicious process to its subsequent child processes.

#### A. Identify the Suspicious Process · C5-S6A

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\powershell.exe"
| table _time host NewProcessId NewProcessName ProcessId CreatorProcessName ProcessCommandLine
| sort 0 _time
```

#### B. Search Backward for the Parent · C5-S6B

Use the creator process ID of the suspicious child to locate the corresponding parent creation event.

```
index="YOUR_INDEX" EventID=4688
| search NewProcessId="PARENT_PID"
| table _time host NewProcessId NewProcessName ProcessId ProcessCommandLine
| sort 0 _time
```

#### C. Search Forward for Child Processes · C5-S6C

Use the suspicious process ID to identify processes created by it.

```
index="YOUR_INDEX" EventID=4688
| search ProcessId="PROCESS_PID"
| table _time host NewProcessId NewProcessName ProcessId ProcessCommandLine
| sort 0 _time
```

**Important:** The queries above use the original 4688 field `ProcessId` for the creator PID. If your Splunk environment extracts it as `CreatorProcessId`, use that field instead.

**Actions:**

1. Identify the suspicious child process.
2. Record its `NewProcessId` and creator process ID.
3. Search backward to identify its parent.
4. Search forward to identify its children.
5. Repeat the process to reconstruct the execution hierarchy.
6. Verify timestamps and host information.
7. Document the complete execution chain.

**Example (APT29 from the book):**

```
cod.3aka3.scr (0x214c)
    └── cmd.exe (0xad4)
            └── powershell.exe (0x1738)
```

**Investigation Notes:**

- Process IDs in Windows Security events are commonly represented in hexadecimal.
- Ensure that PID values are compared in the same format.
- Verify `NewProcessId` and the creator PID in the **raw event XML** when a join returns nothing — a missing alias produces an empty result that looks like "no parent".
- PID values can be reused after a process terminates; always correlate timestamps and host information.
- Parent events may be missing from the collected dataset.
- A PID match alone is insufficient to establish a relationship if the timestamps and host do not match.

**بمعنى عملي:** لو PowerShell اتنفذ بواسطة `cmd.exe`، هتستخدم Creator PID الموجود في Event 4688 الخاص بـPowerShell علشان ترجع لحدث إنشاء `cmd.exe`. وبعدها تستخدم PID بتاع `cmd.exe` علشان تعرف مين شغّله. كده بتتحرك للخلف والأمام لحد ما تعيد بناء الـExecution Chain.

**Output:** A reconstructed process tree showing the initial launcher, intermediate processes, and final execution.

### Step 7 — Correlate Process Creation and Termination · C5-S7

Use Event ID 4688 and Event ID 4689 to investigate process lifecycle and execution duration.

```
index="YOUR_INDEX" (EventID=4688 OR EventID=4689)
| table _time host EventID NewProcessId ProcessId NewProcessName ProcessName ExitStatus
| sort 0 _time
```

**Actions:**

1. Locate the suspicious process creation event (4688).
2. Record its `NewProcessId` and timestamp.
3. Search for Event ID 4689 with the corresponding process ID.
4. Verify the process name and host.
5. Record the termination timestamp.
6. Calculate the execution duration:

   `Exit Time - Creation Time`

**Investigation Notes:**

- Event ID 4688 records process creation.
- Event ID 4689 records process termination.
- In Event 4689, `ProcessId` identifies the terminated process.
- Field names such as `ProcessName` and `ExitStatus` depend on the extraction configuration; inspect the raw event.
- Event ID 4689 may not be available if process termination auditing is not enabled.
- A short execution duration can be suspicious in context, but it is not sufficient evidence of malicious execution by itself.

**الهدف:** نعرف العملية فضلت شغالة قد إيه، وهل انتهت بشكل طبيعي، ونربط وقت إنشائها بوقت انتهائها. ده ممكن يساعد في فهم الـExecution Sequence، لكنه مش معناه إن كل عملية قصيرة العمر خبيثة.

**Output:** Process lifecycle timeline and execution duration where both events are available.

### Step 8 — Correlate with PowerShell Logs · C5-S8

When suspicious PowerShell execution is identified, pivot to the PowerShell Operational channel.

|Event ID|Purpose|
|---|---|
|4103|Module Logging|
|4104|Script Block Logging|
|800|PowerShell Pipeline Execution (legacy)|

```
index="YOUR_INDEX" EventID=4104
| table _time host EventID ScriptBlockId MessageNumber MessageTotal Message
| sort 0 _time
```

**Actions:**

1. Identify the PowerShell execution timestamp from Event ID 4688.
2. Search Event ID 4104 around the same time.
3. Review the script block content.
4. Identify encoded or obfuscated commands.
5. Investigate download cradles and suspicious execution behavior.
6. Review scheduled task creation or other persistence activity when indicated.
7. Correlate the findings with the original process tree.

**Investigation Notes:**

- Event ID 4104 may contain multiple fragments of the same script.
- Use `ScriptBlockId` to identify related fragments.
- Use `MessageNumber` and `MessageTotal` to reconstruct segmented script blocks.
- Script Block Logging may not be enabled.
- Missing 4104 events do not prove that PowerShell was not executed.
- Event ID 4103 and 800 can provide supplementary evidence when available.
- Do not correlate events using timestamps alone when multiple PowerShell processes are running on the same host.

**مثال:** لو لقيت `powershell.exe` في 4688، وبعدها لقيت 4104 فيه `DownloadString` أو `Invoke-Expression`، تقدر تربط عملية إنشاء PowerShell بمحتوى الـScript وتفهم النشاط اللي حصل بعدها.

لكن لازم تراجع الـPID والـHost والوقت، لو متاحين، علشان تتأكد إن أحداث PowerShell تخص نفس العملية.

**Correlation:** this is the handover point to **Chapter 6**. Chapter 5 gives you *that* PowerShell ran and *from where*; Chapter 6 gives you *what it did*. If the decoded script contains `Set-WmiInstance`, `Invoke-Command`, or `wevtutil cl`, continue into **Chapter 7** Steps 5, 10, and 12.

**Output:** PowerShell execution evidence and associated script behavior where logging is available.

### Step 9 — Build the Final Investigation Timeline · C5-S9

Combine the relevant findings into one chronological view.

|Timestamp|Host|Process|Parent Process|PID|Command Line|Finding|
|---|---|---|---|---|---|---|
|Observed time|Host|Initial process|Parent|PID|Command|Initial execution|
|Observed time|Host|cmd.exe|Initial process|PID|Command|Intermediate execution|
|Observed time|Host|powershell.exe|cmd.exe|PID|Command|Script execution|
|Observed time|Host|Process exit|N/A|PID|N/A|Termination|

**Actions:**

1. Arrange all relevant events chronologically.
2. Include the original process creation event.
3. Document the parent-child relationships.
4. Include suspicious command-line arguments.
5. Add PowerShell script evidence where available.
6. Include process termination information when available.
7. Separate confirmed findings from assumptions.

**Correlation before closing the chapter:** every confirmed execution chain should be checked against two questions — did it **create something durable** (Chapter 7, Steps 2–5), and did it **reach another host** (Chapter 7, Steps 6–11)? If neither can be answered because of missing telemetry, record the gap rather than closing the case.

### Final Checklist · C5-CHECK

- [ ] Dataset and fields validated
- [ ] Process creation events identified
- [ ] Process names and paths reviewed
- [ ] Suspicious process behavior investigated
- [ ] Parent-child relationships reviewed
- [ ] LOTL activity investigated
- [ ] Process tree reconstructed
- [ ] Process termination correlated where available
- [ ] PowerShell logs investigated where relevant
- [ ] Persistence primitives in command lines checked against Chapter 7
- [ ] Timeline assembled
- [ ] Confirmed findings separated from assumptions

### Final Assessment · C5-ASSESS

Summarize the initial execution, suspicious process relationships, observed commands, execution chain, and any evidence of malicious activity.

Clearly state:

- What process initiated the activity?
- Which account was associated with the execution?
- What was the parent-child execution chain?
- Which command-line arguments were observed?
- Was PowerShell or another scripting engine involved?
- Was there evidence of suspicious downloads or follow-up execution?
- Were process termination events available?
- Did the chain create persistence or reach another host?
- Which findings are confirmed, and which remain unverified?

**Final Principle:** A process name, command-line argument, or unusual parent-child relationship is an indicator that requires investigation. Build the conclusion from multiple correlated artifacts rather than relying on a single event.

---

### References · C5-REF

- **APT29 Investigation (book example):** Reconstructing the execution chain from `cod.3aka3.scr` → `cmd.exe` → `powershell.exe`.
- **EchoTrail:** Process execution baselines, expected paths, and parent-process relationships.
- **LOLBAS Project:** Reference for legitimate Windows binaries abused by attackers.

---

## Chapter 6 — PowerShell Investigation Methodology

> **⚡ Fast path — 20 دقيقة**
>
> 1. `C6-S2A` — 4688 للـ `powershell.exe` / `pwsh.exe`.
> 2. `C6-S7A` — الـ switches: `-enc`, `-w hidden`, `-ep bypass`.
> 3. `C6-S3A` — 4104، و`C6-S4A` لو الـ script مقسّم.
> 4. `C6-S11` — اربط المحتوى بالعملية (PID أو سلسلة الأب).
>
> **Exit:** المحتوى المنفَّذ + أي URL + هل فيه تنفيذ تالي.
> **العمق:** `C6-S5` / `C6-S6` (4103/800) و`C6-S8` (download cradle) و`C6-S10` (evasion).

**Goal:** Investigate suspicious PowerShell activity, analyze PowerShell event logs, reconstruct script execution, identify obfuscated commands and download cradles, and correlate PowerShell activity with process execution and other forensic artifacts.

### Step 1 — Validate the PowerShell Dataset · C6-S1

Confirm the available PowerShell logs, event IDs, channels, and extracted fields before starting the investigation.

```
index="YOUR_INDEX" (EventCode=4103 OR EventCode=4104 OR EventCode=800 OR EventCode=400 OR EventCode=403)
| stats count by host EventCode sourcetype source
| sort 0 host EventCode
```

لو بيئتك بتستخدم `EventID` بدل `EventCode`، عدّل الاستعلام وفقًا للـField Mapping عندك.

**Relevant Event IDs:**

|Event ID|Purpose|Log Channel|
|---|---|---|
|400|PowerShell Engine Started|Windows PowerShell|
|403|PowerShell Engine Stopped|Windows PowerShell|
|800|Pipeline Execution|Windows PowerShell|
|4103|Module Logging|Microsoft-Windows-PowerShell/Operational|
|4104|Script Block Logging|Microsoft-Windows-PowerShell/Operational|
|4105|Script Block Invocation Started|Operational, when enabled|
|4106|Script Block Invocation Completed|Operational, when enabled|

**Record:**

- Available PowerShell Event IDs.
- Affected hosts.
- PowerShell log channels.
- Available ScriptBlock fields.
- Available Message and Command fields.
- User and process information.
- Logging gaps.

**Important:**

وجود Event ID في الـDataset مش معناه إن كل أنواع PowerShell logging مفعّلة. لازم تتأكد من الـEvents الموجودة فعليًا.

**Output:** Validated PowerShell dataset and available investigation fields.

---

### Step 2 — Identify Suspicious PowerShell Execution · C6-S2

ابدأ بتحديد عمليات PowerShell التي تم إنشاؤها على الجهاز المصاب.

#### A. Search PowerShell Process Creation · C6-S2A

```
index="YOUR_INDEX" EventCode=4688
| search NewProcessName="*\\powershell.exe" OR NewProcessName="*\\pwsh.exe"
| table _time host SubjectUserName NewProcessId NewProcessName ProcessId ParentProcessName CommandLine
| sort 0 _time
```

**Actions:**

1. Identify the affected host.
2. Record the PowerShell executable path.
3. Identify the account associated with process creation.
4. Record the parent process.
5. Review the complete command line.
6. Identify suspicious PowerShell switches.
7. Record the execution timestamp and PID.

#### B. Investigate Suspicious Parent Processes · C6-S2B

ركز على العمليات التي بدأت PowerShell بشكل غير معتاد.

Examples:

```
winword.exe → powershell.exe
excel.exe → powershell.exe
wscript.exe → powershell.exe
cmd.exe → powershell.exe
rundll32.exe → powershell.exe
```

**Important:**

وجود PowerShell process وحده مش دليل اختراق. لازم تراجع الـParent Process والـCommand Line والـExecution Context.

**Output:** Identified PowerShell processes and suspicious execution contexts.

---

### Step 3 — Investigate Event ID 4104 (Script Block Logging) · C6-S3

دي أهم خطوة في تحليل PowerShell.

Event ID 4104 records script block content processed by the PowerShell engine when Script Block Logging is enabled.

الـEvent ممكن يكشف الكود الذي تم تمريره إلى PowerShell حتى لو كان الـCommand Line الأصلي في Event 4688 مشفرًا باستخدام Base64.

#### A. Search Event ID 4104 · C6-S3A

```
index="YOUR_INDEX" EventCode=4104
| table _time host EventCode ScriptBlockId MessageNumber MessageTotal Path Message
| sort 0 _time
```

**Actions:**

1. Identify the affected host.
2. Review the script block content.
3. Identify suspicious commands and functions.
4. Search for encoded or obfuscated content.
5. Identify download and execution behavior.
6. Review file, registry, and scheduled task operations.
7. Record the ScriptBlock ID.

#### B. Identify Suspicious Script Content · C6-S3B

ركز على أنماط زي:

|Pattern|Investigation Purpose|
|---|---|
|`FromBase64String`|Base64 decoding|
|`Invoke-Expression` / `IEX`|Dynamic code execution|
|`DownloadString`|Remote content retrieval|
|`DownloadFile`|File download|
|`Invoke-WebRequest`|HTTP requests|
|`Start-Process`|Process execution|
|`Add-Type`|Dynamic .NET type creation|
|`Reflection.Assembly`|Dynamic assembly loading|
|`VirtualAlloc`|Possible memory allocation behavior|
|`CreateThread`|Possible thread execution behavior|

**Important:**

دي Investigation Indicators وليست Detection Rules قطعية. بعض الأوامر دي بتُستخدم بشكل طبيعي في الإدارة والـAutomation.

كمان 4104 لا يضمن إن كل أنواع Obfuscation هتظهر كنص واضح؛ هو يسجل محتوى Script Blocks الذي يعالجه PowerShell، والنتيجة تعتمد على طريقة التنفيذ والـLogging Configuration.

**Output:** Extracted PowerShell script content and suspicious execution indicators.

---

### Step 4 — Reconstruct Segmented Script Blocks · C6-S4

لو الـScript كبير، ممكن PowerShell يقسمه على أكثر من Event 4104.

#### A. Identify Script Block Fragments · C6-S4A

```
index="YOUR_INDEX" EventCode=4104
| search ScriptBlockId="YOUR_SCRIPTBLOCK_ID"
| table _time host ScriptBlockId MessageNumber MessageTotal Message
| sort 0 MessageNumber
```

#### B. Reconstruct the Script · C6-S4B

سجل:

- ScriptBlock ID.
- Total number of fragments.
- Message number لكل Fragment.
- Script content.
- Execution timestamps.

**Actions:**

1. Identify the ScriptBlock ID.
2. Determine the total number of messages.
3. Collect all related fragments.
4. Sort fragments by MessageNumber.
5. Reconstruct the script in the correct order.
6. Review the complete script rather than isolated fragments.

**Important:**

ما تعتمدش على Timestamp وحده في ترتيب الـFragments. استخدم `MessageNumber` و`MessageTotal` لما يكونوا متاحين.

لو الحقول دي مش مستخرجة في Splunk، افحص الـRaw Event؛ لأنها ممكن تكون موجودة داخل نص الرسالة.

**Output:** Reconstructed PowerShell script from related 4104 events.

---

### Step 5 — Investigate Event ID 4103 (Module Logging) · C6-S5

استخدم Event 4103 للحصول على تفاصيل إضافية عن تنفيذ الـCmdlets والـParameters.

#### A. Search Event ID 4103 · C6-S5A

```
index="YOUR_INDEX" EventCode=4103
| table _time host EventCode ContextInfo Payload
| sort 0 _time
```

أسماء الحقول هنا ممكن تختلف حسب الـTA والـExtraction Configuration، فافحص الـRaw Events لو `ContextInfo` أو `Payload` مش ظاهرين.

#### B. Investigate Cmdlet Execution · C6-S5B

ركز على:

- CommandInvocation.
- ParameterBinding.
- Cmdlet names.
- Module names.
- Parameter values.
- Execution context.

Examples:

```
CommandInvocation(Get-ADUser)
ParameterBinding(Get-ADUser)

CommandInvocation(Invoke-WebRequest)
ParameterBinding(Invoke-WebRequest)

CommandInvocation(Start-Process)
ParameterBinding(Start-Process)
```

**Actions:**

1. Identify the invoked cmdlet.
2. Review its associated parameters.
3. Identify suspicious parameter values.
4. Determine the purpose of the command.
5. Correlate the cmdlet with the related 4104 Script Block.
6. Investigate the resulting activity.

**Important:**

Module Logging must be configured for the relevant modules. Missing 4103 events do not prove that no cmdlets were executed.

**Output:** Cmdlet execution details and supporting parameter information.

---

### Step 6 — Investigate Event ID 800 and PowerShell Engine Activity · C6-S6

Event ID 800 belongs to the legacy Windows PowerShell logging mechanism and provides pipeline execution information.

استخدمه كـAdditional Evidence، وليس كبديل عن 4103 أو 4104.

#### A. Search Event ID 800 · C6-S6A

```
index="YOUR_INDEX" EventCode=800
| table _time host EventCode Message
| sort 0 _time
```

#### B. Correlate Engine Events · C6-S6B

```
index="YOUR_INDEX" (EventCode=400 OR EventCode=403 OR EventCode=800)
| table _time host EventCode Message
| sort 0 _time
```

**Actions:**

1. Identify PowerShell engine startup events.
2. Review the associated engine version when available.
3. Identify pipeline execution events.
4. Locate engine termination events.
5. Correlate the activity with suspicious 4688 events.
6. Investigate unexpected engine versions or execution patterns.

**Important — Event 800:**

لا تعتبر Event 800 سجلًا مضمونًا لكل أمر تم تنفيذه في PowerShell، ولا تفترض إنه Enabled by Default في كل البيئات.

توافر الـEvents ومحتواها بيعتمد على إصدار PowerShell وإعدادات الـLogging.

**Output:** Additional PowerShell execution and engine lifecycle evidence.

---

### Step 7 — Analyze Suspicious PowerShell Command-Line Arguments · C6-S7

ارجع إلى Event 4688 وافحص الـCommand Line بالتفصيل.

#### A. Dangerous Switches · C6-S7A

|Switch|Purpose|Investigation Context|
|---|---|---|
|`-ExecutionPolicy Bypass`|Bypasses execution policy restrictions|Investigate script execution|
|`-ep bypass`|Short form of ExecutionPolicy|Possible policy bypass|
|`-WindowStyle Hidden`|Hides the console window|Hidden execution|
|`-w hidden`|Short form of WindowStyle|Hidden execution|
|`-NoProfile`|Skips profile loading|Non-standard execution context|
|`-nop`|Short form of NoProfile|Automated execution|
|`-NonInteractive`|Disables interactive prompts|Unattended execution|
|`-noni`|Short form of NonInteractive|Automated execution|
|`-EncodedCommand`|Executes Base64-encoded command content|Encoded execution|
|`-enc`|Short form of EncodedCommand|Encoded execution|

#### B. Investigate Encoded PowerShell Commands · C6-S7B

لو لقيت:

```
powershell.exe -enc SQBFAFgA...
```

اتبع الخطوات دي:

1. Extract the Base64 string.
2. Decode it offline.
3. Inspect the resulting text.
4. Identify nested encoding or obfuscation.
5. Determine whether the decoded content contains additional scripts.
6. Correlate the decoded content with Event 4104.

**Important:**

PowerShell `-EncodedCommand` commonly expects Base64-encoded UTF-16LE text.

يمكنك فك الترميز في بيئة تحليل آمنة باستخدام:

```
$encoded = "BASE64_STRING"
$bytes = [Convert]::FromBase64String($encoded)
[Text.Encoding]::Unicode.GetString($bytes)
```

الكود ده بيفك الترميز ويعرض النص فقط؛ ما بينفذش الـPayload.

#### C. Understand Execution Policy · C6-S7C

**Important: Execution Policy is NOT a Security Boundary.**

Execution Policy is designed to reduce accidental execution of scripts. It is not a security sandbox or a mechanism that prevents a determined attacker from executing commands.

وجود `-ep bypass` يستحق التحقيق، لكنه لا يثبت وحده إن فيه Malicious Execution. [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies/?utm_source=chatgpt.com)

**Output:** Analyzed PowerShell command-line arguments and decoded commands where available.

---

### Step 8 — Investigate Fileless Execution and Download Cradles · C6-S8

Attackers may use PowerShell to retrieve remote content and execute it directly in memory.

#### A. Identify Download Cradle Patterns · C6-S8A

Example:

```
IEX (New-Object System.Net.WebClient).DownloadString('URL')
```

Other relevant patterns:

```
Invoke-WebRequest
DownloadString
DownloadFile
Net.WebClient
Start-BitsTransfer
Invoke-Expression
IEX
```

#### B. Investigate the Execution Chain · C6-S8B

**Actions:**

1. Identify the download method.
2. Extract the remote URL or destination when available.
3. Identify whether the content was downloaded to disk or processed in memory.
4. Identify the execution mechanism.
5. Search for child processes created by PowerShell.
6. Correlate the activity with network logs.
7. Investigate files created during or after execution.
8. Identify possible C2 communication.

#### C. Correlate Network Activity · C6-S8C

لو عندك Sysmon أو Network Telemetry، استخدمها للبحث عن الاتصالات المرتبطة بالـPowerShell process.

Examples of useful evidence:

- Sysmon Event ID 3 — Network Connection.
- Sysmon Event ID 11 — File Create.
- DNS queries.
- Proxy logs.
- Firewall connections.
- EDR network telemetry.

**Important:**

PowerShell command logs alone may reveal a download attempt, but they do not necessarily prove that the download succeeded or that the retrieved payload executed.

**Correlation:** a download cradle is where Chapter 6 meets **Chapter 7**. The destination URL or IP becomes a pivot for later movement (Steps 6–11), and any file written becomes a pivot for persistence (Steps 2–5). A cradle that produces no file is the strongest argument for WMI, WinRM, or in-memory execution elsewhere in the chain.

**Output:** Identified download behavior, execution mechanism, and related network or file artifacts.

---

### Step 9 — Investigate Supplementary PowerShell Artifacts · C6-S9

PowerShell event logs are not the only source of evidence.

#### A. PSReadLine Command History · C6-S9A

**Default Path:**

```
C:\Users\<USERNAME>\AppData\Roaming\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt
```

**Investigation:**

1. Identify the affected user.
2. Locate the PSReadLine history file.
3. Review previously entered commands.
4. Identify suspicious URLs and commands.
5. Correlate command timestamps where available with event logs.

**Limitations:**

- It primarily records commands entered through interactive PSReadLine sessions.
- It does not provide a complete record of all scripts executed.
- Non-interactive PowerShell execution may not appear.
- History can be deleted or modified.

Microsoft documents PSReadLine's history file and its storage location. [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/module/psreadline/about/about_psreadline?view=powershell-7.4&utm_source=chatgpt.com)

#### B. PowerShell Transcription · C6-S9B

PowerShell Transcription records session input and output in text files when configured.

**Investigate:**

- Transcript creation time.
- User context.
- Host information.
- Commands entered.
- Command output.
- Error messages.
- Session execution timeline.

**Important:**

Transcription depends on configuration. Do not assume transcript files exist on every host.

It may also contain sensitive information, so handle collected transcripts securely. [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_powershell_config?view=powershell-7.5&utm_source=chatgpt.com)

**Output:** Additional PowerShell activity reconstructed from local forensic artifacts.

---

### Step 10 — Investigate PowerShell Logging Evasion · C6-S10

Attackers may attempt to reduce PowerShell visibility or remove forensic evidence.

#### A. PowerShell Version Downgrade · C6-S10A

Investigate suspicious command lines containing:

```
powershell.exe -Version 2
```

PowerShell 2.0 predates important security features, including Script Block Logging and AMSI integration.

**Actions:**

1. Search for `-Version 2` in Event 4688.
2. Review PowerShell engine startup events.
3. Identify the engine version where available.
4. Investigate missing 4104 events around the execution.
5. Correlate with other available telemetry.

**Important:**

PowerShell 2.0 is not available by default on all current Windows systems. Microsoft announced its removal from Windows 11 24H2 and Windows Server 2025 releases beginning in 2025. Therefore, investigate this behavior in the context of the affected OS and installed features. [Microsoft Support](https://support.microsoft.com/en-us/servicing/os/windows/docs/2025/08/powershell-2-0-removal-from-windows?utm_source=chatgpt.com)

#### B. AMSI Evasion · C6-S10B

AMSI allows supported applications, including modern Windows PowerShell, to submit content for antimalware inspection.

Investigate evidence of:

- Suspicious memory modification.
- Unexpected .NET Reflection usage.
- Attempts to interfere with security components.
- Suspicious script blocks associated with AMSI-related behavior.

**Important:**

AMSI and Script Block Logging are separate security mechanisms. The absence of 4104 events does not establish that AMSI was bypassed, and the absence of an AMSI detection does not establish that the script was benign.

#### C. PowerShell Log Clearing · C6-S10C

Investigate suspicious commands such as:

```
wevtutil cl Microsoft-Windows-PowerShell/Operational
```

Also review:

- PowerShell commands referencing `Clear-EventLog`.
- Security Event ID 1102 — Security audit log cleared.
- System Event ID 104 — Event log cleared.
- Gaps in PowerShell event collection.
- Unexpected changes in log configuration.

**Actions:**

1. Identify suspicious log-clearing commands.
2. Review Windows Event Log clearing events.
3. Identify the account responsible.
4. Correlate the activity with process creation.
5. Determine which logs were affected.
6. Identify the time range of missing evidence.

**Correlation:** log clearing is the bridge into **Chapter 7** Step 12. A `wevtutil cl` in 4104 or 4688 should be matched with 1102/104, and the resulting evidence gap must be documented as an intentional artefact of the attack — not as absence of activity.

**Output:** Identified attempts to evade PowerShell monitoring or remove forensic evidence.

---

### Step 11 — Correlate PowerShell Activity with Process Execution · C6-S11

دي أهم نقطة ربط بين Chapter 5 وChapter 6 وChapter 7.

ابدأ من Event 4688، وبعدها اربط النتائج مع PowerShell logs.

#### A. Initial Process Creation · C6-S11A

```
index="YOUR_INDEX" EventCode=4688
| search NewProcessName="*\\powershell.exe"
| table _time host SubjectUserName NewProcessId ProcessId ParentProcessName CommandLine
| sort 0 _time
```

#### B. Find Related Script Blocks · C6-S11B

```
index="YOUR_INDEX" EventCode=4104
| table _time host ScriptBlockId Path Message
| sort 0 _time
```

#### C. Correlation Actions · C6-S11C

1. Identify the PowerShell process creation timestamp.
2. Record the host, user, and PID.
3. Search 4104 events around the execution time.
4. Review ScriptBlock content.
5. Identify related 4103 events.
6. Check Event 800 where available.
7. Correlate engine events.
8. Review network and file artifacts.
9. Reconstruct the complete execution sequence.
10. Hand the decoded command set to Chapter 7 to determine what was persisted or where the session moved.

**Important:**

مش كل PowerShell Event هتلاقي فيه نفس الـPID fields المستخرجة.

لذلك:

- استخدم Host.
- استخدم Timestamp.
- استخدم User.
- استخدم Process ID عندما يكون متاحًا في الـEvent System Data.
- استخدم ScriptBlockId للربط بين أجزاء الـScript نفسه.

**Correlation strength:** prefer the process ID carried in the event's System data; if it is not extracted, rebuild the link from the 4688 parent chain and the PowerShell engine start time; use timestamp alone only as a last resort, and label that link **Low confidence** in the timeline. An uncorroborated 4104 must not be attributed to a specific process just because the times are close.

لا تربط Event 4104 بعملية 4688 باستخدام Timestamp وحده لو فيه عمليات PowerShell متعددة على نفس الجهاز.

**بمعنى أبسط:** الوقت لوحده أضعف دليل. لو عندك PID أو سلسلة العمليات، استخدمهم. لو مش موجودين، اكتب إن الربط تقديري (Low) بدل ما تقدّمه كحقيقة.

**Output:** Correlated PowerShell execution chain supported by Windows process and PowerShell telemetry.

---

### Step 12 — Build the Final Investigation Timeline · C6-S12

اجمع كل الأدلة في Timeline واحدة.

|Timestamp|Host|Evidence Source|Activity|Finding|
|---|---|---|---|---|
|Observed time|Host|4688|PowerShell launched|Initial execution|
|Observed time|Host|4104|Script block recorded|Script content identified|
|Observed time|Host|4103|Cmdlet invocation|Command parameters identified|
|Observed time|Host|Network logs|Outbound connection|Possible download/C2|
|Observed time|Host|Sysmon|File or process creation|Payload activity|
|Observed time|Host|4689|PowerShell exited|Process termination|

### Final Checklist · C6-CHECK

- [ ] PowerShell dataset and fields validated.
- [ ] Relevant PowerShell event IDs identified.
- [ ] Suspicious PowerShell processes investigated.
- [ ] Parent process and command line reviewed.
- [ ] Event ID 4104 analyzed.
- [ ] Segmented Script Blocks reconstructed.
- [ ] Event ID 4103 investigated.
- [ ] Event ID 800 reviewed where available.
- [ ] Encoded commands decoded safely.
- [ ] Suspicious PowerShell switches investigated.
- [ ] Download cradles and fileless execution investigated.
- [ ] Network and file activity correlated.
- [ ] PSReadLine history reviewed where available.
- [ ] PowerShell Transcription reviewed where available.
- [ ] Logging evasion investigated.
- [ ] Persistence and movement hand-off to Chapter 7 completed or marked as a gap.
- [ ] Final timeline assembled.
- [ ] Confirmed findings separated from assumptions.

### Final Assessment · C6-ASSESS

Summarize:

1. How PowerShell was initially launched.
2. Which account and process initiated execution.
3. What command-line arguments were used.
4. What the Script Block Logging revealed.
5. Which Cmdlets and parameters were executed.
6. Whether encoded or obfuscated commands were identified.
7. Whether remote content was retrieved.
8. Whether additional processes or files were created.
9. Whether there was evidence of persistence or C2 activity.
10. Whether the attacker attempted to evade PowerShell logging.
11. Which of those actions were carried forward into Chapter 7, and which remained unverified.

Clearly state what the collected evidence confirms and what remains unverified.

---

---

## Chapter 7 — Investigating Persistence and Lateral Movement Using Windows Event Logs

> **⚡ Fast path — 30 دقيقة**
>
> 1. `C7-S1` — إيه الـ events المتاحة **فعلًا** على الـ host (مش المتوقعة).
> 2. حسب الأرتيفاكت: `C7-S2` (Run) / `C7-S3` (Task) / `C7-S4` (Service) / `C7-S5` (WMI).
> 3. `C7-S6` — timeline الحركة، و`C7-S6A` لتحويل الـ IP لاسم host.
> 4. `C7-S11` — ربط الجلسة عبر الأجهزة، و`C7-S11F` لمستوى الثقة.
>
> **Exit:** (الآلية + منشئها + أول تنفيذ + المصدر) أو **Gap** موثّق.
> **العمق:** `C7-S7`–`C7-S10` (RDP/SMB/PsExec/WinRM) و`C7-S12` (anti-forensics) و`C7-S13` (timeline).

**Goal:** Investigate persistence mechanisms and lateral movement on Windows hosts, identify where an adversary established a foothold, reconstruct how the activity spread between hosts, and separate confirmed evidence from telemetry gaps using Windows Event Logs, Sysmon, and process telemetry.

> **Before you start:** most events used in this chapter are **not enabled by default**. A missing Event ID means "no telemetry", not "no activity". Step 1 exists for this reason — do not skip it.

---

### Chapter Correlation — How Chapter 7 Connects to Chapters 1–6 · C7-CORR

This chapter is not read in isolation. Each earlier chapter produces artifacts that become the starting point here, and each one is a pivot you can enter from.

| From | What it gives you | Where it enters Chapter 7 | Pivot key |
|---|---|---|---|
| **Chapter 1 & 2** — Email | Initial access vector, attachment hash, URL, sender infrastructure, click time | Step 2–5 (what was dropped and persisted), Step 10 (PowerShell from a document) | Attachment SHA-256, URL host, delivery timestamp, recipient |
| **Chapter 3 & 4** — Authentication | Which account logged on, from where, with which logon type, and whether it was privileged | Step 6 (movement timeline), Step 7 (RDP), Step 11 (session correlation) | `TargetLogonId`, `IpAddress`, `LogonType`, 4672 |
| **Chapter 5** — Process execution | Parent-child chain, command lines, user-writable paths | Step 2–5 (persistence created by a process), Step 9 (PsExec), Step 10 (WinRM) | `NewProcessId` / `ProcessGuid`, `CommandLine`, `CreatorProcessName` |
| **Chapter 6** — PowerShell | Decoded script blocks, download cradles, obfuscation | Step 5 (WMI creation), Step 10 (remoting commands), Step 12 (log clearing) | `ScriptBlockId`, `ScriptBlockText`, execution time |
| **Chapter 7** (this) | Persistence and movement chain | Hands the confirmed chain to the response chapter | `host`, `Account`, `LogonId`, time window |

**How to use it:** start from whichever chapter produced your alert, then follow the pivot column. A phishing attachment (Ch 1) that executed a macro (Ch 5) is not "an email incident" — it becomes a persistence and movement investigation the moment the process chain shows a Run key, a service, or a remote logon.

**بمعنى أبسط:** مفيش فصل واقف لوحده. الإيميل بيقولك إيه اللي دخل، والـ Authentication بيقولك مين دخل، والـ Process بيقولك إيه اللي اتنفذ، والـ PowerShell بيقولك الأوامر. الفصل السابع بيجمعهم في سلسلة واحدة: **من فين دخل → إيه اللي ثبّته → راح فين**.

#### Correlation queries across chapters · C7-CORR-Q

Email hash → process → persistence:

```
index="YOUR_INDEX" (EventID=4688 OR EventID=1 OR EventID=7045 OR EventID=13)
| eval Artifact=coalesce(CommandLine, Image, Details, Message)
| search Artifact="*ATTACHMENT_NAME_OR_HASH*"
| table _time host EventID Artifact
| sort 0 _time
```

Phishing URL host → network → follow-on execution:

```
index="YOUR_INDEX" (EventID=22 OR EventID=3 OR EventID=4688)
| search QueryName="*SUSPECT_DOMAIN*" OR DestinationIp="*SUSPECT_IP*" OR CommandLine="*SUSPECT_DOMAIN*"
| table _time host EventID Image QueryName DestinationIp CommandLine
| sort 0 _time
```

Authentication → session activity → persistence:

```
index="YOUR_INDEX" (EventID=4624 OR EventID=4672 OR EventID=4688 OR EventID=7045)
| eval Account=coalesce(TargetUserName, SubjectUserName)
| eval SessionId=coalesce(TargetLogonId, SubjectLogonId)
| search Account="SUSPECT_ACCOUNT"
| table _time host EventID Account SessionId NewProcessName CommandLine
| sort 0 _time
```

---

### Step 1 — Validate the Dataset and Telemetry Prerequisites · C7-S1

Before hunting, confirm which events actually exist in your index, and which audit settings were enabled **at the time of the incident**.

#### A. Check what is actually collected · C7-S1A

```
index="YOUR_INDEX" (EventID=4657 OR EventID=4697 OR EventID=4698 OR EventID=5140 OR EventID=5145 OR EventID=7045 OR EventID=5861)
| stats count min(_time) AS first_seen max(_time) AS last_seen by host EventID sourcetype
| sort 0 host EventID
```

#### B. Check which channel each event came from · C7-S1B

```
index="YOUR_INDEX" (EventID=7045 OR EventID=5861 OR EventID=4688 OR EventID=4104)
| stats count by host sourcetype source EventID
| sort 0 host EventID
```

**Record:**

- Which Event IDs are present per host, and from which `sourcetype` / `source`.
- Security log: is `EventID` or `EventCode` used by your extraction.
- System log availability (7045 lives here, not in Security).
- WMI-Activity Operational availability (5861, 5857–5860).
- TaskScheduler Operational availability (106, 140, 141, 200, 201).
- Sysmon availability (1, 3, 11, 12, 13, 19, 20, 21).
- PowerShell Operational availability (4103, 4104) and legacy `Windows PowerShell` (400, 403, 800).
- TerminalServices Operational availability (1149, 21, 24, 25).
- Evidence coverage: `min(_time)` / `max(_time)` per host — how far back the data really goes.

#### C. Enablement map (what produces what) · C7-S1C

| Technique | Required setting | Events | Default |
|---|---|---|---|
| Registry Run keys | Audit Registry **+ SACL "Set Value"** on the key | 4656, 4657 | Off |
| Registry Run keys (alt) | Sysmon | 12, 13 | Not installed |
| Scheduled Tasks | Audit Other Object Access Events | 4698–4702 | Off |
| Scheduled Tasks (alt) | TaskScheduler/Operational | 106, 140, 141, 200, 201 | Varies — verify |
| Services | System log (no policy needed) | 7045, 7040, 7036 | On |
| Services (who created it) | Audit Security System Extension | 4697 | Off |
| WMI subscription | WMI-Activity/Operational (no policy needed) | 5857–5861 | On |
| RDP | Audit Logon (success + **failure**) | 4624 T10, 4625 | Success on, Failure often off |
| Admin shares | Audit File Share + Detailed File Share | 5140, 5145 | Off |
| PsExec | System log + File Share audit | 7045, 5145, 4688 | 7045 on, rest off |
| WinRM | Audit Logon + WinRM Operational | 4624 T3, 91, 145 | Mostly on |
| Command lines | Audit Process Creation + `ProcessCreationIncludeCmdLine_Enabled=1` | 4688 | Off |

> **This map is a starting reference, not a verified state.** Defaults vary by Windows version and edition, domain GPO, security baselines, and EDR configuration. Confirm the actual policy and channel state on each host (`auditpol /get /category:*` and `wevtutil gl <channel>`) before treating an absent event as absent activity.

**Important:**

- `7045` is written to the **System** log, not Security. A Security-only search will never find a service install.
- `4657` requires a **SACL** on the key itself. Enabling Audit Registry alone produces nothing.
- `4697` requires *Audit Security System Extension*; without it you know a service was installed (7045) but not **who** installed it.
- `5145` requires *Audit Detailed File Share*; `5140` requires *Audit File Share*. They are separate settings.
- `4688` without the registry switch gives you the process name but **no CommandLine**.
- Sysmon is not present by default on any Windows edition.

**بمعنى أبسط:** قبل ما تقول "مفيش Persistence"، لازم تعرف إن الـ Event اللي بيدل عليها أصلًا كان متسجل ولا لأ. غياب الـ Event مش دليل على غياب النشاط — هو غالبًا دليل على إن الـ Audit مش مفعّل. ولو التلمتري ناقصة، لازم تتكتب في التقرير كـ **Gap** مش تتفسر كـ **Clean**.

**Output:** Validated dataset, per-host event coverage, and a documented list of telemetry gaps.

---

### Step 2 — Investigate Registry Run Key Persistence · C7-S2

Persistence through `Run` / `RunOnce` causes execution at every logon.

#### A. Registry events · C7-S2A

```
index="YOUR_INDEX" EventID=4657
| search ObjectName="*\\CurrentVersion\\Run*" OR ObjectName="*\\CurrentVersion\\RunOnce*"
| table _time host SubjectUserName ObjectName ObjectValueName OperationType NewValue ProcessName
| sort 0 _time
```

#### B. Sysmon registry events (when available) · C7-S2B

```
index="YOUR_INDEX" (EventID=12 OR EventID=13 OR EventID=14)
| search TargetObject="*\\CurrentVersion\\Run*"
| table _time host EventType Image TargetObject Details
| sort 0 _time
```

#### C. What executed after the logon · C7-S2C

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\Temp\\*" OR NewProcessName="*\\AppData\\*" OR NewProcessName="*\\ProgramData\\*"
| table _time host SubjectUserName SubjectLogonId NewProcessName ProcessId CreatorProcessName CommandLine
| sort 0 _time
```

**Record:**

- The exact key path modified (`ObjectName`).
- The value name and the new value (`NewValue` / `Details`).
- The operation (`OperationType` if your extraction provides it — the field exists in the event XML as "Operation Type", but it is not a guaranteed TA field; fall back to the raw event).
- The process that wrote it (`ProcessName` / `Image`) — `reg.exe`, `powershell.exe`, or an installer.
- The account and its `SubjectLogonId`.
- Whether the value points to a user-writable path.
- Whether the referenced binary actually executed afterwards.

**Actions:**

1. Pivot on the `NewValue` path — is it under `Temp`, `AppData`, `ProgramData`, `Public`, or `Windows\Temp`?
2. Correlate the write event with 4688 for `reg add`, `Set-ItemProperty`, or a script interpreter.
3. Search the same value name across all hosts to identify spread.
4. Search 4688 for the referenced binary after the logon timestamp.
5. Validate the writer relationship through `ProcessGuid` when Sysmon is present — process name alone can be impersonated.
6. Check the file hash and signature where endpoint telemetry exists.

**Investigation Notes:**

- A Run key pointing to a signed, vendor-installed binary under `Program Files` is normal.
- `RunOnce` entries are consumed and removed after execution — absence later does not mean it never existed.
- `Wow6432Node` is a separate key path; searching only `CurrentVersion\Run` misses 32-bit entries on 64-bit systems.
- `Winlogon\Shell` and `Winlogon\Userinit` are abused in the same way but are **not** Run keys. Search them separately.
- `HKCU` persistence lives in the user hive — a `NTUSER.DAT` artifact you may need offline.

**بمعنى أبسط:** الـ Run Key لوحده مش دليل. الدليل الحقيقي هو: **مين كتبها**، **بأي مسار**، و**هل الملف اشتغل فعلًا** بعد كده.

**Output:** Confirmed Run key modifications with actor, path, and follow-on execution where available.

---

### Step 3 — Investigate Scheduled Task Persistence · C7-S3

Tasks are attractive because they survive reboot, can run as SYSTEM, and need no interactive session.

#### A. Task creation and modification · C7-S3A

```
index="YOUR_INDEX" (EventID=4698 OR EventID=4699 OR EventID=4700 OR EventID=4701 OR EventID=4702)
| table _time host EventID SubjectUserName TaskName TaskContent
| sort 0 _time
```

#### B. TaskScheduler operational events · C7-S3B

```
index="YOUR_INDEX" (EventID=106 OR EventID=140 OR EventID=141 OR EventID=200 OR EventID=201)
| table _time host EventID Message
| sort 0 _time
```

#### C. Execution proof (supporting, not standalone) · C7-S3C

A Type 4 / Type 5 logon is consistent with a task or service starting, but it is **not** proof that this specific task ran. Pair it with process telemetry:

```
index="YOUR_INDEX" EventID=4624 (LogonType=4 OR LogonType=5)
| table _time host TargetUserName TargetLogonId LogonType ProcessName IpAddress
| sort 0 _time
```

```
index="YOUR_INDEX" (EventID=1 OR EventID=4688)
| search Image="*\\schtasks.exe" OR Image="*\\taskeng.exe" OR ParentImage="*\\taskhostw.exe" OR CreatorProcessName="*\\taskhostw.exe"
| table _time host User Image ParentImage ProcessGuid ParentProcessGuid CommandLine
| sort 0 _time
```

**Record:**

- Full task path and name (`\Microsoft\Windows\...` vs a root-level name).
- The `<Exec><Command>` and `<Arguments>` extracted from `TaskContent`.
- The `<Principals><UserId>` and `LogonType` inside `TaskContent`.
- Whether `Hidden` is set in `<Settings>`.
- The trigger type (`LogonTrigger`, `TimeTrigger`, `BootTrigger`).
- The creating account (`SubjectUserName`) and whether it matches the task principal.

**Actions:**

1. Parse `TaskContent` — do not rely on `TaskName` alone.
2. Compare the `Command` path against the expected Windows/Program Files locations.
3. Correlate the creation time with TaskScheduler 200/201, 4688, or Sysmon 1 — treat 4624 Type 4/5 as supporting context only, since any batch or service logon produces it.
4. Validate the parent-child link (`taskhostw.exe` / `taskeng.exe` → payload) with `ProcessGuid` when Sysmon is available.
5. Check the task XML file timestamp under `C:\Windows\System32\Tasks\` when host access is available.
6. Search the same `Command` string across the estate.

**Investigation Notes:**

- `4698` contains the full XML. In Splunk the field may be `TaskContent`, or the XML may only exist inside `Message` — inspect the raw event.
- TaskScheduler Operational is **not guaranteed to be enabled**. If there is no 106/200, fall back to 4698 or the task files themselves.
- `4698` requires *Audit Other Object Access Events*; it is not part of the default policy.
- A SYSTEM task created by a non-admin user, with `Hidden=true`, is a strong combination.
- A 4624 Type 4/5 logon shows that a batch or service logon occurred, not which task caused it. Without 4688, Sysmon 1, or TaskScheduler 200, the link between task and execution is unproven.
- Legitimate software creates scheduled tasks constantly (updaters, backup agents). The discriminator is the **command path and its arguments**, not the existence of a task.

**بمعنى أبسط:** اسم الـ Task مش مهم. المهم هو الـ XML جواه: بيشغّل إيه، بمين، وإمتى. مهمة اسمها `Microsoft\Windows\Update` بتنفذ `powershell -enc` مش مهمة Microsoft.

**Output:** Task creation timeline with command, principal, and execution evidence.

---

### Step 4 — Investigate Service Persistence · C7-S4

A Windows service is a long-running executable managed by the Service Control Manager. Services are used for persistence because they can start without an interactive logon — but the details depend entirely on how the service is configured.

Service accounts: `LocalSystem`, `LocalService`, `NetworkService`, or a named domain/service account. Start types: automatic, automatic (delayed), manual/demand, trigger-start, or disabled. Only automatic and trigger-start services launch without being started explicitly, so "a service runs as SYSTEM at boot" is an oversimplification: many services run as a restricted account, and many never start at boot at all.

The investigative question is therefore not "is there a service?" but "was this service **created or modified** in the incident window, with which account, image path, and start type?"

#### A. Service installation · C7-S4A

```
index="YOUR_INDEX" EventID=7045
| table _time host Message
| sort 0 _time
```

Extract the fields when the TA does not:

```
index="YOUR_INDEX" EventID=7045
| rex field=Message "Service Name:\s+(?<ServiceName>[^\r\n]+)"
| rex field=Message "Service File Name:\s+(?<ServiceFileName>[^\r\n]+)"
| rex field=Message "Service Type:\s+(?<ServiceType>[^\r\n]+)"
| rex field=Message "Service Start Type:\s+(?<ServiceStartType>[^\r\n]+)"
| table _time host ServiceName ServiceFileName ServiceType ServiceStartType
| sort 0 _time
```

#### B. Who created the service (Security) · C7-S4B

```
index="YOUR_INDEX" EventID=4697
| table _time host SubjectUserName ServiceName ServiceFileName ServiceType ServiceStartType ServiceAccount
| sort 0 _time
```

#### C. Execution after installation (with parent-child validation) · C7-S4C

```
index="YOUR_INDEX" EventID=4688
| search CreatorProcessName="*\\services.exe"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName CommandLine
| sort 0 _time
```

Validate the relationship instead of trusting the process name. The same check with Sysmon carries `ProcessGuid` / `ParentProcessGuid`, which survive PID reuse:

```
index="YOUR_INDEX" EventID=1
| search ParentImage="*\\services.exe" OR Image="*\\PSEXESVC*"
| table _time host User ProcessGuid ParentProcessGuid Image ParentImage ProcessId ParentProcessId CommandLine
| sort 0 _time
```

#### D. Service configuration changes (modification, not creation) · C7-S4D

Persistence also happens by **modifying** an existing service — start type, binary path, or `ServiceDll` — which produces no `7045` at all.

```
index="YOUR_INDEX" EventID=7040
| table _time host Message
| sort 0 _time
```

```
index="YOUR_INDEX" (EventID=12 OR EventID=13)
| search TargetObject="*\\SYSTEM\\CurrentControlSet\\Services\\*"
| table _time host EventType Image TargetObject Details
| sort 0 _time
```

**Record:**

- Service name and `ServiceFileName` (the real binary path).
- Start type — `demand` (3) is typical for attacker tooling; `auto` is typical for installed products.
- Service account — `LocalSystem` is common but not the only possibility.
- The creating account (only available from 4697).
- Whether this was a **creation** (7045 / 4697) or a **modification** (7040 / registry write), and the previous value when available.
- The child process spawned by `services.exe` immediately after the install.
- Any load failures (`7000`, `7009`, `7011`) — they often point to a broken payload path.

**Actions:**

1. Filter `ServiceFileName` for `Temp`, `Users`, `ProgramData`, `Public`, `AppData`, or `..\` traversal.
2. Correlate the 7045 timestamp with 4688 where `services.exe` is the parent.
3. Validate the parent-child link by `ProcessGuid` where Sysmon exists — a matching PID without a matching GUID, host, and time is not proof of a relationship.
4. Check the registry value directly when host access is available: `HKLM\SYSTEM\CurrentControlSet\Services\<name>` → `ImagePath`, `ServiceDll`, `Start`.
5. Compare 7040 events against the service baseline — an existing, signed service that suddenly points to a new path is more interesting than a brand-new service with an obvious name.
6. Look for `ServiceDll` pointing outside `System32` (svchost hijack).
7. Search the same service name and file path across all hosts.
8. Treat `PSEXESVC`, `PSEXESVC<hex>`, `RemCom`, and `paexec` as lateral-movement tooling — continue at Step 9.

**Investigation Notes:**

- `7045` does **not** contain the creating account. That is why 4697 matters.
- `7045` is written to **System**, so a Security-only index cannot see it.
- `7045` records installation only. A service that was reconfigured in place produces `7040` or a registry event, never `7045`.
- Unquoted service paths containing spaces are a privilege-escalation issue, not persistence by themselves.
- `Start = 3` (demand) plus a path under `C:\Windows\Temp` is a classic pattern; `Start = 2` (auto) plus a Program Files path is usually a product installer.
- A service name that looks legitimate proves nothing: validate the image path and signature, not the name.

**بمعنى أبسط:** `7045` بيقولك "خدمة اتركبت"، مش "مين ركّبها". عشان تعرف الفاعل محتاج `4697` أو `4688` في نفس الثانية. وخدمة في `C:\Windows\Temp` بـ `demand` = علامة خطر، مش مجرد اسم غريب.

**Output:** Service installation timeline, binary paths, and the process that executed the payload.

---

### Step 5 — Investigate WMI Event Subscription Persistence · C7-S5

WMI Event Subscription persistence does not require a standalone payload file: the trigger, the action, and the binding between them are objects stored in the WMI repository. That removes a file artifact from the equation, but it does **not** make the technique artifact-free — the objects themselves, their creation, and their activation are all recorded in the repository and in WMI telemetry.

#### A. Binding creation (5861) · C7-S5A

```
index="YOUR_INDEX" EventID=5861
| table _time host Message
| sort 0 _time
```

The `PossibleCause` section of the 5861 message frequently contains the `__EventFilter` and `__EventConsumer` definitions, including the WQL query and consumer type. Do not assume every field is present in every event or on every build — parse the raw message, and if the detail is missing, query `root/subscription` directly or use Sysmon 19/20/21.

#### B. Sysmon WMI events · C7-S5B

```
index="YOUR_INDEX" (EventID=19 OR EventID=20 OR EventID=21)
| table _time host EventID EventNamespace Name Query Type Destination Consumer Filter
| sort 0 _time
```

#### C. Creation attempt at process level · C7-S5C

```
index="YOUR_INDEX" EventID=4688
| search CommandLine="*root\\subscription*" OR CommandLine="*Set-WmiInstance*" OR CommandLine="*__EventFilter*"
| table _time host SubjectUserName NewProcessName CommandLine
| sort 0 _time
```

**Record:**

- Filter `Name` and the WQL `Query`.
- Consumer `Name` and type: `CommandLineEventConsumer` or `ActiveScriptEventConsumer`.
- `CommandLineTemplate` / `ScriptText` when visible in the raw event.
- `CreatorSID`.
- Binding creation time versus your baseline.
- Whether the host has pre-existing legitimate subscriptions.

**Actions:**

1. Read the consumer type. `ActiveScriptEventConsumer` (VBScript/JScript) is rare in enterprise environments.
2. Check the query: `WITHIN 60` timers or `__InstanceCreationEvent` on `Win32_Process` are typical persistence triggers.
3. Compare against a known-good baseline — a subscription named after a Windows component can still be legitimate.
4. Correlate with 4688 for `wmic`, `powershell -enc`, or `Set-WmiInstance`.
5. Look for a child process spawned by `WmiPrvSE.exe` — `cmd.exe`, `powershell.exe`, or `rundll32.exe` under it is the execution signal. Validate the relationship with `ProcessGuid` when Sysmon is available, not by process name alone.

**Investigation Notes:**

- `5861` is a strong signal, but availability depends on the channel being enabled, the OS build, and your collection configuration. It is not guaranteed to capture every subscription detail, and a missing 5861 does not prove the absence of WMI persistence.
- Since `5861` is a text message, field extraction varies. Read the raw event before relying on parsed fields.
- Sysmon 19/20/21 are **independent evidence**, not a convenience substitute: 19 records the filter (query), 20 records the consumer (type and destination), 21 records the binding. Use them alongside 5861 rather than instead of it.
- `5857`–`5860` describe provider activity and client operations; they add context but are not the definition itself.
- A common **legitimate** subscription is `SCM Event Log Filter` with an `NTEventLogEventConsumer` (`select * from MSFT_SCMEventLogEvent`). Do not flag it on name alone.
- The WMI repository persists the objects even when the consumer never fires — the presence of a binding is evidence of intent, not proof of execution.

**بمعنى أبسط:** الأسماء لوحدها مش دليل. لازم تقرأ الـ Query والـ Consumer type. فيه Subscription شرعي على أجهزة كتير اسمه `SCM Event Log Filter` — لو حكمت بالاسم هتطلع False Positive.

**Output:** WMI subscription objects, consumer type, trigger query, and creation evidence.

---

### Step 6 — Establish the Lateral Movement Timeline · C7-S6

Lateral movement commonly generates authentication telemetry, but how much of it you see depends on the logging and collection configuration. Missing logons can mean missing audit policy, missing forwarding, or an existing session that was reused rather than re-authenticated — not necessarily that no movement occurred. Start from the logon, not from the tool.

```
index="YOUR_INDEX" EventID=4624
| search LogonType=3 OR LogonType=10
| table _time host TargetUserName TargetDomainName TargetLogonId LogonType IpAddress WorkstationName AuthenticationPackageName ProcessName
| sort 0 _time
```

#### Resolving the source address to a host · C7-S6A

An IP alone is not an identity. Resolve it before attributing movement:

```
index="YOUR_INDEX" EventID=22
| table _time host Image QueryName QueryResults ProcessGuid
| sort 0 _time
```

DHCP lease data (DHCP server audit log, not an event channel) gives you IP → MAC → hostname for the lease window:

```
index="YOUR_INDEX" source="*DhcpSrvLog*"
| table _time host Message
| sort 0 _time
```

**Record:**

- Source `IpAddress` (treat `WorkstationName` as unreliable).
- `LogonType` — 3 = network, 10 = RDP.
- `TargetLogonId` — the key you will join everything else on.
- `AuthenticationPackageName` — NTLM vs Kerberos.
- Whether 4672 follows the logon (the session is privileged).
- The account and whether it is expected to authenticate to that host.

**Actions:**

1. Build the baseline: which accounts normally log on to which hosts, from which subnets.
2. Flag Type 3 / Type 10 logons from outside the admin subnets.
3. Pivot on `TargetLogonId` to see what happened inside that session (Step 11).
4. Pivot on `IpAddress` to see the same source hitting other hosts.
5. Check for 4625 immediately prior to the 4624 on the same account and source.

**Investigation Notes:**

- `WorkstationName` is frequently blank or wrong. Use `IpAddress`; confirm the client name with 1149/4778/4779 when available.
- RDP normally logs `LogonType=10`, but **Restricted Admin** and **Remote Credential Guard** scenarios can produce `LogonType=3`. Do not filter on type alone.
- A Type 3 logon from a workstation is not automatically lateral movement — file share access, backups, and monitoring all produce it.
- An existing authenticated session may be reused without generating a new 4624. Absence of a logon is not proof that no access occurred.
- Do not treat one source IP appearing on several hosts as proof of movement: NAT, a shared proxy, a jump host, or DHCP reassignment can produce the same pattern.
- Bind an IP to a hostname using the DHCP lease window, not the current lease — the address may have belonged to a different machine during the incident.

**بمعنى أبسط:** الحركة الجانبية بتبدأ بـ Logon. فبدل ما تدور على PsExec أو WinRM من الأول، ابدأ من 4624 وشوف مين دخل على مين، وبعدين اسأل: إيه اللي حصل في الجلسة دي.

**Output:** Authentication baseline and a list of anomalous logons between hosts.

---

### Step 7 — Investigate RDP Activity · C7-S7

RDP leaves evidence on **both** the source and the target.

#### A. Successful RDP logons · C7-S7A

```
index="YOUR_INDEX" EventID=4624 LogonType=10
| table _time host TargetUserName TargetDomainName TargetLogonId IpAddress WorkstationName AuthenticationPackageName LogonProcessName
| sort 0 _time
```

#### B. Failed RDP attempts · C7-S7B

```
index="YOUR_INDEX" EventID=4625 LogonType=10
| stats count earliest(_time) AS first_attempt latest(_time) AS last_attempt values(Status) AS status values(SubStatus) AS substatus by host TargetUserName IpAddress
| sort - count
```

#### C. RDP service layer · C7-S7C

```
index="YOUR_INDEX" (EventID=1149 OR EventID=21 OR EventID=24 OR EventID=25)
| table _time host EventID Message
| sort 0 _time
```

**Record:**

- Source address from 4624, and the same address from 1149/21.
- Whether the logon followed repeated failures.
- Session duration — 4624 time to 4634/4647 time, or 21 to 24/25.
- What ran during the session (4688 children, 4672 privilege assignment).
- The client name from 1149 when the workstation field in 4624 is empty.

**Actions:**

1. Correlate 4624 Type 10 with 1149 on the same source IP and minute.
2. Check for 4625 bursts followed by a success — brute force that worked.
3. Review 4688 activity inside the session window.
4. Check for 5140/5145 activity from the same IP immediately afterwards (data staging).
5. On the source host, check `HKCU\Software\Microsoft\Terminal Server Client\Servers` and recent `Default.rdp`.

**Investigation Notes:**

- 1149 is logged when NLA authentication succeeds, before the interactive session is fully established.
- 21 = session logon succeeded, 24 = disconnected, 25 = reconnection. 39/40 record forced disconnects.
- Logoff events are often missing from collected datasets — do not infer "session never ended".
- Interactive RDP from an external IP, outside business hours, into a server, is worth escalation regardless of success.

**بمعنى أبسط:** 4624 لوحده ممكن يكون misleading. الربط بين 4624 Type 10 و1149 و21 على نفس الـ IP هو اللي يثبت إن ده RDP حقيقي، ويقولك مين العميل.

**Output:** RDP session timeline with source, account, duration, and post-logon activity.

---

### Step 8 — Investigate Administrative Share Access · C7-S8

`ADMIN$`, `C$`, and `IPC$` are the transport used by PsExec, remote copy, and remote service creation.

#### A. Share access · C7-S8A

```
index="YOUR_INDEX" EventID=5140
| table _time host SubjectUserName SubjectLogonId ShareName IpAddress
| sort 0 _time
```

#### B. File-level access check · C7-S8B

```
index="YOUR_INDEX" EventID=5145
| search ShareName="*ADMIN$*" OR ShareName="*C$*" OR ShareName="*IPC$*"
| table _time host SubjectUserName SubjectLogonId ShareName ShareLocalPath RelativeTargetName AccessMask IpAddress
| sort 0 _time
```

#### C. Access granted or denied · C7-S8C

```
index="YOUR_INDEX" EventID=5145
| search RelativeTargetName="*.exe" OR RelativeTargetName="*.dll" OR RelativeTargetName="*.bat" OR RelativeTargetName="*.ps1"
| table _time host SubjectUserName ShareName RelativeTargetName AccessMask AccessCheckResults IpAddress
| sort 0 _time
```

**Record:**

- `ShareName` and `ShareLocalPath`.
- `RelativeTargetName` — translate it to a real path: `ADMIN$` + `Temp\x.exe` = `C:\Windows\Temp\x.exe`.
- `AccessMask` — write access versus read.
- `SubjectLogonId` — join back to 4624.
- `IpAddress` — the source host.
- Whether the file was later executed (4688) or created (Sysmon 11).

**Actions:**

1. Flag `ADMIN$` or `C$` access from non-admin subnets.
2. Flag executable extensions inside `Temp`, `Windows`, `Users\Public`, `ProgramData`.
3. Correlate the same `RelativeTargetName` with 4688 on the target.
4. Count distinct target hosts per source IP within a short window.
5. Check `IPC$` access followed by service creation (Step 9).

**Investigation Notes:**

- **5145 is an access check, not proof of a transfer.** It can be logged when access was denied.
- Proof of a successful file write requires Sysmon 11 (`FileCreate`) or 4663 with a SACL configured.
- `5140` records the share connection; `5145` records the object-level check. They answer different questions.
- Backup software, AV scans, and SCCM generate enormous volumes of 5145 — baseline before alerting.

**بمعنى أبسط:** `5145` معناه "اتفحص هل العميل مسموح له"، مش "الملف اتنقل". عشان تثبت النقل محتاج Sysmon 11 أو 4663، وعشان تثبت التنفيذ محتاج 4688.

**Output:** Share access timeline with translated file paths and execution evidence.

---

### Step 9 — Investigate PsExec-Style Lateral Movement · C7-S9

The chain is consistent regardless of the tool variant:

```
SMB 445 → IPC$ (svcctl) → copy to ADMIN$ → service PSEXESVC (demand) → services.exe → PSEXESVC.exe → payload
```

#### A. Service installation · C7-S9A

```
index="YOUR_INDEX" EventID=7045
| search Message="*PSEXESVC*" OR Message="*paexec*" OR Message="*RemCom*"
| table _time host Message
| sort 0 _time
```

#### B. Staging over SMB · C7-S9B

```
index="YOUR_INDEX" EventID=5145
| search RelativeTargetName="*PSEXESVC*" OR RelativeTargetName="*paexec*"
| table _time host SubjectUserName ShareName RelativeTargetName IpAddress AccessMask
| sort 0 _time
```

#### C. Execution chain · C7-S9C

```
index="YOUR_INDEX" EventID=4688
| search CreatorProcessName="*\\services.exe"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName CommandLine
| sort 0 _time
```

Same chain with Sysmon, using process GUIDs so the relationship survives PID reuse:

```
index="YOUR_INDEX" EventID=1
| search Image="*\\PSEXESVC.exe" OR ParentImage="*\\PSEXESVC.exe" OR ParentImage="*\\services.exe"
| table _time host User ProcessGuid ParentProcessGuid Image ParentImage ProcessId ParentProcessId CommandLine
| sort 0 _time
```

**Record:**

- Service name (`PSEXESVC` or a randomized variant).
- `ServiceFileName` — normally `C:\Windows\PSEXESVC.exe`.
- Start type — demand.
- The child of `services.exe` immediately after the install.
- The payload spawned by that child.
- The source address of the preceding 4624 Type 3.

**Actions:**

1. Confirm the install, then confirm the **execution**. A service record without a child process is a failed attempt or an incomplete log.
2. Correlate the 7045 time with 5145 on `ADMIN$` and 4624 Type 3 seconds earlier.
3. Check whether the tool used explicit credentials (4648).
4. Check whether the payload ran as SYSTEM (`-s`) or as the supplied account.
5. Search for the same service name across the estate — PsExec to one host is rarely a one-off.

**Investigation Notes:**

- **PsExec installed on an admin workstation is not evidence of compromise.** IT teams use it legitimately.
- The discriminator is the **remote service plus the spawned child process**, not the presence of the binary.
- Service name randomization is a weak signal by itself; correlate with timing and path.
- `4657` may capture the service registry key write if a SACL exists; Sysmon 13 is more reliable.

**بمعنى أبسط:** وجود `psexec.exe` على جهاز الأدمن مش اختراق. الاختراق هو: خدمة اتركبت على الجهاز **الهدف**، و`services.exe` شغّل بايلود بعدها. ركّز على الهدف مش على الأداة.

**Output:** Confirmed remote service execution with source host and payload chain.

---

### Step 10 — Investigate WinRM and PowerShell Remoting · C7-S10

WinRM needs no file copy, which makes it the quietest lateral movement path.

#### A. WinRM shell creation · C7-S10A

```
index="YOUR_INDEX" (EventID=91 OR EventID=145 OR EventID=142)
| table _time host EventID Message
| sort 0 _time
```

#### B. Host process and children · C7-S10B

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\wsmprovhost.exe" OR CreatorProcessName="*\\wsmprovhost.exe"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName CommandLine
| sort 0 _time
```

```
index="YOUR_INDEX" EventID=1
| search Image="*\\wsmprovhost.exe" OR ParentImage="*\\wsmprovhost.exe"
| table _time host User ProcessGuid ParentProcessGuid Image ParentImage ProcessId ParentProcessId CommandLine
| sort 0 _time
```

#### C. The actual commands · C7-S10C

```
index="YOUR_INDEX" EventID=4104
| table _time host ScriptBlockId MessageNumber MessageTotal Message
| sort 0 _time
```

**Record:**

- `ResourceUri` and shell creation time from 91.
- The remote source address from the matching 4624 Type 3.
- `wsmprovhost.exe` children — these are the commands that were executed.
- Script block content, especially encoded or download-related commands.
- Whether files were created; if none, record that execution occurred without a payload file on disk (avoid the absolute label "fileless").

**Actions:**

1. Join 4624 Type 3 (source IP) with 91 on the target within seconds.
2. Enumerate children of `wsmprovhost.exe` — that is your real command list.
3. Search 4104 in the same window for `-enc`, `IEX`, `FromBase64String`, `DownloadString`.
4. Check for `Invoke-Command`/`Enter-PSSession` on the source host.
5. Correlate with network telemetry on 5985/5986.

**Investigation Notes:**

- `4104` is the strongest evidence here, but it requires Script Block Logging. Missing 4104 does not mean PowerShell did not run.
- Event IDs `168` and `169` are **not defined on all Windows builds** (verified on a Windows client). Do not build detections on them; use 91, 145, 4624 Type 3, and `wsmprovhost.exe`.
- `wsmprovhost.exe` alone is benign — it starts whenever remoting is used. The children are the finding.
- Event 800 (`Windows PowerShell` channel) adds pipeline detail but requires Module Logging.

**بمعنى أبسط:** في الـ WinRM مفيش ملف بيتنسخ، فمفيش 5145 تشوفه. الدليل بيتحول لـ `wsmprovhost.exe` + العمليات اللي ولّدها + `4104`. لو الـ Script Block Logging مقفول، هتشوف إن فيه ريموتينج حصل بس مش هتعرف الأوامر.

**Output:** WinRM session evidence with executed commands and command origin.

---

### Step 11 — Correlate the Logon Session Across Hosts · C7-S11

This is the step that turns isolated events into an intrusion timeline.

#### A. Session-level correlation on one host · C7-S11A

```
index="YOUR_INDEX" host="HOSTNAME" (EventID=4624 OR EventID=4672 OR EventID=4634 OR EventID=4647 OR EventID=4688)
| eval SessionId=coalesce(TargetLogonId, SubjectLogonId)
| table _time host EventID SessionId TargetUserName SubjectUserName LogonType NewProcessName CommandLine
| sort 0 _time
```

#### B. Cross-host correlation by source address · C7-S11B

```
index="YOUR_INDEX" (EventID=4624 OR EventID=5140 OR EventID=5145 OR EventID=4625)
| eval Account=coalesce(TargetUserName, SubjectUserName)
| eval SrcIp=coalesce(IpAddress, SourceAddress)
| stats count values(EventID) AS events dc(host) AS hosts by SrcIp Account
| where hosts > 1
| sort - hosts
```

The `coalesce` matters: 4624 and 4625 populate `TargetUserName`, while 5140/5145 populate `SubjectUserName`. Joining on a single account field silently drops half the chain.

#### C. Full movement chain · C7-S11C

```
index="YOUR_INDEX" (EventID=4624 OR EventID=4672 OR EventID=5140 OR EventID=5145 OR EventID=7045 OR EventID=4688)
| eval Account=coalesce(TargetUserName, SubjectUserName)
| eval SrcIp=coalesce(IpAddress, SourceAddress)
| table _time host EventID SrcIp Account SubjectLogonId TargetLogonId LogonType NewProcessName CommandLine
| sort 0 _time
```

#### D. Process-level correlation with Sysmon · C7-S11D

PID alone is unreliable: Windows reuses PIDs, and hexadecimal formatting differs between channels. `ProcessGuid` is unique per process instance and survives reuse.

```
index="YOUR_INDEX" EventID=1
| table _time host User ProcessGuid ParentProcessGuid Image ParentImage ProcessId ParentProcessId CommandLine
| sort 0 _time
```

```
index="YOUR_INDEX" (EventID=1 OR EventID=3 OR EventID=11)
| table _time host EventID ProcessGuid ParentProcessGuid Image TargetFilename DestinationIp DestinationPort CommandLine
| sort 0 _time
```

Use `ParentProcessGuid` to walk upward and `ProcessGuid` to walk downward. Fall back to PID + timestamp + host only when Sysmon is absent, and mark the link as lower confidence.

#### E. Resolving identities before attributing movement · C7-S11E

Before naming a host as the source, resolve the address:

- DHCP lease window → IP-to-host binding valid at the incident time.
- DNS/proxy logs → whether the connection was proxied or NATed.
- Jump hosts → whether the "source" is really an intermediary.
- The same IP on multiple hosts is a **lead**, not a conclusion.

#### F. Evidence confidence · C7-S11F

| Level | Requirement |
|---|---|
| **High** | Two or more independent sources agree (e.g. 4624 + 5145 + 4688 on the same host and window) |
| **Medium** | One strong event plus consistent context (e.g. 7045 with a suspicious path, no execution proof) |
| **Low** | Single event, or a correlation built on timestamp alone |
| **Gap** | No telemetry available — explicitly not "no activity" |

**Record:**

- The logon ID for every event in the chain.
- Which account moved, and whether it was privileged at the time (4672).
- The order: authentication → share access → service install → execution → credential use.
- Whether the destination host later became a source for another host.
- The confidence level for each hop (High / Medium / Low / Gap).

**Actions:**

1. Build the chain forward: A → B → C, matching `IpAddress` to `SourceAddress`.
2. At each hop, confirm execution (4688) rather than just access.
3. Flag any hop where a new account appears (credential reuse or theft).
4. Map the timeline against business hours and change windows.
5. Do not merge hosts that share only a timestamp — require a shared key.
6. Downgrade any hop that depends on a single event or on an unverified IP-to-host mapping.

**Investigation Notes:**

- Logon IDs are unique **per host, per boot**. Never join on Logon ID across hosts.
- 4624 uses `TargetLogonId`; 4672/4647/4688/5140/5145 use `SubjectLogonId`. Confirm the mapping in your data before joining.
- 4624/4625 and 5140/5145 also differ in account field name (`TargetUserName` vs `SubjectUserName`) — normalize before grouping.
- A PID match without host and time match is not a relationship; prefer `ProcessGuid`.
- A shared source IP can indicate NAT, a proxy, or a jump host rather than a direct hop. Verify identity before drawing an edge.
- Missing links are usually telemetry gaps, not missing activity.

**بمعنى أبسط:** الـ Logon ID بيربط الأحداث على **نفس الجهاز**. الـ IP بيربط **الأجهزة** ببعض. الاتنين مع بعض هما اللي يعملوا سلسلة الحركة. ومتنساش: الـ Logon ID بيتكرر على أجهزة تانية، فمينفعش تستخدمه للربط بين جهازين.

**Output:** Correlated intrusion chain with per-hop evidence and identified gaps.

---

### Step 12 — Investigate Anti-Forensics and Evidence Gaps · C7-S12

Before concluding "no activity", check whether the evidence was removed.

```
index="YOUR_INDEX" (EventID=1102 OR EventID=104 OR EventID=4719 OR EventID=4907)
| table _time host EventID SubjectUserName Message
| sort 0 _time
```

**Record:**

- Log clearing events (1102 Security, 104 System).
- Audit policy changes (4719) — was auditing disabled before the activity?
- SACL changes (4907) — was object auditing removed from a persistence key?
- Service state changes to security tooling (Sysmon 4).
- Sysmon configuration changes (Sysmon 16).
- File creation time changes (Sysmon 2).
- Task deletion (4699 / TaskScheduler 141).
- Gaps in `RecordId` sequence per log.

**Actions:**

1. Compare each log's `min(_time)` / `max(_time)` coverage with what the retention policy should provide.
2. Check for a jump in RecordId — treat a gap as a lead, then explain it (clearing, rollover, filtering, forwarding loss, or a collection gap).
3. Look for 4688 evidence of `wevtutil cl`, `Clear-EventLog`, or `Remove-EventLog`.
4. Verify audit policy at the time of the incident, not just now.
5. Request forwarded copies from the SIEM if local logs were cleared.

**Investigation Notes:**

- 1102 is generated after the log is cleared — it may be the only remaining record, or it may be cleared too.
- Clearing the Security log requires admin rights. Pair it with 4672/4624 for the actor.
- If telemetry was absent rather than deleted, say so explicitly. "No evidence" and "no telemetry" are different findings.
- A RecordId gap is **not** reliable evidence of tampering on its own. Event filtering, forwarding or collection loss, rollover, and retention behaviour all produce gaps. Correlate it with 1102/104, a change in audit policy (4719), a SACL change (4907), or a known collection outage before calling it tampering.
- The strongest tampering evidence is a **combination**: clearing event plus a coverage discontinuity plus a change in logging configuration.

**بمعنى أبسط:** "مفيش أحداث" ليها تفسيرين: مفيش نشاط، أو النشاط حصل والأثر اتمسح. 1102/104/4719 أدلة مباشرة على المسح، لكن فجوة الـ RecordId لوحدها مش دليل — ممكن تكون filtering أو forwarding loss أو rollover. اعتبرها Lead واربطها بمؤشر تاني.

**Output:** Evidence-integrity assessment with confirmed tampering or documented telemetry gaps.

---

### Step 13 — Build the Final Investigation Timeline · C7-S13

| Timestamp | Host | Evidence Source | Event ID | Account | Activity | Confidence | Finding |
|---|---|---|---|---|---|---|---|
| Observed time | Observed host | Security / System / Sysmon | Event ID | Account | Observed activity | High / Medium / Low / Gap | Confirmed / Suspected |

**Actions:**

1. Arrange all events chronologically in UTC.
2. Start from the earliest confirmed anomaly, not from the alert.
3. Include the authentication, persistence, and execution events at each hop.
4. Mark every entry as **Confirmed**, **Suspected**, or **Gap**.
5. Assign a confidence level per entry using the rubric in Step 11-F.
6. Keep the interpretation in its own column — the timeline should contain observations.
7. End with the last confirmed malicious activity and the containment time.

**بمعنى أبسط:** الـ Timeline مش سرد. كل سطر لازم يكون **حدث مسجل موجود في اللوج**، والاستنتاج يبقى في عمود لوحده. لو السطر مش مبني على دليل، مكانه مش هنا.

**Output:** A single chronological timeline covering initial access, persistence, lateral movement, and containment.

---

### Final Checklist · C7-CHECK

- [ ] Dataset and field names validated per host and per channel.
- [ ] Telemetry prerequisites checked (audit policy, Sysmon, command-line auditing, Script Block Logging).
- [ ] Telemetry gaps documented as gaps, not as absence of activity.
- [ ] Registry Run key modifications reviewed with actor and path.
- [ ] Scheduled task creation reviewed including the task XML content.
- [ ] Task execution confirmed by process telemetry, not by 4624 Type 4/5 alone.
- [ ] Service installations **and** service configuration changes reviewed.
- [ ] Parent-child relationships validated (PID + host + time, or `ProcessGuid`).
- [ ] WMI subscriptions reviewed by consumer type and query, not by name.
- [ ] Authentication baseline established for the affected hosts.
- [ ] Source addresses resolved to hosts (DHCP lease window / DNS / proxy / NAT).
- [ ] RDP activity correlated across 4624, 1149, and session events.
- [ ] Administrative share access reviewed with translated file paths.
- [ ] PsExec-style activity confirmed at the execution stage, not just installation.
- [ ] WinRM activity correlated with `wsmprovhost.exe` children and 4104.
- [ ] Logon sessions correlated on each host using Logon ID.
- [ ] Movement between hosts correlated using source addresses and accounts, not IP alone.
- [ ] Anti-forensics indicators reviewed (1102, 104, 4719, 4907).
- [ ] RecordId gaps treated as leads and explained, not as proof of tampering.
- [ ] Evidence confidence assigned per hop.
- [ ] Timeline assembled with confirmed findings separated from assumptions.
- [ ] MITRE ATT&CK techniques mapped only where the evidence supports the technique.
- [ ] Correlation performed with the preceding chapters (email, authentication, process, PowerShell).

### Final Assessment · C7-ASSESS

Summarize what the collected evidence establishes, the evidence supporting each conclusion, and what remains unconfirmed.

The final assessment should answer:

- Which persistence mechanism was used, on which host, and at what time?
- Which account created or modified it, and was that account privileged?
- Was the persisted artifact executed, or only created?
- Did the activity spread to other hosts, and through which protocol?
- Was the movement authenticated with NTLM or Kerberos, and from which source address?
- Were files staged over administrative shares, and were they executed?
- Was execution observed without a payload file on disk (WMI subscription, WinRM, encoded PowerShell)?
- Were any log-clearing or audit-tampering events present?
- Which techniques are confirmed by at least two independent artifacts?
- Which findings depend on a single event and still require verification?
- Which telemetry sources were missing, and how does that limit the conclusion?

**Final Principle:** Persistence and lateral movement are not established by a single Event ID. Establish them by correlating creation, execution, and authentication evidence across hosts — and state clearly which parts of the chain are confirmed and which are limited by telemetry gaps.

---

### Artifacts · C7-ART

**Persistence**
- Registry key path + value name + value data (`Run`, `RunOnce`, `Winlogon`, `AppInfo`)
- `NTUSER.DAT` for per-user hive persistence
- Scheduled task XML (`TaskContent`) and the task file under `System32\Tasks`
- Service name, `ImagePath`, `ServiceDll`, `Start` type
- WMI `__EventFilter` query, consumer type, `CommandLineTemplate` / `ScriptText`, `CreatorSID`
- File hash and signature of the persisted binary

**Lateral Movement**
- Source and destination host, source IP, destination IP
- `TargetLogonId` / `SubjectLogonId` per hop
- Logon type and authentication package
- Share name and `RelativeTargetName` (translated to a real path)
- Service name used for remote execution
- `wsmprovhost.exe` child process list
- Command lines and decoded script blocks

**Evidence Integrity**
- Per-log coverage window (`min`/`max` timestamp)
- RecordId range and gaps
- Presence of 1102 / 104 / 4719 / 4907
- Audit policy state at incident time (not just at collection time)

---

### MITRE ATT&CK · C7-MITRE

| Technique | ID | Notes |
|---|---|---|
| Registry Run Keys / Startup Folder | T1547.001 | `Run`, `RunOnce`, `Winlogon` |
| Scheduled Task / Job | T1053.005 | Task XML plus execution proof (4688 / Sysmon 1 / TaskScheduler 200) |
| Windows Service | T1543.003 | 7045 for creation, 7040/registry for modification, 4688 from `services.exe` for execution |
| WMI Event Subscription | T1546.003 | 5861 **and** Sysmon 19/20/21 as independent evidence |
| Remote Services: RDP | T1021.001 | 4624 T10 + 1149 |
| Remote Services: SMB / Admin Shares | T1021.002 | 5140 / 5145 |
| System Services: Service Execution | T1569.002 | PsExec-style remote service |
| Remote Services: WinRM | T1021.006 | 91 + `wsmprovhost.exe` + 4104 |
| Indicator Removal: Clear Windows Event Logs | T1070.001 | 1102 / 104, corroborated by a coverage discontinuity — not a RecordId gap alone |
| Impair Defenses: Disable or Modify Tools | T1562.001 | Only when the change demonstrably disabled or weakened a control (Sysmon 4/16, 4719 with a subsequent detection gap) |
| OS Credential Dumping | T1003 | **Only** with direct evidence (e.g. `comsvcs.dll MiniDump`, `procdump`, LSASS handle access, Sysmon 10). Session activity alone does not justify this ID |

**Mapping discipline:** map a technique only to what the evidence demonstrates. A logon session, an `ADMIN$` connection, or an audit-policy change is not, by itself, credential dumping or defense impairment. When the evidence supports intent but not the technique, record the behaviour and leave the ATT&CK ID unassigned.

---

### Mitigation · C7-MITIG

- Enable the audit subcategories this chapter depends on: Registry, Process Creation (with command line), Security System Extension, Other Object Access Events, File Share, Detailed File Share, Logon (success **and** failure), Special Logon.
- Deploy Sysmon with WMI, registry, and process events; treat it as a prerequisite for reliable persistence detection, not an optional extra.
- Enable PowerShell Script Block Logging and Module Logging.
- Increase Security log size and forward all relevant channels to the SIEM — local logs roll over in days on busy hosts.
- Alert on `7045` with a binary path outside `Program Files` / `System32`, and on service installs followed by a child of `services.exe`.
- Alert on `ADMIN$` / `C$` access from non-admin subnets, especially with executable `RelativeTargetName`.
- Restrict RDP and WinRM to jump hosts; alert on Type 10 logons from external or unexpected addresses.
- Baseline legitimate WMI subscriptions, scheduled tasks, and administrative tooling before tuning detections.
- Monitor for 1102/104/4719 and for RecordId gaps — treat them as incident indicators, not as housekeeping.

---

### References · C7-REF

- **Windows Security Auditing:** Advanced audit policy subcategories and the events they generate.
- **Microsoft Event Documentation:** 4624, 4625, 4634, 4647, 4648, 4656, 4657, 4663, 4672, 4688, 4697, 4698–4702, 5140, 5145, 7045.
- **Microsoft WMI Activity:** Events 5857–5861 in `Microsoft-Windows-WMI-Activity/Operational`.
- **Sysmon:** Events 1, 3, 11, 12, 13, 19, 20, 21 for persistence and movement visibility.
- **MITRE ATT&CK:** T1547.001, T1053.005, T1543.003, T1546.003, T1021.001, T1021.002, T1569.002, T1021.006, T1070.001.
- **Effective Threat Investigation for SOC Analyst:** Windows persistence and lateral movement investigation examples.
- **Atomic Red Team:** Technique tests used to validate that each step produces the expected telemetry (lab only).

---

#### Appendix A — PowerShell / Get-WinEvent equivalents · C7-APPA

For host-level collection without a SIEM, the same steps map to native commands. See `ch07-persistence-lateral-movement-methodology.md` (Section 3) for the full collector and `collect-ch07-evidence.ps1` for the read-only export script.

```powershell
# Services
Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045} |
  ForEach-Object { $x=[xml]$_.ToXml(); [pscustomobject]@{
    Time=$_.TimeCreated
    Service=$x.Event.EventData.Data[0].'#text'
    Path=$x.Event.EventData.Data[1].'#text' } }

# WMI subscriptions
Get-CimInstance -Namespace root/subscription -ClassName __EventFilter |
  Select-Object Name, Query, CreatorSID
```

**Note:** Security log access, `auditpol`, and most of these exports require an elevated session or an offline copy of the `.evtx`.

---

## Artifact & Query Index

One page, alphabetical by artifact — not by chapter. **Reading an ID:** `C7-S4A` = Chapter 7, Step 4, subsection A.

| Artifact / Event | ID | What it answers |
|---|---|---|
| Email — headers, SPF/DKIM/DMARC | `C1-S2A` | Was the visible sender domain actually authorised? |
| Email — URLs | `C1-S3A` | Every hop, and the real landing host |
| Email — attachment | `C1-S4A` | Did it execute on the endpoint, under which account? |
| Email — BEC scenarios | `C1-S6` | Spoofed sender vs. compromised mailbox |
| Inbox rule / forwarding | `C1-S7` | Hidden replies, exfiltration address, persistence in the mailbox |
| 4624 / 4625 | `C3-S2` | Logon timeline, type, outcome |
| 4672 | `C3-S3` | Privileges granted inside a session |
| **4648** | `C3-S3A` | Explicit credentials — account, process, destination |
| 4740 | `C3-S4` | Lockout and its source |
| 4776 | `C3-S5` | NTLM credential validation |
| 4768 / 4769 / 4771 | `C3-S5` | Kerberos TGT, service ticket, pre-auth failure |
| 4720–4738 | `C3-S6` | Account created, enabled, reset, changed |
| 4728 / 4732 / 4756 | `C3-S6` | Group membership changes |
| 4688 | `C5-S2` | Process creation, parent, command line |
| 4689 | `C5-S7` | Termination and execution duration |
| 4104 | `C6-S3A` | Script block content — the decoded truth |
| 4103 | `C6-S5A` | Cmdlet names and parameters |
| 400 / 403 / 800 | `C6-S6A` | PowerShell engine lifecycle and pipelines |
| 4656 / 4657 | `C7-S2A` | Registry key access and value writes |
| Sysmon 12 / 13 | `C7-S2B` | Registry writes without SACLs |
| 4698–4702 | `C7-S3A` | Scheduled task create, change, delete |
| 106 / 140 / 141 / 200 / 201 | `C7-S3B` | Task Scheduler operational detail |
| 7045 / 7040 / 7036 | `C7-S4A` | Service installed, start type changed, state changed |
| 4697 | `C7-S4B` | Which account created the service |
| 5861 | `C7-S5A` | WMI filter + consumer binding |
| Sysmon 19 / 20 / 21 | `C7-S5B` | WMI filter, consumer, and binding events |
| 4624 Type 10 | `C7-S7A` | Successful RDP logon |
| 4625 Type 10 | `C7-S7B` | Failed RDP attempts |
| 1149 *(where present)* | `C7-S7C` | RDP authentication and source |
| 5140 | `C7-S8A` | Share access |
| 5145 | `C7-S8B` | File-level access inside the share |
| 7045 + 5145 + 4688 | `C7-S9` | The PsExec pattern, end to end |
| 142 / 145 *(168/169 where present)* | `C7-S10A` | WinRM / PowerShell Remoting |
| 4624 + 4688 across hosts | `C7-S11` | The full movement chain |
| 1102 / 104 / collection gaps | `C7-S12` | What was destroyed and what survives |

> **`(where present)`** means the event depends on audit policy, Windows build, or role — verify in `C7-S1` before concluding it is absent.


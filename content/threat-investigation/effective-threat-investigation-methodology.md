---
title: "Effective Threat Investigation — Investigation Methodology"
date: "2026-12-01"
tags:
  - "Threat Investigation"
  - "Methodology"
  - "Windows"
  - "Email Analysis"
  - "PowerShell"
note: "A repeatable methodology for email, Windows authentication, process, PowerShell, persistence, and lateral-movement investigations."
dir: auto
---

# Chapter 1&2 Methodology (Email analysis)

### 1. Initial Triage

- Check sender, recipient, subject, timestamp, and attachments.
- Identify suspicious requests, urgency, and sender impersonation.
- Review the email gateway verdict and delivery status.

### 2. Header & Spoofing Analysis

- Inspect `From`, `Reply-To`, `Return-Path`, and `Received`.
- Identify the connecting SMTP IP from trusted `Received` headers.
- Check SPF, DKIM, and DMARC results.
- Compare sender domains and investigate suspicious IPs/domains.

### 3. URL Analysis

- Extract URLs and inspect domains, reputation, and redirects.
- Identify phishing pages, credential harvesting, and malicious downloads.
- Use an isolated analysis environment or approved URL sandbox.

### 4. Attachment Analysis

- Identify file type and calculate its SHA-256 hash.
- Check file reputation and inspect suspicious content.
- Use a sandbox to analyze process trees, DNS requests, HTTP traffic, and dropped files.
- Investigate suspicious chains such as `EXCEL.EXE → CMD.EXE → PowerShell`.

### 5. Impact Assessment

- Check whether the email reached recipients and whether anyone clicked or opened it.
- Correlate email gateway, endpoint, network, and authentication logs.
- Investigate credential theft, malware execution, and account compromise.

### 6. Verdict & Response

- Classify the email: Benign, Spam, Phishing, Spoofing, BEC, or Inconclusive.
- Quarantine malicious emails and search for related messages.
- Block confirmed malicious indicators and contain compromised accounts or endpoints.
- Document evidence, findings, and actions taken.

---

# Chapter 1&2 References (Email analysis)

For full analysis and playbook read this Phishing Investigation - Wallet Verification Scam full analysis

and for attack campaign read this Full mails mapping & Analysis

---

## Mitigation

- Enforce SPF + DKIM + DMARC (start `p=none` → `quarantine` → `reject`)
- Block high-risk attachments at gateway (`.exe`, `.js`, `.vbs`, `.iso`, `.img`, double extensions)
- Quarantine or strip macros from Office documents
- Enable link rewriting / time-of-click protection
- Alert on first-time external senders + look-alike domains matching internal brands
- Monitor BEC patterns (CEO/CFO language + bank detail / payment changes)
- User awareness focused on urgency + brand impersonation

---

# Chapter 3 & 4 — Windows Authentication Investigation Methodology

**Goal:** Investigate Windows authentication activity, correlate logon sessions, identify authentication failures, and trace account and group changes using the available Windows Security logs.

## Step 1 — Validate the Dataset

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

## Step 2 — Establish the Authentication Timeline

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

## Step 3 — Correlate the Logon Session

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

**Output:** A session timeline supported by correlated events.

## Step 4 — Investigate Failed Authentication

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

**Output:** A summary of failed authentication activity and any patterns requiring further investigation.

## Step 5 — Correlate Authentication Validation Events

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

**Output:** Correlated authentication evidence where the available fields support the relationship.

## Step 6 — Investigate Account and Group Changes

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

**Output:** An account and group change timeline, including the initiating identity and affected account or group where available.

## Step 7 — Build the Final Timeline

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

### Final Checklist

- [ ] Dataset and field names validated.
- [ ] Authentication events identified.
- [ ] Relevant Logon IDs correlated.
- [ ] Session events reviewed where available.
- [ ] Failed authentication patterns investigated.
- [ ] Authentication validation events correlated where possible.
- [ ] NTLM and Kerberos activity reviewed where relevant.
- [ ] Account and group changes reviewed.
- [ ] Initiating and affected accounts identified where available.
- [ ] Timeline assembled from observed evidence.
- [ ] Findings and unconfirmed assumptions clearly separated.

### Final Assessment

Summarize what the collected logs establish, the evidence supporting each conclusion, and what remains unconfirmed.

The final assessment should answer:

- Which account was involved?
- Which host recorded the authentication activity?
- Was the logon successful or unsuccessful?
- What was the Logon Type?
- Was the Logon ID correlated with other session events?
- Were there repeated authentication failures?
- Was NTLM or Kerberos involved?
- Were any accounts created, modified, disabled, or unlocked?
- Were any group memberships changed?
- Was there evidence of unexpected privilege assignment?
- What is confirmed, and what still requires further investigation?

**Final Principle:** Authentication events should not be investigated in isolation. Correlate logon activity, session information, authentication validation, and account changes to reconstruct the sequence of events and establish what actually happened.

---

### Chapter 3 & 4 — References

- **Windows Security Auditing:** Authentication, logon, account management, and group membership events.
- **Microsoft Event Documentation:** Event IDs 4624, 4625, 4672, 4634, 4647, 4776, 4768, 4769, 4771, and account management events.
- **Effective Threat Investigation for SOC Analyst:** Windows authentication investigation and event correlation examples.

---

# Chapter 5 — Suspicious Process Execution Investigation Methodology

**Goal:** Investigate suspicious Windows process execution, identify abnormal process behavior, reconstruct parent-child relationships, detect Living Off The Land (LOTL) activity, and correlate process creation and termination events to understand the full execution chain.

## Step 1 — Validate the Dataset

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
- Always inspect the actual events before using the queries.

**بمعنى أبسط:** قبل ما تبدأ تربط العمليات ببعض، لازم تعرف الـSplunk عندك بيعرض البيانات إزاي. متفترضش إن كل الحقول اللي موجودة في Query جاهزة عندك بنفس الاسم.

**Output:** Validated dataset and available process investigation fields.

## Step 2 — Establish the Process Execution Timeline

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

**Output:** A chronological process execution timeline.

## Step 3 — Identify Suspicious Process Execution

Investigate processes that deviate from expected Windows behavior.

### A. Process Name and Path Analysis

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

### B. Standard Process Baseline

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

## Step 4 — Investigate Suspicious Parent-Child Relationships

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

**Output:** Identified suspicious parent-child relationships and supporting evidence.

## Step 5 — Investigate Living Off The Land (LOTL)

Identify legitimate Windows utilities potentially abused by attackers.

**Common binaries:**

`powershell.exe`, `cmd.exe`, `rundll32.exe`, `net.exe`, `net1.exe`, `wmic.exe`, `reg.exe`, `schtasks.exe`, `ipconfig.exe`, `mshta.exe`, `certutil.exe`

### A. Identify Relevant Executables

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\powershell.exe" OR NewProcessName="*\\cmd.exe" OR NewProcessName="*\\rundll32.exe" OR NewProcessName="*\\net.exe" OR NewProcessName="*\\net1.exe" OR NewProcessName="*\\wmic.exe" OR NewProcessName="*\\schtasks.exe" OR NewProcessName="*\\mshta.exe" OR NewProcessName="*\\certutil.exe"
| table _time host SubjectUserName NewProcessName ProcessId CreatorProcessName ProcessCommandLine
| sort 0 _time
```

### B. Investigate Command-Line Arguments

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

## Step 6 — Reconstruct the Process Tree

Reconstruct the execution chain from the initial suspicious process to its subsequent child processes.

### A. Identify the Suspicious Process

```
index="YOUR_INDEX" EventID=4688
| search NewProcessName="*\\powershell.exe"
| table _time host NewProcessId NewProcessName ProcessId CreatorProcessName ProcessCommandLine
| sort 0 _time
```

### B. Search Backward for the Parent

Use the creator process ID of the suspicious child to locate the corresponding parent creation event.

```
index="YOUR_INDEX" EventID=4688
| search NewProcessId="PARENT_PID"
| table _time host NewProcessId NewProcessName ProcessId ProcessCommandLine
| sort 0 _time
```

### C. Search Forward for Child Processes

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
- PID values can be reused after a process terminates; always correlate timestamps and host information.
- Parent events may be missing from the collected dataset.
- A PID match alone is insufficient to establish a relationship if the timestamps and host do not match.

**بمعنى عملي:** لو PowerShell اتنفذ بواسطة `cmd.exe`، هتستخدم Creator PID الموجود في Event 4688 الخاص بـPowerShell علشان ترجع لحدث إنشاء `cmd.exe`. وبعدها تستخدم PID بتاع `cmd.exe` علشان تعرف مين شغّله. كده بتتحرك للخلف والأمام لحد ما تعيد بناء الـExecution Chain.

**Output:** A reconstructed process tree showing the initial launcher, intermediate processes, and final execution.

## Step 7 — Correlate Process Creation and Termination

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

## Step 8 — Correlate with PowerShell Logs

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

**Output:** PowerShell execution evidence and associated script behavior where logging is available.

## Step 9 — Build the Final Investigation Timeline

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

**Final Checklist**

- [ ] Dataset and fields validated
- [ ] Process creation events identified
- [ ] Process names and paths reviewed
- [ ] Suspicious process behavior investigated
- [ ] Parent-child relationships reviewed
- [ ] LOTL activity investigated
- [ ] Process tree reconstructed
- [ ] Process termination correlated where available
- [ ] PowerShell logs investigated where relevant
- [ ] Timeline assembled
- [ ] Confirmed findings separated from assumptions

### Final Assessment

Summarize the initial execution, suspicious process relationships, observed commands, execution chain, and any evidence of malicious activity.

Clearly state:

- What process initiated the activity?
- Which account was associated with the execution?
- What was the parent-child execution chain?
- Which command-line arguments were observed?
- Was PowerShell or another scripting engine involved?
- Was there evidence of suspicious downloads or follow-up execution?
- Were process termination events available?
- Which findings are confirmed, and which remain unverified?

**Final Principle:** A process name, command-line argument, or unusual parent-child relationship is an indicator that requires investigation. Build the conclusion from multiple correlated artifacts rather than relying on a single event.

---

### Chapter 5 — References

- **APT29 Investigation (book example):** Reconstructing the execution chain from `cod.3aka3.scr` → `cmd.exe` → `powershell.exe`.
- **EchoTrail:** Process execution baselines, expected paths, and parent-process relationships.
- **LOLBAS Project:** Reference for legitimate Windows binaries abused by attackers.

---

# Chapter 6 — PowerShell Investigation Methodology

**Goal:** Investigate suspicious PowerShell activity, analyze PowerShell event logs, reconstruct script execution, identify obfuscated commands and download cradles, and correlate PowerShell activity with process execution and other forensic artifacts.

## Step 1 — Validate the PowerShell Dataset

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

## Step 2 — Identify Suspicious PowerShell Execution

ابدأ بتحديد عمليات PowerShell التي تم إنشاؤها على الجهاز المصاب.

### A. Search PowerShell Process Creation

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

### B. Investigate Suspicious Parent Processes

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

## Step 3 — Investigate Event ID 4104 (Script Block Logging)

دي أهم خطوة في تحليل PowerShell.

Event ID 4104 records script block content processed by the PowerShell engine when Script Block Logging is enabled.

الـEvent ممكن يكشف الكود الذي تم تمريره إلى PowerShell حتى لو كان الـCommand Line الأصلي في Event 4688 مشفرًا باستخدام Base64.

### A. Search Event ID 4104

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

### B. Identify Suspicious Script Content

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

## Step 4 — Reconstruct Segmented Script Blocks

لو الـScript كبير، ممكن PowerShell يقسمه على أكثر من Event 4104.

### A. Identify Script Block Fragments

```
index="YOUR_INDEX" EventCode=4104
| search ScriptBlockId="YOUR_SCRIPTBLOCK_ID"
| table _time host ScriptBlockId MessageNumber MessageTotal Message
| sort 0 MessageNumber
```

### B. Reconstruct the Script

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

## Step 5 — Investigate Event ID 4103 (Module Logging)

استخدم Event 4103 للحصول على تفاصيل إضافية عن تنفيذ الـCmdlets والـParameters.

### A. Search Event ID 4103

```
index="YOUR_INDEX" EventCode=4103
| table _time host EventCode ContextInfo Payload
| sort 0 _time
```

أسماء الحقول هنا ممكن تختلف حسب الـTA والـExtraction Configuration، فافحص الـRaw Events لو `ContextInfo` أو `Payload` مش ظاهرين.

### B. Investigate Cmdlet Execution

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

## Step 6 — Investigate Event ID 800 and PowerShell Engine Activity

Event ID 800 belongs to the legacy Windows PowerShell logging mechanism and provides pipeline execution information.

استخدمه كـAdditional Evidence، وليس كبديل عن 4103 أو 4104.

### A. Search Event ID 800

```
index="YOUR_INDEX" EventCode=800
| table _time host EventCode Message
| sort 0 _time
```

### B. Correlate Engine Events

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

## Step 7 — Analyze Suspicious PowerShell Command-Line Arguments

ارجع إلى Event 4688 وافحص الـCommand Line بالتفصيل.

### A. Dangerous Switches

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

### B. Investigate Encoded PowerShell Commands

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

### C. Understand Execution Policy

**Important: Execution Policy is NOT a Security Boundary.**

Execution Policy is designed to reduce accidental execution of scripts. It is not a security sandbox or a mechanism that prevents a determined attacker from executing commands.

وجود `-ep bypass` يستحق التحقيق، لكنه لا يثبت وحده إن فيه Malicious Execution. [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies/?utm_source=chatgpt.com)

**Output:** Analyzed PowerShell command-line arguments and decoded commands where available.

---

## Step 8 — Investigate Fileless Execution and Download Cradles

Attackers may use PowerShell to retrieve remote content and execute it directly in memory.

### A. Identify Download Cradle Patterns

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

### B. Investigate the Execution Chain

**Actions:**

1. Identify the download method.
2. Extract the remote URL or destination when available.
3. Identify whether the content was downloaded to disk or processed in memory.
4. Identify the execution mechanism.
5. Search for child processes created by PowerShell.
6. Correlate the activity with network logs.
7. Investigate files created during or after execution.
8. Identify possible C2 communication.

### C. Correlate Network Activity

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

**Output:** Identified download behavior, execution mechanism, and related network or file artifacts.

---

## Step 9 — Investigate Supplementary PowerShell Artifacts

PowerShell event logs are not the only source of evidence.

### A. PSReadLine Command History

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

### B. PowerShell Transcription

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

It may also contain sensitive information, so handle collected transcripts securely. [Microsoft Learn](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_powershell_config?view=powershell-7.5&utm_source=chatgpt.com)

**Output:** Additional PowerShell activity reconstructed from local forensic artifacts.

---

## Step 10 — Investigate PowerShell Logging Evasion

Attackers may attempt to reduce PowerShell visibility or remove forensic evidence.

### A. PowerShell Version Downgrade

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

### B. AMSI Evasion

AMSI allows supported applications, including modern Windows PowerShell, to submit content for antimalware inspection.

Investigate evidence of:

- Suspicious memory modification.
- Unexpected .NET Reflection usage.
- Attempts to interfere with security components.
- Suspicious script blocks associated with AMSI-related behavior.

**Important:**

AMSI and Script Block Logging are separate security mechanisms. The absence of 4104 events does not establish that AMSI was bypassed, and the absence of an AMSI detection does not establish that the script was benign.

### C. PowerShell Log Clearing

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

**Output:** Identified attempts to evade PowerShell monitoring or remove forensic evidence.

---

# Step 11 — Correlate PowerShell Activity with Process Execution

دي أهم نقطة ربط بين Chapter 5 وChapter 6.

ابدأ من Event 4688، وبعدها اربط النتائج مع PowerShell logs.

### A. Initial Process Creation

```
index="YOUR_INDEX" EventCode=4688
| search NewProcessName="*\\powershell.exe"
| table _time host SubjectUserName NewProcessId ProcessId ParentProcessName CommandLine
| sort 0 _time
```

### B. Find Related Script Blocks

```
index="YOUR_INDEX" EventCode=4104
| table _time host ScriptBlockId Path Message
| sort 0 _time
```

### C. Correlation Actions

1. Identify the PowerShell process creation timestamp.
2. Record the host, user, and PID.
3. Search 4104 events around the execution time.
4. Review ScriptBlock content.
5. Identify related 4103 events.
6. Check Event 800 where available.
7. Correlate engine events.
8. Review network and file artifacts.
9. Reconstruct the complete execution sequence.

**Important:**

مش كل PowerShell Event هتلاقي فيه نفس الـPID fields المستخرجة.

لذلك:

- استخدم Host.
- استخدم Timestamp.
- استخدم User.
- استخدم Process ID عندما يكون متاحًا في الـEvent System Data.
- استخدم ScriptBlockId للربط بين أجزاء الـScript نفسه.

لا تربط Event 4104 بعملية 4688 باستخدام Timestamp وحده لو فيه عمليات PowerShell متعددة على نفس الجهاز.

**Output:** Correlated PowerShell execution chain supported by Windows process and PowerShell telemetry.

---

# Step 12 — Build the Final Investigation Timeline

اجمع كل الأدلة في Timeline واحدة.

|Timestamp|Host|Evidence Source|Activity|Finding|
|---|---|---|---|---|
|Observed time|Host|4688|PowerShell launched|Initial execution|
|Observed time|Host|4104|Script block recorded|Script content identified|
|Observed time|Host|4103|Cmdlet invocation|Command parameters identified|
|Observed time|Host|Network logs|Outbound connection|Possible download/C2|
|Observed time|Host|Sysmon|File or process creation|Payload activity|
|Observed time|Host|4689|PowerShell exited|Process termination|

## Final Checklist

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
- [ ] Final timeline assembled.
- [ ] Confirmed findings separated from assumptions.

## Final Assessment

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

Clearly state what the collected evidence confirms and what remains unverified.

---
# Chapter 7 — Persistence and Lateral Movement Investigation Methodology

**Goal**: Investigate suspicious persistence and remote execution activity by reconstructing:

- What mechanism was used.
- Which account and process performed the activity.
- What configuration or command was created.
- When and under which conditions it executes.
- Which host was accessed and what ran remotely.
- Whether the activity is legitimate administration or malicious behavior.

**Scope:** Registry Run Keys, Scheduled Tasks, Windows Services, WMI Event Subscriptions, RDP, Administrative Shares, PsExec, and PowerShell Remoting.

---
## Part 1 — Persistence Investigation

### Step 1 — Investigate Registry Run Keys

**Goal:** Identify Registry access and confirmed value modifications involving common Run/RunOnce persistence locations.

#### SPL — Find Run Key Activity

```
index=<index> (EventCode=4656 OR EventCode=4657)
| where like(Object_Name, "%\\CurrentVersion\\Run%")
    OR like(Object_Name, "%\\CurrentVersion\\RunOnce%")
| table _time host EventCode SubjectUserName ProcessName ProcessId
        ObjectName ObjectValueName OldValue NewValue
| sort 0 _time
```

**Record:**

- Host and timestamp.
- Account performing the activity.
- Process name and Process ID.
- Registry key and value name.
- Old and new value, when available.

**Actions:**

1. Search for `4656` and `4657` involving:
    - `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`
    - `HKCU\Software\Microsoft\Windows\CurrentVersion\RunOnce`
    - `HKLM\Software\Microsoft\Windows\CurrentVersion\Run`
    - `HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce`
2. Prioritize `4657` to identify the actual Registry value modification.
3. Inspect `NewValue` for executable paths, script interpreters, encoded commands, or unusual locations.
4. Use `ProcessName` and `ProcessId` to identify the modifying process.
5. Pivot to Event ID `4688` around the same timestamp to inspect the process command line and parent process.
6. If only `4656` exists, treat it as evidence of a handle request/access attempt, not proof that a value was modified.

**Important:**

- `4656` = handle requested; it does not prove a Registry modification.
- `4657` = Registry value modified; inspect `NewValue`.
- Registry auditing and an appropriate SACL are required. Missing events do not rule out Run Key persistence.

---

### Step 2 — Investigate Scheduled Task Creation

**Goal:** Identify newly created tasks and determine their trigger, action, and execution security context.

#### SPL — Find Scheduled Task Creation

```
index=<index> EventCode=4698
| table _time host SubjectUserName TaskName TaskContent
| sort 0 _time
```

**Record:**

- Task name / Task URI.
- Creator account.
- Task creation time and host.
- Full `TaskContent` XML.

**Actions:**

1. Search Event ID `4698` on the affected host.
2. Extract and inspect the `Task Content` XML.
3. Review the following XML elements:

| XML Element          | Record                                     |
| -------------------- | ------------------------------------------ |
| `<RegistrationInfo>` | Author, URI, task metadata                 |
| `<Triggers>`         | Startup, logon, schedule, or event trigger |
| `<Exec>`             | Command and arguments                      |
| `<Principals>`       | User account and execution context         |

1. Identify the executable in `<Command>` and the full arguments in `<Arguments>`.
2. Flag hidden or non-interactive PowerShell, encoded commands, `ExecutionPolicy Bypass`, script interpreters, and executables launched from unusual paths.
3. Identify whether the task runs as a privileged account such as `SYSTEM`.
4. Pivot to Event ID `4688` and PowerShell events `4104` / `800` around the execution time.
5. If the command retrieves a payload from the Registry, investigate the referenced Registry key/value as a separate persistence or staging artifact.

**Important:**

- `4698` confirms task creation, not necessarily successful execution.
- The XML is the key evidence: inspect **when it runs**, **what it runs**, and **which account runs it**.
- A task name or author field can be misleading; do not determine legitimacy from the name alone.

---
### Step 3 — Investigate Windows Service Installation

**Goal:** Identify newly installed services and determine whether their configuration provides persistence or supports remote execution.

#### SPL — Find Service Installation Events

```
index=<index> (EventCode=7045 OR EventCode=4697)
| table _time host EventCode SubjectUserName ServiceName
        ImagePath ServiceFileName ServiceAccount StartType
| sort 0 _time
```

**Record:**

- Service name.
- Service binary / image path.
- Service account.
- Start type.
- Installing account and host.
- Installation timestamp.

**Actions:**

1. Search System Event ID `7045` and Security Event ID `4697`.
2. Review the service name and binary path.
3. Check whether the binary is expected for the host and whether it resides in a suspicious or unusual directory.
4. Review the service account, especially services configured to run as `LocalSystem`.
5. Interpret the Start Type:

| Value | Meaning         |
| ----- | --------------- |
| `0`   | Boot            |
| `1`   | System          |
| `2`   | Auto Start      |
| `3`   | Manual / Demand |
| `4`   | Disabled        |

1. Prioritize unexpected services configured with Start Type `2`, but do not classify the service as malicious based on Start Type alone.
2. Pivot to Event ID `4688` around installation/start time.
3. Inspect whether `services.exe` spawned the service executable and identify its subsequent child processes.
4. For possible PsExec activity, check whether the service is named `PSEXESVC` and continue with the PsExec workflow in Part 2.

**Important:**

- `7045` is recorded in the System log; `4697` is recorded in the Security log.
- A service installation is not automatically malicious.
- Start Type `3` is Manual/Demand Start; it is common in PsExec activity and does not indicate automatic persistence.
- Validate the binary path, signer/hash where available, account, timing, and process behavior.

---

### Step 4 — Investigate WMI Event Subscription Persistence

**Goal:** Reconstruct suspicious WMI Event Subscriptions by identifying the Filter, Consumer, and Binding, then validating the command and resulting process activity.

#### SPL — Search WMI Activity and Sysmon Telemetry

```
index=<index> (EventCode=5861 OR EventCode=19 OR EventCode=20 OR EventCode=21)
| table _time host source EventCode User Namespace Operation
        Consumer EventFilter Name Destination CommandLineTemplate
| sort 0 _time
```

**Record:**

- Namespace, especially `root\subscription`.
- Filter name and query.
- Consumer type and name.
- `CommandLineTemplate` or script content.
- Binding relationship.
- Account, host, and timestamp.

**Actions:**

1. Search WMI-Activity Event ID `5861`.
2. Inspect available fields such as `Namespace`, `Consumer`, `EventFilter`, and `CommandLineTemplate`.

3. Search Sysmon:

    - Event `19` — WMI Event Filter.
    - Event `20` — WMI Event Consumer.
    - Event `21` — Filter-to-Consumer Binding.
4. Reconstruct the subscription relationship:

    ```
    __EventFilter
         |
         | defines WHEN
         v
    __FilterToConsumerBinding
         |
         v
    __EventConsumer
         |
         | defines WHAT
         v
    Command / Script execution
    ```

1. Inspect the Consumer for executable paths, command-line arguments, scripts, encoded PowerShell, and unusual file locations.
2. Enumerate existing subscriptions on a live host when authorized:

    ```
    Get-CimInstance -Namespace root/subscription -ClassName __EventFilter
    
    Get-CimInstance -Namespace root/subscription -ClassName CommandLineEventConsumer
    
    Get-CimInstance -Namespace root/subscription -ClassName ActiveScriptEventConsumer
    
    Get-CimInstance -Namespace root/subscription -ClassName __FilterToConsumerBinding |
        Select-Object Filter, Consumer
    ```

3. Investigate suspicious processes spawned by `WmiPrvSE.exe`, especially:

    - `powershell.exe`
    - `cmd.exe`
    - `vssadmin.exe`
    - `scrcons.exe`

4. If `scrcons.exe` appears, check for an associated `ActiveScriptEventConsumer`.
5. Inspect supporting artifacts when necessary:

    - `C:\Windows\System32\wbem\Repository\OBJECTS.DATA`
    - `C:\Windows\System32\wbem\AutoRecover\`
    - `HKLM\SOFTWARE\Microsoft\Wbem\CIMOM`
6. If live enumeration is insufficient, preserve and investigate the WMI Repository offline.

**Important:**

- Filter = **WHEN**; Consumer = **WHAT**; Binding = the connection.
- `5861` may provide WMI subscription evidence, but availability and contents depend on Windows version and logging conditions.
- Sysmon `19/20/21` require Sysmon installation and appropriate configuration.
- Missing `5861` or Sysmon events do not prove that WMI persistence is absent.
- Do not confuse `WmiPrvSE.exe` (WMI) with `wsmprovhost.exe` (PowerShell Remoting).
- Legitimate applications can create WMI subscriptions; names alone are not enough to classify them.

---

## Part 2 — Lateral Movement Investigation

### Step 5 — Investigate RDP Lateral Movement

**Goal:** Identify the source and target of an RDP session, validate the account, and reconstruct session activity.

#### SPL — Find RDP Logons

```
index=<index> EventCode=4624 Logon_Type=10
| table _time host TargetUserName TargetDomainName
        Source_Network_Address WorkstationName Logon_ID
| sort 0 _time
```

#### SPL — Correlate RDP Session Events

```
index=<index> (EventCode=4778 OR EventCode=4779)
| table _time host Account_Name Logon_ID ClientName ClientAddress
| sort 0 _time
```

**Record:**

- Target host.
- Authenticated account.
- Source IP from `Source Network Address`.
- Logon ID.
- Session reconnect/disconnect timestamps.
- Client name/address from `4778` / `4779`, when available.

**Actions:**

1. On the target host, search Security Event ID `4624` with Logon Type `10`.
2. Record the account, `Logon ID`, and `Source Network Address`.
3. Do **not** use the `Workstation Name` field in the RDP `4624` event as the definitive source hostname.
4. Search Event IDs `4778` and `4779` on the target host.
5. Correlate by account, Logon ID where available, timestamp, and source address.
6. Use `Client Name` and `Client Address` from `4778` / `4779` to support source-host identification.
7. On the source machine, investigate Event ID `4688` for `mstsc.exe`.
8. On the target, inspect relevant `4688` activity during the session, including `rdpclip.exe`, `tstheme.exe`, and other user-launched processes.
9. Review the commands and processes executed under the authenticated session.

**Important:**

- `4624` Type `10` = RemoteInteractive / RDP logon.
- `4778` = session reconnected; `4779` = session disconnected.
- `Workstation Name` in RDP `4624` may identify the target machine, not the true source.
- Use `Source Network Address` and corroborate with `4778` / `4779`.
- `mstsc.exe`, `rdpclip.exe`, or `tstheme.exe` alone do not prove malicious RDP activity.

---

### Step 6 — Investigate Administrative Share Access

**Goal:** Determine whether a remote account accessed administrative shares and identify the file paths involved.

#### SPL — Find Administrative Share Activity

```
index=<index> (EventCode=4624 OR EventCode=4672 OR EventCode=5140 OR EventCode=5145)
| table _time host EventCode SubjectUserName TargetUserName
        Logon_Type Logon_ID IpAddress ShareName RelativeTargetName
        AccessMask
| sort 0 _time
```

**Record:**

- Target host and source address.
- Account and Logon ID.
- Logon Type.
- Share name.
- Relative target name.
- Requested access rights.

**Actions:**

1. On the target host, search for `4624` with Logon Type `3`.
2. Record the account, source address, and Logon ID.
3. Check for `4672` associated with the same account/session to identify special privileges.
4. Search Event ID `5140` for administrative shares:

    - `\\*\ADMIN$`
    - `\\*\C$`
5. Search Event ID `5145` for detailed access checks.
6. Inspect `Relative Target Name` to identify the file path requested through the share.
7. Resolve the relative path using the share mapping. For example:

    ```
    Share: ADMIN$
    Relative Target Name: Temp\python.exe
    
    Resolved path:
    C:\Windows\Temp\python.exe
    ```

1. If file transfer or creation must be confirmed, correlate with Sysmon Event ID `11` or Security Event ID `4663`, when configured.
2. Continue to the PsExec workflow if the accessed file is `PSEXESVC.exe` or if service installation follows.

**Important:**

- `4624` Type `3` is a network logon; it is not exclusive to administrative share access.
- `5140` identifies the share accessed.
- `5145` provides a detailed access check and relative file path.
- `5145` does not independently prove that a file transfer completed successfully.
- Correlate the same account, host, source address, Logon ID where available, and time window.
---

### Step 7 — Investigate PsExec Remote Execution

**Goal:** Determine whether PsExec was used to authenticate remotely, stage files, install `PSEXESVC`, and execute a payload on the target.

#### SPL — Find PsExec on the Source

```
index=<index> EventCode=4688
| search New_Process_Name="*\\psexec.exe"
    OR Process_Name="psexec.exe"
    OR CommandLine="*psexec*"
| table _time host SubjectUserName ProcessName New_Process_Name
        ParentProcessName ProcessId Process_Command_Line
| sort 0 _time
```

#### SPL — Find PsExec Service and Payload on the Target

```
index=<index> (EventCode=4624 OR EventCode=5140 OR EventCode=5145
               OR EventCode=7045 OR EventCode=4697 OR EventCode=4688)
| search ServiceName="*PSEXESVC*"
    OR ImagePath="*PSEXESVC*"
    OR New_Process_Name="*PSEXESVC.exe"
    OR ProcessName="*PSEXESVC.exe"
    OR ShareName="*ADMIN$"
    OR RelativeTargetName="*PSEXESVC*"
| table _time host EventCode SubjectUserName TargetUserName
        Logon_Type IpAddress ShareName RelativeTargetName
        ServiceName ImagePath ProcessName ParentProcessName
        ProcessId ParentProcessId Process_Command_Line
| sort 0 _time
```

**Record:**

- Source host and account running `psexec.exe`.
- Target hostname.
- Target-side network logon and source IP.
- `ADMIN$` access and staged files.
- `PSEXESVC` service installation details.
- Parent/child process relationships.
- Final payload path and command line.

**Actions:**

1. On the source host, search Event ID `4688` for `psexec.exe`.
2. Inspect the command line for the remote target (`\\host`) and options such as `-c` and `-d`.
3. On the target host, identify the related `4624` Type `3` network logon.
4. Correlate the account and source IP with `5140` / `5145` administrative-share access.
5. Inspect `5145` for staged executable paths under `ADMIN$`.
6. Search Event IDs `7045` and `4697` for service installation, especially `PSEXESVC`.
7. Inspect service name, service binary path, account, and Start Type.
8. Search Event ID `4688` for `PSEXESVC.exe`.
9. Reconstruct its child processes using Process ID and Parent Process ID.
10. Identify the actual payload spawned by `PSEXESVC.exe`; inspect its path, command line, user context, and subsequent activity.
11. Correlate network telemetry where available:
    - SMB TCP `445`.
    - Named pipe `\PIPE\svcctl` for remote Service Control Manager operations.
    - Named pipe `\PIPE\PSEXESVC` for PsExec service communication.

**Important:**

- PsExec is a legitimate Sysinternals administration tool; its presence alone is not malicious.
- Typical sequence:

    ```
    Source: psexec.exe
         |
         v
    Target: 4624 Type 3
         |
         v
    5140 / 5145 — ADMIN$ access and file staging
         |
         v
    7045 / 4697 — PSEXESVC installation
         |
         v
    4688 — services.exe -> PSEXESVC.exe
         |
         v
    4688 — PSEXESVC.exe -> payload
    ```

- `PSEXESVC` commonly uses Start Type `3` (Manual/Demand); this is not automatic persistence.
- RPC service management can use the `\PIPE\svcctl` named pipe over SMB/TCP `445`. Do not assume every PsExec execution requires a separate TCP `135` connection.
- Do not automatically assume every payload runs as `SYSTEM`; validate the actual execution context.
- A connection to TCP `445` alone does not prove PsExec.

---

### Step 8 — Investigate PowerShell Remoting / WinRM

**Goal:** Identify remote PowerShell execution by correlating source-side PowerShell activity with target-side WinRM authentication and `wsmprovhost.exe` process activity.

#### SPL — Source-Side PowerShell Remoting

```
index=<index> (EventCode=4688 OR EventCode=4104 OR EventCode=800)
| search ProcessName="*\\powershell.exe"
    OR New_Process_Name="*\\powershell.exe"
    OR ScriptBlockText="*Invoke-Command*"
    OR ScriptBlockText="*Enter-PSSession*"
    OR CommandLine="*Invoke-Command*"
    OR CommandLine="*Enter-PSSession*"
| table _time host EventCode User ProcessName ParentProcessName
        CommandLine ScriptBlockText
| sort 0 _time
```

#### SPL — Target-Side WinRM Activity

```
index=<index> (EventCode=4624 OR EventCode=4688 OR EventCode=4104 OR EventCode=800)
| search Logon_Type=3
    OR ProcessName="*\\wsmprovhost.exe"
    OR New_Process_Name="*\\wsmprovhost.exe"
    OR ParentProcessName="*\\wsmprovhost.exe"
| table _time host EventCode TargetUserName IpAddress Logon_ID
        ProcessName ParentProcessName New_Process_Name
        ProcessId ParentProcessId CommandLine ScriptBlockText
| sort 0 _time
```

**Record:**

- Source host and initiating account.
- Remote target hostname/IP.
- PowerShell command or Script Block.
- Target-side Logon Type `3`.
- `wsmprovhost.exe` and its child processes.
- Related Event IDs `4104` and `800`.

**Actions:**

1. On the source machine, search Event ID `4688` for `powershell.exe`.
2. Inspect the command line for `Invoke-Command` or `Enter-PSSession`, target computer names, credentials usage, and encoded arguments.
3. Review source-side PowerShell Event ID `4104` for Script Block content.
4. Review Event ID `800` for supporting pipeline execution information.
5. On the target machine, search Event ID `4624` with Logon Type `3`.
6. Record the authenticated account, source address, and Logon ID.
7. Search target-side Event ID `4688` for `wsmprovhost.exe`.
8. Inspect its child processes, especially `powershell.exe`, `cmd.exe`, and other unexpected executables.
9. Review target-side Event ID `4104` to identify the actual Script Block executed remotely.
10. Use Event ID `800` as additional pipeline evidence when available.
11. Correlate source and target activity by account, source/target hosts, timestamps, and command content.

**Important:**

- WinRM default ports: HTTP `5985`, HTTPS `5986`.
- `4624` Type `3` is not unique to WinRM; it must be correlated with `wsmprovhost.exe` and PowerShell evidence.
- `wsmprovhost.exe` is associated with PowerShell Remoting; `WmiPrvSE.exe` is associated with WMI.
- `4104` reveals Script Block content when Script Block Logging is enabled.
- `800` provides supporting pipeline execution information.
- An encoded command in `4688` should be decoded and compared with available Script Block evidence.
---

## Final Correlation Checklist

## Persistence

|Technique|Primary Evidence|Required Investigation|
|---|---|---|
|Registry Run Keys|`4657`, supported by `4656`|Registry path, value name/data, modifying process|
|Scheduled Tasks|`4698`|XML trigger, command/arguments, principal|
|Windows Services|`7045`, `4697`|Service binary, account, start type, process execution|
|WMI Subscriptions|`5861`, Sysmon `19/20/21`|Filter, Consumer, Binding, command, spawned process|

## Lateral Movement

|Technique|Source Evidence|Target Evidence|Main Correlation|
|---|---|---|---|
|RDP|`4688` (`mstsc.exe`)|`4624` Type `10`, `4778`, `4779`, `4688`|Source IP, client details, session and process activity|
|Administrative Shares|Source-side initiating activity when available|`4624` Type `3`, `4672`, `5140`, `5145`|Account, source IP, share, relative file path|
|PsExec|`4688` (`psexec.exe`)|`4624`, `5140`, `5145`, `7045/4697`, `4688`|Source, ADMIN$ staging, PSEXESVC, payload|
|PowerShell Remoting|`4688`, `4104`, `800`|`4624` Type `3`, `4688`, `4104`, `800`|Source command, target logon, wsmprovhost and child processes|

## Investigation Rules

1. **Do not treat a single event as proof of compromise.** Build a sequence using host, account, timestamp, process, and network evidence.
2. **Separate access from modification.** Example: `4656` is not proof of a Registry value change; `5145` is not proof that a file transfer completed.
3. **Separate creation from execution.** Example: `4698` proves task creation, not that its action executed successfully.
4. **Identify the actual payload.** Do not stop at `PSEXESVC.exe`, `wsmprovhost.exe`, or a persistence mechanism; inspect what they launch or configure.
5. **Validate source and target.** Lateral movement investigations require evidence from both endpoints whenever available.
6. **Establish a legitimate baseline.** PsExec, PowerShell Remoting, RDP, services, scheduled tasks, and WMI can all be used for legitimate administration.
7. **Document telemetry gaps.** Record when auditing, SACLs, Sysmon configuration, or PowerShell logging are unavailable; absence of an event is not proof that the activity did not occur.

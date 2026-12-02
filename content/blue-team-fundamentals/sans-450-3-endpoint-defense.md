---
title: "SANS 450.3 — Endpoint Defense and Log Analysis"
date: "2026-02-07"
tags:
  - "SANS"
  - "Endpoint Security"
  - "Windows"
  - "Kerberos"
  - "Log Analysis"
note: "Endpoint defense in depth: exploit types, ATT&CK tactics, persistence, log collection, Windows events, Kerberos, and suspicious file analysis."
dir: auto
---

## Client-Side vs. Service-Side Exploits

**Client-Side Exploits:**
- Require user interaction (e.g., opening a malicious file or visiting a compromised site).
- Delivered via emails, websites, or removable media.
- Not easily repeatable since they depend on user behavior - depends on tricking the user again and again -.
- Less reliable and often used when service-side exploits are unavailable.
- Examples: malicious PDFs, Word macros, browser-based attacks.

**Service-Side Exploits:**
- Target listening services on a device (e.g., RDP, SMB, web servers).
- Require no user interaction and can be automated.
- More reliable and repeatable without user awareness.
- Can be blocked by firewalls if the service port is closed.
- Examples: exploiting open ports on VNC, TeamViewer, or web services.

---
## Tactic – Execution

- After successful exploitation, attackers typically execute code—often delivered as part of the exploit's payload.
- This code may launch a standard or custom shell (e.g., Meterpreter) to control the system.
- If direct shell access isn’t possible, attackers may use available tools or interfaces (e.g., SQL Server's `xp_cmdshell`) to execute system commands.
- Code execution is critical for attackers to advance the attack (e.g., installing malware, establishing persistence).
- Application control tools can block unauthorized code execution, effectively limiting attacker capabilities and alerting defenders.
---
## Tactic – Persistence

- **Persistence** refers to an attacker’s method of maintaining long-term access to a compromised system.
- It’s not always used—some attackers prioritize **stealth** over long-term access to avoid detection.
- Persistence usually requires **modifying the system**, which increases the risk of being discovered by security tools.
- It’s valuable in targeted attacks where **repeated access** is needed; otherwise, the attacker would have to re-exploit the system after a reboot or logout.
- Techniques include:
    - Registry run keys
    - Scheduled tasks to reinstall malware if removed
- Each persistence method involves a **risk vs. reward** decision: reliable access vs. higher detection risk.

---
## Tactic – Discovery

- **Discovery** involves attackers gathering information about the compromised system and network.

- They collect details on:
    - Systems, users, groups, permissions
    - Running processes and services
    - File structures and network connections

- Attackers often use **built-in OS tools** (known as “living off the land”) to avoid detection.
- Common commands (e.g., `netstat`, user enumeration, directory listing) usually don’t trigger alerts, making this tactic hard to detect unless specifically monitored.
- This phase is essential for planning next steps like privilege escalation or lateral movement.

---
## Tactic – Privilege Escalation

- **Privilege escalation** is the process of gaining higher-level permissions, often moving from a low-level user to an admin or system-level account.
- Most attacks **require elevated privileges** to achieve their objectives (e.g., persistence, data access, lateral movement).
- Attackers usually **start with a compromised low-privilege account** and then seek ways to escalate.
- Methods include exploiting OS vulnerabilities, misconfigurations, or credential theft.
- Detecting and preventing privilege escalation is critical to stopping attackers from gaining full control of the system.

#### How Privilege Escalation Works
- Privilege escalation occurs **after initial access**, allowing attackers to gain **higher permissions**, usually admin-level.

- Common methods include:
    - **Exploiting vulnerabilities** in software.
    - **Stealing privileged credentials**.
    - **Tricking privileged users or system processes** into executing attacker-controlled code.

- A typical goal is to:
    - Install backdoors.
    - Dump passwords.
    - Add the attacker's account to the admin group.

- This is a **post-exploitation activity**, as it requires some level of access first.

- Gaining persistent admin access helps attackers maintain long-term control and recover if initial access is removed.

**Abusing Operating System Privileges**
- Privilege escalation often exploits **misconfigured file or folder permissions** in the OS.
- Attackers can target:
  - **Startup programs**
  - **Service executables**
  - **Scheduled tasks**
- Example: An admin's boot-time tool (`admintool.exe`) is placed in a folder writable by all users. A low-privilege user can **replace it with malicious code**.
- When the admin logs in, their privileges are **used to execute the attacker's code**, elevating the attacker to admin.
- These attacks rely on **permission misconfigurations** and are common.
- Tools like **PowerUp** (from PowerSploit) automate the process of identifying such vulnerabilities.

**Kernel Exploitation**
- **Kernel exploitation** is a method of privilege escalation that targets bugs in the **operating system kernel**, the core part of the OS.
- If successful, it gives the attacker **full system (root/admin) access**.
- It usually requires the attacker to already have **some access** to the system (local user access).
- The attacker runs specially crafted code that **exploits a kernel vulnerability** to elevate privileges.
- Example: the **Dirty Pipe** vulnerability on Linux allowed non-privileged users to overwrite protected files and gain root access.
- These attacks are powerful because they bypass most security protections, but they depend on the system running a **vulnerable kernel version**.
---
## Tactic – Credential Access via Dumping

- **Credential dumping** is a technique used to **extract passwords and hashes** from a Windows system.
- It falls under the **Credential Access** tactic in the MITRE ATT&CK framework.
- Typically requires **administrator-level access** to read sensitive memory or system files.
- It is often used for **privilege escalation** or **lateral movement** by collecting credentials of **other users**, including admins.
- Even if the attacker already has admin access, dumped **plaintext passwords** or hashes can help access **other machines or accounts**.
- Tools like Mimikatz are commonly used for this purpose.

**Mimikatz**
- **Mimikatz** is a widely used tool for **credential dumping** on Windows systems.
- It targets the **LSASS (lsass.exe)** process, which stores login credentials in memory for single sign-on (SSO) functionality.

- **Extract from memory:**

    - **Plaintext passwords**
    - **Password hashes**
    - **PIN codes**
    - **Kerberos tickets** (TGT/TGS)

- **Perform advanced attacks:**

    - **Pass-the-Hash** – Use NTLM hashes to authenticate without needing plaintext passwords.
    - **Pass-the-Ticket** – Use stolen Kerberos tickets to access services.
    - **Golden Ticket attacks** – Forge Kerberos Ticket Granting Tickets (TGTs) using domain credentials, granting long-term domain access.

- It’s highly effective and commonly seen in real-world breaches.
- Normal users **cannot access LSASS**, so Mimikatz requires **admin rights** to function.
- Microsoft has added defenses in newer Windows versions to make this attack harder, but Mimikatz remains one of the most **important tools** to understand in Windows security.

---
### Tactic – Lateral Movement

- **Lateral movement** is how attackers spread from one compromised system to others within a network.
- It’s essential in targeted attacks where initial access doesn’t provide the data or privileges the attacker wants.
- Attackers use the initial machine as a **foothold** to reach higher-value systems.
- Common tools and protocols used include:

    - PowerShell
    - WMI
    - SSH
    - RDP

- These tools are legitimate and used by administrators, making them ideal for attackers to stay stealthy.
- Two key requirements for lateral movement:

    - **Access to the remote machine** (via stolen credentials or system exploits)

    - **Ability to run code** on the target (built-in commands or custom malware)

- If using custom malware, attackers may:
    - Stage it on the victim system (e.g., temp folders, recycle bin)

    - Use shared network locations for remote execution

- Detecting lateral movement involves:
    - Monitoring for unusual remote connections

    - Watching for execution from suspicious or uncommon locations

---
## Tactic – Collection

- **Collection** refers to the attacker’s process of gathering valuable data from each compromised host.
- As attackers move to new systems, they extract any useful information those systems hold.
- Common targets include:

    - Files and documents
    - Emails
    - Keystrokes
    - Databases

- The attacker's success depends on their **level of access** to each machine.
- This tactic often works in tandem with:

    - **Lateral movement** – to reach more systems
    - **Privilege escalation** – to access more sensitive data

- Collection, lateral movement, and privilege escalation often form a **repeated cycle**.

- Once the desired data is found, attackers:

    - **Make copies**
    - **Stage** the data for **exfiltration** (data theft)

---
## Tactic – Exfiltration

- **Exfiltration** is the act of **stealing data** from a compromised environment—often the attacker’s end goal.
- Reading data is easy once accessed, but **stealing large volumes** (e.g., entire databases) is a much greater challenge.
- Attackers must move data **without raising suspicion** or revealing what was taken.
- Since direct internet access from the data’s original location is rare, attackers often:

    - **Transfer the data internally** to a staging system (e.g., a desktop with internet access)
    - **Find an allowed path** through firewalls or proxy servers
    - **Obfuscate or encrypt the data** to hide its contents in transit

- Data is typically exfiltrated:

    - **Slowly** to avoid detection by NetFlow, IDS, DLP, or firewall tools
    - Using techniques that prevent the system from being flagged as a **high-bandwidth uploader**

- Effective exfiltration requires stealth, patience, and knowledge of the network’s **monitoring systems and defenses**

---
# Endpoint Defense in Depth

1. **Exploitation Stage** – Preventing the attacker from gaining the first foothold

	- **Network Scanning & Software Inventory**

	    - _Why_: You can’t protect what you don’t know exists.
	    - **Active scanning**: probes devices (e.g., Nmap checks open ports, banners, OS).
	    - **Passive scanning**: monitors traffic, used when active scans could disrupt.
	    - Best practice: combine **inventory systems** (installed software lists) with **network scans** (services exposed to network).
	    - **Goal**: Map your **attack surface** so it can be reduced.

	- **Continuous Vulnerability Scanning**

	    - Software safe today may be vulnerable tomorrow.
	    - **Two types**:

	        - _Unauthenticated_: external probe, limited info.
	        - _Authenticated_: logs into host, accurate software versions.

	    - Helps prioritize **patch rollout** by criticality, asset value, OS, etc.

	- **Patching (Top defense!)**

	    - CIS Top 20 Controls:
	        - #2: Know your software
	        - #3: Continuous patching
	    - Covers OS, server apps, and client apps.
	    - Requires **planning** for emergency patches (may cause downtime).
	    - Goal: automate patch management.

	- **Anti-Exploitation Tools**

	    - Catch attacks before malicious code runs.
	    - Detect & block techniques like buffer overflow, ASLR bypass.

	    - **Examples**:

	        - EMET (old, Windows ≤ 8.1)
	        - Exploit Guard (Windows 10+) → logs exploitation attempts for SOC.

	- **Windows Exploit Guard Features**

	    - _Exploit Protection_: replaces EMET, logs exploit attempts.
	    - _Controlled Folder Access_: blocks ransomware by restricting write access.
	    - _Network Protection_: blocks bad domains (needs Enterprise E3).
	    - _Attack Surface Reduction_: blocks common email/Office/script delivery tricks (needs Enterprise E5).

2. **Installation Stage** – Preventing malware persistence

	- **Virtualization-Based Security**

	    - **Credential Guard**

	        - Isolates LSASS credentials inside a secure VM.
	        - Blocks password dumping, pass-the-hash, pass-the-ticket.
	        - Needs Win 10/Server 2016 Enterprise + virtualization hardware.

	    - **Application Guard**

	        - Isolates risky apps/files in Hyper-V containers.
	        - Browsers: untrusted sites open in VM.
	        - Office: untrusted files (from internet, risky folders) open in VM.
	        - Great defense against weaponized docs & drive-by sites.

3. **Command & Control (C2) Stage** – Blocking attacker communication

	- **Host Firewalls**

	    - Can block exploitation, lateral movement, C2, and exfiltration.
	    - Profiles:

	        - _Public_: all ports closed.
	        - _Domain_: allows management/SMB.

	    - **Best practice**: Default-deny inbound, restrict outbound if possible.
	    - **Logging**: Only log high-value ports (HTTP, SMB, SSH) to avoid noise.
	    - Every system becomes a **security sensor**, exposing attacker movement.

4. **Actions on Objective** – Limiting attacker impact

	- **Auditing & Logging**: Track attacker activity.
	- **User Behavior Analytics (UBA)**: Detect unusual insider/attacker activity.
	- **Data Loss Prevention (DLP)**: Stop sensitive data exfiltration.
	- **Encryption**: Protect stolen data from being useful.
---
## Persistence Techniques
### Common Auto Start Extensibility Points (ASEPs)
ASEPs are locations in a system where attackers can place malicious code to execute automatically. Here are the most common ones:
1. **Autorun Items**:
   - **Description**: Programs or scripts set to run automatically when a user logs in or the system starts.
   - **Examples**:
     - **Startup Folder**: Malicious executables placed in the Windows Startup folder (e.g., `C:\Users\<Username>\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup`).
     - **Registry Keys**: Entries in keys like `HKLM\Software\Microsoft\Windows\CurrentVersion\Run` or `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` to execute malware on boot.
   - **Impact**: Easy to implement but limited to user-level persistence unless elevated privileges are obtained.
2. **Malicious Services**:
   - **Description**: Attackers create or modify Windows services to run malicious code as a system process.
   - **Example**: A service named “WindowsUpdateService” that runs a malicious binary at system startup.
   - **Impact**: Requires higher privileges but provides robust persistence as services run with SYSTEM-level access.
3. **Scheduled Tasks**:
   - **Description**: Malicious tasks scheduled via Task Scheduler to execute at specific times or events (e.g., login, system start).
   - **Example**: A task named “SystemCheck” that runs a malicious script every 24 hours.
   - **Impact**: Flexible and stealthy, as tasks can blend in with legitimate ones.
4. **Browser Extensions**:
   - **Description**: Malicious extensions installed in browsers to execute code, steal data, or redirect traffic.
   - **Example**: A fake “AdBlock” extension that logs user credentials.
   - **Impact**: Limited to browser activity but effective for persistent data theft.
5. **Valid Account Credentials**:
   - **Description**: Attackers steal legitimate credentials to log back into the system without needing additional exploits.
   - **Example**: Using stolen admin credentials to access a domain controller.
   - **Impact**: Highly effective if privileged accounts are compromised, as no additional code is needed.

### Advanced Persistence: Rootkits
- **Description**: With administrator or root-level access, attackers can install driver-based rootkits, which are extremely difficult to detect and remove.
- **Example**: A kernel-mode rootkit that hides malicious processes by hooking system calls.
- **Impact**: Requires deep system access but provides near-invisible persistence.

## #Detecting Detecting Persistence Techniques
### Tools for Detection
- **Sysinternals Autoruns**:
  - **Purpose**: Free tool that enumerates ASEPs on Windows systems.
  - **Features**:
    - Lists autorun items, services, scheduled tasks, and other persistence points.
    - Includes signature verification and optional VirusTotal hash checking to identify malicious entries.
  - **How to Use**: Run Autoruns as an administrator, review entries under tabs like “Logon,” “Services,” and “Scheduled Tasks,” and look for suspicious or unsigned entries.
  - **Example**: A registry entry under `HKLM\Software\Microsoft\Windows\CurrentVersion\Run` pointing to an unknown executable in `C:\Temp\malware.exe` would be flagged as suspicious.

- **File Integrity Monitoring (FIM)**:
  - **Purpose**: Monitors changes to critical files and registry keys to detect unauthorized modifications.
  - **Example**: Alerts when a new registry key is added to `HKLM\Software\Microsoft\Windows\CurrentVersion\Run`.
  - **Implementation**: Configure FIM to watch ASEPs and critical system files, integrating with a Security Operations Center (SOC) for real-time alerts.

- **Object Access Auditing**:
  - **Purpose**: Tracks access or modifications to sensitive objects (e.g., registry keys, files).
  - **Example**: Logs when a user modifies the Startup folder or creates a new scheduled task.
  - **Implementation**: Enable auditing in Windows Group Policy (e.g., `Audit Object Access`) and forward logs to a SIEM for analysis.

## Privileged Access Workstations (PAWs)
### What Are PAWs?
- **Definition**: Dedicated computers or virtual machines used exclusively for administrative tasks, ensuring privileged credentials are never used on standard user devices.
- **Purpose**: Prevents credential theft and privilege escalation by isolating high-privilege accounts.

### Why PAWs Are Effective
- **Problem**: If an admin uses privileged credentials on a compromised device (e.g., via phishing or drive-by download), attackers can steal those credentials to escalate privileges or move laterally.
- **Solution**: PAWs ensure privileged credentials are only used on secure, isolated systems, reducing the attack surface.
- **Example**: An admin uses a PAW VM to manage domain controllers, never logging into those systems from their regular workstation.

### Implementation Best Practices
- **Separate Accounts**: Maintain distinct accounts for normal and administrative tasks.
- **Dedicated Hardware/VM**: Use a separate physical machine or virtual machine for PAW tasks.
- **Never Mix Environments**: Avoid using privileged accounts on non-PAW devices, even temporarily.
- **Secure Configuration**: Follow Microsoft’s guidance for PAW setup (e.g., hardened OS, restricted internet access).

## Windows Permissions and Privileges
### Permissions
- **Definition**: Rules controlling access to files, folders, and registry keys (e.g., read, write, execute).
- **Role in Security**:
  - Prevent unauthorized modification of system binaries, which could introduce backdoors or trojans.
  - Limit attacker ability to write to sensitive areas, reducing privilege escalation risks.
- **Example**: Denying write access to `C:\Windows\System32` prevents attackers from replacing `cmd.exe` with a malicious version.
- **Best Practice**: Regularly audit permissions using tools like `icacls` or PowerShell to ensure system files are protected.

### Privileges
- **Definition**: Rights assigned to users or groups to perform specific actions (e.g., load drivers, debug processes, create backups).
- **Role in Security**:
  - Misconfigured privileges can enable privilege escalation.
  - Example: The `SeBackupPrivilege` allows a user to back up registry keys containing password hashes, which could be extracted offline.
- **Example**: An attacker with `SeDebugPrivilege` could inject malicious code into running processes.
- **Best Practice**: Use the principle of least privilege, assigning only necessary privileges to users and auditing via Group Policy.

### Defensive Strategies
- **File Integrity Monitoring**: Detect unauthorized changes to system binaries.
- **Permissions Auditing**: Regularly review file and registry permissions to identify misconfigurations.
- **Privilege Management**: Use tools like PowerShell (`Get-UserPrivilege`) to audit and restrict unnecessary privileges.

##  Endpoint Detection and Response (EDR)
### What Is EDR?
- **Definition**: A security solution that monitors endpoint activities, records system events, and enables rapid response to threats.
- **Analogy**: Acts like a “flight data recorder” for endpoints, capturing detailed activity for analysis.
- **Key Vendors**: Carbon Black, CrowdStrike, SentinelOne, Cybereason, Panda Security.

### Key Features
- **Data Collection**:
  - Tracks processes, services, DLLs, files, registry keys, and network connections.
  - Creates a timeline of system events for forensic analysis.
- **Detection**:
  - Identifies suspicious activities (e.g., unusual process behavior, unauthorized registry changes).
  - Correlates data with other security tools (e.g., SIEM) for comprehensive visibility.
- **Response**:
  - Enables actions like host isolation, file deletion, or custom script execution.
  - Provides a secure, out-of-band channel for incident response, avoiding direct logins to compromised systems.
### Example
- **Scenario**: An EDR tool detects a process launching from an unusual location (`C:\Temp\malware.exe`) and making outbound connections to a known malicious IP.
- **Response**: The analyst isolates the host, collects the malicious file for analysis, and terminates the process via the EDR console.

## Data Loss Prevention (DLP)
### What Is DLP?
- **Definition**: Solutions designed to prevent sensitive data leakage by monitoring and controlling data movement.
- **Types**:
  - **Network-Based**: Monitors data in transit (e.g., emails, file transfers).
  - **Host-Based**: Monitors data on endpoints (e.g., files on a PC or USB drive).
- **Goal**: Stop discovery, collection, and exfiltration of sensitive data.

### Key Use Cases
1. **Non-Malicious Insiders**:
   - Prevents employee mistakes (e.g., copying HIPAA data to an unencrypted USB).
   - Enforces data governance policies.
2. **Malicious Insiders**:
   - Detects employees attempting to steal or destroy data.
   - Example: Flags an employee uploading sensitive files to a personal cloud service.
3. **Malicious Outsiders**:
   - Protects against attackers exfiltrating data (e.g., via malware or compromised accounts).

### How DLP Works
- **Data Classification**: Tags data as sensitive (e.g., Social Security numbers, credit card details).
- **Rule Enforcement**: Blocks or alerts on unauthorized data movement (e.g., copying sensitive files to a USB).
- **Visibility**: Requires comprehensive monitoring of network traffic and endpoint activities.

### Limitations
- **Not Foolproof**: Determined attackers can bypass DLP if data isn’t properly classified or visibility is incomplete.
- **Example**: An attacker encrypts sensitive data before exfiltration, evading pattern-based detection.

## User and Entity Behavior Analysis (UEBA)
### What Is UEBA?
- **Definition**: A security solution that uses data science and statistics to detect anomalous user or system behavior, indicating potential threats.
- **Goal**: Identify outliers that may represent malicious activity (e.g., bots, insiders, or external attackers).

### How UEBA Works
- **Tracks Interactions**: Monitors user and system activities (e.g., file access, login patterns).
- **Statistical Analysis**: Uses algorithms to classify normal vs. anomalous behavior.
- **Outlier Detection**: Flags unusual activities for further investigation.
- **Example**: A user who typically accesses HR files suddenly downloads large volumes of financial data, triggering an alert.

### Key Hypothesis
- Anomalies are more likely to be malicious, but not always (e.g., a legitimate new task could trigger an alert).
- Human analysts must validate anomalies to confirm malicious intent.

### Challenges
- **Setup Time**: Requires training with historical data to establish a baseline.
- **False Positives**: Initial alerts may include non-malicious anomalies, requiring tuning.
- **Example**: A new employee accessing systems for the first time may trigger alerts until their behavior is normalized.

## Audit Policies and Logging
### Importance of Logging
- **Role**: Centralized logging provides an audit trail of system events, critical for detecting attacks and investigating incidents.
- **Examples**:
  - Tracks changes to files, registry keys, or user accounts.
  - Records login attempts, data modifications, or transaction times.

### Key Components
- **Event Logs**:
  - Capture who made changes, when, and what was modified.
  - Example: Windows Event ID 4732 logs when a user is added to a security group.
- **Audit Policies**:
  - Define what events are logged (e.g., Windows Audit Policy, Linux auditd, syslog).
  - Example: Enabling `Audit Process Creation` to log new processes with command-line arguments.
- **Centralized Logging**:
  - Collects logs from all systems into a SIEM or log management solution.
  - Prevents attackers from tampering with logs on compromised endpoints.
---
# Log Collection
## How Windows Event Logging Works
### Overview
- **Complexity**: Windows logging is more complex than Linux due to its structured, binary format and reliance on specific tools for interpretation.
- **Log Channels**: Logs are written to specific **channels** (e.g., Application, Security, System), each stored as an XML-formatted `.evtx` file.
- **Storage Location**: Logs are saved in `C:\Windows\System32\winevt\Logs`.
- **Accessing Logs**:
  - **Primary Tool**: Windows Event Viewer displays channels and events in a user-friendly interface.
  - **Other Tools**: PowerShell (`Get-WinEvent`), SIEM systems, or forensic tools can also parse `.evtx` files.
- **Key Difference from Linux**: Unlike Linux’s text-based logs (e.g., `/var/log/syslog`), Windows `.evtx` files are binary-encoded XML and cannot be read directly with a text editor.

### Log Channels
- **Common Channels**:
  - **Application**: Logs from applications (e.g., errors, warnings).
  - **Security**: Security-related events (e.g., logons, policy changes).
  - **System**: Operating system events (e.g., service start/stop, system errors).
- **Additional Channels**: Many other channels exist (e.g., PowerShell/Operational, Windows Defender/Operational), some of which are critical for security but less commonly collected.

## Windows Log Path

### Process
- **Flow**:
  1. **Log Messages**: Generated by the OS or applications (e.g., a login event from the authentication service).
  2. **Windows Event Log Service**: Receives messages and routes them to the appropriate channel based on metadata.
  3. **Log Channels**: Messages are written to `.evtx` files in `C:\Windows\System32\winevt\Logs`.
  4. **Access Tools**: Analysts view logs via Windows Event Viewer, PowerShell (`Get-WinEvent`), or SIEM systems.

## Setting Events That Create Security Logs
### Mechanisms
- **Windows Audit Policies**:
  - **Description**: Granular settings in Group Policy that define which events are logged (e.g., logon/logoff, account management).
  - **Configuration**: Enable policies like `Audit Logon` or `Audit Account Management` to log specific actions, including success or failure.
  - **Example**: Enabling `Audit Logon` generates Event ID 4624 for successful logins and 4625 for failed logins in the Security channel.
- **Sysmon (System Monitor)**:
  - **Description**: A third-party tool from Sysinternals that enhances logging for events like process creation, network connections, and file changes.
  - **Log Output**: Writes to the `Microsoft-Windows-Sysmon/Operational` channel.
  - **Example**: Sysmon logs a process creation event (Event ID 1) when a malicious executable runs, including command-line arguments and parent process details.
- **Custom Scripts**:
  - **Description**: PowerShell scripts can create custom log channels or write specific events to existing channels.
  - **Example**: A script monitors a directory and writes a custom event to a new channel if a file is added.
- **Application Logs**:
  - **Variability**: Applications may write to Windows event channels (e.g., Windows Defender to `Windows Defender/Operational`) or separate log files (e.g., text-based logs for a web server).
  - **Configuration**: Depends on the application’s settings; some require manual configuration to log security-relevant data.
  - **Alternative**: Network-based logging (e.g., Zeek, Suricata) can capture data from services like web or DNS servers if application logging is insufficient.

## Windows Log Breakdown

### Key Metadata Fields
Each log in a Windows channel includes metadata to aid analysis:
- **Level**: Indicates severity (e.g., Information, Warning, Error, Critical).
  - **Example**: A failed login (Event ID 4625) is typically logged as an Information event, but a system crash may be Error or Critical.
- **Source (Provider)**: Identifies the program or service that generated the log (e.g., `Microsoft-Windows-Security-Auditing` for Security channel events).
- **EventID**: A unique number identifying the event type within a channel.
  - **Example**: Event ID 4624 (Security channel) for successful logins, Event ID 4625 for failed logins.
  - **Note**: Event IDs are unique per channel; Event ID 1 in the Security channel differs from Event ID 1 in the System channel.
- **Task Category**: Provides additional context for the event (e.g., “Logon” for login events).
  - **Example**: A login event (Event ID 4624) has a task category of “Logon.”

## Two Sections of Windows Logs

### System Section
- **Description**: Contains metadata common to all Windows logs, present in every event.
- **Fields**:
  - **Provider**: Source of the log (e.g., `Microsoft-Windows-Security-Auditing`).
  - **EventID**: Unique event identifier.
  - **Level**: Severity (e.g., Information, Error).
  - **TimeCreated**: Timestamp of the event.
  - **Channel**: Log channel (e.g., Security).
  - **Computer**: Hostname of the system.
- **Purpose**: Provides standardized metadata for event categorization and filtering.

### EventData/UserData Section
- **Description**: Contains event-specific data defined by the application or OS.
- **Fields**: Vary by event ID and provider (e.g., `TargetUserName`, `LogonType` for Event ID 4624).
- **Purpose**: Provides detailed context for the event, used to generate the message view.

## Windows Event Templates

### Purpose
- **Definition**: Templates define the structure and fields for specific event IDs, used to generate XML and message views.
- **Access**: Use PowerShell to query templates (e.g., `Get-WinEvent -ListProvider Microsoft-Windows-Security-Auditing`).

### PowerShell Commands
- **List Providers**: `Get-WinEvent -ListProvider * | Select Name`
- **Set Provider**: `$provider = Get-WinEvent -ListProvider Microsoft-Windows-Security-Auditing`
- **Query Template**: `$provider.events | Where-Object {$_.Id -eq 4624} | Select Id, Template, Description`

## Channels of Interest

### Commonly Collected Channels
- **Application**: Application errors, warnings, and informational events.
- **Security**: Security events like logins, account changes, and policy modifications.
- **System**: OS-level events like service starts, system errors.

### Less Commonly Collected but Valuable Channels
- **PowerShell/Operational**:
  - Captures PowerShell script execution, critical for detecting in-memory attacks.
- **Security-Mitigations/(Kernel & User Mode)**:
  - Logs Exploit Guard events (e.g., Attack Surface Reduction, Controlled Folder Access).
  - **Example**: Alerts on attempted exploits blocked by Exploit Guard.
- **Code Integrity/Operational**:
  - Logs Windows Defender Application Control events (e.g., executable or driver restrictions).
  - **Example**: Logs a blocked unauthorized DLL.
- **AppLocker/(EXE and DLL, MSI and Script, etc.)**:
  - Logs application control violations or allowed executions.
  - **Example**: Flags a script blocked by AppLocker policies.
- **Windows Defender/Operational**:
  - Logs antivirus detections and actions.
  - **Example**: Records a malware detection by Windows Defender.
- **Windows Firewall with Advanced Security/Firewall**:
  - Logs firewall rule changes (also in Security channel if `Audit MPSSVC Rule-Level Policy Change` is enabled).
  - **Example**: Logs a new firewall rule added by an attacker.
- **Sysmon/Operational**:
  - Logs detailed events like process creation, network connections, and file changes.
  - **Example**: Logs a process creation event (Event ID 1) with command-line arguments.
---
## Linux Logging
## Syslog Disambiguation

- **Syslog Format**: Defines log structure (`<time> <host> <source> [<PID>]: <message>`).
- **Syslog Daemon**: Software (e.g., `rsyslog`, `syslog-ng`) collects and routes logs.
- **Syslog Protocol**: Sends logs over network (UDP 514, TCP, or TLS).

**Example**: `<38> Dec 11 06:25:01 ubuntu CRON[42957]: session opened` is processed by `rsyslog` and sent to a SIEM via UDP.

## Syslog Log Format

- **Structure**: `<time> <host> <source> [<PID>]: <message>`
  - **Example**: `Dec 11 16:41:40 ubuntu dhclient[64507]: DHCPACK of 192.168.42.147`
  - **Header**: Timestamp, hostname, source, PID (optional).
  - **Message**: Free text, hard to parse without regex.
- **Standards**:
  - **RFC 3164**: Basic syslog header (widely used).
  - **RFC 5424**: Enhanced header, rarely used but compatible.
- **Challenge**: Unstructured messages require regex for SIEM parsing; structured formats (e.g., JSON) are easier.

## Syslog Network Protocol

- **Transport**:
  - **UDP 514**: Default, unencrypted, 1K size limit (may truncate).
  - **TCP**: 4K limit, supports TLS (RFC 5425).
  - **Other RFCs**: 3195 (TCP), 5426 (UDP), 5484 (signed), 6012 (encrypted UDP).
- **Security**: Prefer TCP with TLS for secure log transmission.

## Syslog Daemons

- **Syslogd**: Original daemon (1980), basic functionality.
- **Syslog-ng**: 1998, easy config, open-source/premium editions.
- **Rsyslog**: 2004, `syslogd`-compatible, free Linux, Windows agent available.
- **Features**: Filter logs, send to SIEMs (UDP/TCP/TLS), output to databases (e.g., Elasticsearch).

**Example**: `rsyslog` forwards `/var/log/auth.log` to a SIEM via TCP (`*.* @@siem.example.com:514`).

## Facility and Severity Levels

- **Facility**: Source system (not program).
  - Examples: `kern` (0), `auth` (4), `cron` (9), `local0`–`local7` (16–23).
- **Severity**: Importance level.
  - Examples: `emerg` (0), `alert` (1), `info` (6), `debug` (7).
- **Priority**: `Facility * 8 + Severity`, included in network logs (e.g., `<38>` = `auth.info`).

**Example**: `<38> Dec 11 06:25:01 ubuntu CRON[42957]: session opened` (`auth.info`, 4 * 8 + 6).

## Linux Log Path

- **Flow**: Application → Syslog Daemon → `/var/log` Files (e.g., `/var/log/syslog`) → SIEM.
- **Format**: Plaintext with syslog header.

**Example**: `/var/log/auth.log`: `Dec 11 06:25:01 ubuntu CRON[42957]: session opened for user root`.

## Common Log Files

- **System Logs**:
  - `/var/log/auth.log` (Ubuntu) or `/var/log/secure` (Red Hat): Authentication (e.g., SSH logins).
  - `/var/log/syslog` (Ubuntu) or `/var/log/messages` (Red Hat): General system activity.
  - `/var/log/kern.log`: Kernel logs (noisy, low security value).
- **Application Logs**:
  - `/var/log/audit/audit.log`: Auditd events (e.g., file access).
  - `/var/log/audit/ufw.log`: UFW firewall logs.
  - `/var/log/apache2/access.log` (Ubuntu) or `/var/log/httpd/access.log` (Red Hat): Apache web server.
  - `/var/log/httpd/mysqld.log`: MySQL database.

## Systemd Journal

- **Purpose**: Structured binary logging similar to Windows **EVTX** via `systemd-journald`, stored in `/var/log/journal/[machineid]/`.
- **Advantages**: Supports custom fields, binary data, large logs (2^64-1 bytes).
- **Access**: `journalctl` (e.g., `journalctl -u sshd` for SSH logs).
- **SIEM Integration**: Forward journal logs as syslog to SIEMs.
- **Example**:
``` bash
$ journalctl -u suricata
-- Logs begin at Sun 2018-06-03 11:39:37 PDT, end at Sun 2019-12-01 08:42:44 PST. --
Nov 23 22:15:09 ubuntu systemd[1]: Starting LSB: Next Generation IDS/IPS...
Nov 23 22:15:09 ubuntu suricata[34399]: Starting suricata in IDS (af-packet) mode... done.
```

## Additional Logging

- **Auditd**: Built-in, logs to `/var/log/audit/audit.log`, detailed but complex.
- **Sysmon for Linux**: Logs process creation, network connections.
- **Logger Command**: Sends custom messages to syslog (e.g., `logger "Security alert"`).

**Example**: `logger "Unauthorized access"` writes to `/var/log/syslog`.

---
# Interpreting Important Events

## Windows Logins: Event ID 4624/4625

- **Event IDs**: 4624 (Success), 4625 (Fail) - Security channel.
- **Fields**: Account Name, Account Domain (AD or computer name, e.g., `SEC450`), Network Info (source IP, workstation), Logon Type (
	- 2: Interactive (normal physical-login) ,
	- 3: Network (remote like SMB),
	- 5: Service (when the Service Control Manager starts a service under a specific account),
	- 10: RDP,
	- 11: Domain
- **Explanation**: Frequent events tracking logins. Critical for detecting brute-force (4625), lateral movement (Type 3/10). Local accounts use computer name as domain (e.g., `SEC450\student`). Noisy due to computer accounts (`$`, e.g., `SEC450$`) - filter these out.
- **Security Use**: Spot unauthorized access, RDP attacks, or network pivoting.
- **Example**: 4625, `SEC450\student`, Type 10, IP `123.45.67.89` → Brute-force RDP attempt.

## Windows Logins: Event ID 4648

- **Event ID**: 4648 - Security channel.
- **Fields**: Subject (user, e.g., `student`), Account Used (e.g., `SEC450\bob`), Target (system).
- **Explanation**: Logs RunAs (like Linux `sudo`). Less common in Windows, making it a key indicator of privilege escalation or lateral movement. Example: Attacker uses `student` to run as `bob` for higher privileges.
- **Security Use**: Detect unauthorized account usage.
- **Example**: 4648, `student` runs as `bob` → Suspicious if unexpected.

## Linux Logins

- **Log**: `/var/log/auth.log` or `/var/log/secure` (syslog).
- **Details**: Multi-line, unstructured, uses `pam_unix`. Varies by method (SSH, local).
- **Explanation**: Simpler to read but hard to parse due to no event IDs. Tracks authentication, critical for detecting unauthorized access. Requires multiple SIEM search patterns.
- **Security Use**: Monitor privileged account logins (e.g., `root`).
- **Example**: `Dec 11 06:25:01 ubuntu sshd[459]: Accepted publickey for root from 123.45.67.89` → Successful SSH.

## Linux Login Failures

- **Log**: `/var/log/auth.log` or `/var/log/secure`.
- **Details**: No single event ID; varies by method/reason (bad username/password).
- **Explanation**: Indicates brute-force or unauthorized attempts. Examples: `Invalid user pi`, `Failed password for root`, `lightdm: authentication failure`. Source IPs help trace attackers.
- **Security Use**: Detect brute-force attacks.

## Windows Process Creation Logs

- **Event IDs**: 4688 (Security), Sysmon 1 (Microsoft-Windows-Sysmon/Operational).
- **Details**: 4688: Built-in, logs process name, command line, parent, user. Sysmon 1: Adds hashes, signatures; needs installation.
- **Explanation**: Sysmon provides richer data (e.g., hashes for malware checks), acting as lightweight EDR. Example: Unsigned `cmd.exe` in `C:\Temp` flags malware.
- **Security Use**: Detect malicious processes.
- **Example**: Sysmon 1, `cmd.exe /c malicious.bat`, SHA256 `abc123` → Suspicious.

## Linux Process Creation: Auditd

- **Log**: `/var/log/audit/audit.log`.
- **Details**: Built-in, logs file access, system calls, commands. Rule: `auditctl -a exit,always -F arch=b64 -S execve -k proc_create`.
- **Explanation**: Detailed but verbose, multi-line logs. Captures `execve` (process execution) for detecting attacker commands. Use `aureport` for summaries.
- **Security Use**: Monitor malicious commands.
- **Example**: `type=SYSCALL comm="whoami" exe="/usr/bin/whoami"` → Command execution.

## Linux Process Creation: Snoopy

- **Log**: `/var/log/auth.log`.
- **Details**: Install via `sudo apt install snoopy`. Logs user, session, command, directory.
- **Explanation**: Simpler than `auditd`, readable format. Detects suspicious commands (e.g., downloading attack tools). Bypasable but useful.
- **Security Use**: Monitor attacker reconnaissance.
- **Example**: `Dec 20 10:05:33 ubuntu snoopy[4550]: git clone https://github.com/rebootuser/LinEnum.git` → Reconnaissance.

## Windows Firewall with Advanced Security (WFAS)

- **Event IDs**: 5156 (Allowed), 5157 (Blocked), 5152 (Packet Blocked), 5154 (Listening).
- **Logs**: `pfirewall.log` (text, 32MB) or Security channel.
- **Fields**: Action, protocol, src/dst IP/port, process.
- **Explanation**: Ties network activity to processes, unlike network firewalls. Detects unauthorized connections (e.g., malware C2). Security channel easier for SIEM collection.
- **Security Use**: Track process-network activity.
- **Example**: 5157, `cmd.exe` blocked to `192.168.1.100:4444` → Potential C2.

## Linux iptables Firewall Logs

- **Log**: `/var/log/audit/ufw.log` (syslog).
- **Fields**: Action (e.g., `UFW ALLOW`), interface, src/dst IP/port, protocol, length.
- **Explanation**: Tracks allowed/blocked traffic. Inconsistent fields (e.g., `SYN`) complicate parsing. Useful for detecting scans or attacks.
- **Security Use**: Identify unauthorized traffic.
- **Example**: `Dec 20 07:32:33 ubuntu kernel: [UFW ALLOW] SRC=192.168.42.155 DST=192.168.42.2 PROTO=UDP DPT=53` → DNS query.

## Windows Object Access Auditing

- **Event IDs**: 4657 (Registry Modified), 4663 (Object Accessed), 4660 (Object Deleted).
- **Fields**: Subject, object, process, access type, change info (4657).
- **Explanation**: Tracks critical file/registry access (requires explicit auditing). Detects malware modifying system files or registry for persistence.
- **Security Use**: Monitor sensitive changes.
- **Example**: 4663, `student` accessed `C:\Windows\System32\malware.exe` → Suspicious.

## Service Creation: Windows Event ID 7045/4697

- **Event IDs**: 7045 (System), 4697 (Security, Win 10+ with “Audit Security System Extension”).
- **Fields**: Service Name, File Name, Service Account.
- **Explanation**: Logs new services, often used by malware for persistence. Suspicious paths (e.g., `C:\Temp\evil.exe`) or names flag issues.
- **Security Use**: Detect malicious services.
- **Example**: 7045, `EvilService` at `C:\Temp\evil.exe` → Malware.

## New Scheduled Task: Windows Event ID 4698

- **Event ID**: 4698 (Security, requires “Audit Other Object Access Events”).
- **Fields**: Task name, command, user.
- **Explanation**: Logs task creation, used by malware for persistence or lateral movement. Nested XML complicates parsing but provides details.
- **Security Use**: Detect malicious tasks.
- **Example**: 4698, `bob` schedules `calc.exe` as `mytask` → Suspicious.

## USB Plug and Play Events: Windows Event ID 6416

- **Event ID**: 6416 (Security, requires “Audit PNP Activity”).
- **Fields**: Device Name, VID/PID, port.
- **Explanation**: Logs USB insertions (e.g., Rubber Ducky). VID/PID identifies devices for allow list checks or attack detection.
- **Security Use**: Detect malicious USBs.
- **Example**: 6416, VID `0x090C`, PID `0x1000` (Silicon Motion USB) → Verify against allow list.

## New User Creation and Group Management

- **Event IDs**: 4720 (New User), 4732 (Local Group), 4728 (Global Group).
- **Explanation**: Tracks user creation and group changes, common for attacker persistence (e.g., admin group backdoors).
- **Security Use**: Identify backdoors, privilege escalation.
- **Example**: 4720, User `hacker` created → Potential backdoor.

## Windows Defender: Event ID 1006/1116

- **Event IDs**: 1006/1116 (Windows Defender/Operational).
- **Fields**: Malware name, file path.
- **Explanation**: Logs antivirus detections, critical for malware response if not using Defender ATP.
- **Security Use**: Track malware detections.
- **Example**: 1116, `Trojan:Win32/Malware` at `C:\Temp\evil.exe` → Isolate system.

## PowerShell Logs: Event ID 4104

- **Event ID**: 4104 (PowerShell/Operational, requires script block logging).
- **Details**: Logs decoded commands, noisy.
- **Explanation**: Captures PowerShell scripts, common in attacks. Detects obfuscated commands but not output.
- **Security Use**: Identify malicious scripts.
- **Example**: 4104, `Invoke-WebRequest -Uri http://malware.com` → Suspicious.

## Quick Reference Table

|**Event**|**Platform**|**ID/Log**|**Description**|
|---|---|---|---|
|Login (Success/Fail)|Windows|4624/4625|Successful/failed logins|
|RunAs|Windows|4648|User runs process as another account|
|Login|Linux|`/var/log/auth.log`|SSH/local logins, multi-line|
|Login Failure|Linux|`/var/log/auth.log`|Failed logins (bad user/password)|
|Process Creation|Windows|4688, Sysmon 1|Process execution, arguments, hashes|
|Process Creation|Linux|`auditd`, Snoopy|Detailed (auditd) or simple (Snoopy) logs|
|Firewall (WFAS)|Windows|5156/5157/5152/5154, `pfirewall.log`|Allowed/blocked connections|
|Firewall (iptables)|Linux|`/var/log/audit/ufw.log`|Allowed/blocked traffic|
|Object Access|Windows|4657/4663/4660|File/registry access, deletion|
|Service Creation|Windows|7045, 4697|New services, potential malware persistence|
|Scheduled Task|Windows|4698|Task creation, persistence/lateral movement|
|USB PNP|Windows|6416|USB device connections|
|User/Group|Windows|4720/4732/4728|New user or group changes|
|Defender|Windows|1006/1116|Malware detections|
|PowerShell|Windows|4104|Script commands, noisy|

---
# #Kerberos Kerberos ATT&DEF

## Kerberos Overview

- **Service**: Kerberos (primary Windows authentication protocol).
- **Components**: Authentication Service (AS), Ticket Granting Service (TGS).
- **Entities**: Client (user/device), Server (service), Key Distribution Center (KDC, Domain Controller).
## Kerberos Authentication Process

- **Concepts**:
    - **Ticket Granting Ticket (TGT)**: Issued by AS via AS-REP, allows client to request service tickets, encrypted with the krbtgt account’s key.
    - **Service Ticket**: Issued by TGS via TGS-REP, grants access to a specific service, encrypted with the service’s key.
    - **Client Master Key**: Derived from NTLM hash (user’s password hash), used in AS-REQ for initial authentication.
    - **Timestamp**: Included in tickets and authenticators to prevent replay attacks, ensuring freshness.
    - **krbtgt Account**: Special account on the Domain Controller, its password hash (NTLM hash) encrypts TGTs and is critical for Kerberos trust.

- **Process**
    - **Client Requests TGT (AS-REQ/AS-REP)**:
        - Client (user’s device) sends an **AS-REQ** to KDC’s Authentication Service (AS) to request a TGT.
        - The message contains the **client principal name** and requests the **krbtgt SPN**(krbtgt@ xyz.com), along with a timestamp encrypted using the client’s master key derived from the NTLM hash to prevent replay attacks.
        - AS verifies the NTLM hash (stored on the KDC) and responds with an **AS-REP**, containing the encrypted TGT. The TGT is encrypted using the **krbtgt** account’s NTLM hash.

		- **Monitoring**: This step logs the initial authentication attempt (Event ID 4768), critical for detecting compromised accounts or unusual IPs (e.g., external sources). Timestamps prevent replay attacks; invalid ones trigger failures.
    - **KDC Issues TGT**:
        - The TGT, delivered via AS-REP, allows the client to request service tickets from the TGS. It includes a timestamp and is encrypted with the **krbtgt** account’s key, ensuring only the KDC can issue valid TGTs.
        - TGT is time-limited (typically 10 hours) and tied to the user’s identity and session.

		- **Monitoring**: Anomalous TGT requests (e.g., from unexpected IPs or with tampered timestamps) may indicate stolen credentials or credential replay attacks. Compromise of the **krbtgt** account breaks Kerberos trust.
    - **Client Requests Service Ticket (TGS-REQ/TGS-REP)**:
        - Client presents the TGT in a **TGS-REQ** to KDC’s Ticket Granting Service (TGS) to request access to a specific service (e.g., FILESHARE01).
        - Includes a new timestamp and authenticator, specifying the desired service’s name/ID.
	        - **Authenticator**: Client Name, Timestamp, Checksum (optional), encrypted with session key
        - TGS validates the TGT (decrypted with **krbtgt** key) and responds with a **TGS-REP**, containing the encrypted service ticket if authorized. But KDC didn't ensure the client has authorized to access this service.

		- **Monitoring**: Logs (Event ID 4769) show which services are accessed, helping track lateral movement or unauthorized access attempts. Timestamps ensure the request isn’t replayed.
    - **TGS Issues Service Ticket**:
        - The service ticket, delivered via TGS-REP, is encrypted with the target service’s secret key (derived from its **NTLM hash**) and includes a timestamp.
        - Validates the client’s TGT and ensures secure, time-limited communication.

		- **Monitoring**: Suspicious service requests (e.g., an admin account accessing an unusual service) flag potential privilege escalation or compromise. Expired timestamps invalidate tickets.
    - **Client Uses Service Ticket**:
        - Client sends the service ticket (from TGS-REP) to the target service (e.g., file server), including a fresh timestamp in an authenticator.
        - Service decrypts the ticket with its NTLM hash-derived key, verifies the timestamp and authenticator, and grants access if valid.

		- **Monitoring**: Logs on the service host (Event ID 4624) show authentication, linking user activity to specific services for incident correlation.

## Kerberos Log Events

- **Event IDs** (Security channel, DC):
    - 4768: TGT requested.
    - 4769: Service ticket requested.
    - 4770: Service ticket renewed.
    - 4624: Service login (service host).
    - 4771: TGT pre-authentication failed.

## Event ID 4768: TGT Requested

- **Event ID**: 4768 (Security, DC).
- **Fields**: Account Name (`student`), Realm (`SEC450.COM`), User ID (SID), Service Name (`krbtgt`), Client Address (`10.0.5.100`), Result Code (`0x0` = success), Pre-Auth Type (2 = password), Encryption (`0x12`).
- **Explanation**: Logs initial TGT request. Detects compromised accounts (e.g., external IP), brute-force (non-zero (`0x0`) ( `0x18` → bad password `0x6` → client not found `0x19` → account locked) Result Codes), or misconfigurations (e.g., weak encryption `0x17` (RC4)). Filter `$` (computer accounts) for noise.

## Event ID 4769/4770: Service Ticket Requested/Renewed

- **Event IDs**: 4769/4770 (Security, DC).
- **Fields**: Account Name (`student@SEC450.COM`), Domain (`SEC450.COM`), Service Name/ID (`FILESHARE01$`), Client Address (`10.0.5.100`), Failure Code (`0x0` = success, `0x20` = expired).
- **Explanation**: Logs service ticket requests/renewals. Tracks service access, detects lateral movement (e.g., unusual services). Correlate with 4624. Filter `0x20` failures (informational).

## Logging in with Kerberos (Event ID 4624)

- **Event ID**: 4624 (Security, service host).
- **Fields**: Authentication Package (`Kerberos`, `NTLM`, `Negotiate`), Key Length (`0` for Kerberos), Package Name (`NTLM V1/V2`, `LM` for NTLM, blank for Kerberos).
- **Explanation**: Confirms Kerberos vs. NTLM in service logins. `Negotiate` prefers Kerberos but may use NTLM (check Key Length/Package Name). NTLM V1/LM flags legacy risks.

## Reference Table

| **Event**      | **Platform** | **ID/Log** | **Description**                            |
| -------------- | ------------ | ---------- | ------------------------------------------ |
| TGT Requested  | Windows      | 4768       | Kerberos TGT request (DC)                  |
| Service Ticket | Windows      | 4769/4770  | Service ticket requested/renewed (DC)      |
| Service Login  | Windows      | 4624       | Login on service host, check Kerberos/NTLM |
| TGT Failure    | Windows      | 4771       | TGT pre-authentication failed (DC)         |

---
# Log Collection, Parsing, and Normalization
### Understanding the Full Log Collection Pipeline:

  * Logs are created on hosts/appliances (e.g., Windows 4624, Linux syslog) as log sources.

  * Logs are transported to a log aggregator, which collects at high speed from multiple devices/formats and may scale with multiple hosts.

  * Logs move to storage, which indexes and stores them; storage may parse/enrich if aggregator doesn’t.

  * Parsing/enrichment cleans, normalizes, and adds context.

  * Search/reporting enables analyst queries on indexed logs.

  * Indexing/storage organizes logs for fast retrieval.

  * Alerting triggers actions (e.g., email on 4768 failure) based on rules.

**Flow:**
Log Sources → Collection → Aggregator → Parsing/Enrichment → Indexing/Storage → Search/Reporting → Alerting

### How Are Logs Transported from the Endpoint:

  * **Agent-Based**:
    * Dedicated process (OS, SIEM, third-party) collects/forwards logs.
    * Features: Filters (e.g., Event IDs), buffers, encrypts/compresses.
    * Examples: Windows Event Forwarding (WEF), Splunk Universal Forwarder.

  * **Agentless**:
    * Pulls via remote login/tools or pushes via scripts.
    * Examples: PowerShell, WMI.
    * Security Relevance: Quick but risky (data loss, poor config).

**Compare**: Agent = Secure (pros: reliable; cons: resource use), Agentless = Fast (pros: light; cons: loss).

### The Function of Log Aggregators:

  * Collects logs at high speed from multiple devices/formats.

  * May scale with multiple hosts for higher rates or geographical separation.

  * Optionally parses, cleans, enriches, or filters logs, outputting in standardized format to storage.

### Parsing, Indexing, Storage, Search, and Alerting:

  * **Parsing**: Parsing is the process of extracting meaningful data from raw log entries and breaking it down into a more structured format. Like extracts fields (e.g., `user`, `IP`) from logs; unparsed logs slow searches.

  * **Indexing**: Stores key fields in a database for fast retrieval.

  * **Storage**: Saves logs (SSD for hot, spinning disk for warm, archive for cold) with varied retention (e.g., 1 week firewall, 1 month IDS).

  * **Search**: Queries indexed logs; efficient with scoped searches (e.g., `logs=proxy AND user=sara`).

  * **Alerting**: Triggers actions (e.g., email) on rule matches.

### How Are Log Formats Converted and Parsed:

  * **Unstructured**:
    * Definition: Logs with a syslog header followed by a wildly varying message section, lacking predefined structure.
     - Issue: Cannot be automatically parsed; requires manual regular expressions for each possible message.
	- Challenge: Multiple programs logging to the same file with different structures complicates parsing.
	- Impact: Unreliable extraction due to optional data or format changes by developers, risking missed key data.

  * **Structured**:
    * CSV: `192.168.1.1,8.8.8.8,55001,53,udp` (compact, order-sensitive).
    * Key-Value: `source_ip=192.168.1.1,protocol=udp` (flexible).
    * JSON: `{source_ip:"192.168.1.1",protocol:"udp"}` (robust, nested, best).

  * **SIEM-Centric**:
    * CEF ArcSight: `CEF:0|JATP|Cortex|3.6.0.15|email|TROJAN_Zemot.CY|7|src=50.154.149.189`.
    * LEEF IBM QRadar: `LEEF:1.0|NXLog|in|3.0.1775|unknown|EventReceivedTime=2016-09-13 11:23:12`

### Log Enrichment and Correlation
- Definition: Process where a SIEM enhances a log after parsing by adding data not originally included to provide context.
- Example: Raw DNS Log: domain=xyzsite.com, query_type="A", source_ip=10.0.10.3.
    - Enriched: Adds resolved_ip=1.2.3.4, status=known_bad, age=5_days, user=john, role=admin.
- Purpose: Answers critical questions (e.g., is the site bad? who accessed it?) during alert triage without manual lookup.
- Benefit: Automates context addition, displayed with the original log, speeding up decision-making.
- **Importance of Parsing**: Essential prerequisite; unparsed logs prevent enrichment, hindering quick triage.

### What Is Normalization and Why Is It Important:

  * What: Renames disparate field names (e.g., `src_ip`, `sourceIP`) to a common term (e.g., `source_ip`).

  * How: Done at ingestion, post-process, or search time.

  * Why: Enables unified searches across sources; prevents confusion in investigations.

  * Example: Without: `src_ip=1.1.1.1 OR sourceIP=1.1.1.1`; With: `source_ip=1.1.1.1`.

#### Log Field Normalization or "Common Information Models":

  * Definition: Process of standardizing different field names (e.g., `src_ip`, `sourceIP`, `source.ip`) from various log sources into a common term (e.g., `source_ip`).

  * Problem: Varied naming across sources (e.g., IDS, firewall, NetFlow) complicates searches, requiring complex queries like `src_ip=1.1.1.1 OR sourceIP=1.1.1.1 OR source.ip=1.1.1.1`.

  * Solution: Renames fields during ingestion, post-process (as secondary field), or at search time, preserving original data.

  * Benefit: Enables unified searches (e.g., `source_ip=1.1.1.1` finds all traffic), reducing confusion.

#### Log Normalization: Categorization:

  * Definition: Assigns a category (e.g., `category:login`) to logs representing common events like logins.

  * Without Categorization:
    * Requires source-specific searches: Windows – `event_id=4624 OR event_id=4625 AND user:mike`; Linux – `"Started session for" AND user:Mike AND process:sshd`; plus cloud/appliance logs.

  * With Categorization:
    * Simplifies to `category:login AND user:mike`, finding all logins regardless of source.

  * Method: SIEMs use predefined categories/parsers or manual tagging (e.g., `tag=login`) if unsupported.

### Log Storage:

  * Definition: Final stage where logs are stored, varying by SIEM architecture, typically grouping similar logs (e.g., firewall, Windows, IDS).

  * Process: Logs are parsed, alerted, and acted upon at this stage; searching requires specifying storage

  * Impact: Unspecified searches scan all locations, making them inefficient and slow.

  * Retention Periods: Compliance-driven (e.g., 1 year for firewall logs); varies by log type.

  * Stages:
    * SSD (Hot): Fast, recent data on SSD-backed databases.
    * Spinning Disk (Warm): Slower, older data on spinning disks.
    * Archive (Cold): Offline, archived data, searchable only after reloading to the system.
    * Deletion: Removes logs per retention policy.

---
# File Contents and Analysis

### File Contents:

  A file is essentially a sequence of bytes, interpreted by the opening program to represent data like text (e.g., PowerShell script) or executables (e.g., `.exe`). The rendering varies— a PDF viewer turns bytes into a document, while a mismatch might yield gibberish—each type (e.g., docx, JavaScript) has unique traits and security risks, like embedded malware in PDFs.

  - **Analysis Tool**: Use `hexdump` to view bytes (offset left, hex middle, ASCII right if printable).
  - **Example**: A PDF starts with `%PDF-` (hex: 25 50 44 46 2d).
  - **Security Relevance**: Renamed extensions (e.g., malware as `.txt`) require byte-level checks.

---

- **Identifying a File**:

  If a host downloads a file from `http://mystery.com/x`, determining its type and danger is key. Extracted from a Wireshark PCAP, analysis is needed for unknown downloads or suspicious traffic.

  - **Methods**:
    - **Linux `file` Command**: Identifies type via byte patterns.
    - **Hexdump**: Checks "magic bytes" (signatures).
    - **Strings**: Finds printable clues or nested content.
    - **Sandbox/Dynamic Analysis**: Observes behavior in a virtual environment.
  - **Example**: `file` labels a PCAP extract as "PDF," `hexdump` confirms `%PDF-`, `strings` reveals URLs.
  - **Security Relevance**: Detects malicious files (e.g., phishing exploits).

---

- **Using the "file" Command**:

  The `file` command quickly identifies file types on Linux using a format library, ideal for extensionless or deceptive files. A `file *` on six samples might show A/F as Windows executables, B as Linux executable, C/D as PNG/SVG, and E as PDF.

  - **Text Files**: Labeled "ASCII text" unless a script (e.g., "Bourne-Again shell script").
  - **Security Relevance**: Fast triage, but complex files need deeper analysis.

---

- **Magic Bytes**:

  The `file` command relies on "magic bytes," unique start sequences identifying file formats, ensuring correct interpretation by reading programs.

  - **Examples**:
    - EXE: `4D 5A` (MZ)
    - ZIP/DOCX/XLSX/PPTX: `50 4B 03 04` (PK..)
    - GZ: `1F 8B`
    - PDF: `25 50 44 46 2d` (%PDF-)
    - RTF: `7B 5C 72 74 66 31` ({\rtf1)
    - PNG: `89 50 4E 47 0D 0A 1A 0A` (.PNG...)
  - **Insight**: ZIP and Office files share `PK..` as Office files are zip archives.
  - **Security Relevance**: Identifies types despite renamed extensions.

---

- **Nested Files**:

  The `file` command struggles with raw PCAP streams or embedded files, as it only checks the start. Phishing often hides zips in Word docs or PDFs.

  - **Issue**: Fails on uncut streams or embeds, needing manual magic byte checks.
  - **Context**: Common in phishing (e.g., zip in `.doc`).
  - **Tools**: `foremost`, `binwalk`, `scalpel` extract nested files by scanning all bytes.
  - **Example**: A `.doc` might show `PK` at 00015be0 with `rPiazmNwhJYpCOG.xml`.
  - **Security Relevance**: Nested malware requires extraction for analysis.

---

- **Polyglots**:

  Polyglot files are valid as multiple types, like an image that unzips to a RAR with text, based on magic bytes and program compatibility.

  - **Definition**: Valid as dual types (e.g., image and archive).
  - **Validation**: Relies on magic bytes, specs, and reader acceptance (e.g., `%PDF-`).
  - **Example**: A tweeted image unzips to a Shakespeare RAR.
  - **Security Relevance**: Rare but could mask malware.

---

- **Unicode and Encoding**:

  Unicode defines over 1.1 million characters as code points (e.g., A = U+41), with encoding determining byte conversion. This affects text display across languages.

  - **Encoding Schemes**: ASCII, UTF-8 (variable), UTF-16 (variable), UTF-32 (fixed).
  - **Example**: "学SEC450" (学 = U+5B66) in:
    - UTF-8: `e5 ad a6 53 45 43 34 35 30`
    - UTF-16: `5b66 0053 0045 0043 0034 0035 0030`
    - UTF-32: `00005b66 00000053 00000045 00000043 00000034 00000035 00000030`
  - **Insight**: UTF-8 varies length; UTF-32 wastes space with zeros.
  - **Security Relevance**: Wrong encoding (e.g., ASCII on UTF-8) garbles data, hiding threats.

---

- **What Are Strings**:

  Strings are continuous runs of printable characters within a byte sequence, mapped by encodings like ASCII (e.g., "SANS" = `[53 41 4E 53]`).

  - **Definition**: Ends at the first unprintable byte (e.g., `[00 01 02 03 74 65 73 74 04]` yields "test").
  - **Types**:
    - **Plaintext Files** (e.g., `.txt`, `.ps1`): All bytes printable, one long string.
    - **Binary Files** (e.g., `.exe`, `.jpg`): Mix printable and unprintable bytes.
  - **Tool**: Linux `strings` displays printable runs; useful for metadata or clues.
  - **Security Relevance**: Reveals embedded data without execution.

---

- **Strings Example**:

  Running `strings -n 10` on a Windows executable filters for strings of 10+ characters, revealing useful data amidst noise.

  - **Output**: Might include "This program cannot be run in DOS mode" (executable proof), "MSVBVM60.DLL" (Visual Basic hint), and "REATTACKED" (possible malware marker).
  - **Hexdump Contrast**: Non-printable bytes (e.g., first five lines) or short runs (e.g., "MZ") don’t appear in strings.
  - **Security Relevance**: Identifies file type and potential IOCs (e.g., malware strings).

---

- **Strings with Different Byte Orders and Encodings**:

  Strings vary by encoding and byte order, requiring multiple checks for accuracy.

  - **Options** (via `strings -e`):
    - `s`: Single-7-bit (ASCII, default)
    - `S`: Single-8-bit
    - `b`: 16-bit big endian
    - `l`: 16-bit little endian (UTF-16/UCS-2)
    - `B`: 32-bit big endian
    - `L`: 32-bit little endian
  - **Example**: `-e l -t x` on UTF-16 little-endian data shows different strings than ASCII.
  - **Insight**: ASCII misses UTF-16 (e.g., `0041 0042` as "AB" vs. single chars).
  - **Security Relevance**: Ensures detection across encodings.

---
# Identifying and Handling Suspicious Files

- **Safely Handling Malicious Files**:

  Analyzing malware safely prevents infection or data loss, using a virtual machine (VM) with a mismatched OS (e.g., Linux for Windows files) to block execution, requiring precise configuration.

  - **Rules for Analysis**:
    - Never use a critical system; use a disposable one.
    - Use a disconnected system or separate network.
    - Install a secure host OS (e.g., hardened Linux).
    - Analyze in a VM with OS mismatch (e.g., Linux for Windows malware).
  - **VM Process**:
    - Take a snapshot before analysis.
    - Move malware (e.g., encrypted zip) into VM.
    - Conduct analysis and revert to snapshot.
  - **Complex Part**: OS mismatch exploits incompatibility (e.g., Linux can’t run `.exe`), but cross-platform threats (JavaScript, PDFs) need Linux tools or sandboxes. Dynamic analysis (running malware) adds risk, needing VM monitoring.
  - **Security Relevance**: Contains damage; snapshots ensure recovery.

---

- **Moving Malicious Files**:

  Transporting malware risks execution or AV deletion, necessitating secure methods. Zipping with "infected" as a password obscures contents from AV, prevents opening, and warns others, a standard requiring precision.

  - **Risks to Avoid**:
    - Accidental clicking may execute malware.
    - AV can delete unobscured files.
    - Unlabeled files endanger others.
  - **Safe Method**:
    - Use `zip -e suspect.zip suspect.file -P infected` to encrypt.
    - AV can’t scan encrypted contents; filename signals danger.

---

- **Common Malicious File Types**:

  Nearly all files can be weaponized, but some are more frequent due to exploit ease, with complexity arising from less obvious formats.

  - **Executables**:
    - Windows/Linux: Programs (.exe), libraries (.dll), drivers.
    - PE formats (.acm, .ax, .cpl, .drv, .efi, .mui, .ocx, .scr, .sys, .tsp).
    - Installers (.msi, .msp), self-extracting (.sfx, .sea), Java (.jar).
    - Exploit OS or run malware.
  - **Scripts**:
    - OS-specific: .bat, .vbs, .ps1, bash, Office macros.
    - Multi-platform: JavaScript, Python, PowerShell.
    - Evade AV, run via cscript/wscript, hide in documents.
  - **Documents**:
    - Office (.doc, .xls pre-2007; .docx, .xlsx, .docm/.xlsm post-2007), RTF, PDF.
    - Use links, embeds, exploits, macros (blocked by default in Office 2203+).
  - **Other**: Pictures, videos, fonts, emails, shortcuts (.lnk) via reader exploits.
  - **Complex Part**: Obscure executables (e.g., .cpl) and nested threats (e.g., embeds in .doc) require deeper analysis.

---

- **Weaponizing Less-Commonly Evil File Types**:

  Benign files like images or fonts can become malicious via reader exploits, a rare but significant threat needing specific vulnerabilities or indirect methods.

  - **Examples**:
    - Pictures: CVE-2018-8475 (code execution on viewing).
    - Fonts: CVE-2018-1010 (exploit via webpage load).
    - Shortcuts (.lnk): CVE-2010-2568 (Stuxnet script execution).
    - Emails: CVE-2020-1349 (code via Outlook preview).
  - **Mechanism**: Targets reader software (e.g., Windows kernel for fonts) or embeds commands (e.g., .lnk with PowerShell).
  - **Complex Part**: Rarity and lack of AV flags make detection challenging; tools like `strings` or sandboxes are essential.

---

- **Indicators a File is Safe or Not**:

  Quick triage methods assess file safety, with complexity in interpreting results and handling false positives/negatives.

  - **Methods**:
    - **Hash Lookup**: Check VirusTotal for known malware (e.g., SHA256).
    - **Digital Signature**: Valid Authenticode suggests integrity (e.g., Microsoft-signed).
    - **Visual Inspection**: Spot links/macros in a safe VM or sandbox.
    - **Strings**: Detect anomalies (e.g., "MZ" in non-executables, URLs in PDFs).
    - **Script Analysis**: Check for obfuscation (random variable names).
    - **Sandbox Test**: Observe behavior (e.g., new processes, site contacts).
  - **Complex Part**: Hash false negatives (unknown files) or signature misuse (stolen certs) need context (e.g., submission date, developer trust).

---

- **Hashing**:

  Hashing quickly identifies known malicious files, using algorithms like MD5, SHA1, or SHA256 to create unique fingerprints.

  - **Process**:
    - Feed file into hashing algorithm (e.g., MD5=7E4E84B9D84E4AAD5B4AD4A5E6708C99).
    - Check hash on VirusTotal or similar databases.
  - **Characteristics**:
    - Produces true positives but can have false negatives.
    - Deny-list based; not a guarantee of safety.
    - Acts like a consistent "meat grinder" for data.
  - **Complex Part**: Unknown hashes may suggest new threats; submission date context helps (e.g., old files marked safe are more reliable).

---

- **Signatures**:

  Digital signatures enhance trust in programs, using Authenticode to ensure integrity and authenticity, though they’re not foolproof.

  - **Process**:
    - Creator gets a certificate from a CA.
    - Program hash is encrypted with a private key and appended with signature details.
    - User validates with a public key in the Trusted Publisher store.
  - **Benefits**:
    - Ensures file hasn’t been altered.
    - Indicates creator identity (e.g., Microsoft-signed is highly trusted).
  - **Complex Part**: Attackers can use stolen certificates (e.g., HermeticWiper) or weak hash collisions (e.g., MD5 in 2009), requiring vigilance.
  - **Security Relevance**: Adds credibility but needs verification.

---

- **Verifying Signatures with Sigcheck**:

  Sigcheck is a tool to validate Authenticode signatures, offering detailed file insights.

  - **Features**:
    - Verifies signature and hashes.
    - Shows developer details, entropy, and VirusTotal results.
    - Example: calc.exe flagged as "Unsafe" by one vendor (false positive).
  - **Usage**:
    - Run with flags (e.g., `-a` for version, `-h` for hashes, `-v` for VirusTotal).
  - **Complex Part**: False positives/negatives (e.g., calc.exe case) suggest sandbox follow-up.
  - **Security Relevance**: Quick, reliable signature check.

---

- **Does Digitally Signed Mean Safe?**:

  Signed files aren’t guaranteed safe; attackers can exploit certificates or collisions.

  - **Attack Methods**:
    - Own certificate: New, unknown developer.
    - Stolen certificate: e.g., HermeticWiper (2022) used Hermetica Digital Ltd.’s.
    - Hash collision: Possible with weak MD5 (e.g., 2009 demo), rare with SHA256.
  - **Complex Part**: Stolen keys (e.g., 189 signed malwares in 2017) and AV misclassification require context checks.
  - **Security Relevance**: Highlights need for trust verification.

---

- **Investigation via Visual Inspection**:

  Visual inspection reveals document threats, but safety requires controlled environments.

  - **Method**:
    - Open in a safe VM or sandbox for screenshots.
    - Use online tools (e.g., malwr.com) if private analysis isn’t needed.
  - **Complex Part**: Unknown exploits or links need sandboxing to avoid infection.
  - **Security Relevance**: Quick spam detection with minimal risk.

---

- **Detecting Malicious Scripts**:

  Scripts can be identified as malicious through minimal code or obfuscation.

  - **Indicators**:
    - Minimal code (e.g., downloads from odd domains).
    - Obfuscated variables (unreadable mess via `strings` or `cat`).
  - **Complex Part**: Obfuscation hides intent from AV; context (e.g., domain trust) is key.

---

- **Files that Contribute to Malicious Behavior**:

  Files like pictures can indirectly support malware via hidden commands.

  - **Mechanism**:
    - Malware checks known locations (e.g., social media) for photos.
    - Extracts C2 data using steganography or metadata (e.g., IPs, URLs).
  - **Detection**:
    - Use `strings` to find code in metadata.
  - **Complex Part**: Steganography is hard to detect; metadata misuse (e.g., Trend Micro memes) needs tool support.
  - **Security Relevance**: Identifies indirect threats.

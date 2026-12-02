---
title: "SANS 504.1 — Incident Response Summary"
date: "2024-11-21"
tags:
  - "SANS"
  - "Incident Response"
  - "DFIR"
  - "Memory Forensics"
note: "Incident response phases, live examination, network and memory investigations, and malware triage from SANS 504.1."
dir: auto
---

## Incident Response
Any organization will be compromised and the most of them don't even realize it sometimes for years, so the problem isn't waiting until you're compromised, but how you can quickly detect the incident and response effectively. It's important to understand the tactics, technique, and procedures (TTPs) threat actors use, The terms 'incident handling' (management) is about non-technical aspects, but incident response is about technical component of dealing with incident.

### Argous Corporation Incident
On Tuesday morning at 9 am, the system administrator notifying some odd traffic on corporate CRM server. specifically, see TCP port **4444** listening and the don't remember seeing it before
The team members responds and finds a process listening on TCP port 4444 called "Office_remoter.exe", and also observe a process called "Office_Techneter.exe" which makes periodic outbound connections to the **"Microsoft social.technet.microsoft.com"**
over TCP/443.

**Reconnaissance**
The first activity performed was Reconnaissance. the threat actor scanned publicly accessible address and space of the Argous and discovered the firewall, the CRM web app and other servers on the DMZ. the threat actor didn't take many steps to be stealthy, they did use a VPN to obscure their IP address, **But the network admin ignored the firewall alerts assuming they were random scans, and there was no threat intelligence about known malicious IPs.**

**Scan and Exploit Web app**
After scan phase Green Penguin found two vulnerabilities 'RFI and Command injection', those vulnerabilities allowed Threat actors to load custom PHP page and run arbitrary commands without needing to log into the web app. **Argous mistake occur when they decided to ignore fixing the vulnerability that discovered by penetration testing team and focus the effort on their project**

**Pivot and Internal Scanning**
Argous made the first mistake in this phase by setting up a dual-homed host that had both a public and a private IP address. This was done so that both remote and local employees could access the CRM application. However, a threat actor installed a proxy that listened on TCP port 444 and forwarded traffic to the internal network. The second mistake was that the IT staff lacked internal monitoring, relying solely on a properly configured firewall to block potential threats.

**Lateral Movement**
After conducting reconnaissance and scanning the internal network, the threat actor discovered hashed usernames and passwords in the CRM application's database. After cracking the passwords, they noticed that users had reused their domain passwords. One of the accounts they found belonged to a database administrator, who also had local administrator privileges on the database server.

**Domain Password Access and Pivoting**
During their reconnaissance and scanning, the threat actor found a local account named 'AssetMgtAcct'. They downloaded NT hashes from the database memory and cracked the password offline. After obtaining administrator privileges for all machines on the local network, they downloaded additional malware onto other systems to escalate their privileges and gain access to the domain controller. The malware sent beacons back to a known malicious IP address. Green Penguin also deployed a secondary listener on an internal file server, as a backup in case they lost access to the domain controller and needed to regain it.

**Establishing Persistence, Command and Control**
After the incident responders killed two proccess on the CRM server, Office_Remoter (the proxy), and Office_Techneter (the C2 channel), the threat actor still had malware on three other system and the backdoor and reverse connection from the domian controller was still active, so the mistakes:
1. the argous failed to add filter for incoming traffic to TCP port 4444
2. didn't scan the rest of the network for relevant indicators of compromise

## Six-Step Incident Response Process
#### 1. Preparation
1. Internal visibility is key, you want to make sure you have the ability to see what is going on both at the network and on the systems, and it's important to have someone review any collected logs.
2. Must having recovery procedures, when you deal with rootkit one of the most efficient ways to recover is to wipe the disk, You can't do this without procedures and without backups.
#### 2. Detection
1. Several possible sources can be detect such as firewall, IDS and host logs
2. third-party notification, this is when a third party notification
3. Must verify there's an incident or false positive, sometimes require a full forensic examination
4. After verifying, the next step is start triaging, there's several aspects such as type of incident, what is involved and importance business executives.
#### 3. Scoping
1. Once threat actors is behind the firewall, they move throughout a network to other systems
2. It's difficult to determine where the threat actors are in an organization's network
3. Not uncommon to find new IOCs during an incident, which means more scans of the enterprise and potentially more compromised systems.
#### 4. Containment
1. Failure to perform proper scoping leads to improper containment
2. some of containment activity:
	1. Isolating a system, whether physically unplugging the network cable (and plugging it into a small hub or switch) or placing the host on its own private VLAN.
	2. Patching systems to make sure the threat actors cannot get onto them.
	3. Removing backdoor processes, accounts, and other remote access mechanisms.
	4. Applying filters to routers and firewalls.
	5. Changing entries in DNS so hosts are at a new IP address (if malware is designed to attack by IP rather than host name).
3. Containment broke into multiple stage such as for business reasons or evidence collection
#### 5. Eradication
1. Eradication is different from containment, containment is about undoing the threat actor actions, eradication is about removing them
2. Examples for eradication activity :
	1. Restoring systems from trusted backups (which implies backups are available).
	2. Removing threat actor backdoor processes, accounts, etc.
	3. Performing a vulnerability assessment and patching vulnerabilities (opportunities) a threat actor could have taken advantage of, but did not.
#### 6. Recovery
1. **Rebuilding systems**: The most reliable way to recover from a compromised system is to rebuild it, avoiding hidden backdoors.
2. **Temporary containment**: Short-term measures (e.g., killing processes, changing passwords) can buy time for rebuilding if the system can't be taken offline.
3. **Off-hours restoration**: Restoring systems during off-hours allows better monitoring but extends downtime, which could impact business operations.
4. **Business considerations**: Incident response decisions must balance technical recovery and minimizing business disruption to ensure recommendations are followed.
#### 7. Remediation
1. **Containment** refers to short-term actions taken to limit the immediate impact of an incident (e.g., changing a weak password).
2. **Remediation** is about fixing the root cause of the incident by asking "why" and "how" it occurred to prevent future incidents, such as identifying why weak passwords were allowed or why policies were not enforced.
#### 8. Post-Incident
1. **Final Incident Report**: As the incident moves toward closure, a comprehensive report should be developed. This report may contain both high-level summaries (for non-technical stakeholders) and technical details. Public breach reports, like the Mimecast breach, offer examples of how incidents are documented for broader audiences.

2. **Timing for Security Upgrades**: The best time to request security infrastructure upgrades is right after an incident, as awareness and momentum are high.

3. **Follow-up Review Meetings**: To maintain focus on improvements, schedule follow-up reviews 30, 60, or 90 days after the incident to assess implemented fixes and ensure no further compromise has occurred.!

## Digital Investigation
#### **Investigation Technique**
1. **Note Taking**
2. **Data Reduction**
	1. Ignoring files that match hash databases of known good files
	2. Highlighting files that match hash databases of known malicious files
	3. Using tool-specific filtering mechanisms, such as Procmon filters
	4. Using incident-specific knowledge to focus on artifacts and information of interest
3. **Encoded Data**
	1. CyberChef is a web-based tool by GCHQ that simplifies data transformation and encoding/decoding operations through a drag-and-drop interface.
4. **Pivoting**
	1. Pivoting in an investigation refers to using a piece of data, like an IP address, as a lead to uncover more information, expanding the scope by searching for related indicators across systems, and it can be applied repeatedly throughout the investigation.
5. **Timeline Formation**
	1. Not all evidence will have timestamps: shell history files, registry values.
	2. Clock skew, Differences in system times can distort timelines; use NTP for synchronization.
	3. **Artifact Timelines**: This timeline compiles entries directly from evidence, usually metadata generated indirectly by system activities.
	4. **Event Timeline**: Event timelines capture high-level activities based on interpreting artifact data
		1. It's like looking at network traffic, seeing the SYN, SYN-ACK, ACK three-way handshake and thinking a TCP connection started. The packets are like the artifact entries (low level) the TCP connection start is like the event (high level).

## Live Examination
#### Examining Processes
To examine processes on Windows, users commonly rely on the Task Manager GUI and the `tasklist` command-line tool. However, `Get-Process` command provides access to detailed information about running process
**To list all running processes briefly**:
```powershell
Get-Process
```

**To view detailed information for each process**:
```powershell
Get-Process | Format-List *
```

**To focus on specific fields** (such as the process name, ID, and CPU usage):
```powershell
Get-Process | Select-Object Name, Id, CPU
```

**To filter a specific process by its ID**:
```powershell
Get-Process -Id <ProcessID> | Select-Object Name, Id, CPU
```

**To search for a specific process by name** (using a partial match):
```powershell

Get-Process | Where-Object { $_.Name -like '*acrobat*' } | Select-Object Name, Id
```

With `Get-Process`, you can also detect PowerShell processes that might be running encoded commands. This can help identify potentially suspicious activity when examining processes in a live system.
#### Identifying Suspicious Processes
1. **Unrecognized Process**: If the process is unfamiliar or new to the system, it might be worth investigating further. This requires knowledge of typical system processes.

2. **Random or Obfuscated Name**: Processes with names that appear random, pseudo-random, or nonsensical are often indicators of malware, as attackers may use this technique to evade detection.

3. **Non-Standard Location**: Legitimate programs running from unexpected directories (e.g., `cmd.exe` running from a non-standard path) can indicate a potential compromise.

4. **Suspicious Parent-Child Relationship**: Some processes that spawn other processes may signal malicious activity. For example, if `lsass.exe` spawns `cmd.exe`, this is unusual and may suggest credential theft or privilege escalation attempts.

5. **Suspicious Network Activity**: Processes connecting to known malicious IP addresses, domains, or using unusual protocols or ports, are often linked to command and control (C2) activity.

6. **Encoded Commands**: Processes, especially PowerShell, using Base64-encoded commands can be suspicious, as encoding is often used to obfuscate malicious instructions.

7. **Other Anomalies**: Look for any processes or artifacts (e.g., registry entries, scheduled tasks) that point to patterns identified as indicators of compromise.
#### Examining Network Usage
1. Show all listening and active TCP and UDP ports:
   ```powershell
   C:\> netstat -na
   ```

2. Show Process ID (PID) for each TCP/UDP port:
   ```powershell
   C:\> netstat -nao
   ```

3. Show the executable name and DLLs for each connection (requires admin privileges):
   ```powershell
   C:\> netstat -naob
   ```

4. Automatically refresh every 5 seconds:
   ```powershell
   C:\> netstat -naob 5
   ```

5. Display current Windows Firewall profile settings:
   ```powershell
   C:\> netsh advfirewall show currentprofile
   ```

#### Identifying Suspicious Network Activity
- **Unexpected Activity**: Processes behaving unusually, like **Notepad connecting to port 80** or services making repeated outbound connections.

- **Anomalous Patterns**: Activity out of place for the time or environment, such as **after-hours traffic**, **long HTTP sessions**, or **frequent small beacons**.

- **Technique Indicators**: Traffic on ports tied to known attack methods, like **SMB (ports 135–139, 445)** for lateral movement.

- **Malicious Hosts**: Connections to known bad IPs or domains, which could signal compromised processes or malware communication.
#### Examining Services
1. **Open Services Control Panel**: Opens the GUI for managing services, allowing you to start, stop, or configure services.
   ```powershell
   C:\> services.msc
   ```

2. **List Running Services**: Shows all currently running services on the system.
   ```powershell
   C:\> net start
   ```

3. **Detailed Service Status**: Displays detailed status information for each service, including state and dependencies.
   ```powershell
   C:\> sc query | more
   ```

4. **Map Services to Running Processes**: Lists services associated with each running process, helping identify which processes are tied to specific services.
   ```powershell
   C:\> tasklist /svc
   ```

#### Examining Registry ASEPs
Windows has many registry and file locations that can be used to start software without a user taking a specific action such as double-clicking on a program's icon. These locations are called **Autostart Extensibility Points** (ASEPs). Some sites also refer to these as Autostart Entry Points.
### Common Registry Keys Used by ASEPs:
1. **HKLM\Software\Microsoft\Windows\CurrentVersion\Run**
2. **HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce**
3. **HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnceEx**
These registry keys are frequently used by both legitimate software and malware to start programs automatically when Windows boots or when a user logs in.

**Check values directly for a specific key**:
```powershell
C:\> reg query HKLM\Software\Microsoft\Windows\CurrentVersion\Run
```

#### Unusual Accounts
When examining a system live, check local user accounts and groups to ensure only authorized users and administrators are present:

1. **Local User Accounts**
   - Use `lusrmgr.msc` to view users in a graphical interface or run `net user` in Command Prompt. Confirm that all accounts are legitimate and authorized.

2. **Local Groups**
   - Run `net localgroup` to list all system groups, and for specific details, use `net localgroup [GroupName]`, such as `net localgroup Administrators`, to view members. Focus on groups with administrative privileges to ensure no unauthorized users have been added.

#### Unusual Scheduled Tasks
Look for unusual scheduled tasks Especially those that run as SYSTEM, as a user in the
Administrators group, or have a blank username

## Network Investigations
1. **Analyzing Packet Captures**
	1. Analysis can be done offline
	2. Encryption can pose problem by restricting the understanding you can gain from inspecting packets
	3. application layer protocols like SMB can provide valuable insight into what an attacker did
	4. Pcap, pcapng are two commonly used formats, pcap is an older format. pcapng has advanced features
2. **tcpdump**
	1. performs basic protocol analysis like (TCP, UDP,ICMP)
	**common command:**
	1. **interface selection:**
		1. `tcpdump -i eth0`
	2. **Writing to a file**: Use `-w` followed by a filename to save captured packets to a file
		1. `tcpdump -i vmnet42 -w output.pcap`
	3. **Reading from a file**: Use `-r` followed by the filename to read packets from a file
		1. `tcpdump -r packets.pcap`
	4. **Avoiding name resolution**: Using `-nn`  it disables both IP and port name resolutions, ensuring that only the numeric values are shown
		1. `tcpdump -nnr packets.pcap`
3. **BPF (Berkley Packet Filters)**
	1. The **Berkley Packet Filter (BPF)** syntax used in **tcpdump** is a powerful and flexible way to filter network traffic based on specific conditions.
	 **BPF Examples Summary**
	1. **All Traffic to/from an IP**:
		    - `host 8.8.8.8` – Captures traffic to or from IP `8.8.8.8`.
	2. **Traffic Originating from an IP**:
		    - `src host 8.8.8.8` – Captures traffic where `8.8.8.8` is the source.
	3. **Exclude Traffic from an IP**:
		    - `not src host 8.8.8.8` – Captures all traffic except packets from `8.8.8.8`.
	4. **Filter ICMP Traffic from an IP**:
		    - `icmp and (src host 8.8.8.8)` – Captures ICMP traffic with `8.8.8.8` as the source.

## Memory Investigation
#### Volatility
Volatility is a **Python-based framework** for memory analysis, released in 2007. To avoid conflicts, users commonly set up a **virtual environment** for running Volatility. This ensures all dependencies are isolated and configured correctly.

**Setting Up Volatility**:
- Use a virtual environment (`venv`) to isolate dependencies.
    - Unix: `source venv/bin/activate`.

**Using Volatility**:
+ `./vol.py -f image --profile profile plugin`.
	+  `-f`: Specify the file to analyze.
	- `--profile`: Define the OS profile for analysis.
	- `plugin`: Choose a plugin for specific tasks

**Volatility Plugins**:
Volatility has plugins that analyze the three major operating system, Many of the plugins are focused on listing different aspects of the image such as, processes, network connections. Some plugins will do more than just list like extract 'exe' files from memory.

**ImageInfo Plugin**:
The **imageinfo** plugin in Volatility scans memory images and provides details about the image, including the collection date, time, and suggested operating system profiles. However, its OS version suggestions may not always be accurate, which could impact Volatility's performance when analyzing memory captures. Instead of relying solely on imageinfo, it is recommended to:

1. **Gather OS version information directly from the live system** using:
   - `ver` or `systeminfo` commands on Windows to retrieve the OS version.
   - Example:
     ```powershell
     C:\Users\Administrator> ver  
     Microsoft Windows [Version 10.0.19041.0]
     ```

2. **Determine the correct profile in Volatility**:
   - Run `python vol.py --info` to list available profiles.
   - Match the live system's OS version to a compatible Volatility profile.
   - Example:
     ```shell
     $ python vol.py --info | grep 19041  
     Win10x64_19041 - A Profile for Windows 10 x64 (10.0.19041.0 / 2020-04-17)  
     Win10x86_19041 - A Profile for Windows 10 x86 (10.0.19041.0 / 2020-04-17)
     ```

3. If no exact profile matches the OS version:
   - Use the closest matching profile cautiously, keeping an eye out for errors in Volatility's output.
   - Regularly check for updates to Volatility or consider transitioning to Volatility3 for better compatibility and newer features.

**Listing Processes Plugin**:
The **pslist** plugin in Volatility is used for analyzing memory images to list active processes at the time of the memory capture. It operates similarly to live system tools like `tasklist` .

**Parent and Child Processes Plugin**:
The **pstree** plugin in Volatility provides a visual representation of the parent-child relationships among processes, helping to identify unusual or malicious activity in a memory image.

**Scanning for Network Connections Plugin**:
The **netscan** plugin in Volatility scans memory for network-related data structures, identifying **active connections**, **listening ports**, and even **closed sockets** that may still have remnants in memory.

**UserAssist Plugin**:
The **UserAssist** registry keys in Windows track information about GUI-based applications launched by a user. These entries are stored in the **`ntuser.dat`** file of each user profile, which is part of the Windows Registry

**Key Information Extracted by UserAssist Plugin**
1. **Program Path**: The full path of the program that was run.
2. **Run Count**: The number of times the program was executed.
3. **Focus Count**: How often the program's window gained focus.
4. **Time Focused**: The duration the program was actively in focus.
5. **Last Run Time**: Timestamp of the most recent execution.
6. **Raw Data**: Hexadecimal representation of the underlying registry data.

**Process Command Line Plugin**:
The **cmdline** plugin in Volatility retrieves and displays the command-line arguments used to start each process from the memory image.

**Core Steps in Memory Investigations**
1. **Identify the Event of Interest (EOI):**
    - The analysis begins by focusing on a specific EOI, such as:
        - A **suspicious process**.
        - A **suspicious network listener**.
        - A **suspicious program**.
2. **Choose the Relevant Plugins:**
    - Depending on the EOI, select the appropriate Volatility plugins:
        - **Suspicious Process**:
            - Start with `pslist` to view active processes.
            - Use `pstree` to see the process hierarchy.
        - **Suspicious Network Listener**:
            - Begin with `netscan` to examine active and closed connections.
            - Cross-reference with `pslist` and `pstree` to identify the associated process.
        - **Suspicious Program**:
            - Use `userassist` to find execution history.
            - Apply `cmdline` to view command-line arguments used.
            - Investigate further with `pslist` and `pstree`.
3. **Use Supplementary Plugins for Deeper Analysis:**
    - **Registry Analysis**:
        - Use `hivelist` and `printkey` to explore registry data.
    - **Service Analysis**:
        - Leverage `svcscan` to identify running services.
    - **DLL Analysis**:
        - Utilize `dlllist` to view libraries loaded by each process.
    - Explore other plugins using `vol.py --info` for additional context.

## Malware Investigations
1. **Online Analysis Sites**:
	1. **VirusTotal**:
		1. 1.Allows users to upload files for analysis through multiple antivirus/antimalware scanners.
		2. Uploaded specimens are quickly shared with antivirus vendors.
		3. Users should be cautious, as direct access to these uploaded specimens can be purchased by others.
	2. **Hybrid Analysis**:
		1. Enables users to upload specimens and select a virtual machine environment (Windows 7, 8.1, or 10) to observe how the software behaves.
		2. Offers the option to keep the specimen private or share it with registered security researchers
2. **Basic Attributes**:
	1. To calculate the MD5 hash on windows
		1. `certutil -hashfile file MD5`
	2. On Linux, and can also replace MD5 with SHA1
		1. `md5sum file`
	3. To Extracts and displays both ASCII and 16-bit little-endian Unicode strings, On Windows.
		1. Use the Sysinternals **strings utility**
		2. On Linux, To view little-endian.
			1. `strings -e l file`
		3. Or big-endian.
			1. `strings -e b file`
		4. To view ASCII
			1. `strings file`
3. **Snapshot vs. Continuous Recording**:
	1. **Snapshot**
		1. **Advantages**:
			1. Straightforward and efficient for identifying major changes.
		2. **Limitations**:
			1. May miss transient activities, such as files created and deleted between snapshots.
	2. **Continuous Recording**:
		1. **Advantages**:
			1. Capture more details, including temporary activities like file creation and deletion.
		2. **Limitations**:
			1. Large volumes of data can be overwhelming to analyze.
4. **Regshot**:
	1. Regshot is a tool used for malware analysis that captures and compares the state of a system's **registry** and optionally the **file system** at two distinct points in time. It generates a detailed report summarizing changes, including added, removed, or modified registry keys and files.
5. **Process Monitor**:
	1. Process Monitor provides powerful filtering and summarization tools to analyze system activity. It can show summaries of registry, file, and network operations, and display distinct entries for each.
6. **Process Tree**:
	1. The **Process Tree** feature visualizes parent-child process relationships, including terminated processes, with detailed information like start times and command-line arguments. This is especially useful for tracking malware behavior, which Task Manager can't do, as it only shows active processes.
7. **Analyzing Code**:
	1. Malware code analysis involves understanding the programming language and using tools like **IDA Pro** (a paid, feature-rich disassembler and debugger) and **Ghidra** (a free, open-source alternative by the NSA). Both tools support decompilation and debugging, but require a strong understanding of processor architectures and APIs.

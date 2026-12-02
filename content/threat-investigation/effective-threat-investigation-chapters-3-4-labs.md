---
title: "Effective Threat Investigation — Chapters 3 & 4 Labs"
date: "2026-10-26"
tags:
  - "Threat Investigation"
  - "Windows"
  - "Splunk"
  - "PowerShell"
  - "Active Directory"
note: "Hands-on Mordor dataset labs for Windows authentication, privilege escalation, process execution, and PowerShell investigation."
dir: auto
---

# Scenario (Mordor-dataset) — Windows Authentication, Privilege Escalation & PowerShell Investigation

## Scenario - 01

You are a SOC Analyst investigating suspicious activity in the `mordor-apt29` Splunk index.

An alert has identified potentially malicious PowerShell execution associated with the domain account `DMEVALS\pbeesly`. The available telemetry includes Windows Security events, Sysmon events, and PowerShell logs.

The account may have participated in multiple logon sessions across different hosts and time periods. The relationship between the observed authentication events, privilege assignments, process execution, and subsequent activity has not yet been established.

Your task is to investigate the account's activity and reconstruct the incident using the available evidence.

## Investigation Objectives

1. Identify the account's relevant authentication activity.
2. Establish the associated hosts, logon sessions, and Logon Types.
3. Investigate privilege assignments and determine their relationship to the relevant sessions.
4. Reconstruct suspicious process execution and parent-child relationships.
5. Investigate relevant file, registry, and process-access activity.
6. Correlate PowerShell execution and network connections with the appropriate processes and sessions.
7. Identify relevant account or group changes.
8. Build a chronological timeline and assess the evidence.

## Environment

- **Dataset:** APT29 Day 1 — `apt29_evals_day1_manual.zip`
- **Splunk index:** `mordor-apt29`
- **Account of interest:** `DMEVALS\pbeesly`
- **Available telemetry:** Windows Security, Sysmon, PowerShell, and other collected Windows events.

## Required Deliverable

Submit an investigation report containing:

- **Authentication:** Relevant logons, hosts, timestamps, Logon Types, and source information.
- **Session mapping:** The sessions you identified and the evidence connecting them to the account.
- **Privilege context:** Relevant privilege-assignment evidence.
- **Process investigation:** Suspicious executables, command lines, parent-child relationships, and associated sessions.
- **Access activity:** Relevant object-access and process-access evidence.
- **PowerShell and network activity:** Findings correlated with the appropriate processes.
- **Timeline:** A chronological reconstruction of the observed activity.
- **Verdict:** Benign, suspicious, potentially malicious, or inconclusive.
- **Confidence and limitations:** Supporting evidence, unresolved correlations, and telemetry gaps.

## Rules

- Do not assume every event involving the account belongs to the same session or incident.
- Do not assume a Logon ID identifies the account across different hosts.
- Support process and session correlations with appropriate identifiers and timestamps.
- Distinguish observed facts from hypotheses.
- Do not use external walkthroughs or pre-existing solutions.

**Your task:** Investigate `DMEVALS\pbeesly` from the available telemetry and reconstruct the incident without being given the relevant Logon IDs or process identifiers in advance.

---
# Write-up — Scenario 01

## Windows Authentication, Process Execution, and Persistence Investigation

### 1. Objective

The objective of this investigation is to trace the activity associated with the `pbeesly` account, starting with successful and failed logons, then correlating authentication sessions with special privileges, process execution, object access, registry activity, and network connections.

The investigation focuses on identifying suspicious behavior and building a timeline from the available Windows Security and Sysmon events.

**Environment:** Splunk
**Index:** `mordor-apt29`
**Primary account:** `DMEVALS\pbeesly`
**Investigation date:** October 23, 2026

---

## 2. Authentication Investigation

### 2.1 Identify successful and failed logons

I started by searching for successful logon events (4624) and failed logon events (4625).

```spl
index="mordor-apt29" (EventID=4624 OR EventID=4625)
| table _time host EventID TargetUserName TargetDomainName TargetLogonId SubjectUserName SubjectLogonId LogonType IpAddress Status SubStatus
| sort 0 _time
```

This query provides an initial overview of authentication activity, including the target account, logon type, source IP address, and failure codes when available.

During the initial review, I identified network logon activity associated with `pbeesly` and the source IP `10.0.1.4`.

### 2.2 Pivot on the source IP address

To narrow the investigation, I filtered the authentication events to the identified IP address.

```spl
index="mordor-apt29" (EventID=4624 OR EventID=4625) IpAddress="10.0.1.4"
| table _time host EventID TargetUserName TargetDomainName TargetLogonId SubjectUserName SubjectLogonId LogonType IpAddress Status SubStatus
| sort 0 _time
```

The results showed authentication events involving two account names:

- `SCRANTON$`
- `pbeesly`

The `$` suffix typically identifies a computer account in an Active Directory environment. However, the source IP alone does not establish whether these events represent the same user activity or a direct relationship between the accounts.

I therefore continued investigating `pbeesly` separately.

### 2.3 Identify the logon patterns for pbeesly

I searched for successful and failed authentication events associated with the account.

```spl
index="mordor-apt29" (EventID=4624 OR EventID=4625) TargetUserName="pbeesly"
| table _time host EventID TargetUserName TargetDomainName TargetLogonId LogonType IpAddress Status SubStatus
| sort 0 _time
```

The results contained:

- 8 successful logons with Logon Type 2.
- 2 successful logons with Logon Type 10.
- 20 successful logons with Logon Type 3.
- 13 successful logon events without a recorded source IP address.

These counts describe the observed results of the initial search and should not be interpreted as 30 separate interactive sessions. The same account can create multiple logon sessions, and the meaning of each event depends on its context.

The relevant logon types are:

| Logon Type | Meaning                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| 2          | Interactive logon, such as a local console session.                        |
| 3          | Network logon, commonly associated with access to a remote resource.       |
| 10         | RemoteInteractive logon, commonly associated with Remote Desktop Services. |

The missing IP addresses are not necessarily evidence of suspicious activity. Some authentication events do not contain a useful remote address.

To understand the remote interactive sessions more precisely, I pivoted on Logon Type 10.

### 2.4 Investigate Remote Desktop logons

```spl
index="mordor-apt29" EventID=4624 TargetUserName="pbeesly" LogonType=10
| table _time host TargetDomainName TargetUserName TargetLogonId TargetLinkedLogonId IpAddress LogonProcessName AuthenticationPackageName
| sort 0 _time
```

The results showed a logon session with Logon ID `0x13069a` and a linked logon ID of `0x1305dc`.

These identifiers became important pivots for the subsequent privilege and process investigations.

**Important distinction:** A Logon ID identifies a logon session on a particular Windows system. A linked Logon ID can connect related sessions, but it does not mean that both IDs are interchangeable. The events must be correlated using their actual session identifiers and host context.

---

## 3. Special Privileges and Session Correlation

### 3.1 Identify special privileges

I searched Event ID 4672, which records special privileges assigned to a new logon.

```spl
index="mordor-apt29" EventID=4672
| eval LogonID=lower(SubjectLogonId)
| search LogonID="0x13069a" OR LogonID="0x1305dc"
| table _time host EventID SubjectUserName SubjectDomainName SubjectLogonId PrivilegeList
| sort 0 _time
```

The `eval` command normalizes the Logon ID to lowercase so that comparisons are consistent.

```spl
| eval LogonID=lower(SubjectLogonId)
```

The results showed special-privilege activity associated with Logon ID `0x1305dc`.

This is relevant because special privileges can provide capabilities beyond those of a standard user. However, Event ID 4672 does not, by itself, prove privilege escalation or malicious activity. The actual privileges, account context, and surrounding events must be examined.

### 3.2 Correlation finding

The authentication investigation identified two related session identifiers:

- `0x13069a` — the Remote Desktop logon session.
- `0x1305dc` — the linked session associated with the observed special-privilege event.

I used both IDs in subsequent queries to avoid overlooking related activity.

---

## 4. Process Execution Investigation

### 4.1 Search process creation events

Next, I searched Event ID 4688 to identify process executions associated with either session.

```spl
index="mordor-apt29" EventID=4688
| eval LogonID=lower(SubjectLogonId)
| search LogonID="0x13069a" OR LogonID="0x1305dc"
| table _time host SubjectUserName SubjectDomainName SubjectLogonId NewProcessName ProcessName CommandLine
| sort 0 _time
```

The results contained 11 process-creation events:

- 10 associated with Logon ID `0x13069a`.
- 1 associated with Logon ID `0x1305dc`.

The process sequence included Explorer, Microsoft Edge-related activity, a command prompt, PowerShell, `hostui.exe`, and console host processes.

### 4.2 Review the process timeline

| Time     | Process                     | Parent process      | Logon ID   | Observation                                                                                      |
| -------- | --------------------------- | ------------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| 23:20:51 | `explorer.exe`              | `userinit.exe`      | `0x13069a` | Interactive desktop activity.                                                                    |
| 23:21:06 | `MicrosoftEdgeSH.exe`       | `RuntimeBroker.exe` | `0x13069a` | Edge-related process execution.                                                                  |
| 23:21:18 | `SecurityHealthSystray.exe` | `explorer.exe`      | `0x13069a` | Windows Security notification-area process.                                                      |
| 23:21:19 | `cmd.exe`                   | `explorer.exe`      | `0x13069a` | Command prompt launched from Explorer.                                                           |
| 23:21:19 | `powershell.exe`            | `cmd.exe`           | `0x13069a` | PowerShell launched `hostui.exe` with the `runas` verb.                                          |
| 23:21:19 | `conhost.exe`               | `cmd.exe`           | `0x13069a` | Console host activity.                                                                           |
| 23:21:27 | `conhost.exe`               | `powershell.exe`    | `0x13069a` | Console host associated with PowerShell.                                                         |
| 23:21:27 | `conhost.exe`               | `hostui.exe`        | `0x1305dc` | Console host associated with the linked session.                                                 |
| 23:21:28 | `powershell.exe`            | `powershell.exe`    | `0x13069a` | PowerShell spawned another PowerShell process; command line unavailable in the supplied results. |
| 23:21:29 | `powershell.exe`            | `powershell.exe`    | `0x13069a` | Hidden PowerShell execution with Base64 decoding and GZIP decompression.                         |
| 23:21:29 | `conhost.exe`               | `powershell.exe`    | `0x13069a` | Console host activity associated with PowerShell.                                                |

The process names and parent-child relationships are based on the supplied event results. The table should be validated against the raw events before being treated as a complete process tree.

### 4.3 Investigate the suspicious PowerShell command

The most suspicious command appeared at approximately **23:21:29**.

The command used the following techniques:

- `-nop` — starts PowerShell without loading the user profile.
- `-w hidden` — requests a hidden window.
- `System.Convert]::FromBase64String` — decodes Base64-encoded content.
- `GzipStream` — decompresses the decoded content.
- `ScriptBlock::Create` — creates a PowerShell script block from the resulting content.
- `ReadToEnd()` — reads the decompressed content as text before it is passed for execution.

The combination of hidden execution, encoded content, decompression, and dynamic script execution is suspicious because it can conceal the underlying code from a superficial review of the command line.

However, **the command line alone does not establish the payload's actual behavior**. The decoded script must be recovered and analyzed in a controlled environment before attributing specific actions to it.

Relevant MITRE ATT&CK techniques to consider include:

- **T1059.001 — PowerShell:** use of PowerShell to execute commands or scripts.
- **T1027 — Obfuscated Files or Information:** encoding or compression used to make content more difficult to inspect.
- **T1218 is not established by this command alone:** additional evidence would be needed to support a specific signed-binary proxy-execution technique.

These are investigative mappings, not a definitive attribution of the incident to a particular threat actor or malware family.

---

## 5. Object Access and Potential Registry Persistence

### 5.1 Search Event ID 4663

After reviewing process execution, I searched for object-access events associated with the two Logon IDs.

```spl
index="mordor-apt29" EventID=4663
| eval LogonID=lower(SubjectLogonId)
| search LogonID="0x13069a" OR LogonID="0x1305dc"
| table _time host SubjectUserName SubjectDomainName SubjectLogonId ObjectName AccessList AccessMask
| sort 0 _time
```

The results included access events involving the following registry paths:

|Time|Registry path|
|---|---|
|23:20:52|`HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce`|
|23:20:52|`HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\RunOnce`|
|23:21:18|`HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run`|
|23:21:18|`HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run`|

The `Run` and `RunOnce` registry locations are important because they can be used to configure programs to execute at startup or logon. `WOW6432Node` commonly contains registry entries associated with 32-bit applications on 64-bit Windows.

The timing of these events, together with the suspicious PowerShell execution, makes the registry activity worth investigating.

### 5.2 Distinguish registry access from registry modification

It is important not to overstate what Event ID 4663 proves.

Event ID 4663 records an attempt to use a specific access right on an audited object. The meaning of `AccessMask` depends on the object type and requested access rights.

For example, the value `0x1` can represent `ReadData` for a file or `ListDirectory` for a directory. Registry access rights have their own meanings, so the event's object type and rendered access information must be examined before interpreting the value.

Therefore, the observed registry paths do **not** by themselves confirm that registry values were modified or that persistence was successfully established.

### 5.3 Check for registry modification events

To investigate actual registry changes, I searched for Event ID 4657.

```spl
index="mordor-apt29" EventID=4657
| table _time host SubjectUserName SubjectLogonId ObjectName ObjectValueName OldValue NewValue
| sort 0 _time
```

Event ID 4657 can record a registry value modification when the appropriate auditing configuration is enabled.

The next step is to determine whether any events occurred near the suspicious activity and whether their registry paths and values correspond to the `Run` or `RunOnce` keys.

**Status:** The query has been prepared, but its results have not yet been provided. Registry persistence therefore remains unconfirmed.

---

## 6. Network Connection Investigation

### 6.1 Identify network activity involving suspicious processes

I pivoted to Sysmon Event ID 3 to investigate network connections made by processes observed during the investigation.

The aggregated results showed the following activity:

|Time|Process|PID|Source IP|Destination port|Connections|
|---|---|--:|---|--:|--:|
|23:08:48|`powershell.exe`|3852|`10.0.1.4`|80|1|
|23:08:51–23:10:23|`svchost.exe`|8984|`10.0.1.4`|80|5|
|23:15:06–23:18:00|`python.exe`|2172|`10.0.1.6`|8443|348|
|23:21:31|`powershell.exe`|8784|`10.0.1.4`|443|2|

The `python.exe` process generated the largest volume of observed connections: 348 events to destination port 8443 during the reported time window.

The two PowerShell network events at 23:21:31 occurred shortly after the suspicious PowerShell execution observed at 23:21:29.

This timing makes the later network activity a relevant investigation lead. However, temporal proximity alone does not prove that the two PowerShell processes were part of the same execution chain.

### 6.2 Investigate the Python execution chain

The process-creation events showed several Python executions associated with PsExec service processes.

The observed relationships included:

```text
services.exe (PID 720)
└── PSEXESVC.exe (PID 1624)
    └── python.exe (PID 2952)
        └── python.exe (PID 2172)
```

Additional Python executions were observed under other `PSEXESVC.exe` processes.

The process and network evidence together show repeated PsExec-associated Python execution followed by numerous connections to port 8443.

This is consistent with possible remote execution and follow-on activity. Nevertheless, the available evidence does not yet establish what the Python payload does, whether the destination is a command-and-control server, or whether the connections were successful application-level communications.

### 6.3 Important limitation: Host attribution

The results contain both `soc-homelab` and `wec.internal.cloudapp.net` as host values for apparently corresponding events.

Before drawing conclusions about which endpoint executed the processes, the raw event fields should be checked to distinguish the original event computer from the event collector or normalized host field.

The destination IP and the role of port 8443 also require further investigation. A port number alone does not identify the application or prove malicious activity.

---

## 7. Investigation Timeline

The following timeline combines the evidence currently available. The events may represent related activity, but the relationship between all stages has not been conclusively established.

|Time|Observation|Significance|
|---|---|---|
|23:08:48|PowerShell PID 3852 connected to port 80.|Network activity involving PowerShell.|
|23:08:51–23:10:23|`svchost.exe` PID 8984 generated five connections to port 80.|Requires process and service context.|
|23:11:40|Python PID 2792 was created under `PSEXESVC.exe` PID 9204.|PsExec-associated execution.|
|23:12:46|Python PID 1088 was created under `PSEXESVC.exe` PID 5920.|Additional PsExec-associated execution.|
|23:13:49|Python PID 4592 was created under `PSEXESVC.exe` PID 8308.|Additional PsExec-associated execution.|
|23:15:03|Python PID 2952 was created under `PSEXESVC.exe` PID 1624, followed by Python PID 2172.|Parent-child relationship leading to the network-observed process.|
|23:15:06–23:18:00|Python PID 2172 generated 348 connections to port 8443.|High-priority network investigation lead.|
|23:20:51|Explorer started under Logon ID `0x13069a`.|Interactive desktop activity.|
|23:21:19|Command prompt and PowerShell activity occurred, including a `runas` invocation.|Potentially important process transition.|
|23:21:29|Hidden PowerShell execution decoded and decompressed a Base64-encoded payload before dynamic execution.|Strongly suspicious execution pattern.|
|23:21:31|PowerShell PID 8784 generated two connections to port 443.|Potentially related network activity requiring correlation.|

The registry access events at 23:20:52 and 23:21:18 also warrant investigation because they occurred shortly before the suspicious PowerShell command.

---

## 8. Current Assessment

The strongest findings so far are:

1. The `pbeesly` account generated multiple successful logon events across interactive, remote interactive, and network logon types.

2. The Remote Desktop logon investigation identified Logon ID `0x13069a` and linked Logon ID `0x1305dc`.

3. Event ID 4672 showed special-privilege activity associated with `0x1305dc`.

4. The process timeline contains a suspicious PowerShell command that hides its window, decodes Base64 content, decompresses it using GZIP, and dynamically executes the resulting script.

5. Audited access events referenced the Windows `Run` and `RunOnce` registry locations, but registry modification has not yet been demonstrated.

6. Multiple PsExec-associated Python processes were observed, including a Python process that generated 348 connections to destination port 8443.

7. PowerShell PID 8784 generated two connections to port 443 shortly after the suspicious PowerShell execution, but its relationship to that execution has not yet been confirmed.

Taken together, these findings warrant further investigation into possible script-based execution, remote execution, and persistence.

However, the available evidence is not yet sufficient to conclude that registry persistence was established, that the network destinations were command-and-control infrastructure, or that every event belongs to one continuous attack chain.

---

## 9. Recommended Next Steps

### Priority 1 — Confirm registry modifications

Review the Event ID 4657 search results. If available, correlate the modified registry value, old value, new value, timestamp, host, and Logon ID with the suspicious process timeline.

If no events are returned, check whether registry auditing was enabled and whether the relevant keys had appropriate auditing policies. An empty result does not prove that no registry modifications occurred.

### Priority 2 — Recover and analyze the PowerShell payload

Recover the encoded content from the original process-creation event, then decode and decompress it offline in a controlled analysis environment.

Determine whether the resulting script contains commands related to downloading files, establishing persistence, accessing credentials, communicating with remote infrastructure, or executing additional payloads.

Do not infer these behaviors from the obfuscation technique alone.

### Priority 3 — Resolve PID 8784

The current network results identify PowerShell PID 8784 at 23:21:31, but the process-creation query returned no matching event.

Search the raw events around 23:21:31 and inspect the original event fields, including `Computer`, `ProcessId`, `NewProcessId`, `Image`, `CommandLine`, and any message or XML payload.

This should establish whether a corresponding process-creation event exists and whether PID 8784 can be linked to the earlier suspicious PowerShell execution.

### Priority 4 — Investigate destination infrastructure

Correlate the source IPs, destination IPs, ports, process IDs, and event timestamps. Determine which host owns each address and what service was listening on the destination ports.

For the 348 Python connections to port 8443, examine the raw events and available endpoint or network telemetry before deciding whether the pattern represents successful communication, repeated attempts, or application-specific behavior.

### Priority 5 — Complete authentication and account-change checks

Review successful and failed logons, special-privilege events, and account or group changes around the investigation window. Where possible, correlate events by host, user, and Logon ID.

Relevant Security Event IDs include:

- `4720` — user account created.

- `4722` — user account enabled.

- `4724` — attempt to reset an account password.

- `4728` / `4732` / `4756` — member added to a security-enabled group.

- `4738` — user account changed.

- `4726` — user account deleted.

The presence or absence of these events should be established from the dataset rather than assumed.

---

## 10. Conclusion

This investigation traced the `pbeesly` account from authentication activity through related logon sessions, special-privilege events, process creation, suspicious PowerShell execution, registry access, and network connections.

The highest-priority evidence is the hidden PowerShell command using Base64 decoding, GZIP decompression, and dynamic script execution, alongside repeated PsExec-associated Python execution and subsequent network activity.

The investigation has established several suspicious behaviors and concrete leads, but additional validation is required before confirming persistence, identifying the network destination's role, or attributing all events to a single execution chain.

The next stage is to verify registry modifications, analyze the PowerShell payload, resolve PID 8784, and confirm the original endpoint associated with the collected events.

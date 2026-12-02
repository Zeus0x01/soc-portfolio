---
title: "Boss of the SOC v1 — Splunk CTF Write-up"
date: "2025-02-19"
tags:
  - "Boss of the SOC"
  - "Splunk"
  - "CTF"
  - "Network Analysis"
  - "Malware Analysis"
note: "Splunk Boss of the SOC v1 write-up: finding attack servers, network analysis, password analysis, process details, and malware forensics."
dir: auto
---

# Level 1: Finding Attack Servers

## 1.1: Scanner Name

**Question:** What is the scanner name?
First, I searched through all web traffic using `sourcetype="http:stream"`. In the **src_content** field, I noticed the web host **"imreallynotbatman.com"**. I then added this domain to the Splunk search. While examining the logs, I observed numerous vulnerability attempts (such as SQL injection), and after further investigation, I identified the vulnerability scanner.

#### 1.2 & 1.3: Web Server IP & Attacker IP

**Question:** What are the web server IP and the attacker IP?
In the same log, both the attacker’s IP and the web server’s IP appear.

#### 1.4: Defacement Filename

**Question:** What is the defacement filename?
Using the hint—“It was downloaded by the Web server, so the server's IP is a client address, not a destination address. Remove the filter to see all 9 such events. Examine the **uri** values.”—I executed the query:

```
sourcetype="stream:http" AND c_ip="192.168.250.70"
```

Then, I examined the **uri** field to identify the defacement filename.

#### 1.5: Domain Name

**Question:** What is the Fully Qualified Domain Name (FQDN)?
In the same log that contains the previous URI, I examined the site parameter and identified the FQDN as required by the question.

_Note: The question specifically requires the FQDN._

---

# Level 2: Additional Network Analysis

#### 2.1: Staging Server IP

**Question:** What is the staging server IP?
I used the query:

```
http_method="GET" xyz.com
```

to search for the IP associated with the domain we discovered previously, which returned the staging server IP.

#### 2.2: Leetspeak Domain

**Question:** What is the leetspeak domain?
I utilized VirusTotal to search for other domains related to this IP in the “Relations” tab, which revealed the leetspeak domain.

#### 2.3: Brute Force Attack

**Question:** Which IP address was involved in the brute force attack?
I filtered the logs for POST requests and excluded scanner traffic using the event type `stream_network_traffic` with the query:

```
http_method="POST" imreallynotbatman NOT Scanner eventtype=stream_network_traffic
```

In the **src** field, I found the IP with high traffic that is associated with the brute force attack.

#### 2.4: Uploaded Executable File Name

**Question:** What is the name of the uploaded executable file?
Using a similar query but adding the **.exe** extension, I was able to identify the uploaded executable file name.

---

# # Level 3: Password Analysis and Process Details

#### 3.1: MD5

**Question:** What is the MD5 hash of the file?
I searched using the file name and located the extracted `file_hash` in the fields. I then verified this hash on VirusTotal.

#### 3.2: Brute Force (What was the first brute force password used?)

**Question:** What was the first brute force password used?
Following the provided hints—starting with 1:10 sampling, finding events containing “login”, retrieving the top values of “url”, and examining the “form_data” values—I used the query:

```
sourcetype=stream:http AND "username=" OR "passwd=" in form_data AND http_method="POST" | sort _time | table _time, form_data
```

This allowed me to identify the initial brute force attempt. The very first try focused on the username field.

#### 3.3: Correct Password

**Question:** What is the correct password used?
I modified the query by removing the table and sort commands and then searched using the user agent. Since the successful attempt was made by a regular user (and not by a scripting tool), I analyzed three different user agents. The second user agent (an outdated Chrome version) appeared to be a script or bot mimicking Chrome, so the correct password is associated with the third user agent, which also had only one log entry.

#### 3.4: Time Interval

**Question:** What is the time interval of the brute force attack?
I filtered the search by the known password and user-agent using:

```
sourcetype="stream:http" AND "username=" in form_data AND http_method=POST <password> | table _time, form_data, http_user_agent
```

By calculating the time difference (in seconds) between the events, I determined the correct time interval.

#### 3.5: Number of Passwords

**Question:** How many passwords were attempted in the brute force attack?
In the screenshot from question 3.3, you can see the count of brute force attempts made by the Python scripting tool, which reflects the number of password attempts.
_Refer to the screenshot in section 3.3 for details._

---

# Level 4: Advanced Forensics and Malware Analysis

#### 4.1: IP Address

**Question:** What was the most likely IP address of we8105desk on 24AUG2016?
By searching for “we8105desk” in the source `stream:ldap` (Active Directory logins) and filtering for events on that day, I identified the most likely IP address.

#### 4.2: Signature ID

**Question:** Which Suricata signature detected the Cerber malware the fewest number of times?
I filtered the search for “Cerber” and set the source to Suricata (`/var/log/suricata/eve.json`). Among the three signature IDs found, the one that alerted only once (count = 1) was determined to be correct.

#### 4.3: FQDN

**Question:** What is the fully qualified domain name (FQDN) associated with the alert?
Following the hint to restrict the alert signature with an onion domain lookup, I initially obtained two events. After changing the event time window to one second (instead of five), I searched all events in that period using `sourcetype="stream:dns"` and filtered the results, eventually identifying the FQDN.

#### 4.4: Suspicious Domain

**Question:** What is the suspicious domain?
I adjusted the date to 24/8/2016 and selected the event source from Suricata using the previously discovered source IP. Changing the event type to HTTP yielded 38 events containing 10 web hosts. I then copied these domains into VirusTotal for verification, which revealed the suspicious domain.

#### 4.5: VB Script

**Question:** What is the name of the malicious VB script?
By searching for files with the extensions “.exe” and “.vbs” and scrolling through the results, I located the malicious VB script.

#### 4.6: Field Length

**Question:** What is the maximum length of the CommandLine field in the malicious script?
According to Splunk documentation, you can determine the length of a string using an eval function with the `len()` function. I used the query:

```
".vbs" .exe | eval script_length=len(CommandLine) | table script_length
```

The hint specified to use the longest length.

#### 4.7: USB Key

**Question:** What is the name of the USB key?
I searched the Windows Registry for “FriendlyName” using the query:

```
sourcetype=WinRegistry "FriendlyName"
```

This query returned the name of the USB key.

#### 4.8: Server Name

**Question:** What is the file server name?
By examining the SMB logs with the query:

```
sourcetype="stream:smb" path="*"
```

I retrieved all paths in the SMB logs and identified the file server name.

#### 4.9: IP Address

**Question:** What is the IP address of the file server?
Using previously gathered information from the logs and correlating with the file server name, I determined the correct IP address.
_(Details are derived from earlier analysis.)_

#### 4.10: PDFs

**Question:** How many distinct PDF files were encrypted by the ransomware?
To determine this:

1. **Identify PDF-related events:**
    I searched for `.pdf` events across all sourcetypes using:

    ```
    index=botsv1 *.pdf | stats count by sourcetype | sort -count
    ```

    The results indicated that the `WinEventLog` sourcetype had the most relevant events.

2. **Determine the affected destination server:**
    I then checked which servers had the highest number of PDF events:

    ```
    index=botsv1 *.pdf sourcetype=wineventlog | stats count by dest | sort -count
    ```

    The server **we9041srv.waynecorpinc.local** was the most affected.

3. **Filter by the infected machine’s source IP:**
    Since ransomware originates from an infected machine, I narrowed the search to events from `192.168.250.100`:

    ```
    index=botsv1 sourcetype=wineventlog dest="we9041srv.waynecorpinc.local" Source_Address="192.168.250.100" *.pdf
    ```

4. **Count unique encrypted PDFs:**
    Finally, I counted the distinct encrypted PDFs using:

    ```
    index=botsv1 sourcetype=wineventlog dest="we9041srv.waynecorpinc.local" Source_Address="192.168.250.100" *.pdf | stats dc(Relative_Target_Name)
    ```

    This provided the distinct count of encrypted PDF files.

#### 4.11: Process ID

**Question:** What is the ParentProcessId of the initial launch of `121214.tmp`?
To determine this:

1. I searched for all events related to `121214.tmp`:

    ```
    index=botsv1 121214.tmp
    ```

    This returned 190 events.

2. I then focused on process creation events by filtering for "Process Create" in the `EventDescription` field:

    ```
    index=botsv1 121214.tmp EventDescription="Process Create"
    ```

3. Finally, I extracted the `ParentProcessId` along with the `CommandLine` field to verify the execution details:

    ```
    index=botsv1 121214.tmp EventDescription="Process Create" | table CommandLine, ParentProcessId
    ```

#### 4.12: Text Files

**Question:** How many distinct `.txt` files were encrypted by Cerber ransomware in Bob Smith’s Windows profile?
To determine this:

1. **Search for encrypted `.txt` files in Bob Smith’s profile:**

    ```splunk
    index=botsv1 we8105desk sourcetype="XmlWinEventLog:Microsoft-Windows-Sysmon/Operational" TargetFilename="C:\Users\bob.smith.WAYNECORPINC\*.txt"
    ```

2. **Deduplicate file entries:**

    ```splunk
    ... | dedup TargetFilename
    ```

3. **Count the unique files:**

    ```splunk
    ... | stats dc(TargetFilename)
    ```

#### 4.13: File Name

**Question:** What is the name of the file that contains the Cerber ransomware crypto code?
To determine this:

4. **Identify the malicious domain associated with the infection**
    From previous analysis, we determined that the infected machine **(192.168.250.100)** first communicated with the **suspicious domain solidaritedeproximite.org**.
    We search for events where this machine interacted with the domain, specifically in **Suricata Intrusion Prevention System (IPS) logs**:

    ```splunk
    index=botsv1 sourcetype=suricata src_ip="192.168.250.100" solidaritedeproximite.org
    ```

    This retrieves **all network events** associated with the malicious domain.

5. **Locate the file download request**
    Since malware is often downloaded over HTTP, we analyze the `http.url` field to find the **specific file** being retrieved from the malicious domain.

    ```splunk
    index=botsv1 sourcetype=suricata src_ip="192.168.250.100" solidaritedeproximite.org
    | table http.url
    ```

    - This lists all URLs accessed on **solidaritedeproximite.org**, helping us identify the **downloaded malware file**.

#### 4.14: Obfuscation

**Question:** What obfuscation technique was used to disguise the Cerber ransomware encryptor file?
In the previous question, we identified that the **Cerber ransomware encryptor file** was disguised as an **image file** ( `.jpg`). However, despite its **image extension**, the file was actually an **executable ransomware payload**.

**Obfuscation Technique Used:**
This method of **hiding malicious code inside an image file** is a classic example of **Steganography**, a technique used to **conceal** data or malicious code within another file, making it appear harmless.

---
title: "SOC Level 1 Path — TryHackMe Notes"
date: "2025-03-01"
tags:
  - "TryHackMe"
  - "SOC"
  - "Threat Intelligence"
  - "Wireshark"
  - "Sysmon"
  - "Wazuh"
note: "TryHackMe SOC Level 1 notes covering the Diamond Model, threat intelligence, YARA, OpenCTI, MISP, Wireshark, Sysmon, Osquery, and Wazuh."
dir: auto
---

# The Diamond Model
![An illustration of the diamond model of intrusion analysis.](https://tryhackme-images.s3.amazonaws.com/user-uploads/5fc2847e1bbebc03aa89fbf2/room-content/d31177261479b466ecbe964447ac4f84.svg)

The diamond model looks at intrusion analysis and tracking attack groups over time. It focuses on four key areas, each representing a different point on the diamond. These are:
- **Adversary:** The focus here is on the threat actor behind an attack and allows analysts to identify the motive behind the attack.
- **Victim:** The opposite end of adversary looks at an individual, group or organisation affected by an attack.
- **Infrastructure:** The adversaries' tools, systems, and software to conduct their attack are the main focus. Additionally, the victim's systems would be crucial to providing information about the compromise.
- **Capabilities:** The focus here is on the adversary's approach to reaching its goal. This looks at the means of exploitation and the TTPs implemented across the attack timeline

### Cyber Kill Chain
Developed by Lockheed Martin, the Cyber Kill Chain breaks down adversary actions into steps. This breakdown helps analysts and defenders identify which stage-specific activities occurred when investigating an attack. The phases defined are shown in the image below.

![Image of the seven steps of the Cyber Kill Chain.](https://tryhackme-images.s3.amazonaws.com/user-uploads/5fc2847e1bbebc03aa89fbf2/room-content/ef67be43aaf8073a8309df3e160c7e36.png)

|Technique|Purpose|Examples|
|---|---|---|
|Reconnaissance|Obtain information about the victim and the tactics used for the attack.|Harvesting emails, OSINT, and social media, network scans|
|Weaponisation|Malware is engineered based on the needs and intentions of the attack.|Exploit with a backdoor, malicious office document|
|Delivery|Covers how the malware would be delivered to the victim's system.|Email, weblinks, USB|
|Exploitation|Breach the victim's system vulnerabilities to execute code and create scheduled jobs to establish persistence.|EternalBlue, Zero-Logon, etc.|
|Installation|Install malware and other tools to gain access to the victim's system.|Password dumping, backdoors, remote access trojans|
|Command & Control|Remotely control the compromised system, deliver additional malware, move across valuable assets and elevate privileges.|Empire, Cobalt Strike, etc.|
|Actions on Objectives|Fulfil the intended goals for the attack: financial gain, corporate espionage, and data exfiltration.|Data encryption, ransomware, public defacement|
Over time, the kill chain has been expanded using other frameworks such as ATT&CK and
formulated a new Unified Kill Chain.

## Threat intel
### Threat Intelligence Classifications:
- **Strategic Intel:** High-level intel that looks into the organisation's threat landscape and maps out the risk areas based on trends, patterns and emerging threats that may impact business decisions.
- **Technical Intel:** Looks into evidence and artefacts of attack used by an adversary. Incident Response teams can use this intel to create a baseline attack surface to analyse and develop defence mechanisms.
- **Tactical Intel:** Assesses adversaries' tactics, techniques, and procedures (TTPs). This intel can strengthen security controls and address vulnerabilities through real-time investigations.
- **Operational Intel:** Looks into an adversary's specific motives and intent to perform an attack. Security teams may use this intel to understand the critical assets available in the organisation (people, processes, and technologies) that may be targeted.

### Threat Intelligence Tools
[**Urlscan.io**](https://urlscan.io) is a free service developed to assist in scanning and analysing websites. It is used to automate the process of browsing and crawling through websites to record activities and interactions.

When a URL is submitted, the information recorded includes the domains and IP addresses contacted, resources requested from the domains, a snapshot of the web page, technologies utilised and other metadata about the website

---
[Abuse.ch](https://abuse.ch) is a research project hosted by the Institue for Cybersecurity and Engineering at the Bern University of Applied Sciences in Switzerland. It was developed to identify and track malware and botnets through several operational platforms developed under the project. These platforms are:

- **Malware Bazaar:**  A resource for sharing malware samples.
- **Feodo Tracker:**  A resource used to track botnet command and control (C2) infrastructure linked with Emotet, Dridex and TrickBot.
- **SSL Blacklist:**  A resource for collecting and providing a blocklist for malicious SSL certificates and JA3/JA3s fingerprints.
- **URL Haus:**  A resource for sharing malware distribution sites.
- **Threat Fox:**  A resource for sharing indicators of compromise (IOCs).

#### Malware Bazer
As the name suggests, this project is an all in one malware collection and analysis database. The project supports the following features:

- **Malware Samples Upload:** Security analysts can upload their malware samples for analysis and build the intelligence database. This can be done through the browser or an API.
- **Malware Hunting:** Hunting for malware samples is possible through setting up alerts to match various elements such as tags, signatures, YARA rules, ClamAV signatures and vendor detection.

#### FeodoTracker
With this project, Abuse.ch is targeting to share intelligence on botnet Command & Control (C&C) servers associated with Dridex, Emotes (aka Heodo), TrickBot, QakBot and BazarLoader/BazarBackdoor. This is achieved by providing a database of the C&C servers that security analysts can search through and investigate any suspicious IP addresses they have come across. Additionally, they provide various IP and IOC blocklists and mitigation information to be used to prevent botnet infections.

#### SSL Blacklist
Abuse.ch developed this tool to identify and detect malicious SSL connections. From these connections, SSL certificates used by botnet C2 servers would be identified and updated on a denylist that is provided for use. The denylist is also used to identify JA3 fingerprints that would help detect and block malware botnet C2 communications on the TCP layer.

#### URLhaus
As the name points out, this tool focuses on sharing malicious URLs used for malware distribution. As an analyst, you can search through the database for domains, URLs, hashes and filetypes that are suspected to be malicious and validate your investigations.

The tool also provides feeds associated with country, AS number and Top Level Domain that an analyst can generate based on specific search needs.

#### ThreatFox
With ThreatFox, security analysts can search for, share and export indicators of compromise associated with malware. IOCs can be exported in various formats such as MISP events, Suricata IDS Ruleset, Domain Host files, DNS Response Policy Zone, JSON files and CSV files.

#### PhishTool
PhishTool seeks to elevate the perception of phishing as a severe form of attack and provide a responsive means of email security. Through email analysis, security analysts can uncover email IOCs, prevent breaches and provide forensic reports that could be used in phishing containment and training engagements.
- **Perform email analysis:** PhishTool retrieves metadata from phishing emails and provides analysts with the relevant explanations and capabilities to follow the email’s actions, attachments, and URLs to triage the situation.
- **Heuristic intelligence:** OSINT is baked into the tool to provide analysts with the intelligence needed to stay ahead of persistent attacks and understand what TTPs were used to evade security controls and allow the adversary to social engineer a target.
- **Classification and reporting:** Phishing email classifications are conducted to allow analysts to take action quickly. Additionally, reports can be generated to provide a forensic record that can be shared.
##### Analysis Tab
Once uploaded, we are presented with the details of our email for a more in-depth look. Here, we have the following tabs:

- **Headers:** Provides the routing information of the email, such as source and destination email addresses, Originating IP and DNS addresses and Timestamp.
- **Received Lines:** Details on the email traversal process across various SMTP servers for tracing purposes.
- **X-headers:** These are extension headers added by the recipient mailbox to provide additional information about the email.
- **Security:** Details on email security frameworks and policies such as Sender Policy Framework (SPF), DomainKeys Identified Mail (DKIM) and Domain-based Message Authentication, Reporting and Conformance (DMARC).
- **Attachments:** Lists any file attachments found in the email.
- **Message URLs:** Associated external URLs found in the email will be found here.
---
## YARA
Rules are used to label these patterns. For example, Yara rules are frequently written to determine if a file is malicious or not, based upon the features - or patterns - it presents. Strings are a fundamental component of programming languages. Applications use strings to store data such as text.

For example, the code snippet below prints "Hello World" in Python. The text "Hello World" would be stored as a string.
```python
print("Hello World!")
```
We could write a Yara rule to search for "hello world" in every program on our operating system if we would like.
**Why does Malware use Strings?**
Malware, just like our "Hello World" application, uses strings to store textual data. Here are a few examples of the data that various malware types store within strings:

| **Type**   | **Data**                                                                                                        | **Description**                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Ransomware | [12t9YDPgwueZ9NyMgw519p7AA8isjr6SMw](https://www.blockchain.com/btc/address/12t9YDPgwueZ9NyMgw519p7AA8isjr6SMw) | Bitcoin Wallet for ransom payments                     |
| Botnet     | 12.34.56.7                                                                                                      | The IP address of the Command and Control (C&C) server |
Using a Yara rule is simple. Every `yara` command requires two arguments to be valid, these are:
**1)** The rule file we create
**2)** Name of file, directory, or process ID to use the rule for.

Every rule must have a name and condition.

For example, if we wanted to use "myrule.yar" on directory "some directory", we would use the following command:
`yara myrule.yar somedirectory`

```yaml
rule examplerule {
        condition: true
}
```
The **name** of the rule in this snippet is `examplerule`, where we have one condition - in this case, the **condition** is `condition`. As previously discussed, every rule requires both a name and a condition to be valid. This rule has satisfied those two requirements.

Simply, the rule we have made checks to see if the file/directory/PID that we specify exists via `condition: true`. If the file does exist, we are given the output of `examplerule`

Let's give this a try on the file **"somefile"** that we made in step one:
`yara myfirstrule.yar somefile`

If "somefile" exists, Yara will say `examplerule` because the pattern has been met - as we can see below:

If "somefile" doesn't exists yara print error like second line.
#### Yara Conditions
**Meta**
This section of a Yara rule is reserved for descriptive information by the author of the rule. For example, you can use `desc`, short for description, to summarise what your rule checks for. Anything within this section does not influence the rule itself. Similar to commenting code, it is useful to summarise your rule.

**Strings**
Remember our discussion about strings in Task 2? Well, here we go. You can use strings to search for specific text or hexadecimal in files or programs. For example, say we wanted to search a directory for all files containing "Hello World!", we would create a rule such as below:

```yaml
rule helloworld_checker{
	strings:
		$hello_world = "Hello World!"
}
```

We define the keyword `Strings` where the string that we want to search, i.e., "Hello World!" is stored within the variable `$hello_world`

Of course, we need a condition here to make the rule valid. In this example, to make this string the condition, we need to use the variable's name. In this case, `$hello_world`:

Essentially, if any file has the string "Hello World!" then the rule will match. However, this is literally saying that it will only match if "Hello World!" is found and will not match if "_hello world_" or "_HELLO WORLD_."
To solve this, the condition `any of them` allows multiple strings to be searched for, like below:
```yaml
rule helloworld_checker{
	strings:
		$hello_world = "Hello World!"
		$hello_world_lowercase = "hello world"
		$hello_world_uppercase = "HELLO WORLD"

	condition:
		any of them
}
```
We can use operators in condition like: **&lt;=** less than or equal to **&gt;=** more than or equal to **!=** not equal to. Also we can use keywords such as: **and, not, or**
if you wanted to check if a file has a string and is of a certain size (in this example, the sample file we are checking is **less than** &lt;10 kb and has "Hello World!" you can use a rule like below:
```yaml
rule helloworld_checker{
	strings:
		$hello_world = "Hello World!" 
        
        condition:
	        $hello_world and filesize < 10KB 
}
```

![Anatomy of a Yara Rule](https://miro.medium.com/max/875/1*gThGNPenpT-AS-gjr8JCtA.png)
#### LOKI
As a security analyst, you may need to research various threat intelligence reports, blog postings, etc. and gather information on the latest tactics and techniques used in the wild, past or present. Typically in these readings, IOCs (hashes, IP addresses, domain names, etc.) will be shared so rules can be created to detect these threats in your environment, along with Yara rules. On the flip side, you might find yourself in a situation where you've encountered something unknown, that your security stack of tools can't/didn't detect. Using tools such as Loki, you will need to add your own rules based on your threat intelligence gathers or findings from an incident response engagement (forensics)

To run Loki, you can use the following command (**note that I am calling Loki from within the file 1 directory**)
`cmnatic@thm-yara:~/suspicious-files/file1$ python ../../tools/Loki/loki.py -p .`

---
## OpenCTI
[OpenCTI](https://github.com/OpenCTI-Platform/opencti) is another open-sourced platform designed to provide organisations with the means to manage CTI through the storage, analysis, visualisation and presentation of threat campaigns, malware and IOCs.

---
## MISP
MISP Malware Information Sharing Platform is an open-source threat information platform that facilitates the collection, storage and distribution of threat intelligence and Indicators of Compromise (IOCs) related to malware, cyber attacks, financial fraud or any intelligence within a community of trusted members.

- **Home button:** Returns you to the application's start screen, the event index page or the page set as a custom home page using the star in the top bar.
- **Event Actions:** All the malware data entered into MISP comprises an event object described by its connected attributes. The Event actions menu gives access to all the functionality related to the creation, modification, deletion, publishing, searching and listing of events and attributes.
- **Dashboard:** This allows you to create a custom dashboard using widgets.
- **Galaxies:** Shortcut to the list of [MISP Galaxies](https://github.com/MISP/misp-book/blob/main/galaxy) on the MISP instance. More on these on the Feeds & Taxonomies Task.
- **Input Filters:** Input filters alter how users enter data into this instance. Apart from the basic validation of attribute entry by type, the site administrators can define regular expression replacements and blocklists for specific values and block certain values from being exportable. Users can view these replacement and blocklist rules here, while an administrator can alter them.
- **Global Actions:** Access to information about MISP and this instance. You can view and edit your profile, view the manual, read the news or the terms of use again, see a list of the active organisations on this instance and a histogram of their contributions by an attribute type.
- **MISP:** Simple link to your baseurl.
- **Name:** Name (Auto-generated from Mail address) of currently logged in user.
- **Envelope:** Link to User Dashboard to consult some of your notifications and changes since the last visit. Like some of the proposals received for your organisation.
- **Log out:** The Log out button to end your session immediately.
## Event Management
The Event Actions tab is where you, as an analyst, will create all malware investigation correlations by providing descriptions and attributes associated with the investigation. Splitting the process into three significant phases, we have:

- Event Creation.
- Populating events with attributes and attachments.
- Publishing.
### Event Creation
In the beginning, events are a storage of general information about an incident or investigation. We add the description, time, and risk level deemed appropriate for the incident by clicking the **Add Event** button. Additionally, we specify the distribution level we would like our event to have on the MISP network and community. According to MISP, the following distribution options are available:

- **Your organisation only:** This only allows members of your organisation to see the event.
- **This Community-only:** Users that are part of your MISP community will be able to see the event. This includes your organisation, organisations on this MISP server and organisations running MISP servers that synchronise with this server.
- **Connected communities:** Users who are part of your MISP community will see the event, including all organisations on this MISP server, all organisations on MISP servers synchronising with this server, and the hosting organisations of servers that are two hops away from this one.
- **All communities:** This will share the event with all MISP communities, allowing the event to be freely propagated from one server to the next
### Attributes & Attachments
Attributes can be added manually or imported through other formats such as OpenIOC and ThreatConnect. To add them manually, click the **Add Attribute** and populate the form fields.

Some essential options to note are:

- **For Intrusion Detection System:** This allows the attribute to be used as an IDS signature when exporting the NIDS data unless it overrides the permitted list. If not set, the attribute is considered contextual information and not used for automatic detection.
- **Batch import:** If there are several attributes of the same type to enter (such as a list of IP addresses, it is possible to join them all into the same value field, separated by a line break between each line. This will allow the system to create separate lines for each attribute.

---
## Traffic Analysis
There are two main techniques used in Traffic Analysis:

| **Flow Analysis**                                                                                                                                                                                                                                                                                                                            | **Packet Analysis**                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collecting data/evidence from the networking devices. This type of analysis aims to provide statistical results through the data summary without applying in-depth packet-level investigation.  - **Advantage:** Easy to collect and analyse. - **Challenge:** Doesn't provide full packet details to get the root cause of a case. | Collecting all available network data. Applying in-depth packet-level investigation (often called Deep Packet Inspection (DPI) ) to detect and block anomalous and malicious packets.  - **Advantage:** Provides full packet details to get the root cause of a case. - **Challenge:** Requires time and skillset to analyse. |

---
## Wireshark
#### Nmap Scans
It is essential to know how Nmap scans work to spot scan activity on the network. However, it is impossible to understand the scan details without using the correct filters. Below are the base filters to probe Nmap scan behaviour on the network.

| **Notes**                                                                                | **Wireshark Filters**                                                          |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Global search.                                                                           | - `tcp`  - `udp`                                                         |
| - Only SYN flag. - SYN flag is set. The rest of the bits are not important.           | - `tcp.flags == 2`  - `tcp.flags.syn == 1`                               |
| - Only ACK flag. - ACK flag is set. The rest of the bits are not important.           | - `tcp.flags == 16`  - `tcp.flags.ack == 1`                              |
| - Only SYN, ACK flags. - SYN and ACK are set. The rest of the bits are not important. | - `tcp.flags == 18`  - `(tcp.flags.syn == 1) and (tcp.flags.ack == 1)`   |
| - Only RST flag. - RST flag is set. The rest of the bits are not important.           | - `tcp.flags == 4`  - `tcp.flags.reset == 1`                             |
| - Only RST, ACK flags. - RST and ACK are set. The rest of the bits are not important. | - `tcp.flags == 20`  - `(tcp.flags.reset == 1) and (tcp.flags.ack == 1)` |
| - Only FIN flag - FIN flag is set. The rest of the bits are not important.            | - `tcp.flags == 1`  - `tcp.flags.fin == 1`                               |

#### TCP Connect Scans
- Relies on the three-way handshake (needs to finish the handshake process).
- Usually conducted with `nmap -sT` command.
- Used by non-privileged users (only option for a non-root user).
- Usually has a windows size larger than 1024 bytes as the request expects some data due to the nature of the protocol.

| **Open TCP Port**                        | **Open TCP Port   **                                    | **Closed TCP Port**         |
| ---------------------------------------- | ---------------------------------------------------------- | --------------------------- |
| - SYN --&gt; - &lt;-- SYN, ACK - ACK --&gt; | - SYN --&gt; - &lt;-- SYN, ACK - ACK --&gt; - RST, ACK --&gt; | - SYN --&gt; - &lt;-- RST, ACK |
**Open TCP port (Connect):**
![Wireshark - tcp connect scan and open tcp port](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/500bb6902ef6b2edb515bb1828088d82.png)

**Closed TCP port (Connect):**
![Wireshark - tcp connect scan and closed tcp port](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/c194773203502d659d72706aa93eae59.png)
 It is not easy to spot the given patterns in big capture files, Therefore analysts need to use a generic filter to view the initial anomaly patterns, This filter shows the TCP connect scan pattern:
 `tcp.flags.syn==1 and tcp.flags.ack==0 and tcp.window_size > 1024`
#### SYN Scans
- Doesn't rely on the three-way handshake (no need to finish the handshake process).
- Usually conducted with `nmap -sS` command.
- Used by privileged users.
- Usually have a size less than or equal to 1024 bytes as the request is not finished and it doesn't expect to receive data.

| **Open TCP Port**                      | **Close TCP Port**         |
| -------------------------------------- | -------------------------- |
| - SYN --&gt; - &lt;-- SYN,ACK - RST--&gt; | - SYN --&gt; - &lt;-- RST,ACK |

**Open TCP port (SYN):**
![Wireshark - tcp syn scan and open port](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/0dbf4e7b74ad99f7060241fc37d8d570.png)

**Closed TCP port (SYN):**
![Wireshark - tcp syn scan and closed port](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/488115fed65b69aa95aa2677cf2ae800.png)

The given filter shows the TCP SYN scan patterns in a capture file.
`tcp.flags.syn==1 and tcp.flags.ack==0 and tcp.window_size <= 1024`

#### UDP Scans
- Doesn't require a handshake process
- No prompt for open ports
- ICMP error message for close ports
- Usually conducted with `nmap -sU` command.

| Open UDP Port    | Closed UDP Port                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| - UDP packet --&gt; | - UDP packet --&gt; - ICMP Type 3, Code 3 message. (Destination unreachable, port unreachable) |

**Closed (port no 69) and open (port no 68) UDP ports:**
![Wireshark - udp scan with open and closed ports](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/bb88ee3b05687c6ece165ab7e9fe12bf.png)

The above image shows that the closed port returns an ICMP error packet. No further information is provided about the error at first glance, so how can an analyst decide where this error message belongs? The ICMP error message uses the original request as encapsulated data to show the source/reason of the packet. Once you expand the ICMP section in the packet details pane, you will see the encapsulated data and the original request, as shown in the below image.
![Wireshark - udp scan closed port and icmp packet encapsulation](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/0e63fe522554f08810d7d60b8a331ae7.png)

The given filter shows the UDP scan patterns in a capture file.
`icmp.type==3 and icmp.code==3`
`udp and (udp.port >= 55 and udp.port <= 70)`

---
#### ARP Poisoning/Spoofing (A.K.A. Man In The Middle Attack)
There are a variety of tools available to conduct ARP attacks. However, the mindset of the attack is static, so it is easy to detect such an attack by knowing the ARP protocol workflow and Wireshark skills.
- Works on the local network
- Enables the communication between MAC addresses
- Not a secure protocol
- Not a routable protocol
- It doesn't have an authentication function
- Common patterns are request & response, announcement and gratuitous packets.

Before investigating the traffic, let's review some legitimate and suspicious ARP packets. The legitimate requests are similar to the shown picture: a broadcast request that asks if any of the available hosts use an IP address and a reply from the host that uses the particular IP address.

| **Notes**                                                                                                                                                                                                                                          | **Wireshark filter**                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Global search                                                                                                                                                                                                                                      | - `arp`                                                                                                                                                                                                                                                |
| "ARP" options for grabbing the low-hanging fruits:  - Opcode 1: ARP requests. - Opcode 2: ARP responses. - **Hunt:** Arp scanning - **Hunt:** Possible ARP poisoning detection - **Hunt:** Possible ARP flooding from detection: | - `arp.opcode == 1`  - `arp.opcode == 2`  - `arp.dst.hw_mac==00:00:00:00:00:00`  - `arp.duplicate-address-detected or arp.duplicate-address-frame`  - `((arp) && (arp.opcode == 1)) && (arp.src.hw_mac == target-mac-address)` |
A suspicious situation means having two different ARP responses (conflict) for a particular IP address. In that case.

---
#### DHCP Analysis

**DHCP** protocol, or **D**ynamic **H**ost **C**onfiguration **P**rotocol **(DHCP)****,** is the technology responsible for managing automatic IP address and required communication parameters assignment.

**DHCP investigation in a nutshell:**

| **Notes**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | **Wireshark Filter**                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global search.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | - `dhcp` or `bootp`                                                                                                                                                                                                                     |
| Filtering the proper DHCP packet options is vital to finding an event of interest.        - **"DHCP Request"** packets contain the hostname information - **"DHCP ACK"** packets represent the accepted requests - **"DHCP NAK"** packets represent denied requests  Due to the nature of the protocol, only "Option 53" ( request type) has predefined static values. You should filter the packet type first, and then you can filter the rest of the options by "applying as column" or use the advanced filters like "contains" and "matches". | - Request: `dhcp.option.dhcp == 3`  - ACK: `dhcp.option.dhcp == 5`  - NAK: `dhcp.option.dhcp == 6`                                                                                                                          |
| **"DHCP Request"** options for grabbing the low-hanging fruits:  - **Option 12:** Hostname. - **Option 50:** Requested IP address. - **Option 51:** Requested IP lease time. - **Option 61:** Client's MAC address.                                                                                                                                                                                                                                                                                                                                      | - `dhcp.option.hostname contains "keyword"`                                                                                                                                                                                             |
| **"DHCP ACK"** options for grabbing the low-hanging fruits:  - **Option 15:** Domain name. - **Option 51:** Assigned IP lease time.                                                                                                                                                                                                                                                                                                                                                                                                                            | - `dhcp.option.domain_name contains "keyword"`                                                                                                                                                                                          |
| **"DHCP NAK"** options for grabbing the low-hanging fruits:  - **Option 56:** Message (rejection details/reason).                                                                                                                                                                                                                                                                                                                                                                                                                                                 | As the message could be unique according to the case/situation, It is suggested to read the message instead of filtering it. Thus, the analyst could create a more reliable hypothesis/result by understanding the event circumstances. |

---
#### NetBIOS (NBNS) Analysis

**NetBIOS** or **Net**work **B**asic **I**nput/**O**utput **S**ystem is the technology responsible for allowing applications on different hosts to communicate with each other.

**NBNS investigation in a nutshell:**

| **Notes**                                                                                                                                                                       | **Wireshark Filter**             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Global search.                                                                                                                                                                  | - `nbns`                         |
| "NBNS" options for grabbing the low-hanging fruits:  - **Queries:** Query details. - Query details could contain **"name, Time to live (TTL) and IP address details"** | - `nbns.name contains "keyword"` |

---
#### Kerberos Analysis

**Kerberos** is the default authentication service for Microsoft Windows domains. It is responsible for authenticating service requests between two or more computers over the untrusted network. The ultimate aim is to prove identity securely.

**Kerberos investigation in a nutshell:**

| **Notes**                                                                                                                                                                                                                                                                                                                                                                           | **Wireshark Filter**                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Global search.                                                                                                                                                                                                                                                                                                                                                                      | - `kerberos`                                                                                                       |
| User account search:  - **CNameString:** The username.  **Note:** Some packets could provide hostname information in this field. To avoid this confusion, filter the **"$"** value. The values end with **"$"** are hostnames, and the ones without it are user names.                                                                                                  | - `kerberos.CNameString contains "keyword"`  - `kerberos.CNameString and !(kerberos.CNameString contains "$" )` |
| "Kerberos" options for grabbing the low-hanging fruits:  - **pvno:** Protocol version. - **realm:** Domain name for the generated ticket.        - **sname:** Service and domain name for the generated ticket. - **addresses:** Client IP address and NetBIOS name.         **Note:** the "addresses" information is only available in request packets. | - `kerberos.pvno == 5`  - `kerberos.realm contains ".org"`   - `kerberos.SNameString == "krbtg"`       |

---
#### ICMP analysis
Usually, ICMP tunnelling attacks are anomalies appearing/starting after a malware execution or vulnerability exploitation. As the ICMP packets can transfer an additional data payload, adversaries use this section to exfiltrate data and establish a C2 connection. It could be a TCP, HTTP or SSH data. As the ICMP protocols provide a great opportunity to carry extra data, it also has disadvantages. Most enterprise networks block custom packets or require administrator privileges to create custom ICMP packets.

A large volume of ICMP traffic or anomalous packet sizes are indicators of ICMP tunnelling. Still, the adversaries could create custom packets that match the regular ICMP packet size (64 bytes), so it is still cumbersome to detect these tunnelling activities. However, a security analyst should know the normal and the abnormal to spot the possible anomaly and escalate it for further analysis.

| **Notes**                                                                                                                                                                | **Wireshark filters**      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Global search                                                                                                                                                            | - `icmp`                   |
| "ICMP" options for grabbing the low-hanging fruits:  - Packet length. - ICMP destination addresses.        - Encapsulated protocol signs in ICMP payload. | - `data.len > 64 and icmp` |

---
#### DNS analysis
Similar to ICMP tunnels, DNS attacks are anomalies appearing/starting after a malware execution or vulnerability exploitation. Adversary creates (or already has) a domain address and configures it as a C2 channel. The malware or the commands executed after exploitation sends DNS queries to the C2 server. However, these queries are longer than default DNS queries and crafted for subdomain addresses. Unfortunately, these subdomain addresses are not actual addresses; they are encoded commands as shown below:

**"encoded-commands.maliciousdomain.com"**
When this query is routed to the C2 server, the server sends the actual malicious commands to the host. As the DNS queries are a natural part of the networking activity, these packets have the chance of not being detected by network perimeters. A security analyst should know how to investigate the DNS packet lengths and target addresses to spot these anomalies.

| **Notes**                                                                                                                                                                                                                                                                                                                                                                                 | **Wireshark Filter**                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Global search                                                                                                                                                                                                                                                                                                                                                                             | - `dns`                                                              |
| "DNS" options for grabbing the low-hanging fruits:  - Query length. - Anomalous and non-regular names in DNS addresses. - Long DNS addresses with encoded subdomain addresses. - Known patterns like dnscat and dns2tcp. - Statistical analysis like the anomalous volume of DNS requests for a particular target.  **!mdns:** Disable local link device queries. | - `dns contains "dnscat"`  - `dns.qry.name.len > 15 and !mdns` |

---
#### FTP Analysis

| **Notes**                                                                                                                                                                                                                                               | **Wireshark Filter**                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global search                                                                                                                                                                                                                                           | - `ftp`                                                                                                                                                                                       |
| **"FTP"** options for grabbing the low-hanging fruits:  - **x1x series:** Information request responses. - **x2x series:** Connection messages. - **x3x series:** Authentication messages.  **Note:** "200" means command successful. | **---**                                                                                                                                                                                       |
| "x1x" series options for grabbing the low-hanging fruits:  - **211:** System status. - **212:** Directory status. - **213:** File status                                                                                                    | - `ftp.response.code == 211`                                                                                                                                                                  |
| "x2x" series options for grabbing the low-hanging fruits:  - **220:** Service ready. - **227:** Entering passive mode. - **228:** Long passive mode. - **229:** Extended passive mode.                                                   | - `ftp.response.code == 227`                                                                                                                                                                  |
| "x3x" series options for grabbing the low-hanging fruits:  - **230:** User login. - **231:** User logout. - **331:** Valid username. - **430:** Invalid username or password - **530:** No login, invalid password.                   | - `ftp.response.code == 230`                                                                                                                                                                  |
| "FTP" commands for grabbing the low-hanging fruits:  - **USER:** Username. - **PASS:** Password. - **CWD:** Current work directory. - **LIST:** List.                                                                                    | - `ftp.request.command == "USER"`  - `ftp.request.command == "PASS"`  - `ftp.request.arg == "password"`                                                                           |
| Advanced usages examples for grabbing low-hanging fruits:  - **Bruteforce signal:** List failed login attempts. - **Bruteforce signal:** List target username. - **Password spray signal:** List targets for a static password.             | - `ftp.response.code == 530`  - `(ftp.response.code == 530) and (ftp.response.arg contains "username")`  - `(ftp.request.command == "PASS" ) and (ftp.request.arg == "password")` |

---
#### HTTP Analysis

| **Notes**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | **Wireshark Filter**                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global search  **Note:** HTTP2 is a revision of the HTTP protocol for better performance and security. It supports binary data transfer and request&response multiplexing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | - `http`  - `http2`                                                                                                                                                                                              |
| "HTTP **Request Methods"** for grabbing the low-hanging fruits:  - GET - POST - Request: Listing all requests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | - `http.request.method == "GET"`  - `http.request.method == "POST"`  - `http.request`                                                                                                                      |
| "HTTP Response Status Codes" for grabbing the low-hanging fruits:  - **200 OK:** Request successful. - **301 Moved Permanently:** Resource is moved to a new URL/path (permanently). - **302 Moved Temporarily:** Resource is moved to a new URL/path (temporarily). - **400 Bad Request:** Server didn't understand the request. - **401 Unauthorised:** URL needs authorisation (login, etc.). - **403 Forbidden:** No access to the requested URL.  - **404 Not Found:** Server can't find the requested URL. - **405 Method Not Allowed:** Used method is not suitable or blocked. - **408 Request Timeout:**  Request look longer than server wait time. - **500 Internal Server Error:** Request not completed, unexpected error. - **503 Service Unavailable:** Request not completed server or service is down. | - `http.response.code == 200`  - `http.response.code == 401`  - `http.response.code == 403`  - `http.response.code == 404`  - `http.response.code == 405`  - `http.response.code == 503` |
| "HTTP Parameters" for grabbing the low-hanging fruits:  - **User agent:** Browser and operating system identification to a web server application. - **Request URI:** Points the requested resource from the server.        - **Full *URI:** Complete URI information.  ***URI:** Uniform Resource Identifier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | - `http.user_agent contains "nmap"`  - `http.request.uri contains "admin"`  - `http.request.full_uri contains "admin"`                                                                                     |
| "HTTP Parameters" for grabbing the low-hanging fruits:  - **Server:** Server service name.        - **Host:** Hostname of the server - **Connection:** Connection status.        - **Line-based text data:** Cleartext data provided by the server. - **HTML Form URL Encoded:** Web form information.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | - `http.server contains "apache"`  - `http.host contains "keyword"`  - `http.host == "keyword"`  - `http.connection == "Keep-Alive"`  - `data-text-lines contains "keyword"`                   |

#### User Agent Analysis
Adversaries often disguise attacks to resemble legitimate traffic, using sophisticated techniques. The "User-Agent" field in HTTP traffic is a valuable resource for detecting anomalies. However, relying solely on User-Agent information is not enough, as attackers can mimic natural traffic. Never whitelist User-Agents, even if they seem legitimate. Use User-Agent analysis as an additional tool for detecting obvious anomalies. If uncertain about a User-Agent value, verify it through web searches to compare with standard or known values.

| **Notes**                                                                                                                                                                                                                                                                                                                                                                                                            | **Wireshark Filter**                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global search.                                                                                                                                                                                                                                                                                                                                                                                                       | - `http.user_agent`                                                                                                                                      |
| Research outcomes for grabbing the low-hanging fruits:  - Different user agent information from the same host in a short time notice. - Non-standard and custom user agent info. - Subtle spelling differences. **("Mozilla" is not the same as  "Mozlilla" or "Mozlila")** - Audit tools info like Nmap, Nikto, Wfuzz and sqlmap in the user agent field. - Payload data in the user agent field. | - `(http.user_agent contains "sqlmap") or (http.user_agent contains "Nmap") or (http.user_agent contains "Wfuzz") or (http.user_agent contains "Nikto")` |
#### Log4j Analysis
A proper investigation starts with prior research on threats and anomalies going to be hunted. Let's review the knowns on the "Log4j" attack before launching Wireshark.

| **Notes**                                                                                                                                                                                     | **Wireshark Filters**                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Research outcomes** for grabbing the low-hanging fruits:  - The attack starts with a "POST" request - There are known cleartext patterns: "**jndi:ldap**" and "**Exploit.class**". | - `http.request.method == "POST"`  - `(ip contains "jndi") or ( ip contains "Exploit")`  - `(frame contains "jndi") or ( frame contains "Exploit")`  - `(http.user_agent contains "$") or (http.user_agent contains "==")` |

#### HTTPS Analysis
| Notes                                                                                                                                                                                                                                                                                                                                                        | Wireshark Filter                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| "HTTPS Parameters" for grabbing the low-hanging fruits:  - **Request:** Listing all requests        - **TLS:** Global TLS search - TLS Client Request - TLS Server response - Local Simple Service Discovery Protocol (SSDP)  **Note:** SSDP is a network protocol that provides advertisement and discovery of network services. | - `http.request`  - `tls`  - `tls.handshake.type == 1`  - `tls.handshake.type == 2`  - `ssdp` |
Similar to the TCP three-way handshake process, the TLS protocol has its handshake process. The first two steps contain "Client Hello" and "Server Hello" messages. The given filters show the initial hello packets in a capture file. These filters are helpful to spot which IP addresses are involved in the TLS handshake.

- Client Hello: `(http.request or tls.handshake.type == 1) and !(ssdp)`
- Server Hello: `(http.request or tls.handshake.type == 2) and !(ssdp)`
---
## Tshark
**Command-Line Interface and Parameters**

| **Parameter** | **Purpose**                                                                                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| -r            | - Read/input function. Read a capture file. - `tshark -r demo.pcapng`                                                                                          |
| -c            | - Packet count. Stop after capturing a specified number of packets. - E.g. stop after capturing/filtering/reading 10 packets. - `tshark -c 10`              |
| -w            | - Write/output function. Write the sniffed traffic to a file. - `tshark -w sample-capture.pcap`                                                                |
| -V            | - Verbose. - Provide detailed information **for each packet**. This option will provide details similar to Wireshark's "Packet Details Pane". - `tshark -V` |
| -q            | - Silent mode. - Suspress the packet outputs on the terminal. - `tshark -q`                                                                                 |
| -x            | - Display packet bytes. - Show packet details in hex and ASCII dump for each packet. - `tshark -x`                                                          |
**Capture Condition Parameters**
As a network sniffer and packet analyser, TShark can be configured to count packets and stop at a specific point or run in a loop structure

| **Parameter** | **Purpose**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|               | Define capture conditions for a single run/loop. STOP after completing the condition. Also known as "Autostop".                                                                                                                                                                                                                                                                                                                                                                                                      |
| -a            | - **Duration:** Sniff the traffic and stop after X seconds. Create a new file and write output to it.         - `tshark -w test.pcap -a duration:1`  - **Filesize:** Define the maximum capture file size. Stop after reaching X file size (KB).  - `tshark -w test.pcap -a filesize:10`  - **Files:** Define the maximum number of output files. Stop after X files.  - `tshark -w test.pcap -a filesize:10 -a files:3`                                                            |
|               | Ring buffer control options. Define capture conditions for multiple runs/loops. (INFINITE LOOP).                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -b            | - **Duration:** Sniff the traffic for X seconds, create a new file and write output to it.          - `tshark -w test.pcap -b duration:1`  - **Filesize:** Define the maximum capture file size. Create a new file and write output to it after reaching filesize X (KB).  - `tshark -w test.pcap -b filesize:10`  - **Files:** Define the maximum number of output files. Rewrite the first/oldest file after creating X files.  - `tshark -w test.pcap -b filesize:10 -b files:3` |

---
#### Capture Filters

| **Qualifier** | **Details and Available Options**                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Type**      | Target match type. You can filter IP addresses, hostnames, IP ranges, and port numbers. Note that if you don't set a qualifier, the "host" qualifier will be used by default.  - host \| net \| port \| portrange - Filtering a host  - `tshark -f "host 10.10.10.10"`  - Filtering a network range   - `tshark -f "net 10.10.10.0/24"`  - Filtering a Port  - `tshark -f "port 80"`  - Filtering a port range  - `tshark -f "portrange 80-100"` |
| **Direction** | Target direction/flow. Note that if you don't use the direction operator, it will be equal to "either" and cover both directions.  - src \| dst - Filtering source address  - `tshark -f "src host 10.10.10.10"`  - Filtering destination address  - `tshark -f "dst host 10.10.10.10"`                                                                                                                                                                                  |
| **Protocol**  | Target protocol.  - arp \| ether \| icmp \| ip \| ip6 \| tcp \| udp - Filtering TCP  - `tshark -f "tcp"`  - Filtering MAC address  - `tshark -f "ether host F8:DB:C5:A2:5D:81"`  - You can also filter protocols with IP Protocol numbers assigned by IANA. - Filtering IP Protocols 1 (ICMP)  - `tshark -f "ip proto 1"` - [**Assigned Internet Protocol Numbers**](https://www.iana.org/assignments/protocol-numbers/protocol-numbers.xhtml)         |

---
#### Display Filters

| **Display Filter Category** | **Details and Available Options**                                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Protocol: IP**            | - Filtering an IP without specifying a direction.         - `tshark -Y 'ip.addr == 10.10.10.10'`  - Filtering a network range   - `tshark -Y 'ip.addr == 10.10.10.0/24'`  - Filtering a source IP  - `tshark -Y 'ip.src == 10.10.10.10'`  - Filtering a destination IP  - `tshark -Y 'ip.dst == 10.10.10.10'` |
| **Protocol: TCP**           | - Filtering TCP port         - `tshark -Y 'tcp.port == 80'`  - Filtering source TCP port  - `tshark -Y 'tcp.srcport == 80'`                                                                                                                                                                                                           |
| **Protocol: HTTP**          | - Filtering HTTP packets         - `tshark -Y 'http'`  - Filtering HTTP packets with response code "200"  - `tshark -Y "http.response.code == 200"`                                                                                                                                                                                   |
| **Protocol: DNS**           | - Filtering DNS packets         - `tshark -Y 'dns'`  - Filtering all DNS "A" packets  - `tshark -Y 'dns.qry.type == 1'`                                                                                                                                                                                                               |

---
#### Command-Line Wireshark Features I | Statistics
| **Parameter** | **Purpose**                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| --color       | - Wireshark-like colourised output. - `tshark --color`                                                                                                                                                                                                                                                                                                                                                      |
| -z            | - Statistics - There are multiple options available under this parameter. You can view the available filters under this parameter with:  - `tshark -z help`  - Sample usage.  - `tshark -z filter`  - Each time you filter the statistics, packets are shown first, then the statistics provided. You can suppress packets and focus on the statistics by using the `-q` parameter. |
**Statistics | Protocol hierarchy**
Protocol hierarchy helps analysts to see the protocols used, frame numbers, and size of packets in a tree view based on packet numbers. Use the `-z io,phs -q` parameters to view the protocol hierarchy.

**Statistics | Packet Lengths Tree**
The packet lengths tree view helps analysts to overview the general distribution of packets by size in a tree view. Use the `-z plen,tree -q` parameters to view the packet lengths tree.

**Statistics | Endpoints**
The endpoint statistics view helps analysts to overview the unique endpoints. It also shows the number of packets associated with each endpoint. Use the `-z endpoints,ip -q` parameters to view IP endpoints. Note that you can choose other available protocols as well. like: (eth, ipv6, tcp, udp, wlan)

**Statistics | Conversations**
The conversations view helps analysts to overview the traffic flow between two particular connection points. Similar to endpoint filtering, conversations can be viewed in multiple formats. Use the `-z conv,ip -q` parameters to view IP conversations.

**Statistics | IPv4 and IPv6**
You can filter the available protocol types and view the details using the `-z ptype,tree -q` parameters.
- **IPv4:** `-z ip_hosts,tree -q`
- **IPv6:** `-z ipv6_hosts,tree -q`

For complex cases and in-depth analysis, you will need to correlate the finding by focusing on the source and destination addresses. You can filter all source and destination addresses using the parameters given below.
- **IPv4**: `-z ip_srcdst,tree -q`
- **IPv6**: `-z ipv6_srcdst,tree -q`

In some cases, you will need to focus on the outgoing traffic to spot the used services and ports. You can filter all outgoing traffic by using the parameters given below.
- **IPv4**: `-z dests,tree -q`
- **IPv6**: `-z ipv6_dests,tree -q`

**Statistics | DNS**
This option provides statistics on DNS packets by summarising the available info. You can filter the packets and view the details using the `-z dns,tree -q` parameters.

**Statistics | HTTP**
This option provides statistics on HTTP packets by summarising the load distribution, requests, packets, and status info. You can filter the packets and view the details using the parameters given below.
- **Packet and status counter for HTTP:** `-z http,tree -q`
- **Packet and status counter for HTTP2:** `-z http2,tree -q`
- **Load distribution:** `-z http_srv,tree -q`
- **Requests:** `-z http_req,tree -q`
- **Requests and responses:** `-z http_seq,tree -q`
---
#### Command-Line Wireshark Features III | Streams, Objects and Credentials

**Follow Stream**
This option helps analysts to follow traffic streams similar to Wireshark. The query structure is explained in the table given below.

| **Main Parameter** | **Protocol**                        | **View Mode**    | **Stream Number**    | **Additional Parameter** |
| ------------------ | ----------------------------------- | ---------------- | -------------------- | ------------------------ |
| -z follow          | - TCP - UDP - HTTP - HTTP2 | - HEX - ASCII | 0 \| 1 \| 2 \| 3 ... | -q                       |
**Export Objects**
This option helps analysts to extract files from DICOM, HTTP, IMF, SMB and TFTP. The query structure is explained in the table given below.

| **Main Parameter** | **Protocol**                                  | **Target Folder**                | **Additional Parameter** |
| ------------------ | --------------------------------------------- | -------------------------------- | ------------------------ |
| --export-objects   | - DICOM - HTTP - IMF - SMB - TFTP | Target folder to save the files. | -q                       |

You can filter the packets and follow the streams by using the parameters given below.
- `--export-objects http,/home/ubuntu/Desktop/extracted-by-tshark -q`

**Credentials**
This option helps analysts to detect and collect cleartext credentials from FTP, HTTP, IMAP, POP and SMTP. You can filter the packets and find the cleartext credentials using the parameters below.
- `-z credentials -q`
---
#### Advanced Filtering Options | Contains, Matches and Extract Fields

**Extract Fields**

| **Main Filter** | **Target Field** | **Show Field Name** |
| --------------- | ---------------- | ------------------- |
| -T fields       | -e &lt;field name&gt;  | -E header=y         |
**Note:** You need to use the -e parameter for each field you want to display.

You can filter any field by using the field names as shown below.
- `-T fields -e ip.src -e ip.dst -E header=y -c 5 `
---
## Windows Event Logs
The Windows Event Logs are not text file can be viewed using a text editor, the raw data can be translated into **xml** using windows API, the Event Logs format **.evt or .evtx**, The log files with the .evtx file extension typically reside in `C:\Windows\System32\winevt\Logs.`

**Event Viewer** can be launched by typing `eventvwr.msc`

**wevtutil.exe** enables you to retrieve information about event logs and publishers. You can also use this command to install and uninstall event manifests, to run queries, and to export, archive, and clear logs

**Get-WinEvent** gets events from event logs and event tracing log files on local and remote computers.
1. **Log Filtering**
	1. the use of the FilterHashtable parameter is recommended to filter event logs
	2. The syntax of a hash table is as follows: `@{ <name> = <value>; [<name> = <value> ] ...}`

**XPath** provide a standard syntax and semantics for addressing parts of an XML document and manipulating strings, numbers, and booleans.
1. The First tag can be an `*` or the word 'Event', so the command looks like: `Get-WinEvent -LogName Application -FilterXPath '*'`
2. When you need to filter more tags add '/', like `Get-WinEvent -LogName Application -FilterXPath '*/System/EventID=4101'`

---
## Sysmon
System Monitor (Sysmon) is a Windows system service and device driver that, once installed on a system, remains resident across system reboots to monitor and log system activity to the Windows event log.

#### Sysmon Event IDs:
1. **Event ID 1: Process Creation**
   - Tracks new processes for anomalies (e.g., excludes `svchost.exe` with specific parameters).
2. **Event ID 3: Network Connection**
   - Monitors remote connections (e.g., flags `nmap.exe` and port `4444`).
3. **Event ID 7: Image Loaded**
   - Detects loaded DLLs (e.g., flags DLLs in `\Temp\` directory).
4. **Event ID 8: CreateRemoteThread**
   - Identifies code injection (e.g., alerts on Cobalt Strike beacons).
5. **Event ID 11: File Created**
   - Logs file creation (e.g., flags ransomware files like `HELP_TO_SAVE_FILES`).
6. **Event ID 12/13/14: Registry Events**
   - Tracks registry changes (e.g., flags edits in `Windows\System\Scripts`).
7. **Event ID 15: FileCreateStreamHash**
   - Detects hidden files in **Alternate Data Streams** (e.g., `.hta` files).
8. **Event ID 22: DNS Events**
   - Logs DNS queries (e.g., excludes `.microsoft.com` to reduce noise).

---
## Osquery
It converts the operating system into a relational database. It allows us to ask questions from the tables using SQL queries, like returning the list of running processes.

To list all tables that can be queried, `.tables`, like `.tables process, user`
Can list a table's schema with the `.schema table_name`
SQL Query Syntax `select column1, column2, column3 from table;`

all your queries will start with a SELECT statement. you are only querying information on an endpoint. You won't be **updating** or **deleting** any information/data on the endpoint.

The exception to the rule: Using other SQL statements, such as **UPDATE** and **DELETE**, is possible, but only if you're creating run-time tables (views).
#### Exploring Installed Programs
To view all information about the installed programs
`SELECT * FROM programs LIMIT 1;`  **LIMIT** followed by the number to limit the results to display.

Can select specific columns by `SELECT name, version, install_location, install_date from programs limit 1;`

To see how many programs or entries in any table are returned, we can use the **count()** function.
`SELECT count(*) from programs;`

The **WHERE** clause is used to filter records and narrow down query results like.
`SELECT * FROM users WHERE username='ahmed';`

### SQL **WHERE** Clause Filtering Operators
These operators allow fine-grained control over what rows are returned in a query:
- **`=` [equal]:** Matches rows where the column is exactly equal to a value.
- **`<>` [not equal]:** Matches rows where the column is not equal to a value.
- **`>` and `>=`:** Matches rows where the column is greater than (or greater than or equal to) a value.
- **`<` and `<=`:** Matches rows where the column is less than (or less than or equal to) a value.
- **`BETWEEN`:** Matches rows where the column value falls within a specified range (inclusive).
- **`LIKE`:** Matches rows based on pattern matching with wildcards:
  - `%`: Matches zero or more characters (e.g., `'%abc'` matches any string ending in "abc").
  - `_`: Matches exactly one character (e.g., `'a_c'` matches "abc" but not "abbc").

### Wildcard Rules in Osquery
In Osquery, wildcards are especially useful for monitoring file system changes or querying folder structures:
- **`%` (single-level wildcard):** Matches files or folders at one specific directory level.
- **``:**
   - Matches changes recursively to all files and subdirectories inside each `Library` folder.
5. **`/bin/%sh`:**
   - Matches changes in the `bin` directory for files ending with "sh".
### Joining Tables using **JOIN** Function
OSquery can also be used to join two tables based on a column that is shared by both tables. like:

Query1: `select uid, pid, name, path from processes;`
Query2: `select uid, username from users;`
Joined Query: `select p.pid, p.name, p.path, u.username from processes p JOIN users u on u.uid=p.uid LIMIT 10;`

---
## Wazuh

| **Field**                | **Value**                                        | **Description**                                                                                                                                          |
| ------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **agent.ip**             | 10.10.73.118                                     | This is the IP address of the agent that the alert was triggered on.                                                                                     |
| **agent.name**           | ip-10-10-73-118                                  | This is the hostname of the agent that the alert was triggered on.                                                                                       |
| **rule.description**     | sshd: Attempt to login using a non-existent user | This field is a brief description of what the event is alerting to.                                                                                      |
| **rule.mitre.technique** | Brute-Force                                      | This field explains the MITRE technique that the alert pertains to.                                                                                      |
| **rule.mitre.id**        | T1110                                            | This field is the MITRE ID of the alert.                                                                                                                 |
| **rule.id**              | 5710                                             | This field is the ID assigned to the alert by Wazuh's ruleset.                                                                                           |
| **location**             | /var/log/auth.log                                | This field is the location of the file that the alert was generated from on the agent. In this example, it is the authentication log on the Linux agent. |

---
## SEIM: ELK
**ElasticSearch** is afull-text search and analystics engine used to store JOSN-formated documents.

**Logstash** is a data processing engine used to take the data from different sources, apply the filler on it or normalize it, and then sent it to destination which could be Kibana. A configuration file is divided into three parts:
1. The **input** part is where the user defines the source data.
2. The **filter** part is where the user specifies the filter option to normalize the log ingested
3. The **output** part is where the user wants the filtered data to sent.

**Beats** is a **host-based** agent is used to transfer data from the endpoints to elasticsearch.

**Kibana** is a web-based data visualization that works with elasticsearch to analyze, investigate and visualize the data stream in real-time.

so, to sum-up:
1. Beats is a set of different data shipping agents used to collect data from multiple agents. Like Winlogbeat is used to collect windows event logs.
2. Logstash collects data from beats, ports or files, etc., parses/normalizes it into field value pairs, and stores them into elasticsearch.
3. Elasticsearch acts as a database used to search and analyze the data.
4. Kibana is responsible for displaying and visualizing the data stored in elasticsearch. The data stored in elasticseach can easily be shaped into different visualizations, time charts, infographics, using Kibana.
#### KQL (Kibana Query Language)
Is a search query language used to search the ingested logs in the elasticsearch.

**Free text Search** allows users to search for the logs, A simple search of the term "xyz" will return all the documents that contain this term.
1. **Wild Card** allows the wild card `*` to match parts of the term, like "xyz*".
2. **Logical Operators (AND | OR | NOT)**.

**Field-based search** this search has special syntax as `FIELD:VALUE` like, `Source_ip : 238.163.231.224 AND UserName : Suleman`

---
## SIEM: Splunk
Splunk has three main components, namely Forwarder, Indexer, and Search Head.
1. **Splunk Forwarder** is a agent installed on the endpoint to be monitored, and it's main task is to collect data and send it to the Splunk.
2. **Splunk Indexer** plays the main role in processing the data it receives from forwarders. It takes the data, normalizes it into field-value pairs, determines the datatype of the data, and stores them as events. Processed data is easy to search and analyze.
3. **Search Head** When the user searches for a term or uses a Search language known as Splunk Search Processing Language, the request is sent to the indexer and the relevant events are returned in the form of field-value pairs.
### Syntax
Certainly! Below is a **generalized version of the Splunk syntax** used in the analysis, removing specific inputs like IP addresses, domain names, and URIs. This makes it reusable for similar scenarios:

---

### **Generalized Splunk Syntax**

| **Syntax**                                                                                                                                                                                                       | **Purpose**                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `index=<index_name> <search_term>`                                                                                                                                                                               | Searches for a specific term in the specified index.                      |
| `index=<index_name> <search_term> sourcetype=<sourcetype>`                                                                                                                                                       | Filters results to only include logs from a specific sourcetype.          |
| `index=<index_name> <search_term> src=<source_ip> sourcetype=<sourcetype>`                                                                                                                                       | Filters results to include logs from a specific sourcetype and source IP. |
| `index=<index_name> <search_term> sourcetype=<sourcetype>* \| stats count(src_ip) as Requests by src_ip \| sort - Requests`                                                                                      | Counts requests by `src_ip` and sorts in descending order.                |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip>`                                                                                                                                            | Filters logs where the destination IP matches the specified value.        |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip> http_method=POST`                                                                                                                           | Filters logs where the HTTP method is `POST`.                             |
| `index=<index_name> <search_term> sourcetype=<sourcetype> dest_ip=<destination_ip> uri=<uri_path>`                                                                                                               | Filters logs targeting a specific URI path.                               |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip> http_method=POST uri=<uri_path> \| table _time uri src_ip dest_ip form_data`                                                                | Displays a table with key fields for analyzing form submissions.          |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip> http_method=POST uri=<uri_path> form_data=*username*passwd* \| table _time uri src_ip dest_ip form_data`                                    | Filters logs containing `username` and `passwd` in `form_data`.           |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip> http_method=POST form_data=*username*passwd* \| rex field=form_data "passwd=(?<creds>\w+)" \| table src_ip creds`                           | Extracts passwords using regex and displays them in a table.              |
| `index=<index_name> sourcetype=<sourcetype> dest_ip=<destination_ip> http_method=POST form_data=*username*passwd* \| rex field=form_data "passwd=(?<creds>\w+)" \| table _time src_ip uri http_user_agent creds` | Displays a table with extracted passwords and user-agent information.     |

---
## Windows Forensics
#### Windows Registry:
The registry on any Windows system contains the following:

| Folder/predefined key  | Description                                                                                                                                                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HKEY_CURRENT_USER**  | Contains the root of the configuration information for the user who is currently logged on. The user's folders, screen colors, and Control Panel settings are stored here. This information is associated with the user's profile. This key is sometimes abbreviated as **HKCU**.               |
| **HKEY_USERS**         | Contains all the actively loaded user profiles on the computer. **HKEY_CURRENT_USER** is a subkey of **HKEY_USERS**. This key is sometimes abbreviated as **HKU**.                                                                                                                              |
| **HKEY_LOCAL_MACHINE** | Contains configuration information specific to the computer (for any user). This key is sometimes abbreviated as **HKLM**.                                                                                                                                                                      |
| **HKEY_CLASSES_ROOT**  | A subkey of **HKEY_LOCAL_MACHINE\Software**. Ensures the correct program opens when a file is opened using Windows Explorer. This key is sometimes abbreviated as **HKCR**. Starting with Windows 2000, this information is stored under both **HKEY_LOCAL_MACHINE** and **HKEY_CURRENT_USER**. |
- **HKEY_LOCAL_MACHINE\Software\Classes**: Contains default settings for all users on the local computer.
- **HKEY_CURRENT_USER\Software\Classes**: Contains settings that override defaults and apply only to the interactive user.
	**HKEY_CLASSES_ROOT** provides a merged view of these two sources for compatibility with earlier Windows versions. Changes for the interactive user must be made under **HKEY_CURRENT_USER\Software\Classes**, while default settings are modified under **HKEY_LOCAL_MACHINE\Software\Classes**. Writing to **HKEY_CLASSES_ROOT** stores data under **HKEY_LOCAL_MACHINE\Software\Classes**, unless the key exists under **HKEY_CURRENT_USER\Software\Classes**, in which case it stores data there.
	**HKEY_CURRENT_CONFIG** | Contains information about the hardware profile used by the local computer at system startup.

#### Current control set:
The hives containing the machine's configuration data used for controlling system startup are called Control Sets. in most cases, there're two Control Sets (ControlSet001, ControlSet002). ControlSet001 will point to the Control Set that the machine booted with, and ControlSet002 will be the last known good configuration.

#### ShellBags
store user-specific folder view settings and MRU (Most Recently Used) information in the Windows registry. They are located in specific paths within USRCLASS.DAT and NTUSER.DAT. While tools like Registry Explorer are limited in analyzing ShellBags, ShellBag Explorer provides a user-friendly way to extract and interpret this data for forensic purposes.

Here’s a concise summary of the key points regarding Windows artifacts related to program execution tracking, written in paragraph form:

---

#### UserAssist
Windows tracks applications launched via Windows Explorer for statistical purposes using the UserAssist registry keys. These keys are located in the NTUSER hive at `NTUSER.DAT\Software\Microsoft\Windows\CurrentVersion\Explorer\UserAssist\{GUID}\Count`. They store information such as the programs launched, the time of their launch, and the number of times they were executed. However, UserAssist does not track programs run via the command line, limiting its scope to GUI-based executions.

---
#### ShimCache (Application Compatibility Cache)
ShimCache, also known as the Application Compatibility Cache (AppCompatCache), is a mechanism used to ensure backward compatibility of applications with the operating system. It tracks all executables launched on the machine and stores data such as the file name, file size, and last modified time. The ShimCache data is located in the SYSTEM hive at `SYSTEM\CurrentControlSet\Control\Session Manager\AppCompatCache`. Since Registry Explorer does not parse ShimCache data in a human-readable format, tools like **AppCompatCacheParser** (part of Eric Zimmerman's utilities) are used to extract and analyze this data. The tool outputs a CSV file, which can be further examined using tools like EZviewer.

---
#### AmCache
The AmCache hive is an artifact related to ShimCache and performs a similar function, but it stores additional execution-related data. This includes the execution path, installation, execution, and deletion times, as well as SHA1 hashes of the executed programs. The AmCache hive is located in the file system at `C:\Windows\appcompat\Programs\Amcache.hve`. Within the hive, information about the last executed programs can be found at `Amcache.hve\Root\File\{Volume GUID}\`. Registry Explorer can parse the AmCache hive to display this information in a readable format.

---
#### BAM/DAM (Background Activity Monitor / Desktop Activity Moderator)
The Background Activity Monitor (BAM) and Desktop Activity Moderator (DAM) are components of the Modern Standby system in Windows. BAM monitors the activity of background applications, while DAM optimizes power consumption on devices. Both store information about program executions in the Windows registry. The relevant registry locations are `SYSTEM\CurrentControlSet\Services\bam\UserSettings\{SID}` for BAM and `SYSTEM\CurrentControlSet\Services\dam\UserSettings\{SID}` for DAM. These locations contain details such as the full paths of last-run programs and their last execution times.

---
#### External Devices/USB device forensics
When performing forensic analysis, identifying USB devices connected to a system is crucial. Key registry locations store this information:
1. **Device Identification**:
   - `SYSTEM\CurrentControlSet\Enum\USBSTOR` tracks USB storage devices (vendor ID, product ID, version, serial number).
   - `SYSTEM\CurrentControlSet\Enum\USB` tracks all USB devices.
2. **Connection Timestamps**:
   - `SYSTEM\CurrentControlSet\Enum\USBSTOR\Ven_Prod_Version\USBSerial#\Properties\{83da6326-97a6-4088-9453-a19231573b29}\####` stores:
     - **0064**: First connection time.
     - **0066**: Last connection time.
     - **0067**: Last removal time.
3. **Volume Name**:
   - `SOFTWARE\Microsoft\Windows Portable Devices\Devices` contains volume names (e.g., "USB_DRIVE") linked to GUIDs.
### Registry Forensics Cheatsheet

#### Tools for registry forensics

| **Step**                   | **Tools**                    | **Purpose**                                         |
| -------------------------- | ---------------------------- | --------------------------------------------------- |
| **Acquisition**            | FTK Imager, KAPE, Autopsy    | Securely extract registry hives.                    |
| **Parsing/Initial Review** | RegRipper, Registry Explorer | Extract and analyze high-value artifacts.           |
| **Timeline Analysis**      | KAPE                         | Correlate registry timestamps with system activity. |

---
## FAT file systems
The **bits** that make up a file are stored in **clusters**. All the filenames on a file system, their starting clusters, and their lengths are stored in **directories**. And the location of each cluster on the disk is stored in **the File Allocation Table**.

The chances of coming across a FAT12 filesystem are very rare nowadays. FAT16 and FAT32 are still used in some places, like USB drives, SD cards, or Digital cameras.
####  exFAT file system
The exFAT file system was developed by Microsoft to address the limitations of FAT32, particularly its 4GB maximum file size, which became restrictive for high-resolution images and videos. Unlike NTFS, exFAT was designed without added security features and overhead, making it more suitable for digital media devices. It is now the default file system for SD cards larger than 32GB and widely adopted by digital device manufacturers.

## NFTS New Technology File System
1. **Journaling**
	The NTFS keeps a log of changes to the metadata in the volume. This helps the system recover from a crash or data movement. This log is stored in $LOGFILE in root directory.

2. **Access Controls**
	The FAT file system did not have access controls based on the user. The NTFS file system has access controls that define the owner of a file/directory and permissions for each user.

3. **Volume Shadow Copy**
	The NTFS file system keeps track of changes made to a file using a feature called Volume Shadow Copies. Using this feature, a user can restore previous file versions for recovery or system restore.

4. **Alternate Data Streams (ADS)**
	A file is a stream of data organized in a file system, ADS is a feature that allows files to have multiple streams of data stored in a single file.
	1. The **Zone.Identifier** usually has simple text with the stream "ZoneID=3." Value 3 means that the file was downloaded from the Internet and it's potentially unsafe. The values could be from other zones. They are listed in the following:
		1. NoZone = -1
		2. MyComputer = 0
		3. Intranet = 1
		4. Trusted = 2
		5. Internet = 3
		6. Untrusted = 4
	Most browsers, and many other Internet applications such as chat and mail clients, are tagging all downloaded files with the **Zone.Identifier ADS.** Also may contain additional useful data such as Host URL and Referrer URL of the downloaded file. That is how a Word document or PowerPoint presentation gets recognized as being downloaded from the Internet.

5. **Master File Table (MFT)**
	Like the File Allocation Table, there is a Master File Table in NTFS. However, the Master File Table, or MFT, is much more extensive than the File Allocation Table. It is a structured database that tracks the objects stored in a volume. Therefore, we can say that the NTFS file system data is organized in the Master File Table. From a forensics point of view, the following are some of the critical files in the MFT:
		1. **$MFT**
			1. The $MFT is the first record in the volume. The Volume Boot Record (VBR) points to the cluster where it is located. $MFT stores information about the clusters where all other objects present on the volume are located. This file contains a directory of all the files present on the volume.
		2. **$LOGFILE**
			1. The $LOGFILE stores the transactional logging of the file system. It helps maintain the integrity of the file system in the event of a crash.
		3. **$UsnJrnl**
			1. It stands for the Update Sequence Number (USN) Journal. It is present in the $Extend record. It contains information about all the files that were changed in the file system and the reason for the change. It is also called the change journal.

**MFTECmd.exe** used to explore MFT files `MFTECmd.exe -f <path-to-$MFT-file> --csv <path-to-save-results-in-csv>`

6. **Deleted files and Data recovery**
	When we delete a file from the file system, the file system deletes the entries that store the file's location on the disk, The location where the file existed is now available for writing or unallocated. However, the file contents on disk are still there, as long as they are not overwritten by file system while copying another file. So, There is a data on the disk in different unallocated clusters which can possible be recovered.

7. **Windows Prefetch files**
	Windows Prefetch files, located in `C:\Windows\Prefetch`, store information about executed programs to speed up future launches. These `.pf` files contain details like the timestamps of the last 8 executions of a file, run count, and files/device handles used by the program. Tools like **PECmd.exe** from Eric Zimmerman's toolkit can parse Prefetch files to extract this data when run in an elevated command prompt.
	1. `PECmd.exe -f(for file), -d(for directory) <path-to-Prefetch-files/directory> --csv <path-to-save-csv>`

8. **Windows 10 Timeline**
	Stores recently used applications and files in an SQLite database (`ActivitiesCache.db`), located at:
  ```
  C:\Users\<username>\AppData\Local\ConnectedDevicesPlatform\{randomfolder}\ActivitiesCache.db
  ```
- Contains details like executed applications and their focus time.
- Use **WxTCmd.exe** (Eric Zimmerman's tool) to parse the database:
  ```
  WxTCmd.exe -f <path-to-timeline-file> --csv <path-to-save-csv>
  ```

9. **Windows Jump Lists**
	Stores recently opened files for applications, accessible via the taskbar.
	 Located at:
  ```
  C:\Users\<username>\AppData\Roaming\Microsoft\Windows\Recent\AutomaticDestinations
  ```
- Contains AppID, first/last execution times, and file usage details.
- Use **JLECmd.exe** (Eric Zimmerman's tool) to parse Jump Lists:
  ```
  JLECmd.exe -f <path-to-Jumplist-file> --csv <path-to-save-csv>
  ```

10. **Shortcut Files Analysis**
	Shortcut files store metadata about files opened locally or remotely, including first and last access times and file paths. These files are located at:
	1. C:\Users\&lt;username&gt;\AppData\Roaming\Microsoft\Windows\Recent\
	2. C:\Users\&lt;username&gt;\AppData\Roaming\Microsoft\Office\Recent\

	+ **Using LECmd (Lnk Explorer)**
		Whenever a user opens any file on their system, a LNK file for that file is created by the Windows OS itself. Shortcut files are also LNK files. We can analyze LNK files to determine when and where a file was executed from.

		Eric Zimmerman's LECmd parses .lnk files. Key usage options include:
		+ -f: Specify a file to process.
		+ -d: Process all shortcut files in a directory recursively.
		+ --csv: Save output to a CSV file.
		+ --json: Export data in JSON format.
		+ --pretty: Format JSON output for readability.
			+ Parse a single shortcut file:
				+ `LECmd.exe -f "C:\Temp\example.lnk" --csv "C:\Output"`
			+ Recursively process a directory:
				+ `LECmd.exe -d "C:\Temp" --csv "C:\Output"`
			+ LNK files are located in Windows 10 at:
				+ `"C:\Users\%USERNAME%\AppData\Roaming\Microsoft\Windows\Recent"`
	+ **LNK files can be weaponized by attackers**
		+ A threat actor used a fake **Microsoft Edge LNK file** to maintain persistence. Instead of launching Edge, the shortcut executed a **malicious backdoor (C2)**. The attacker disguised it with the **Edge icon and name**. LNK files are also used for **initial access**, often via **phishing emails**.

11. **IE/Edge History Analysis**
	IE/Edge browsing history also records system file accesses, identifiable by the file:///* prefix. These entries are stored in:
	* `C:\Users\<username>\AppData\Local\Microsoft\Windows\WebCache\WebCacheV*.dat`
* **Using Autopsy**
	Autopsy is used to analyze Web cache data for file access history:
	1. Select Data Source: Choose "Logical Files" and provide the folder path containing WebCache files.
	2. Ingest Modules: Enable only the "Recent Activity" module.
		1. View Results:
		    + Navigate to the "Web History" tab in the left panel.
		    + Access details of recently opened local files under "Data Artifacts."

1. **Windows Notification Database**
	Windows stores notifications in a database file, **wpndatabase.db**, found at:
	 `C:\Users\%USER%\AppData\Local\Microsoft\Windows\Notifications\wpndatabase.db`

	This file logs notification content, timestamps, and expiration dates, making it a **valuable forensic artifact**. Investigators can recover deleted events and track insider threats. If notifications are enabled, even **WhatsApp messages** can be retrieved.

	To analyze it, use **DB Browser for SQLite**.

## Linux Forensics
#### System Basics
**Login information**
In the `/var/log` directory, we can find log files of all kinds including **wtmp** and **btmp**. The **btmp** file saves information about failed logins, while the **wtmp** keeps historical data of logins. These files are not regular text files that can be read using cat, less or vim; instead, they are binary files, which have to be read using the last utility.
`sudo last -f /var/log/wtmp`
#### Persistence Mechanisms in Linux
Persistence mechanisms allow programs to survive system reboots, enabling attackers to retain access to compromised systems. Key areas to investigate include:
- **Cron Jobs**:
  - Found in `/etc/crontab` and user-specific crontabs.
  - Schedule tasks by specifying time intervals, user permissions, and commands or scripts to execute.
  - Suspicious entries or unauthorized scripts can indicate persistence attempts.

- **Service Startup Scripts**:
  - Located in `/etc/init.d/`, these scripts control processes that start at boot.
  - Unknown or altered services in this directory may signify malicious activity.

- **Bash Configuration Files**:
  - Includes `~/.bashrc` for user-specific settings and `/etc/bash.bashrc` or `/etc/profile` for system-wide configurations.
  - These files execute commands on shell initialization, making them a target for unauthorized persistence entries or scripts.
#### Evidence of Execution on a Linux Host
Identifying executed programs is a primary goal in forensic analysis. Key sources for evidence include:
1. **Sudo Execution History**
Commands executed with `sudo` are logged in the authentication log (`/var/log/auth.log`).
- Use the `grep` utility to extract relevant data:
  ```bash
  cat /var/log/auth.log* | grep -i COMMAND | tail
  ```
- Example log output:
  ```plaintext
  Mar 29 17:28:58 tryhackme sudo: ubuntu : TTY=pts/0 ; PWD=/home/ubuntu ; USER=root ; COMMAND=/usr/bin/last -f /var/run/utmp
  ```
  This shows the user `ubuntu` executed commands like `last -f /var/run/utmp` using `sudo`.

2. **Bash History**
Commands not executed with `sudo` are stored in each user’s `~/.bash_history` file.
- Access using:
  ```bash
  cat ~/.bash_history
  ```
- Example:
  ```plaintext
  cd Downloads/
  unzip PracticalMalwareAnalysis-Labs-master.zip
  mkdir wannacry
  strings -d sample_file | sort | uniq > str-sorted
  ```

3. **Files Accessed with Vim**
The `.viminfo` file in a user's home directory logs information about files opened and edited in Vim, including:
- Command-line history.
- File paths accessed.
- Access using:
  ```bash
  cat ~/.viminfo
  ```
- Example content:
  ```plaintext
  '0  1139  0  ~/Downloads/str
  ```
  This indicates that the file `~/Downloads/str` was accessed recently.
----
## Intro to Malware Analysis
* **Static Analysis**
	involves examining malware without executing it. Analysts inspect properties of files, such as PE file headers, strings, or disassembled code, to gather information. This technique is thwarted by malware using obfuscation, packing, or other methods to hide its properties.

* **Dynamic Analysis**
	requires running the malware in a controlled environment, like a VM or sandbox, to observe its behavior. This approach counters techniques used to evade static analysis by monitoring real-time activity. Analysts configure environments to eliminate noise, making malware activity easier to identify. However, malware can detect controlled environments and alter its behavior to evade detection.

* **Advanced Malware**
	Analysis includes using disassemblers and debuggers to analyze sophisticated malware. These tools help analysts examine malware at the assembly level or monitor its instructions during execution.

+ **PE Header Analysis**
	The PE Header provides metadata about a Portable Executable (PE) file, essential for static malware analysis. Key elements include:
	1. **Imports/Exports**:
	    **Imports**: Functions the PE file uses from external sources (e.g., OS libraries). These can indicate the file's behavior:
	        Example: InternetOpen suggests internet communication, URLDownloadToFile indicates file downloads.
	    **Exports**: Functions made available to other programs, typically seen in DLL files.

	2. **Sections**:
		PE files are divided into sections, commonly:
		    .text: Contains executable instructions (CPU code).
		    .data: Stores global variables and data.
		    .rsrc: Holds resources like icons and images.

	3. **Analyzing PE Header with Pecheck**:
	    **Pecheck utility**: Extracts details like section names, entropy, and imported functions.
	    Example: Analyzing the "wannacry" sample reveals:
	        Sections: .text, .rdata, .data, .rsrc with their entropy values.
	        Imported functions from libraries like ADVAPI32.dll (e.g., CreateServiceA, OpenServiceA).

	4. **Entropy**:
	    Indicates randomness in a file:
	        Higher entropy (~8.0): Likely packed or obfuscated.
	        Lower entropy: Plain data or code.

+ **Packing and Obfuscation**
	 These methods disguise or encrypt the malware's content, making static analysis ineffective.

	1. **Garbage Strings**: Tools like `strings` show only non-useful data, obscuring meaningful information such as API calls or URLs.
	2. **PE Characteristics**:
	   - High entropy indicates data compression or encryption.
	   - Suspicious section flags (e.g., both `MEM_WRITE` and `MEM_EXECUTE` are set) suggest the executable is packed.
	   - Missing `.text` sections imply no visible executable code, likely hidden within other sections.
	3. **Minimized Imports**: Obfuscated or packed executables often reduce the visible imported functions to hide their functionality.

	**Solution**: The standard response to packed files is **unpacking** them to reveal the underlying code. This often requires dynamic analysis or dedicated unpacking tools.

+ **Sandbox Evasion Techniques**
	Malware authors utilize sandbox evasion to prevent detection during dynamic analysis. Some strategies include:

	1. **Long Sleep Calls**
	   - **How it works**: Malware uses extended sleep functions to delay execution until the sandbox times out.
	   - **Countermeasure**: Patch or skip sleep calls using debuggers (e.g., OllyDbg, x64dbg).

	2. **User Activity Detection**
	   - **How it works**: Malware monitors for actions like mouse movements, keystrokes, or patterns resembling real user behavior.
	   - **Countermeasure**: Configure sandboxes to simulate user behavior through scripts or automation tools.

	3. **Footprinting User Activity**
	   - **How it works**: Checks for user-generated artifacts like document history or browser caches. The absence of such files signals a sandbox.
	   - **Countermeasure**: Populate the VM with realistic user activity or files.

	4. **VM Detection**
	   - **How it works**: Identifies artifacts left by virtualization platforms (e.g., VMware tools, specific drivers).
	   - **Countermeasure**:
	     - Use hardened virtual machines that mask VM characteristics.
	     - Employ tools like **VirtualBox Guest Additions Removal** or anti-VM-detection patches.

---
## Phishing
#### #Email Delivery

- **MUA (Mail User Agent)**: Client software used by end-users to read, compose, and manage emails (e.g., Outlook, Thunderbird, Gmail).
- **MSA (Mail Submission Agent)**: Receives outgoing emails from the **MUA** and forwards them to the **MTA** for delivery.
- **MTA (Mail Transfer Agent)**: Responsible for relaying and routing emails between mail servers.
- **MDA (Mail Delivery Agent)**: Stores and delivers emails to the recipient’s inbox, where they can be accessed via **POP3** or **IMAP**.

**1. SMTP (Simple Mail Transfer Protocol)**
- **Role**: Handles **sending emails** from the client (MUA) to the server (MSA) and between servers (MTA).
- **Ports**:
    - **Port 25**: Default port for SMTP (unencrypted, used for server-to-server communication).
    - **Port 587**: Recommended for secure email submission (uses STARTTLS encryption).
    - **Port 465**: Legacy SMTPS port (SMTP over SSL/TLS, now deprecated but still in use).

- **SMTP Commands**:
    1. **HELO / EHLO** – Initiates the connection to the mail server.
    2. **MAIL FROM:** – Specifies the sender's email address.
    3. **RCPT TO:** – Specifies the recipient's email address.
    4. **DATA** – Indicates the start of the message body. Ends with a single `.` on a new line.
    5. **QUIT** – Terminates the session.
    6. **RSET** – Resets the session without closing the connection.
    7. **VRFY** – Verifies if a specific email address exists on the server.
    8. **NOOP** – Tests if the server is responsive without making changes.

- **SMTP Authentication**:
    SMTP authentication ensures only authorized users can send emails through the server. Common authentication methods include:
    1. **PLAIN** – Sends the username and password as a Base64-encoded string.
    2. **LOGIN** – Also Base64-encoded but sends the username and password separately.
    3. **CRAM-MD5** – Uses a challenge-response mechanism with hashed passwords.
    4. **STARTTLS** – Encrypts the connection before authentication for security.
    5. **OAuth 2.0** – Uses tokens instead of passwords for authentication.

2. **POP3 (Post Office Protocol v3)**
- **Role**: **Downloads emails** from the server to a **single device** (default behavior: deletes emails from the server after download).
- **Key Features**:
    - Emails stored locally on one device.
    - Sent emails remain on the sending device.
    - Requires "Keep email on server" setting to retain messages on the server.
- **Ports**:
    - **Port 110**: Default unencrypted port.
    - **Port 995**: Secure port (POP3S) using SSL/TLS encryption.

**3. IMAP (Internet Message Access Protocol)**
- **Role**: **Syncs emails** across **multiple devices** by storing messages on the server.
- **Key Features**:
    - Emails remain on the server, accessible from any device.
    - Sent emails are stored on the server.
    - Real-time synchronization of folders and messages.
- **Ports**:
    - **Port 143**: Default unencrypted port.
    - **Port 993**: Secure port (IMAPS) using SSL/TLS encryption.

**Email Transmission Process**
1. **Compose & Send**: The user writes and sends the email via an **MUA (Mail User Agent)**, such as Outlook or Gmail. The MUA communicates with the **MSA (Mail Submission Agent)** to submit the email.
2. **DNS Query**: The **MSA** queries DNS to locate the recipient's **MTA (Mail Transfer Agent)**.
3. **Relay**: The email passes through several **MTAs** that forward the message until it reaches the recipient's **MDA (Mail Delivery Agent)**.
4. **Delivery**: The **MDA** stores the email on a server using **POP3** or **IMAP** for retrieval.
5. **Retrieval**: The recipient uses an **MUA** to fetch or sync the email from the server via **POP3** (downloads) or **IMAP** (syncs).

#### **Email Header**
There are two key parts to an email: the **header** (providing information about the email, such as relayed email servers) and the **body** (the text or HTML content).

The email header contains various fields that help identify important information about the message. Some of the primary fields in an email header include:

- **From**: The sender's email address
- **Subject**: The subject of the email
- **Date**: The date the email was sent
- **To**: The recipient's email address

For detailed analysis of potentially malicious emails, you can view the raw email header for more information.
- **X-Originating-IP**: The IP address from which the email was sent
- **SMTP.MailFrom/Header.From**: The domain the email was sent from
- **Reply-To**: The email address that replies will be directed to, which may differ from the sender's address

**Return-Path Function:**
The **Return-Path** header shows where bounce-back messages go if an email fails to deliver. For example, `bounce@ant.anki-tech.com` indicates the email’s return address.

**X-Forwarded Headers:**
- **X-Forwarded-For**: Tracks the original sender's IP address when an email passes through multiple servers, commonly seen in proxy setups.
- **X-Forwarded-Host**: Identifies the original host requested by the client, useful in cases where proxies modify requests.
- **X-Forwarded-Proto**: Specifies the protocol (HTTP or HTTPS) used in the original request before it reached a proxy.
- **X-Forwarded-Port**: Indicates the original port number used by the client, helping track the exact connection details.

**Message-ID:**
The **Message-ID** is a unique identifier assigned to each email when it is created. This helps track emails across different mail servers. It follows the format:
`<uniqueID@domain.com>`
Example: `<1234567890@mail.example.com>`

#### **Phishing Prevention**

**1. Sender Policy Framework (SPF)**
**What is SPF?**
The Sender Policy Framework (SPF) is an email authentication method used to verify that an email is sent from an authorized mail server for a specific domain. It helps prevent email spoofing by allowing Internet Service Providers (ISPs) to check if the sending mail server's IP address is authorized to send emails for that domain. SPF records are published in the Domain Name System (DNS) as TXT records.

**How Does SPF Work?**
1. An SPF record is created and published in the DNS for a domain.
2. When an email is sent, the receiving mail server checks the SPF record of the sender's domain.
3. The SPF record lists the IP addresses or domains authorized to send emails for that domain.
4. The receiving server verifies if the sending server's IP address matches the authorized list in the SPF record.
5. Based on the SPF check, the email is either accepted, flagged, or rejected.

**SPF Syntax:**
```plaintext
v=spf1 [mechanism] [qualifier] -all
```

- **`v=spf1`**: Indicates the start of the SPF record.
- **Mechanisms**: Defines allowed mail servers (e.g., `ip4`, `ip6`, `include`).
- **Qualifiers**: Specifies how failures are handled (`+` Pass, `-` HardFail, `~` SoftFail, `?` Neutral).
- **`-all`**: Rejects emails from unauthorized servers.

**Example SPF Syntax:**
```plaintext
v=spf1 ip4:x.x.x.x include:_spf.example.com -all
```

**2. DomainKeys Identified Mail (DKIM)**
**What is DKIM?**
DomainKeys Identified Mail (DKIM) is an email authentication method that allows the sender to sign emails cryptographically, enabling the recipient's mail server to verify that the email was not altered during transit. DKIM uses a public-private key pair where the private key signs outgoing emails, and the public key is published in the sender's DNS records.

**How Does DKIM Work?**
1. The sender's mail server signs outgoing emails with a private key.
2. The recipient's mail server retrieves the sender’s public DKIM key from their DNS.
3. The recipient's server uses the public key to verify the email’s signature.
4. If the signature is valid, the email is considered authentic; otherwise, it may be flagged or rejected.

**DKIM Syntax:**
```plaintext
v=DKIM1; k=rsa; p=PublicKey
```

- **`v=DKIM1`**: Specifies the DKIM version.
- **`k=rsa`**: Indicates the key type (RSA encryption).
- **`p=PublicKey`**: The sender’s public key used for verification.

**Example DKIM Syntax:**
```plaintext
v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3...
```

**3. Domain-based Message Authentication, Reporting & Conformance (DMARC)**
**What is DMARC?**
DMARC (Domain-based Message Authentication, Reporting & Conformance) is an email authentication protocol that builds on SPF and DKIM to help prevent email spoofing and phishing. It allows domain owners to specify how unauthenticated emails should be handled and provides reporting on email authentication failures.

**How Does DMARC Work?**
1. The domain owner publishes a DMARC policy in the DNS.
2. The receiving mail server checks if the email passes SPF and DKIM.
3. If SPF and/or DKIM fail, the DMARC policy determines what action to take (e.g., reject, quarantine, or allow the email).
4. The receiving server sends a report back to the domain owner about authentication failures.

**DMARC Syntax:**
```plaintext
v=DMARC1; p=[policy]; rua=mailto:[report_email]; pct=[percentage]
```

- **`v=DMARC1`**: Specifies the DMARC version.
- **`p=`**: Policy for failed emails (`none`, `quarantine`(If a check fails, then an email will be sent to the spam folder), `reject`).
- **`rua=`**: Email address for aggregated reports.
- **`pct=`**: Percentage of emails subject to DMARC enforcement.

**Example DMARC Syntax:**
```plaintext
v=DMARC1; p=reject; rua=mailto:dmarc-reports@example.com; pct=100;
```

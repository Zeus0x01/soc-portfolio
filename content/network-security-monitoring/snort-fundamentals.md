---
title: "Snort Fundamentals"
date: "2025-02-08"
tags:
  - "Snort"
  - "IDS"
  - "Network Security"
  - "Detection"
note: "Snort architecture, modes, rule syntax, and practical IDS/IPS rule writing."
dir: auto
---

Snort can be deployed inline to stop these packets, as well. Snort has three primary uses: As a packet sniffer like tcpdump, as a packet logger — which is useful for network traffic debugging, or it can be used as a full-blown network intrusion prevention system.

**Common Snort operation modes:**
- Inline IDS/IPS

- Passive IDS

- NIDS
- HIDS (Snort is not a host-based IDS per se. Prefer more specialized solutions.)
---
### Snort High-Level architecture:

0. The packet Sniffer (including the packet decoder), It's sniffs netwrok traffic and identifies each packet's structure. The raw packets that have been “collected” are then sent to the Preprocessors.
1. The Preprocessors determine the type or the behavior of the forwarded packets insides Snort, there are numerous Preprocessor plugins. An example of such a plugin is the HTTP plugin which is responsible for identifying HTTP-related packets. Once the Preprocessors cease their operations, information is sent to the Detection Engine.
2. The Detection Engine is responsible for comparing each packet with each Snort rule (from a predefined rule set). In case of a match, information is sent to the Logging and Alerting System
3. The Logging and Alerting System as well as the various Output modules are responsible for logging or triggering alerts based on each rule action. Logs are stored in different formats (most of the times syslog or unified2) or directly into a DB.
---
**Ensure config file is valid**
```shell-session
sudo snort -c /etc/snort/snort.conf -T 
```
Here **"-T"** is used for testing configuration, and **"-c"** is identifying the configuration file **(snort.conf)**.
**Note** that it is possible to use an additional configuration file by pointing it with **"-c"**.

**Snort in Sniffer Mode**
Like tcpdump, Snort has various flags capable of viewing various data about the packet it is ingesting.

| **Parameter** | **Description**                                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **-v**        | Verbose. Display the TCP/IP output in the console.                                                                                                            |
| **-d**        | Display the packet data (payload).                                                                                                                            |
| **-e**        | Display the link-layer (TCP/IP/UDP/ICMP) headers.                                                                                                             |
| -**X**        | Display the full packet details in HEX.                                                                                                                       |
| -**i**        | This parameter helps to define a specific network interface to listen/sniff. Once you have multiple interfaces, you can choose a specific interface to sniff. |
**Snort in Logger Mode**

| **Parameter** | **Description**                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **-l**        | Logger mode, target **log and alert** output directory. Default output folder is **/var/log/snort**  The default action is to dump as tcpdump format in **/var/log/snort** |
| **-K ASCII**  | Log packets in ASCII format.                                                                                                                                                     |
| **-r**        | Reading option, read the dumped logs in Snort.                                                                                                                                   |
| **-n**        | Specify the number of packets that will process/read. Snort will stop after reading the specified number of packets.                                                             |
**whoever creates a file becomes the owner of the corresponding file**.
Snort needs superuser (root) rights to sniff the traffic, so once you run the snort with the "sudo" command, the "root" account will own the generated log files. Therefore you will need "root" rights to investigate the log files. There are two different approaches to investigate the generated log files;

**Snort in IDS/IPS Mode**

| **Parameter** | **Description**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **-c**        | Defining the configuration file.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **-T**        | Testing the configuration file.  `sudo snort -c /etc/snort/snort.conf -T`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **-N**        | Disable logging.  `sudo snort -c /etc/snort/snort.conf -N`                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **-D**        | Background mode. `sudo snort -c /etc/snort/snort.conf -D`                        Once you start the background mode and want to check the corresponding process, you can easily use the "ps" command.                                                                                                                                                                                                                                                                                                                     |
| **-A**        | Alert modes;    **full:** Full alert mode, providing all possible information about the alert. This one also is the default mode; once you use -A and don't specify any mode, snort uses this mode.  **fast:**  Fast mode shows the alert message, timestamp, source and destination IP, along with port numbers.  console: Provides fast style alerts on the console screen.  **cmg:** CMG style, basic header details with payload in hex and text format.  **none:** Disabling alerting. |
**snort basic command**
```shell-session
sudo snort -c /path/rules -IDS/IPS-Modes -l . -r file.pcap
```

**IPS mode and dropping packets**
```shell-session
sudo snort -c /etc/snort/snort.conf -q -Q --daq afpacket -i eth0:eth1 -A console
```

**investigate PCAPs with Snort**

| **Parameter**           | **Description**                                   |
| ----------------------- | ------------------------------------------------- |
| **-r / --pcap-single=** | Read a single pcap                                |
| **--pcap-list=""**      | Read pcaps provided in command (space separated). |
| **--pcap-show**         | Show pcap name on console during processing.      |

---
### Snort Rules!
![Snort Rules](https://tryhackme-images.s3.amazonaws.com/user-uploads/6131132af49360005df01ae3/room-content/58234314551a2962ad5617cb22591a2b.png)
Remember, Snort is in passive mode by default. So most of the time, you will use Snort as an IDS. You will need to start **"inline mode" to turn on IPS mode.**

| Protocol | Protocol parameter identifies the type of the protocol that filtered for the rule.  Note that Snort2 supports only four protocols filters in the rules (IP, TCP, UDP and ICMP). However, you can detect the application flows using port numbers and options. For instance, if you want to detect FTP traffic, you cannot use the FTP keyword in the protocol field but filter the FTP traffic by investigating TCP traffic on port 21. |
| :------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
**IP and Port Numbers**
These parameters identify the source and destination IP addresses and associated port numbers filtered for the rule.

|                              |                                                                                                                                                                                                                                                                                                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IP Filtering                 | alert icmp 192.168.1.56 any &lt;&gt; any any  (msg: "ICMP Packet From "; sid: 100001; rev:1;)  This rule will create an alert for each ICMP packet originating from the 192.168.1.56 IP address.                                                                                                                             |
| Filter an IP range           | alert icmp 192.168.1.0/24 any &lt;&gt; any any  (msg: "ICMP Packet Found"; sid: 100001; rev:1;)  This rule will create an alert for each ICMP packet originating from the 192.168.1.0/24 subnet.                                                                                                                             |
| Filter multiple IP ranges    | alert icmp [192.168.1.0/24, 10.1.1.0/24] any &lt;&gt; any any  (msg: "ICMP Packet Found"; sid: 100001; rev:1;)  This rule will create an alert for each ICMP packet originating from the 192.168.1.0/24 and 10.1.1.0/24 subnets.                                                                                             |
| Exclude IP addresses/ranges  | "negation operator" is used for excluding specific addresses and ports. Negation operator is indicated with "!"  alert icmp !192.168.1.0/24 any &lt;&gt; any any  (msg: "ICMP Packet Found"; sid: 100001; rev:1;)  This rule will create an alert for each ICMP packet not originating from the 192.168.1.0/24 subnet. |
| Port Filtering               | alert tcp any any &lt;&gt; any 21  (msg: "FTP Port 21 Command Activity Detected"; sid: 100001; rev:1;)  This rule will create an alert for each TCP packet sent to port 21.                                                                                                                                                  |
| Exclude a specific port      | alert tcp any any &lt;&gt; any !21  (msg: "Traffic Activity Without FTP Port 21 Command Channel"; sid: 100001; rev:1;)    This rule will create an alert for each TCP packet not sent to port 21.                                                                                                                            |
| Filter a port range (Type 1) | alert tcp any any &lt;&gt; any 1:1024   (msg: "TCP 1-1024 System Port Activity"; sid: 100001; rev:1;)  This rule will create an alert for each TCP packet sent to ports between 1-1024.                                                                                                                                      |
| Filter a port range (Type 2) | alert tcp any any &lt;&gt; any :1024   (msg: "TCP 0-1024 System Port Activity"; sid: 100001; rev:1;)    This rule will create an alert for each TCP packet sent to ports less than or equal to 1024.                                                                                                                         |
| Filter a port range (Type 3) | alert tcp any any &lt;&gt; any 1025: (msg: "TCP Non-System Port Activity"; sid: 100001; rev:1;)  This rule will create an alert for each TCP packet sent to source port higher than or equal to 1025.                                                                                                                        |
| Filter a port range (Type 4) | alert tcp any any &lt;&gt; any [21,23] (msg: "FTP and Telnet Port 21-23 Activity Detected"; sid: 100001; rev:1;)  This rule will create an alert for each TCP packet sent to port 21 and 23.                                                                                                                                 |
**Direction**
The direction operator indicates the traffic flow to be filtered by Snort. The left side of the rule shows the source, and the right side shows the destination.
- **-&gt;** Source to destination flow.
- **&lt;&gt;** Bidirectional flow

Note that there is no "&lt;-" operator in Snort

**There are three main rule options in Snort;**
- General Rule Options - Fundamental rule options for Snort.
- Payload Rule Options - Rule options that help to investigate the payload data. These options are helpful to detect specific payload patterns.
- Non-Payload Rule Options - Rule options that focus on non-payload data. These options will help create specific patterns and identify network issues.

**General Rule Options**

|           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Msg       | The message field is a basic prompt and quick identifier of the rule. Once the rule is triggered, the message filed will appear in the console or log. Usually, the message part is a one-liner that summarises the event.                                                                                                                                                                                                                                                                                                                                |
| Sid       | Snort rule IDs (SID) come with a pre-defined scope, and each rule must have a SID in a proper format. There are three different scopes for SIDs shown below.  - &lt;100: Reserved rules - 100-999,999: Rules came with the build. - &gt;=1,000,000: Rules created by user.  Briefly, the rules we will create should have sid greater than 100.000.000. Another important point is; SIDs should not overlap, and each id must be unique.                                                                                                      |
| Reference | Each rule can have additional information or reference to explain the purpose of the rule or threat pattern. That could be a Common Vulnerabilities and Exposures (CVE) id or external information. Having references for the rules will always help analysts during the alert and incident investigation.                                                                                                                                                                                                                                                |
| Rev       | Snort rules can be modified and updated for performance and efficiency issues. Rev option help analysts to have the revision information of each rule. Therefore, it will be easy to understand rule improvements. Each rule has its unique rev number, and there is no auto-backup feature on the rule history. Analysts should keep the rule history themselves. Rev option is only an indicator of how many times the rule had revisions.  alert icmp any any &lt;&gt; any any (msg: "ICMP Packet Found"; sid: 100001; reference:cve,CVE-XXXX; rev:1;) |

**Payload Detection Rule Options**

|   |   |
|---|---|
|Content|Payload data. It matches specific payload data by ASCII, HEX or both. It is possible to use this option multiple times in a single rule. However, the more you create specific pattern match features, the more it takes time to investigate a packet.  Following rules will create an alert for each HTTP packet containing the keyword "GET". This rule option is case sensitive!  - ASCII mode - alert tcp any any &lt;&gt; any 80  (msg: "GET Request Found"; content:"GET"; sid: 100001; rev:1;) - HEX mode - alert tcp any any &lt;&gt; any 80  (msg: "GET Request Found"; content:"\|47 45 54\|"; sid: 100001; rev:1;)|
|Nocase|Disabling case sensitivity. Used for enhancing the content searches.  alert tcp any any &lt;&gt; any 80  (msg: "GET Request Found"; content:"GET"; nocase; sid: 100001; rev:1;)|
|Fast_pattern|Prioritise content search to speed up the payload search operation. By default, Snort uses the biggest content and evaluates it against the rules. "fast_pattern" option helps you select the initial packet match with the specific value for further investigation. This option always works case insensitive and can be used once per rule. Note that this option is required when using multiple "content" options.   The following rule has two content options, and the fast_pattern option tells to snort to use the first content option (in this case, "GET") for the initial packet match.    alert tcp any any &lt;&gt; any 80  (msg: "GET Request Found"; content:"GET"; fast_pattern; content:"www";  sid:100001; rev:1;)|

**Non-Payload Detection Rule Options**
There are rule options that focus on non-payload data. These options will help create specific patterns and identify network issues.

|        |                                                                                                                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ID     | Filtering the IP id field.  alert tcp any any &lt;&gt; any any (msg: "ID TEST"; id:123456; sid: 100001; rev:1;)                                                                                  |
| Flags  | Filtering the TCP flags.  - F - FIN - S - SYN - R - RST - P - PSH - A - ACK - U - URG  alert tcp any any &lt;&gt; any any (msg: "FLAG TEST"; flags:S;  sid: 100001; rev:1;) |
| Dsize  | Filtering the packet payload size.  - dsize:min&lt;&gt;max; - dsize:&gt;100 - dsize:&lt;100  alert ip any any &lt;&gt; any any (msg: "SEQ TEST"; dsize:100&lt;&gt;300;  sid: 100001; rev:1;)           |
| Sameip | Filtering the source and destination IP addresses for duplication.  alert ip any any &lt;&gt; any any (msg: "SAME-IP TEST";  sameip; sid: 100001; rev:1;)                                        |

---
**overviewing the main configuration file (snort.conf)** `sudo gedit /etc/snort/snort.conf`

**Navigate to the "Step #1: Set the network variables." section.**
This section manages the scope of the detection and rule paths.

|   |   |   |
|---|---|---|
|**TAG NAME**|**INFO**|**EXAMPLE**|
|HOME_NET|That is where we are protecting.|'any' OR '192.168.1.1/24'|
|EXTERNAL_NET|This field is the external network, so we need to keep it as 'any' or '!$HOME_NET'.|'any' OR '!$HOME_NET'|
|RULE_PATH|Hardcoded rule path.|/etc/snort/rules|
|SO_RULE_PATH|_These rules come with registered and subscriber rules._|$RULE_PATH/so_rules|
|PREPROC_RULE_PATH|_These rules come with registered and subscriber rules._|$RULE_PATH/plugin_rules|

**Navigate to the "Step #2: Configure the decoder." section.**
In this section, you manage the IPS mode of snort. The single-node installation model IPS model works best with "afpacket" mode. You can enable this mode and run Snort in IPS.

|   |   |   |
|---|---|---|
|**TAG NAME**|**INFO**|**EXAMPLE**|
|**#config daq:**|IPS mode selection.|afpacket|
|**#config daq_mode:**|Activating the inline mode|inline|
|**#config logdir:**|Hardcoded default log path.|/var/logs/snort|

Data Acquisition Modules (DAQ) are specific libraries used for packet I/O, bringing flexibility to process packets. It is possible to select DAQ type and mode for different purposes.

There are six DAQ modules available in Snort;

- **Pcap:** Default mode, known as Sniffer mode.
- **Afpacket:** Inline mode, known as IPS mode.
- **Ipq:** Inline mode on Linux by using Netfilter. It replaces the snort_inline patch.
- **Nfq:** Inline mode on Linux.
- **Ipfw:** Inline on OpenBSD and FreeBSD by using divert sockets, with the pf and ipfw firewalls.

- **Dump:** Testing mode of inline and normalisation.

The most popular modes are the default (pcap) and inline/IPS (Afpacket).

**Navigate to the "Step #6: Configure output plugins" section.**
This section manages the outputs of the IDS/IPS actions, such as logging and alerting format details. The default action prompts everything in the console application, so configuring this part will help you use the Snort more efficiently.

**Navigate to the "Step #7: Customise your ruleset" section.**

|                           |                                                |                                |
| ------------------------- | ---------------------------------------------- | ------------------------------ |
| **TAG NAME**              | **INFO**                                       | **EXAMPLE**                    |
| **# site specific rules** | Hardcoded local and user-generated rules path. | include $RULE_PATH/local.rules |
| **#include $RULE_PATH/**  | Hardcoded default/downloaded rules path.       | include $RULE_PATH/rulename    |

---

---
check snort challenge | Snort Challenge - The Basics

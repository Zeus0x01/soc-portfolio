---
title: "Suricata Fundamentals"
date: "2024-07-19"
tags:
  - "Suricata"
  - "IDS"
  - "Network Security"
  - "NSM"
note: "Suricata modes, inputs and outputs, configuration, and rule structure for IDS/IPS and NSM."
dir: auto
---

## Suricata Modes
1. Intrusion Detection System (IDS) Passive

	- Suricata just listens and inspects the traffic to detect attacks, but it doesn't offer any kind of protection. It only increases visibility and reduces response time.
2. Intrusion Prevention System (IPS) Active

	- The traffic passes through Suricata and will reach the network only if Suricata allows it. This means in active mode, it can prevent attacks rather than just inspect them.
	- This mode is more difficult because an understanding of the entire intranet is required to avoid blocking legitimate traffic.
3. Intrusion Detection Prevention System (IDPS)
	- In hybrid mode, when deployed as an IDS, Suricata listens to traffic but has the capability to send RST packets if it notices something suspicious.
4. Network Security Monitoring (NSM)
	- In this mode, Suricata will not perform any active or passive inspection of traffic and will not prevent any attack. It just listens and logs everything.
## Suricata Inputs & Outputs
1. **Offline Input**
    - PCAP file input allows for the processing of previously captured packets. This type of input is useful for experimenting with various configurations and rules as well.
    - `sudo suricata -r PCAPsDir/file-name.pcap` -&gt; Suricata will create various logs (`eve.json`, `fast.log`, and `stats.log`) inside the `/var/log/Suricata` directory.
    - If you need the output files saved in the current directory -&gt; `sudo suricata -r PCAPs/eicar-com.pcap -k none -l .`
2. **Live Input**
    - Packets are read from network interfaces in Passive IDS mode.
    - Inline (if the hardware is appropriately set up, Suricata can not only read packets but also drop packets for prevention purposes in Active IPS mode).
    - `ifconfig` &lt;- To identify the network interface Suricata will listen on.
    - `sudo suricata --pcap=ens33 -vv`

### Suricata Outputs
- Outputs are all Suricata logs and alerts along with additional information, such as network flows and DNS requests. Suricata output is EVE. EVE is a JSON output format that keeps track (logs) of almost all event types.

## Suricata Configurations and Inputs/Outputs
1. `/etc/suricata/rules/` &lt;- Default directory containing Suricata rule files.
2. `/etc/suricata/suricata.yaml` &lt;- Default location of Suricata’s configuration file.
3. `/var/log/suricata` &lt;- Suricata file outputs.
4. `eve.json` &lt;- Suricata’s recommended output. Use `cat eve_archived.json | jq -c 'select(.event_type == "alert")'` to filter the output to show alerts only.
5. `fast.log` &lt;- Follows a text-based format (Snort users are familiar with it). It is enabled by default and logs alerts only.
6. `stats.log` &lt;- Human-readable statistics log.

If you want to configure Suricata to load signatures from any file, you should execute this:
```bash
sudo su
vim /etc/suricata/suricata.yaml 
Enter /rule-path and press the Enter key 
Press Shift + i Change default-rule-path: from /etc/suricata/rules to /home/DirYouWant Change rule-files: from - emerging-malware.rules to - YourCustomRule.rules 
Press the Esc key 
Enter :wq and then, press the Enter key
```
If you want to extract all the event types from `eve_archived.json` and sort as well as aggregate them:
```bash
sudo cat /var/log/suricata/eve_archived.json | jq -c '.event_type' | sort | uniq -c | sort -nr

```
There is yet another convenient way to analyze Suricata output, EveBox. To analyze `eve_archived.json` through EveBox, execute the following:
```bash
sudo evebox oneshot /var/log/suricata/eve_archived.json
```

## Suricata Rules
**What is a Suricata rule**?
Rules are essentially instructions to the Suricata engine to look for specific markers in
network traffic that we want to be notified about if they are seen.

**Rule Structure**
action protocol from_ip port -&gt; to_ip port &lt;/sapn&gt; (msg:"we are under attack by X"; content:"something"; content:"something else"; sid:10000000; rev:1;)

Header:
**Action** tells the suricata what to do should the contents are matched, such be:
 - Alert &lt;- Generate alert and log matching packets, but let the traffic through
- Log &lt;- Log traffic (no alert)
- Pass &lt;- Ignore the packet and allow it through
- Drop &lt;- If in IPS mode, drop the packet
- Reject &lt;- IDS will send TCP RST packet(s)
**protocol** can be: tcp, udp, icmp, ip, http, tls, smb, dns.
Then, we need a way to declare the directionality of the traffic; this can be done through:

**Rule Host Variables**: In suricata.yaml file, $HOME_NET refers to internal networks and $EXTERNAL_NET usually refers to whatever is not included in $HOME_NET variable

**Rule Direction**: Between the 2 IP-Port pairs an arrow exists. This arrow tells the Suricata engine the direction in which the traffic is flowing. Examples:
- **Outbound traffic**            $HOME_NET any -&gt; $EXTERNAL_NET any
- **Inbound traffic**               $EXTENRAL_NET any -&gt; $HOME_NET any
- **Bidirectional traffic**        $EXTENRAL_NET any &lt;&gt; $HOME_NET any

**Rule Ports**:
- `alert tcp $HOME_NET any -> $EXTERNAL_NET 4444`
- `alert tcp $HOME_NET any -> $EXTERNAL_NET $FTP_PORTS`
- `alert tcp $HOME_NET any -> $EXTERNAL_NET !80`
- `alert tcp $HOME_NET [1024:] -> $EXTERNAL_NET [80,800,6667:6680,!6672]`
- For DNS, settings might look like: `dns $HOME_NET any -> any any` (using `any` instead of `$EXTERNAL_NET` to include internal DNS resolvers).

**Ruke Message**:Arbitrary text that appears when the rule is triggered. For better understanding
- **Flow**: Declares the originator and the responder. Remember while developing rules that you want to have the engine looking at “established” tcp sessions. Examples:
	- flow:&lt; established &gt;,&lt;t o_server|to_client &gt;;
- If the protocol is UDP
	- flow:to_server;
- **Dsize**: Allows matching using the size of the packet payload (not http, only tcp, and udp). It is based on TCP segment length,  NOT total packet length
	- `dsize:312; | dsize:300<>400;`

**Rule Content**: Values that identify a specific network traffic or activity. Suricata matches
this unique content in packets for detection. like:
- `content:"User-Agent|3a 20|"; content:"POST"; content:"/trigger.php";`

**Rule Buffers**: This used for extra search for content, For some protocols we have may buffers that we can use so that we don’t search the entire packet for every content match. Using those buffers we can speed things up and also save resources. Example with/out buffers:
`content:"POST"; content:"/trigger.php"; content:"DetoxCrypto"; content:"publickey";`
With Buffer:
`content:"POST"; http_method; content:"/trigger.php"; http_uri; content:"DetoxCrypto"; http_user_agent; content:"publickey"; http_client_body;`

**Rule Options**: Additional modifiers to assist detection. They can help the Suricata engine in finding the exact location of contents.
- **nocase**: Helps rules to not get bypassed through case changes. Example:
	- `content:"DetoxCrypto"; nocase; http_user_agent;`
- **offset**: Informs the Suricata engine about the position inside the packet where is should start matching. like:
	- `content:"|00 03|"; offset:3; depth:2;`
		- Content of hex |00 03| will be found 3 bytes in and 2 bytes deep

**Rule metadata**:
- **reference**: This is the first rule metadata field we usually used to indicate the initial information where come from
	- `reference:url,securingtomorrow.mcafee.com/2017-11-20-dridex;`
- **sid**: This is the signature ID number. It is a unique number given by the rule writer.
	- `sid:10000000;`
- **revision**: This field informs about the version of the rule.
	- `rev:5;`

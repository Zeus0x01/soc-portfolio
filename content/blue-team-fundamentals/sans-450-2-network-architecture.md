---
title: "SANS 450.2 — Network Architecture and Protocol Analysis"
date: "2025-09-09"
tags:
  - "SANS"
  - "Network Security"
  - "DNS"
  - "HTTP"
  - "SMTP"
  - "TLS"
note: "Network architecture, DNS, HTTP, SMTP, TLS, and protocol abuse from a blue-team detection and analysis perspective."
dir: auto
---

# Network Architecture
### Network Defense Essentials for Blue Team

1. **Know Your Network**:
   - **Traffic Flow**: Understand where traffic enters, moves, and exits (e.g., from User Zone to Server Zone).
   - **Control Points**: Identify devices like routers, switches, and firewalls that can block or monitor traffic.

2. **Key Components**:
   - **Routers**: Direct traffic, use NetFlow for visibility, ACLs to block/allow.
   - **Switches**: Connect devices in a subnet, use SPAN to mirror traffic, VLANs to isolate, 802.1X to stop rogue devices.
   - **Firewalls**: Traditional (IP/port rules) or NGFW (app/user-aware rules for Zero Trust).

3. **Segmentation**:
   - Split network into zones (e.g., DMZ, User, Server, IoT) with strict rules to limit attacker movement.
   - Example: User-to-Server traffic hits a firewall to check if it’s allowed.

4. **Visibility**:
   - **SPAN**: Copies switch traffic to monitoring tools (cheap, may miss some traffic).
   - **TAPs**: Copies all traffic (reliable, costly).
   - Use tools like Wireshark, Zeek, or NetFlow for analysis.

5. **Flat Network Risks**:
   - No segmentation = easy attacker spread (e.g., WannaCry).
   - Counter with host firewalls, EDR, and logs (NetFlow, Sysmon).

6. **Zero Trust**:
   - Never assume safety; verify every user/device/connection.
   - Use NGFWs and identity tools (e.g., Azure AD) for strict access control.

---
### Network Data Capture Formats Summary

1. **Flow Logs** (e.g., NetFlow, Jflow, sFlow):
   - Captures Layer 3/4 data (IP, TCP/UDP).
   - Lightweight, minimal data: session timing, data volume, protocol, source/destination IP/port.
   - Useful for detecting anomalies (e.g., high volume, odd ports, bad IPs).
   - sFlow samples data for high-speed networks, providing partial data.

2. **Service Logs** (e.g., Zeek, Suricata):
   - Captures Layer 7 metadata (e.g., HTTP methods, DNS requests, SMTP details).
   - Slightly larger than flow logs but significantly more detailed.
   - Offers context for suspicious connections, ideal for intrusion detection.

3. **Packet Capture (PCAP)**:
   - Full capture of all network traffic data (every byte).
   - Requires substantial storage (e.g., Zeek data is ~0.057% of PCAP size).
   - Provides complete details for forensic analysis, especially for unencrypted traffic.
   - Tools: Wireshark, Arkime, tcpdump, Zeek, Suricata.
---
# DNS Security
### DNS Basics

- **DNS (Domain Name System)**: Translates human-readable domain names (e.g., `google.com`) into IP addresses (e.g., `172.217.31.174`).
- Enables web access, email delivery, and service connectivity.
- Critical protocol—without DNS, internet usability breaks down.

###  Importance to Blue Teams

- **Visibility**: Almost all internet activity begins with a DNS query.
- **Detection**: DNS logs help detect:

    - **DGAs** – Malware using random domains.
    - **DNS Tunneling** – Data exfiltration via DNS.
    - **Fast-Flux** – Rapid IP rotation for evasion.

- **Investigation**: Logs reveal:

    - Queried domain
    - Resolved IP
    - TTL, timestamp, transaction ID
    - Source device (IP)

- **Control Point**: Tools like Pi-hole, Cisco Umbrella block malicious domains and enhance visibility.

### DNS Attack & Abuse Techniques

- **Many-to-Many Mappings**: Domains ↔ multiple IPs; IPs ↔ multiple domains; PTR ↔ unrelated hostnames.

- **Misuse Examples**:

    - **Phishing** via CNAME redirects
    - **Data Exfiltration** via TXT records
    - **C2 Channels** using dynamic or Fast-Flux domains

### DNS Components

| Component                | Role                                                |
| ------------------------ | --------------------------------------------------- |
| **Stub Resolver**        | Client-side initiator (e.g., phone, laptop)         |
| **Forwarding Server**    | Forwards to recursive servers, applies local policy |
| **Recursive Server**     | Resolves domains through root → TLD → authoritative |
| **Authoritative Server** | Final answer source for a specific domain           |

### DNS Lookup Process (Uncached)

1. Stub resolver queries local DNS (e.g., 192.168.1.1).
2. Forwarding server checks cache or sends to recursive server.
3. Recursive server queries root → TLD → authoritative server.
4. Result cached and returned (e.g., `google.com` → `172.217.31.174`).

### Common Record Types for Security

|Record|Purpose|Security Relevance|
|---|---|---|
|**A/AAAA**|Hostname → IPv4/IPv6 address|Log both domain and IP for attribution|
|**PTR**|IP → Hostname (reverse lookup)|Often misleading; verify with A records and TI feeds|
|**CNAME**|Alias for another domain|Monitor for redirections, phishing|
|**MX**|Mail server for domain|Watch for changes (spoofing risk)|
|**TXT**|Arbitrary text (SPF, DKIM, etc.)|Used in tunneling or data leaks|
|**SRV**|Locates services (LDAP, Kerberos)|External queries may signal recon or misconfig|
|**NS**|Lists authoritative servers|Unexpected changes may indicate hijack attempts|

### Key Security Monitoring Strategies

- **Log Everything**: Use Zeek, Suricata, Wireshark.

- **Detect Anomalies**:

    - High-frequency or failed queries
    - Queries to newly registered/malicious domains
    - Suspicious TXT/SRV record usage

- **Threat Intelligence Integration**: Cross-check domains/IPs with feeds (e.g., VirusTotal).

- **Response Actions**:

    - Block domains via DNS policies
    - Validate before blocking IPs (shared services like Google may be affected)

---
### Shared Hosting – How to Block

- **Shared Hosting**:
    - Many small sites (legit or malicious) share the **same IP address**.
    - Cheap option (~$3/month) used for personal blogs or malicious sites.

- **Blocking Dilemma**:
    - If a malicious domain is on shared hosting, its **IP is shared with thousands of other domains**.
    - Blocking only the IP could **take out many innocent sites**.

- **Practical Approach**:
    - Business-critical sites are **rarely on shared hosting** → blocking both the **domain and IP** is usually safe.
    - **Better approach**:

        - Check **past logs** first.
        - See which domains/IPs your users actually connect to.
        - Helps avoid accidental over-blocking.

---
### DNS Record Modification & Why Protecting Your DNS Admin is Critical

- If attackers gain access to your **DNS administrator account**, they can **add or modify DNS records**.
- Two major attack methods:

1. **Domain Shadowing** (Bad):

    - Attacker adds malicious **subdomains** under your domain (e.g., `blog.sec450.com`).
    - These look legitimate but point to attacker-controlled servers hosting exploits or phishing pages.

2. **DNS Hijacking** (Really Bad):

    - Attacker changes your **A record** to point to their server.
    - Hosts a cloned login/VPN portal → employees unknowingly enter credentials.
    - Attackers forward credentials to real site (so login works) while stealing them.
    - Even worse: attacker can obtain a **valid TLS certificate** via TXT record control, making the fake site look legitimate.
---
### DNS Tunneling

- **Concept**: Attackers encode data (files, commands, malware output) inside DNS queries/responses instead of normal hostname lookups.

- **How it works**:

    1. Victim malware encodes data → sends in DNS query.
    2. Attacker’s DNS server decodes it → processes command / exfiltrates data.
    3. Response encoded back in DNS reply.

- **Why dangerous**:

    - DNS is almost always allowed outbound (needed for internet use).
    - Works even if outbound DNS is forced through corporate resolvers.

- **Uses**:

    - **C2 communication** (command-and-control).
    - **Data exfiltration** (sending sensitive files outside).

- **Detection**:

    - Look for suspicious DNS patterns:
        - Long/encoded subdomains.
        - Excessive TXT queries.
        - High frequency of unusual DNS requests.
        - Domains with no real websites but heavy DNS usage.
---
#### DNS Tunneling Visualized

- **CNAME-based tunneling:**
    Malware on the victim machine sends DNS requests where the subdomain (e.g., `29b90180...`) carries **encoded data**.

    - The request flows out via recursion to the malicious nameserver, which runs **tunneling software**, not normal DNS.

    - The server interprets the command and replies with an encoded response (e.g., `bc590180...`) that only the malware understands.

    - Data may be encrypted before encoding, making direct conversion difficult.

    - Attackers maximize payload by using the **longest possible DNS queries**, which also gives defenders **detection opportunities**.

- **TXT-based tunneling:**
    Instead of CNAME, the malware uses **TXT record lookups** to carry data.

    - Example: outbound TXT request contains encoded data (`90830080...`).

    - The malicious server replies with an encoded TXT response (`131a0080...`).

    - TXT records are effective because they are **meant to carry arbitrary text**, making them a natural fit for tunneling.

    - Tools like **iodine** or **dnscat2** handle this automatically, interpreting subdomains and generating responses.

**Spotting DNS Tunneling – Discussion**

1. **Case 1 – Long TXT queries → Sophos AV**

    - Long TXT records usually suspicious.
    - Parent domain = `sophosxl.net` → Google check shows **Sophos Live Protection** (legit use of DNS tunneling).
    - Tunneling, but **benign**. Not high-volume traffic.

2. **Case 2 – NULL request type → Iodine (malicious)**

    - NULL queries = almost never used → suspicious.
    - Large queries, strange characters.
    - Domain = `pirate.sea` → no legit service, linked to **Iodine tunneling tool** (CTF traffic).
    - This is **malicious tunneling**.

3. **Case 3 – Random subdomains → CloudFront (benign)**

    - A record requests with random subdomains under CloudFront.
    - CDN behavior, not tunneling.
    - Benign → parent domain = Amazon CloudFront.

**Key Takeaways**
- Don’t jump on alerts just from query length/type.
- Always check **parent domain** + **traffic volume**.
- Learn edge cases: AV suites (Sophos), CDNs (CloudFront).
- True tunneling usually = **high frequency, weird record types, shady domains**.
---
### Blockchain DNS (BDNS)

- **Why attackers use it**:
    - Malware often uses domains instead of fixed IPs so they can change servers if blocked.
    - Normally domains can be taken down by registrars → but BDNS domains **cannot**.

- **How BDNS works**:
    - DNS records stored on a **blockchain** (decentralized, uncensorable).
    - Domains like **.bazar (EmerDNS)** bypass ICANN root servers.
    - Require **special software / browser extensions** to resolve.
    - Exception: **OpenNIC resolvers** can resolve EmerDNS zones without extra tools.

- **Threat**
    - Attackers get resilient domain-to-IP mapping.
    - Malware can keep working even if authorities shut down regular DNS domains.

- **Defense / Detection**:
    - Monitor DNS requests for **blockchain TLDs** (e.g., `.bazar`).
    - Detect **unauthorized DNS resolvers** (like OpenNIC).
    - Restrict which DNS software/protocols (DoH, custom protocols) can run on endpoints.

- **Future trend**:
    - BDNS use is growing — expect more adoption in malware infrastructure.
---
### Punycode Encoding - Internationalized Domain Names (IDNs)

- **Why it matters**:

    - Internationalized Domain Names (IDNs) allow **non-English characters** in domains.
    - In logs, these appear as **Punycode** (ASCII/English-only).
    - Attackers can abuse this for **homograph attacks** (e.g., “рaypal.com” vs “paypal.com”).
- **How it works**:

    - All Punycode-encoded IDNs start with **`xn--`**.
    - Format:

        - `xn--` → prefix marking an encoded domain.
        - Middle part → normal English characters (unaltered).
        - After the last dash → encoded string for the non-English characters.
    - The longer the encoded part → the more non-English characters exist.

- **What you see in logs**:

    - Domains logged in their **punycode form**, e.g., `xn--pple-43d.com` instead of `äpple.com`.
    - Easy detection: **search DNS logs for `xn--`**.

- **Defense / Detection**:

    - Monitor logs for domains beginning with **`xn--`**.
    - Use conversion tools (e.g., [punycode.com](https://www.punycode.com)) to translate between punycode and Unicode.
    - Watch for suspicious lookalike domains (**IDN homograph attacks**).

- **Threat**:

    - Attackers can trick users with domains that **look identical** to trusted sites.
    - Can bypass casual inspection and standard filters if not decoded.
---
## The Future of DNS

1. **DNS over TLS (DoT)**

- Encrypts DNS queries inside a **TLS tunnel**.
- Prevents tampering or sniffing during transit.
- Already supported by resolvers like **Cloudflare (1.1.1.1)** and **Quad9 (9.9.9.9)**.
- Less popular compared to DoH.

2. **DNS over HTTPS (DoH)**

- Encrypts DNS queries by sending them inside **HTTPS traffic (HTTP/2)**.
- Makes DNS traffic look like normal web traffic → harder to block/monitor.
- **Built into major browsers** + OS support (Windows, macOS, iOS from 2020+).
- Encrypts client ↔ resolver communication, but not always resolver ↔ root servers.
    1. **Step 1: Client → Resolver**
		- When you use DoH/DoT, your **device (client)** sends DNS queries to a **resolver** (like Google 8.8.8.8, Cloudflare 1.1.1.1, Quad9, etc.)
		- This traffic is **encrypted** (so your ISP or attacker in the middle can’t see what domains you’re requesting).

	2. **Step 2: Resolver → Root / TLD / Authoritative Servers**
		- After the resolver receives your query, it may need to **go ask other DNS servers** (root → TLD → authoritative server) to get the answer.
		- These steps are often done in **plain DNS (unencrypted UDP/53 or TCP/53)**.
		- So the resolver’s communication with higher-level DNS servers is **not always encrypted**.

3. **DNSSEC (Domain Name System Security Extensions)**

- Focus: **Authentication + Integrity** (not confidentiality).
- Uses **asymmetric cryptography** (digital signatures + public keys).
- Ensures responses are truly from the authoritative nameserver.
- Prevents tampering or spoofing of DNS data.

---
# HTTP Intro
### HTTP/URI Analysis

1. **URI anatomy (example: `http://this.is.a.site.com:8000/mysite/index.html?key1=val&key2=val`)**

	- **Protocol**: `http` or `https` (others exist: ftp, ssh, file).
	- **Hostname** = **subdomain** (`this`) + **parent domain** (`is.a.site.com`) → resolved by DNS to one or more IPs.
	- **Port**: optional; defaults are **80** (HTTP) and **443** (HTTPS). Any port can be used (common: **8000, 8080, 800**).
	- **Path**: folders on the server’s disk (here `/mysite/`) and **file name** (`index.html`).
	- **GET parameters**: after `?` as `key=value` pairs joined by `&`.
	- Mental model: a webserver is basically serving files from directories; frameworks can add logic, but the path still points to what’s rendered.

2. **HTTP methods (what to remember fast)**

	**GET**

	- Retrieves resources (HTML, images, CSS, JS).
	- Small data only, in URL **query string**.
	- **Never** send sensitive data; full URLs often appear in **web/proxy logs**.

	**POST**

	- Sends data in the **request body** (below headers), not in the URL.
	- Suited for **forms, logins, larger/sensitive payloads**.
	- Malware often **uses POST** and may **encode/encrypt** body data to evade detection.

	**Other HTTP/1.1 methods**

	- **CONNECT**: via proxies to start a TLS tunnel.
	- **HEAD**: like GET, **headers only** (cache checks).
	- **OPTIONS**: ask server which methods are allowed.
	- **PUT**: upload/replace a resource (can be abused).
	- **DELETE**: request deletion of a resource.
	- **TRACE**: The HTTP **TRACE** method echoes back the exact request received (headers and all) for debugging proxies/servers (can be abused).

3. Key HTTP request headers (and why they matter)

	- **Host**: which domain was contacted (critical with virtual hosts).
	- **User-Agent**: client software and OS (is it expected in your environment?).
	- **Referer**: previous page URL (misspelled in spec; may be absent).
	- **Cookie**: session/user identifiers from earlier interactions.
	- **Accept***: formats, languages, encodings the client accepts.
	- **X-Forwarded-For**: true client IP when a proxy is in the path (seen on proxy’s outbound side).

4. **HTTP response headers (what to scan first)**

	- **Status line**: class and code (see codes below).
	- **Server**: webserver software/version (Apache/nginx/IIS).
	- **Date**: when response was generated.
	- **Content-Type (MIME type)**: tells you what the body claims to be; great for SIEM-wide hunting (e.g., find all `application/pdf` or `application/x-msdownload`).
	- **Content-Length**: size in bytes (helps spot large downloads/uploads; technically an entity header).
	- **Last-Modified**: caching logic; used with HEAD checks.
	- **Set-Cookie**: server instructs client to store a cookie (enables session continuity).

5. **Common HTTP status codes (grouped by class)**

	**1xx Informational**: `100 Continue`, `101 Switching Protocols`.
	**2xx Success**: `200 OK`.
	**3xx Redirection**: `301 Moved Permanently`, `302 Found`.
	**4xx Client Error**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `407 Proxy Authentication Required`.
	**5xx Server Error**: `500 Internal Server Error`, `503 Service Unavailable`.

	Analyst tip: a `407` with no follow-on authentication attempt can indicate **malware** that doesn’t know how to auth to the proxy.

6. **HTTP/2 — what changes for analysts**

	- **Fewer connections**: one **TCP connection** per origin with multiplexed **streams** and framed traffic.
	- **Frames**: separate **HEADERS** and **DATA** frames; **binary on the wire**.
	- **Encryption**: required for browsers by convention (TLS), optional for some non-browser cases but common.
	- **Server Push**: resources may arrive **without individual requests**, complicating causality.
	- **Impact**: you can’t simply “follow TCP stream” and read plaintext.

7.  **HTTP/3 (QUIC)**

	- Runs over **UDP** using **QUIC**; conceptually “TCP+TLS+HTTP/2 over UDP”.
	- Adoption is increasing; tool support is improving but decoding is harder.
	- Expect more blindness without **decryption** and modern tooling; QUIC also carries other protocols (e.g., SMB over QUIC in recent Windows editions).

---
# HTTP – Evil Usage & Analysis

### Evil Usage of HTTP (Cyber Kill Chain)

- **Recon** → Malicious sites, phishing setup
- **Weaponize** → Exploit kits, fake updates
- **Deliver/Exploit** → Malicious executables/scripts via HTTP(S)
- **Install** → Malware downloaded from websites/cloud storage
- **Command & Control (C2)** → Periodic HTTP(S) GET/POST beaconing
- **Actions on Objectives** → Data exfiltration (often Base64-encoded or encrypted over HTTP)

### HTTP Analysis Methods

#### Automated

- **URL reputation checks** (VirusTotal, etc.) → quick win, but may miss targeted/hacked URLs
- **Screenshots** (page2images, PhishTank, urlscan.io) → great for spotting phishing
- **Sandboxing** (any.run, hybrid-analysis, urlscan.io) → runs link in VM, logs network + system activity

#### Manual

- **Header Analysis** → Host, User-Agent, Referrer, Methods
- **Content Analysis** → Suspicious payloads, Base64 blobs, encoded data
- **File Extraction** → Pull downloaded files from PCAPs (Wireshark → Export Objects)

### Key Detection Techniques

#### URL Reputation

- Domain reputation ≠ URL reputation
- Example: Legit Dropbox domain can host malicious file

#### Credential Phishing

- Easy to detect via screenshots
- Community-driven tools: PhishTank, urlscan.io

#### Sandboxing

- Good for deep analysis (JavaScript execution, dropped files, PCAP)
- Hybrid-analysis → malware-focused
- urlscan.io → more HTTP/network-centric

#### Header Analysis

- **User-Agent**

    - Malware often has fake, outdated, or mismatched User-Agent
    - Static versions (e.g., “Chrome/95” forever) stick out over time
    - Spot anomalies using frequency analysis

- **Cookies**

    - Malware can hide C2 commands inside `Cookie:` fields
    - Rarely logged, so easy for attackers to evade
    - Example: ChChes malware, NotPetya callbacks

### Base64 Encoding in HTTP

- Used for encoding (not encryption)
- Character set: `A-Z a-z 0-9 + / =`
- Often ends with `=` (padding)
- Commonly used in cookies, POST bodies, hidden params
- Attackers: Encode commands/files to bypass detection
- Detection: Spot large Base64 blobs in odd places

→ Decode suspicious blobs: may reveal stolen data, commands, or encrypted payloads

### Malicious Files via HTTP

- Common attacker tactic: serve malware over HTTPS (Dropbox, OneDrive, Google Drive)

**Indicators:**
- File downloaded from legit domain but suspicious link
- Normal-looking headers, only the file content is malicious

**Defense:**
- Extract file from PCAP (Wireshark → File → Export Objects → HTTP)
- Scan hash/contents (VirusTotal, sandbox)

### High Frequency GET/POST Activity

- Malware C2 often requires **repeated GET/POST check-ins**
- Suspicious if:

    - **High volume** or **periodic** in nature
    - To **new/untrusted domains** (use Alexa Top X filtering)
    - **To root path (/**) instead of script/API
    - Contains **encoded data** in request/response

- Example detection:
    - &gt; 100 POSTs to non-Top 1000 domain in 1 hour
    - Use tools like **RITA** to detect periodic beacons

### GET/POST to Naked IP

- Red flags:

    - POST directly to `/` instead of script/AP
    - **Bare IP address** instead of hostname in Host header

- Possible vendor traffic, but always worth investigation

### HTTP Attack Tactic – Exploit Kits

- **Goal**: deliver tailored exploit to user transparently
- Steps:

    1. Attacker compromises site / places malvertising
    2. User redirected to exploit kit (EK) server
    3. EK **profiles browser/plugins**
    4. **Custom exploit + payload** delivered automatically

- Defense: keep OS, browser, plugins patched

### Spotting Exploit Kits

- Traffic traits:

    - **Newly created domains** (often random subdomains/URLs)
    - **Multiple redirects** across IPs/domains
    - **Highly obfuscated scripts** (anti-analysis)
    - Final stage: suspicious **file download**

- IDS/Snort rules often catch EK patterns

## Malicious, Suspicious, or Benign? (Case Studies)

### Case 1 – Inbound Request (Log4j Exploit)

- Indicators: Obfuscated `jndi:ldap://…`, Base64 data in headers

- Attack vector: Apache Log4j remote code execution (Dec 2021)

- Result: Target system downloads malicious payload via curl/wget

### Case 2 – Outbound Request (Phishing → File Download)

- Initial phishing email → dynamic DNS redirect (servebbs.com)

- Suspicious **folder string (URL-encoded junk)**

- Final stage: download of `Nota.zip` (malware)

- Key point: Dynamic DNS domains are **high-risk indicators**

### Case 3 – Cobalt Strike Beacon

- Looks like **normal jQuery requests**

- Actually beaconing to fake domain, using **cookie field for C2**

- Hard to detect: encrypted traffic, customizable patterns

- Defense: baseline traffic frequency, domain reputation

## TLS Decryption

- Works by **proxying TLS traffic**:

    - Org creates root CA → trusted by endpoints
    - Decryptor issues certs on the fly → inspects content → re-encrypts

- Enables SOC to still use IDS/IPS, sandboxes, SIEM

---

## No TLS Decryption? Still Useful

- What you can still see:

    - **IP/ASN/GeoIP** of destination
    - **Ports** (443 normal, 4444 suspicious – Metasploit)
    - **Certificates** (subject, issuer, optional org fields)
    - **Traffic volume** (large uploads = red flag)

- TLS 1.3 + ECH reduce visibility even further → plan ahead

---

## Interpreting TLS Certificates

- Fields to check:

    - **Subject/CommonName** = site user accessed
    - **Issuer** = CA (self-signed often suspicious)
    - **Org details** – often missing in malware certs

- All certificate data is plaintext (except in TLS 1.3)

---

## JA3, JA3S, JARM – TLS Fingerprints

- Each client/server TLS implementation = unique fingerprint

- **JA3** = client fingerprint (from ClientHello)
- **JA3S** = server fingerprint (from ServerHello)
- **JARM** = active server fingerprinting
- Uses:

    - Detect anomalies vs. baseline TLS fingerprints
    - Identify malware families (e.g., Emotet vs. Firefox)
    - Independent of headers/User-Agent → harder to evade

---
# SMTP and Email - ATT&DEF | For more info check this tag #Email
### Email Delivery Infrastructure
The email delivery process involves three key components, each with distinct roles and protocols:

1. **Mail User Agent (MUA)** – Client Side
   - **Role**: The user’s email client (e.g., Gmail, Outlook, Thunderbird).
   - **Functions**:
     - Composes and sends emails to the Mail Submission Agent (MSA), typically via SMTP.
     - Retrieves emails from the Mail Delivery Agent (MDA) using protocols like IMAP, POP3.
   - **Significance**: Acts as the user’s interface for sending and receiving emails.

2. **Mail Submission Agent (MSA)** – Initial Server
   - **Role**: A specialized server that accepts outgoing emails from the MUA.
   - **Functions**:
     - Validates and formats emails, applying security checks (e.g., authentication).
     - Operates on SMTP port 587 (submission port).
     - Forwards the email to the first Mail Transfer Agent (MTA).
   - **Significance**: Ensures secure and proper submission of emails from the client to the relay process.

3. **Mail Transfer Agent (MTA)** – Relay
   - **Role**: Relays emails within and across organizations.
   - **Types**:
     - **Intermediate MTAs**: Handle email routing within the sender’s or receiver’s organization.
     - **Border MTAs**: The last MTA in the sender’s organization and the first in the receiver’s, identified via the recipient’s DNS MX record.
   - **Functions**:
     - Uses SMTP protocol for all MTA-to-MTA transfers.
     - The destination border MTA verifies authenticity (e.g., SPF checks) to prevent spoofing.
     - Modifies email headers at each hop, creating a traceable path.
   - **Significance**: Manages the email’s journey across networks, ensuring accurate routing.

4. **Mail Delivery Agent (MDA)** – Final Storage
   - **Role**: Stores and sorts emails in the recipient’s mailbox.
   - **Functions**:
     - Receives emails from the final MTA and stores them for retrieval.
     - The recipient’s MUA accesses emails via IMAP, POP3, or webmail.
     - Often integrated with the final MTA but can be a separate server.
   - **Significance**: Completes the delivery process, making emails available to the recipient.

### SMTP Protocol Overview

- **Nature**: A simple, ASCII-based text protocol that can be executed via telnet, using keyword-value pairs for communication.
- **Key Commands**:
    - **EHLO [sending server name]**: Identifies the sending server.
    - **MAIL FROM:&lt;sender email=""&gt;&lt;/sender&gt;**: Specifies the sender’s email address.
    - **RCPT TO:&lt;recipient email=""&gt;&lt;/recipient&gt;**: Specifies the recipient’s email address.
    - **DATA**: Contains the email’s metadata (To, From, Subject) and body, terminated by a single “.” on a new line.
- **Server Response**: MTAs reply with 3-digit status codes (similar to HTTP) to confirm actions.
- **Header Contribution**: Each MTA adds a “Received” header, recording the source and receiving server details (hostname, IP, timestamp), forming a reverse chronological trace of the email’s journey.
- **Significance**: The simplicity of SMTP allows reliable email transfer but requires additional security mechanisms to prevent abuse.

### Email Headers
Emails consist of three main sections visible in the raw source:

1. **Trace Headers**:
    - Added by each MTA, labeled “Received: from [source] by [receiver]; [timestamp]”.
    - Written in reverse chronological order (latest MTA at the top, first at the bottom).
    - Include details like source and receiving MTA hostnames, IPs, and PTR record results.
    - Used to trace the email’s path and verify authenticity (e.g., via SPF checks).

2. **Message Headers**:
    - Created by the MUA or MSA, including fields like From, To, Subject, Date, Message-ID, and MIME-Version.
    - Contain metadata about the email, with optional fields varying by client.

3. **Email Body**:
    - Contains the email’s content in plaintext or HTML, with attachments typically base64-encoded.
    - Located below the headers in the raw source.

### Viewing Email Headers

- **Gmail**: Click the three dots in the email and select “Show Original” to view the full source, including trace headers, message headers, and body.
- **Outlook**: Open the email in a dedicated window, navigate to the Message tab, click Tags, and view “Internet headers.” Copy and paste into a text editor for easier reading. For HTML source, right-click the email body and select “View Source.”

### Email Spoofing and Security Challenges

- **Problem**: The original SMTP RFC (1982) did not prioritize security, making email spoofing easy. Attackers can inject emails with fake “From” addresses directly to a receiving border MTA, bypassing authentication.
- **Spoofing Mechanism**:
    - Legitimate emails require MUA authentication at the MSA (e.g., via ESMTP AUTH LOGIN).
    - Attackers can connect directly to a receiving MTA, which may trust the fake “From” address if no verification is performed.
- **Solutions**:
    - **Sender Policy Framework (SPF)**: Domain owners list authorized IP addresses in DNS TXT records. The receiving MTA checks the source IP against this list to detect spoofing.
    - **Other Measures**: Modern standards like DKIM (email signing with private keys) and DMARC enhance authenticity verification.
- **Significance**: SMTP’s TCP-based nature ensures non-spoofable IP addresses in “Received” headers from trusted MTAs, but additional checks like SPF are critical for untrusted sources.

### Tracing an Email

- **Method**: Analyze “Received” headers from bottom to top to trace the email’s path from the sender’s MUA to the recipient’s MDA.

- **Example Header**: `Received: from [zeus.colombiaredes.info] (zeus.colombiaredes.info [213.239.232.149]) by mx.google.com...`
	- **EHLO String**: [zeus.colombiaredes.info] (self-reported, potentially unreliable).
	- **Source IP**: [213.239.232.149] (non-spoofable, trustworthy).
	- **PTR Lookup**: Resolves IP to zeus.colombiaredes.info (may differ from EHLO in spoofing cases).
	- **Receiving MTA**: [mx.google.com] (trustworthy, as it wrote the header).
- **Analysis**:
    - A continuous chain of matching “from” and “by” hostnames/IPs indicates a legitimate email.
    - Gaps or mismatches (e.g., missing “from” hostname) may occur with internal MTAs but can signal issues if external.
    - For webmail (e.g., Gmail), the source IP reflects the provider’s server, not the user’s device, limiting traceability.

### 1. Sender Policy Framework (SPF)

- **How It Works**:
    - The receiving border MTA checks the sending server’s IP address (non-spoofable due to TCP) against the sender’s DNS TXT record, which lists authorized IPs for the domain (e.g., sec450.com allows 1.1.1.1).
    - The domain is derived from the SMTP **EHLO** command and **MAIL FROM** (RFC5321.MailFrom) address.
    - If the IP matches (e.g., 1.1.1.1), the email is validated; if not (e.g., 6.6.6.6), it’s flagged as unauthorized.
- **SPF Results** (per RFC 7208):
    - **Pass**: IP is authorized, confirming legitimacy.
    - **None/Neutral**: No SPF policy or no specific IP authorization, offering no conclusion.
    - **Softfail**: IP not authorized but not rejected (~all), treated as suspicious.
    - **Fail**: IP explicitly unauthorized (-all), likely spoofed, subject to rejection or quarantine.
- **Header Locations**:
    - **Authentication-Results**: spf=pass (sender IP is 1.2.3.4) smtp.mailfrom=sec450.com.
    - **Received-SPF**: Received-SPF: Pass (protection.outlook.com: domain of sec450.com designates 1.2.3.4 as permitted sender).
- **Significance**: Mitigates spoofing of EHLO and MAIL FROM but only verifies the RFC5321.MailFrom (Return-Path), not the displayed RFC5322.From.

### 2. DomainKeys Identified Mail (DKIM)

- **How It Works**:
    - The sender’s MTA selects parts of the email (headers, body, or both) as a “selector,” hashes them, and encrypts the hash with a private key.
    - The public key is published in the sender’s DNS TXT record.
    - The receiving MTA retrieves the public key, hashes the same selector, and verifies the signature. A match confirms the email’s integrity and source.
- **Header Check**: Look for dkim=pass in the “Authentication-Results” header (e.g., dkim=pass header.d=sec450.com). “None” indicates no signature, and “fail” suggests an invalid or spoofed signature.
- **Significance**: Ensures email content hasn’t been altered and verifies the sending domain, independent of EHLO or IP, but doesn’t address “From” alignment.

### 3. Domain-based Message Authentication, Reporting, and Conformance (DMARC)

- **How It Works**:
    - Builds on SPF and DKIM to address mismatched “From” addresses (RFC5321.MailFrom vs. RFC5322.From).
    - Domain owners publish a DMARC policy in DNS, specifying whether SPF/DKIM is used, actions for failed checks (none, quarantine, reject), and reporting options for authentication failures.
    - To pass DMARC, the email must:
        - Pass SPF and/or DKIM.
        - Be **aligned**:
            - **SPF Alignment**: RFC5322.From (displayed, e.g., mydad@gmail.com) must match RFC5321.MailFrom (e.g., user@gmail.com).
            - **DKIM Alignment**: RFC5322.From must match the DKIM “d=” domain.
- **Header Check**: Look for dmarc=pass in the “Authentication-Results” header (e.g., dmarc=bestguesspass action=none).
- **Significance**: Prevents spoofed “From” addresses by ensuring alignment, combining SPF and DKIM for robust authentication and enabling reporting of spoofing attempts.
---
# Abusing Other Protocols

### 1. DHCP – The First Connection

- **Why important**: Every device connecting to the network usually needs an IP. DHCP is the first step.

- **Process (DORA)**:

    1. **Discover** – Client asks, “Can I get an IP?” (broadcast).
    2. **Offer** – DHCP server replies with an available IP.
    3. **Request** – Client chooses one offer and requests it.
    4. **Acknowledge** – DHCP server confirms.

- **Defensive use**:

    - DHCP logs map **IP → hostname → MAC address**.
    - Lets defenders tie suspicious traffic back to a real device and potentially its owner.
    - Detects **rogue devices** by hostname pattern or **MAC OUI vendor mismatch** (e.g., HP laptop on a Dell-only network).

### 2. SMB – Windows File Sharing, Attacker’s Favorite

- **Why dangerous**: SMB (port 445) allows remote file sharing and command execution if you have admin creds.

- **Attack paths**:

    - **Legitimate creds abuse**: Tools like **PSExec** let attackers log in everywhere if creds are reused.
    - **Exploits**: ETERNALBLUE, WannaCry, NotPetya.

- **Versions**: SMB1 is ancient and full of holes → must be disabled.

- **Defensive takeaway**:

    - Never expose SMB to the Internet.
    - Segmentation + unique local admin passwords are critical.
    - Monitor for SMB scanning or exploitation attempts.

### 3. SSH – The Double-Edged Sword

- **Good**: Secure remote administration.
- **Bad**: Attackers use it for tunneling.

- **Attack uses**:

    - **Data exfiltration** – send stolen files via encrypted channel.
    - **Tunneling/VPN** – connect an external attacker into the internal network.
    - **Port forwarding** – pivot deeper into the network.

- **Defensive takeaway**:

    - Restrict SSH outbound to known servers only.
    - Allow-list users and network segments.
    - Monitor ports 22 and unusual SSH tunnels.

### 4. RDP / VNC – Remote Desktop Access

- **Why attackers love it**:

    - Provides GUI access that looks like normal user activity.
    - Often enabled in enterprise networks.

- **Risks**: Credential theft or exploits → attacker gets full desktop access.

- **Defensive takeaway**:

    - Block or restrict RDP (port 3389).
    - Limit which accounts can use RDP.
    - Monitor Windows logon events + NetFlow/firewall logs for unusual RDP sessions.
    - VNC (port 5900) is even weaker and usually shouldn’t be allowed at all.

### 5. PowerShell Remoting (WinRM)

- **Like SSH for Windows**, but runs over HTTP/S (ports 5985/5986).
- **Legitimate use**: Admins use `Enter-PSSession` for remote management.
- **Attack use**: Internal pivoting, installing backdoors, remote execution.

- **Defensive takeaway**:

    - Monitor for unexpected PowerShell remoting sessions.
    - Define which subnets/hosts are allowed to use it.
    - Watch for traffic on ports 5985/5986.

### 6. FTP – Old but Abused

- **Why still relevant**: Many legacy systems use it, and attackers abuse it.

- **Risks**:

    - Cleartext credentials (sniffable).
    - Easy exfiltration path (Target breach used FTP to send out stolen credit card data).
    - Old servers often vulnerable.

- **Defensive takeaway**:

    - If unused, alert on any FTP traffic.
    - If used, whitelist known flows and monitor everything else.

### 7. ICMP – Evil Pings

- **Normal use**: Connectivity checks (ping).
- **Abuse**: Payload space (up to 65KB) can smuggle data.

- **Defensive takeaway**:

    - Monitor ICMP usage beyond normal pings.
    - Detect large or suspicious ICMP payloads.

### 8. Remote Administration Tools (RATs)

- Tools like **AnyDesk, TeamViewer, Atera**.
- **Why risky**: Legitimate tools but also favorite persistence methods for attackers (e.g., Conti ransomware).

- **Defensive takeaway**:

    - Scrutinize any remote administration traffic.
    - Block unapproved tools.
    - Allow-list approved tools only.

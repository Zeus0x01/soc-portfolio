---
title: "SANS 450.1 — SOC Overview and Blue Team Fundamentals"
date: "2025-09-05"
tags:
  - "SANS"
  - "SOC"
  - "Blue Team"
  - "Threat Intelligence"
note: "A structured overview of SOC operations: people, process, technology, mission, incident management, and threat intelligence platforms."
dir: auto
---

# SOC Overview
#### The components of security operations
A fully functioning blue team requires three core components: people, process and technology. without an engaged and well communicating team, no blue team can operate.

Process is defines what those people will be doing with their time and how they do it. The definition involves identifying important tasks.

Technology is the enabler of the efficient processes. It allows us to monitor vast amount of data at scale. Technology is **not** replacement for people it make them better, so if your analysts can be replaced, they likely doing the repetitive that can be better handled by automation.

#### Understanding Your Mission - Four Core Questions
**People, Process, and Technology** are essential ingredients in building a security defense, but their effectiveness depends on how they are applied. To define a **Security Operations Center (SOC) mission**, four key questions from _Crafting the Infosec Playbook_ help guide the process:
1. **What are we trying to protect?**
2. **What are the threats?**
3. **How do we detect them?**
4. **How do we respond?**

Answering these questions in detail improves security posture by identifying specific threats, attack methods, and data vulnerabilities. Regularly revisiting these questions ensures the SOC adapts to evolving threats and organizational changes.

#### Aligning the SOC with the Organization
A **SOC charter** defines the **mission, scope, and responsibilities** of the security team, ensuring alignment with business needs. As a **living document**, it evolves with threats and technology. A **SOC steering committee** keeps the SOC focused, ensuring it meets organizational expectations and effectively defends the environment.

#### Finding the Organizational Risk Appetite
**Organizational risk appetite** must be clearly understood by the SOC, as it shapes security priorities and controls. Different organizations have varying levels of risk tolerance, from **highly secure** (e.g., government) to **minimal security** (e.g., startups).

The SOC must work within this framework or advise management if risks are misjudged. **Risk appetite evolves** with organizational growth and leadership changes, making it essential for the Blue Team to stay aligned. A **formal risk appetite statement**, if available, provides clarity on management's security expectations.

#### Meeting the Risk Appetite
A company's **risk appetite** determines its security approach whether it prioritizes **strict controls** to prevent breaches or **balanced security** to maintain business efficiency. The **steering committee** helps define this by assessing worst-case scenarios, likelihood, and existing controls.

The **SOC translates risk appetite into security measures**, from **strict controls** (e.g., zero trust, air-gapped systems) to **basic protections** (e.g., antivirus, email filtering). Blue Team members must ensure controls align with risk tolerance and **advise on gaps** if the business unknowingly takes excessive risks. The goal is a **well-informed balance** between security and operational efficiency.

#### Risk Appetite Meets Reality
Sometimes, **business needs conflict with security best practices**. For example, a **vaccine manufacturing** system running **Windows XP** cannot be modified or updated, yet it handles **critical** and **sensitive** operations. Completely replacing it may not be an option due to high costs and business impact.

Instead of rejecting the setup outright, the **SOC must find alternative security measures**, such as:
- **Network security controls** to filter and monitor traffic.
- **Web application firewalls (WAFs)** to protect the web server.
- **External security appliances** to scan FTP traffic and restrict unnecessary communication.

As a **Blue Team member**, your role is to **accept constraints**, **assess risks**, and **implement compensating controls** while ensuring continuous monitoring for potential compromises.

#### Accepting Risk in Cybersecurity
In cybersecurity, **not all risks can or will be eliminated** some are **accepted** as part of doing business. While security teams focus on **minimizing threats**, decision-makers weigh security risks **against operational needs and costs**.

As a **Blue Team member**, your job is to:
- **Provide clear risk assessments** to leadership.
- **Communicate potential impacts effectively**.
- **Document recommendations** when risks are accepted.

If leadership **chooses to accept a risk**, your best course of action is to **ensure they are fully informed** and continue **monitoring for potential issues**. Security is just **one piece of the business equation**, and your role is to help balance it effectively.

#### Blue Team Truth #1 : Compromise is Inevitable, But Damage Control is Key
1. **No defense is perfect forever.** Attackers will eventually find a way in our job is to **limit the damage**.
2. **Early detection is critical.** Most serious attacks don’t happen instantly they unfold over time. Catching them **early makes response easier**.
3. **Security is more than just technology.** Policies, user awareness, and strong configurations **work together** to reduce risk.
4. **A single breach isn’t the end unless ignored.** A phishing email or malware infection is just the **entry point**. The real danger is **what happens next** if it goes undetected.

#### Blue Team Truth #2
While securing an organization is important, the primary goal of a business is to create value not just to be secure. Cybersecurity should be seen as a **loss prevention function**, much like store security. Overly strict security measures can hinder business operations, just as excessive security checks in a store would drive customers away.

At the same time, a business cannot function without **proper risk management**. The Blue Team’s role is to **find a balance** between security and productivity, ensuring that protections are in place **without significantly disrupting business operations**. This requires careful design, compromise, and innovative solutions to keep both security and efficiency in check.

#### Tiered vs. Tierless SOCs
**Tiered SOCs** follow a structured hierarchy, with **Tier 1 handling basic tasks** under strict processes, while higher tiers tackle **complex threats** like malware analysis. This model ensures consistency but can **limit growth** and lead to frustration if promotions are slow.

**Tierless SOCs** remove rigid levels, allowing analysts **greater freedom** to explore tools and tasks based on skill rather than rank. While this approach **boosts engagement and retention**, it requires **strong collaboration** and discipline to maintain efficiency and security.

#### The SOC at a High Level
1. **Collection** – Gather security-relevant data to monitor the environment.
2. **Detection** – Identify suspicious activity using tools, threat intelligence, and attacker tactics.
3. **Triage** – Prioritize alerts based on risk, severity, and potential impact.
4. **Analysis** – Investigate alerts to determine threats, filter false positives, and escalate incidents.
5. **Incident Response** – Contain, eradicate, and recover from attacks while documenting findings for continuous improvement.

Each step plays a critical role in maintaining a strong SOC. Weaknesses in any stage can lead to downstream security failures. While **newer analysts** primarily focus on **triage, analysis, and response**, understanding the entire process—including data collection and detection—makes an analyst more effective.

#### SOC Functions: Core vs. Specialized Roles
A **Security Operations Center (SOC)** consists of both **core security functions** and **specialty roles**, depending on the organization's size and structure.

**Core SOC Functions (Primary Responsibilities of SOC Analysts)**

These functions are fundamental to security monitoring and response:
1. **Data Collection** – Gathering security telemetry from network, endpoint, and application monitoring tools to understand system activity.
2. **Detection** – Analyzing collected data to identify potential threats using **SIEM (Security Information and Event Management)**, **IDS/IPS (Intrusion Detection/Prevention Systems)**, antivirus solutions, and behavioral analytics.
3. **Triage & Investigation** – Prioritizing and verifying alerts to determine if an actual attack has occurred. SOC analysts assess the criticality of threats before escalating them.
4. **Incident Response (IR)** – Containing, mitigating, and eradicating verified security incidents to minimize impact. Smaller teams often handle IR within the SOC, while larger organizations may have a separate **CIRT (Computer Incident Response Team)**.

**Specialized & Auxiliary Security Functions**

These roles require deeper expertise and may be handled by **separate teams** or **outsourced** in smaller organizations:
- **Threat Intelligence** – Researching adversaries, attack techniques, and infrastructure to proactively defend against emerging threats.
- **Forensics** – Investigating security breaches using disk forensics, memory analysis, malware reverse engineering, and legal eDiscovery processes.
- **Self-Assessment & Red Teaming** – Evaluating security posture through **vulnerability assessments**, **penetration testing**, **configuration audits**, and **simulated attacks** to strengthen defenses.

#### Critical Information for an Effective SOC
For a **Security Operations Center (SOC)** to function effectively, it must have **key information** readily available to ensure **fast response times**, **accurate investigations**, and **efficient communication**.

**1. Network Visibility & Data Flow Understanding**
- The SOC must know **how data moves across the network** and **where visibility exists** (e.g., flow logs, packet captures, SIEM logs).
- Analysts should be able to **answer quickly**:
    - _Would we have seen that traffic?_
    - _Do we have logs for that event?_
- **Gaps in logging** must be **clearly identified**, so analysts don’t mistakenly conclude an attack didn't happen just because logs are missing.

**2. Incident Response Plan (IRP)**
- A **structured playbook** for handling incidents ensures **coordinated response efforts**.
- It should cover:
    - **Incident categorization** (e.g., low, medium, high severity)
    - **Containment & eradication procedures**
    - **Escalation protocols**

**3. Communication Plan**
- Clearly defined **roles and contact methods** prevent delays in critical situations.
- It should include:
    - **Who to contact** (SOC team, IT, management, legal, PR, etc.)
    - **How to escalate** incidents internally and externally

**4. Critical Asset Inventory**
- **Know which assets are most important** to the organization to prioritize protection and response efforts.
- **Data classification** helps determine:
    - _What systems hold sensitive data?_
    - _What needs the highest level of protection?_

#### Documents Analysts Must Be Familiar With
Security Operations Centers (SOCs) rely on various types of documentation to guide operations. These documents serve distinct purposes:

- **Policies**: High-level, broad documents setting general requirements for configuration items. They define "what" must be done and are mandatory.
- **Standards**: More specific than policies, standards outline "how" tasks are accomplished or the extent of application. They are also mandatory.
- **Procedures**: Detailed, step-by-step instructions for completing specific tasks, representing the most detailed level of documentation.
- **Guidelines**: Non-mandatory suggestions or recommended best practices for configurations or procedures.
- **Baselines**: Highly detailed, itemized checklists, such as security benchmarks (e.g., from the Center for Internet Security) for securing systems or applications.
- **Playbooks/Use Cases**: SOC-specific documentation with varying definitions. Use cases typically detail reasons and logic for security appliance (e.g., SIEM) implementations, like detecting brute force logins. Playbooks may overlap with use cases or refer to incident response/threat hunting procedures or automation logic. Their meaning depends on the organization’s conventions.

---
# Defensible Network Concepts
#### Defensible Networks
The concept of a "Defensible Network" outlines the standards a modern network must meet to effectively counter contemporary cyber threats, as articulated by Richard Bejtlich in his 2008 blog post (still relevant today). A Defensible Network Architecture (DNA) is one that is:

- **Monitored**: Continuously tracked using tools like Network Security Monitoring (NSM) sensors to collect session data, full content data, and statistical data. Additional logs (e.g., firewall, DNS) enhance visibility. Monitoring is the starting point for defense.
- **Inventoried**: Fully documented to know all assets on the network, often aided by passive data from monitoring.
- **Controlled**: Implements network-based controls (e.g., filtering, access control, proxies) to shift from an open network to one with authorized activity, potentially facing stakeholder resistance.
- **Claimed**: Identifies asset owners and establishes policies, procedures, and plans for their management, enabling effective incident response.
- **Minimized**: Reduces attack surfaces by configuring assets with stakeholders, improving defensibility after ownership is clear.
- **Assessed**: Conducts vulnerability assessments or adversary simulations to identify weaknesses and evaluate security measures, though determining what to assess may require prior steps.
- **Current**: Keeps assets patched and configured to resist known attacks, balancing updates with application stability.
- **Measured**: Adds a feedback loop (from Bejtlich’s later work) where progress is evaluated against these steps by the Blue Team and IT, ensuring continuous improvement.

#### Network Security Monitoring
**Network Security Monitoring (NSM)** is essential for defending a network by providing visibility into its activity. It involves:

- Monitoring network traffic and recording interactions between machines.
- Analyzing service logs (e.g., HTTP, DNS) to detect suspicious behavior.
- Using appliances such as network taps, switch mirror ports, or advanced monitoring tools to capture data.
- recording all network activity or selectively identifying suspicious events.

#### Where Are We Monitoring?
Effective **Network Security Monitoring (NSM)** requires visibility across all parts of the network, including:

- **On-Premise Monitoring**
    - Sensors deployed in all subnets.
    - Firewalls, routers, and switches sending traffic logs.
    - Network taps and mirror ports capturing full packet data.

- **Cloud and Remote Monitoring**
    - Cloud service providers offering network flow logging and virtual network taps.
    - Security agents, cloud proxies, and platform-specific data sources monitoring remote workers and cloud assets.
	    - **Cloud Proxies** Security services that monitor and filter internet traffic between remote users and cloud applications.
		- **Platform-Specific Data Sources** Built-in security logging from cloud providers (e.g., AWS CloudTrail, Microsoft Defender for Endpoint) to track activity on cloud-based services.
    - Endpoint Detection and Response (EDR) tools and even free software like **Sysmon** capturing security-relevant network activity on devices.

#### Continuous Security Monitoring (CSM)
**Continuous Security Monitoring (CSM)** is a **host-based** security approach that continuously tracks and records endpoint activities. Unlike periodic security checks, CSM ensures real-time detection and alerts for suspicious events.

**Key Functions of CSM:**
- **Monitors system changes** (files, registry, processes, autoruns).
- **Tracks vulnerabilities** and security misconfigurations.
- **Provides real-time alerts** for threats like malware execution.
- **Uses a centralized SIEM system** to collect and analyze security logs.

**How Does CSM Collect Data?**
In **Continuous Security Monitoring (CSM)**, endpoint data is primarily gathered through **log files**. The goal is to ensure that all security-related activities on a device are **reliably recorded and analyzed**.

**How Do Endpoints Send Data?**
Endpoints (such as computers and servers) collect data in two main ways:

1. **Log Agents** – Small programs that run on the device, **gather security logs**, and **forward them** to a **Security Information and Event Management (SIEM)** system for centralized analysis.
2. **Endpoint Detection and Response (EDR) Software** – Advanced security tools that monitor system activity and **store security-related data separately** for threat detection and investigation.

#### Security Monitoring in the Cloud
Cloud security monitoring depends on the service model used. Logs can come from virtual machines, applications, or cloud management activities, requiring different monitoring approaches.

**1. Infrastructure as a Service (IaaS)**
- Provides **virtual machines (VMs)** similar to on-premise servers.
- Traditional security tools like **SIEM and EDR agents** can be installed.
- Cloud platforms offer **built-in logging** (e.g., AWS CloudWatch, Azure Monitor).

**2. Platform as a Service (PaaS)**
- Offers **managed platforms** like cloud-hosted databases.
- **No OS access**, so logging is limited to **application-level events** (e.g., database queries, failed logins).

**3. Software as a Service (SaaS)**
- Fully managed applications (e.g., **Google Workspace, Salesforce**).
- Security monitoring focuses on **user access, actions, and potential unauthorized logins**.
- **Challenge:** Log availability depends on the SaaS provider.

**4. Function as a Service (FaaS) / Serverless**
- Runs code without managing infrastructure (e.g., **AWS Lambda, Azure Functions**).
- Security monitoring relies on **custom logs** for function invocations and data processing.

**5. Cloud Management Monitoring**
- Tracks **administrator actions**, **unauthorized logins**, and **infrastructure changes**.
- Essential to **detect credential leaks** and prevent **cloud resource abuse** (e.g., crypto-mining attacks).

#### Endpoint Data Provides More Detailed Insights
When comparing endpoint and network data sources, endpoint data is generally the better choice because it provides more detailed information. An endpoint can capture both process activity and its own network interactions.

For example, if a suspicious program like _calc.exe_ runs, an Endpoint Detection and Response (EDR) tool can log critical details such as process names, command-line arguments, and file modifications. It can also track malicious activities, like creating disguised services, modifying firewall rules, or writing files to system directories. This level of visibility enables faster incident response and manual remediation.

Without endpoint data, detecting malware would be significantly harder, often relying on sandbox analysis or external reports which may not always be available, especially for advanced threats. Some malware can even detect sandbox environments and evade detection. Hence, endpoint data is crucial for thorough threat investigation and response.

#### Understanding Events, Alerts, and Incidents
In a security operations team, it’s essential to distinguish between **events, alerts, and incidents**, as these define how security threats are identified and handled.

- **Events**: Any observable action in a system or network, such as a user login or website access.
- **Alerts**: Events flagged as suspicious or unauthorized, such as an IDS detecting potential malware traffic. These are not necessarily threats but require investigation.
- **Incidents**: Verified security breaches or policy violations that impact **Confidentiality, Integrity, or Availability (CIA)** of business data. Alerts that are confirmed as true threats become incidents.

#### Alert Triage
Once alerts are generated during the detection stage, they are forwarded to queues for triage, marking the beginning of a SOC analyst's work. Analysts must prioritize alerts based on factors such as attack progression, system criticality, account privileges, and whether the attack is targeted. Effective triage involves quickly identifying high-priority threats, focusing on attacks affecting critical assets, and using knowledge of attack patterns and tactics. Once prioritized, the most pressing alert is investigated and validated in the next stage.

#### Alert Log Flow
Alerts are generated in two main locations: point product security tools (e.g., IDS, EDR) and the SIEM. Security tools often have their own dashboards and queues for managing alerts, though they should log data to the SIEM for correlation and long-term storage. The SIEM itself also generates alerts, such as detecting multiple failed login attempts. The key question is whether to merge all alerts into a centralized queue (e.g., SIEM, SOAR, or an incident management system) for unified triage or manage them separately within their respective tools.

#### Alert Log Flow Options
There are two approaches to triaging alerts:

1. **Triaging in Point Products:**
    - Pros: Custom workflows and interfaces optimized for their specific data (e.g., PCAP tools allow packet inspection).
    - Cons: Multiple alert queues make it harder to prioritize effectively.

2. **Using a Centralized Alert Queue (e.g., SIEM/SOAR):**
    - Pros: Single view for prioritization, enriched alerts with data correlation, and potential for automation via SOAR.
    - Cons: SIEM lacks specialized interfaces of point products, though linking back to them can help.

Most teams prefer the centralized approach due to improved prioritization and enriched alert fidelity.

#### Two Flavors of Alerts: Signature-based and Anomaly-Based
Alerts can be categorized into two types:

1. **Signature-Based Alerts:**
    - Detect known-bad indicators like malicious URLs, IPs, or files.
    - High fidelity with a lower false positive rate—if triggered, something bad is likely happening.
2. **Anomaly-Based Alerts:**
    - Identify unusual behaviors within an environment (e.g., unexpected file transfers, new login locations).
    - Require verification to determine if the anomaly is an actual attack.
    - More prone to false positives, depending on how well-defined the environment is.

Analysts must validate anomalies and assess their threat level, making anomaly-based alerts more challenging to triage.

#### Anomalies vs Signatures
Anomaly-based detection can generate false positives because it assumes anomalies are more likely to be malicious. While not all anomalies indicate attacks, all attacks should exhibit some anomaly. Identifying anomalies may require additional data sources. Despite potential false positives, anomaly detection is useful for uncovering attacks without known signatures, such as zero-days. Enhancing anomaly-based alerts with contextual data or correlation with other user/host activities can improve their accuracy and reliability.

#### IDS – Signature-Based or Anomaly-Based?
When analyzing IDS alerts, it’s important to distinguish between signature-based and anomaly-based detections. Known-bad signature alerts indicate confirmed threats, while anomaly alerts highlight suspicious but not necessarily malicious activities. POLICY alerts and IRC alerts are anomalies since they indicate unusual behavior rather than outright attacks. Understanding the context—such as user behavior, system activity, and additional data—is key to determining whether an anomaly is truly a threat. While anomaly alerts are lower fidelity on their own, enriching them with context can improve their reliability.

---
# Incident Management Systems
#### Tools for SOC Data Organization and Search
SOC operations rely on multiple tools beyond detection systems to manage security data effectively. Key tools include:
- **Incident Management Systems**: Similar to ticketing systems, these help track and investigate security incidents.

- **Threat Intelligence Platforms**: Store and operationalize both tactical Indicators of Compromise (IoCs) and strategic intelligence on adversaries.

- **SIEM (Security Information and Event Management)**: Aggregates and analyzes data from network sensors and endpoint logs, often adding additional alerting rules.

- **SOAR (Security Orchestration, Automation, and Response)**: Automates investigation and response actions, such as reacting to antivirus alerts by gathering further data.

#### Incident Management Systems (IMS)
Incident management systems help Blue Teams track investigations and responses to security incidents. These systems can come from general ticketing software, SIEM-integrated solutions, or dedicated security-focused platforms the latter being the most effective due to specialized features like IOC tracking and threat intelligence integration. However, many security professionals find ticketing systems frustrating, regardless of whether they are commercial or open-source. A well-designed interface is crucial, as analysts use these systems constantly. Thorough testing before selection is essential to avoid long-term usability issues.

#### Incident Management Systems – Systems View & Features
Incident Management Systems (IMS) receive alert logs from security appliances or a SIEM, forming the basis of incident cases. These systems integrate with tools like Threat Intelligence Platforms (TIP) for storing malicious data and SOAR platforms for automated enrichment. Analysts use IMS to analyze cases, determine responses, and document actions taken. The system's final output is a structured archive of closed cases, including categorizations and metrics, which help improve future security operations.

**Features**
- **Playbook-Oriented Workflows**: Guides analysts through proper response steps, especially useful for new team members.

- **Automation Integration**: Automates repetitive tasks to improve efficiency.

- **Rich Text & Media Support**: Enables better documentation with images, tables, and highlighted text for clearer analysis.

- **Threat Intelligence Integration**: Links incidents with threat databases for better correlation and investigation.

- **Keyboard Navigation**: Minimizes mouse usage, speeding up data entry and navigation.

- **Built-in Knowledge Base**: Provides quick access to relevant security information.

- **Customizable Workflows**: Adapts to a SOC team’s specific processes rather than enforcing rigid structures.

- **Mass Actions (Close/Open/Edit)**: Prevents inefficiencies when handling large numbers of tickets.
#### Playbooks
Playbooks in Security Operations Centers (SOCs) provide structured workflows for handling similar types of incidents, ensuring consistent and thorough investigations. They serve as step-by-step guides, helping both experienced and new analysts follow standardized procedures, ultimately improving efficiency and response quality across the team.

Playbooks vary in format but align with investigative requirements. Some steps may be mandatory, while others are optional, depending on the situation. Analysts must complete all mandatory steps before closing a case in the Incident Management System (IMS). Some platforms, like TheHive, allow the assignment of individual playbook steps to different analysts for collaborative investigations.

#### Creating Successful Playbooks in SOCs
To develop effective playbooks in a Security Operations Center (SOC), follow these best practices:

1. **Careful Planning** – Before documenting steps, break down the problem into components and identify possible actions. Use tools like ATC's RE&CT for structured planning.

2. **Refining Steps** – Collaborate with the team to determine the best and most efficient steps for achieving the desired outcome. Prioritize containment actions before deeper investigations and avoid overly complex playbooks that are difficult to apply.

3. **Classify Steps** – Label steps as **mandatory** or **optional**, ensuring flexibility while promoting best practices in evidence gathering and analysis.

4. **Implementation** – Input the finalized steps into an **Incident Management System (IMS)** or **Security Orchestration, Automation, and Response (SOAR)** platform, creating draft playbooks for testing.

5. **Continuous Improvement** – Test playbooks in real incidents, track performance, and refine them based on efficiency, completeness, and emerging threats. Playbooks should evolve to stay relevant and effective.

#### Incident Categorization Frameworks
Incident classification is crucial for generating meaningful **metrics** in an **Incident Management System (IMS)**. Different frameworks offer varying levels of detail and usability, and the best choice depends on the organization’s needs.

1. **Detailed Frameworks** – Systems like **VERIS** provide in-depth classification, detailing attack vectors, motivations, and impacts. These frameworks offer rich data but can be complex and require strict adherence for consistency.

2. **Simpler Frameworks** – Models like **US-CERT Incident Notification** offer a streamlined approach, making classification easier but potentially lacking in detail for trend analysis.

3. **Balancing Detail & Usability** – A middle-ground approach ensures a **manageable yet informative classification system**, capturing enough data for trend analysis without overwhelming analysts.

4. **Custom vs. Standard Frameworks** – Many organizations **create their own classification systems** or use those built into security tools. While custom frameworks can be tailored to internal needs, they may make benchmarking against other organizations more difficult.

#### TheHive – Workflow Overview

1. **Alert Ingestion from SIEM:**
    - TheHive receives **alerts** from the **SIEM** and places them in the **alert queue**.

    - Analysts review the alerts and either:
        - **Reject them** as **false positives** or

        - **Convert them into a case** for further investigation.

2. **Case Creation & Playbooks (Case Templates):**
    - Once an **alert becomes a case**, predefined **case templates (playbooks)** can be applied.

    - These templates ensure a **structured response** with predefined **tasks** that analysts must complete.

3. **Tasks & Worklogs:**
    - Each case consists of **tasks** (e.g., log review, contacting affected users).

    - Analysts document findings in **worklogs** attached to each task.

4. **Observables & Cortex Integration:**
    - **Observables** (IP addresses, URLs, hashes, hostnames, usernames, etc.) can be added to the case.

    - **Cortex**, TheHive’s complementary automation engine, applies **modular analyzers** to enrich these observables.

    - This helps analysts gain context quickly.

5. **Automated Responders:**
    - **Responders** in TheHive automate actions based on case data. Examples include:

        - Sending notifications (e.g., **emails, Slack alerts**).

        - Automating **data collection** and **incident response actions**.

6. **Case Closure:**
    - Once all **tasks** are completed, the **case is closed**, and the analyst moves on to the next investigation.

#### TheHive – Case and Task Assignment
TheHive stands out from traditional incident management systems by allowing assignments at the task level rather than just the case level. This fine-grained control means multiple team members can collaborate on a single case at the same time. It's especially beneficial in tierless SOC environments, where a junior analyst can take on a complex case and delegate unfamiliar tasks—like malware or memory analysis—to more experienced colleagues. As tasks are completed, the original analyst can review detailed logs, turning them into learning tools for future reference.

#### TheHive – Observable Entry
TheHive enables users to add "observables" to cases—data points relevant to an investigation that may or may not indicate malicious activity. Most observable types are pre-built into the platform, and additional types can be easily added. A useful feature allows bulk entry of multiple observables of the same type by entering them on separate lines. Each observable can be marked as an IOC (Indicator of Compromise) using the star icon, and the "has been sighted" checkbox indicates whether the observable was actually seen in the environment. For example, in a phishing case, observed domains contacted by a malicious macro can be marked as sighted IOCs, reflecting real-world compromise.

#### TheHive – Case Closure
In TheHive, a case can be closed once all required tasks in the playbook are completed. Closure involves classifying the case (e.g., true or false positive), tagging relevant categories, and providing a concise summary of the incident and resolution steps. A strong closing note should include details such as the attack vector, detection method, impact, and affected systems. This information is valuable for tracking incident trends, enhancing threat intelligence, and guiding future defense investments. Proper case classification over time helps organizations understand attack patterns and strengthens overall SOC strategy.

---
# Threat Intelligence Platforms
#### What Is Cyber Threat Intelligence?
Cyber Threat Intelligence (CTI) involves understanding and analyzing the tactics, techniques, and procedures (TTPs) used by cyber adversaries to gain a strategic and tactical edge in cybersecurity. The concept emphasizes that knowing the enemy's approach—“offense informs defense”—can significantly strengthen cyber defenses. CTI helps organizations anticipate, prepare for, and respond to potential threats more effectively.

**Intelligence Definition in Cyber Threat Intelligence**

Intelligence, in the context of cyber threat intelligence (CTI), involves more than just collecting information—it requires analysis, comparison against defined requirements, and must support actionable decision-making.

Sergio Caltagirone expands on this with a more academic perspective, describing intelligence as the collection and processing of information about threats and their agents, used to support organizational policy, and protect sensitive operations and individuals from unauthorized exposure.

**Threat Definition in Cyber Threat Intelligence**

When discussing **"threat"** in cyber threat intelligence, it refers specifically to adversaries that meet three essential criteria: **intent**, **capability**, and **opportunity** to cause harm. emphasizes that without all three, an entity does not constitute a real threat.

**Cyber Threat Intelligence Definition**

Cyber Threat Intelligence (CTI) refers to the application of threat intelligence within the cyber domain. "Cyber" pertains to computers, information technology, and virtual environments. CTI focuses on analyzing how adversaries operate in cyberspace — examining their capabilities, motivations, and objectives — to understand how they exploit the digital world to achieve their goals.

#### Good vs. Bad Cyber Threat Intelligence
A common problem in many security operations centers (SOCs) is receiving threat alerts that are just lists of suspicious indicators—like IP addresses or file hashes—without any explanation or **context**. This leaves analysts wondering what actions to take and why these items are flagged as threats.

> **"IOCs = Observable + Context."**

- **Observable**: The basic data (e.g., a suspicious IP address).

- **Context**: The explanation of **why** it’s considered a threat, **how** it was identified, and **when** it was active.

#### Storing and Sharing Threat Intelligence in a Safe Way – De-fanged Indicators
To prevent accidental activation of malicious links, analysts use _de-fanged_ indicators by altering URLs and IPs to make them non-clickable. This can include replacing dots in domain names with “[.]” or modifying protocols like “http” to “hxxp”. This method ensures safe sharing of threat data.

#### TIP Workflow
The Threat Intelligence Platform (TIP) works as a hub for threat data, receiving indicators and information from security tools and external sources. TIPs often query and integrate verified external feeds from vendors and industry groups. The more diverse and relevant the sources of threat data, the better the chances of detecting attacks within your network.

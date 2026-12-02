/**
 * Default portfolio content.
 *
 * The database is the source of truth after the first seed. This file is only
 * used by `npm run db:seed` on an empty database.
 *
 * Rules:
 * - `summary` is the only text above the fold. Two sentences, max.
 * - Leave `href` off a project until it has a real destination.
 * - Put project screenshots in `public/work/` and set `image`.
 */

export type ProfileLink = {
  label: string;
  href: string;
};

export type Stat = {
  value: string;
  label: string;
};

export type SkillGroup = {
  title: string;
  items: string[];
};

export type ExperienceItem = {
  period: string;
  role: string;
  org: string;
  points: string[];
};

export type ProjectItem = {
  title: string;
  summary: string;
  tags: string[];
  href?: string;
  image?: string;
  featured?: boolean;
};

export type CertItem = {
  name: string;
  issuer: string;
  year: string;
};

export type LabNode = {
  label: string;
  detail: string;
};

export type Profile = {
  name: string;
  role: string;
  location: string;
  summary: string;
  cv: ProfileLink;
  links: ProfileLink[];
  about: {
    intro: string[];
    approach: string[];
    interests: string[];
  };
  stats: Stat[];
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: CertItem[];
  training: CertItem[];
  lab: {
    intro: string;
    nodes: LabNode[];
    stack: string[];
  };
  contact: {
    headline: string;
    body: string;
    links: ProfileLink[];
  };
};

export const profile: Profile = {
  name: "Ahmed Hamdy",
  role: "SOC Analyst · Blue Team · Detection & Response",
  location: "Giza, Egypt",
  summary:
    "Cybersecurity enthusiast focused on SOC operations, security monitoring, and GRC. I investigate alerts across Windows, network, and email telemetry, then document the work so the next analyst can reproduce it.",
  cv: { label: "read the notes", href: "/blog" },
  links: [{ label: "github", href: "https://github.com/Zeus0x01" }],

  about: {
    intro: [
      "I am a cybersecurity enthusiast focused on SOC operations, security monitoring, and GRC. My hands-on work covers log analysis, network traffic, phishing investigations, and Windows event logs using Splunk, Microsoft Sentinel, Zeek, Snort, and Volatility.",
      "I recently completed a practical ISO/IEC 27001:2022 ISMS implementation for a fictional e-commerce platform and finished in the top 10 of dPhish CTF 2026. I publish my investigation notes, course summaries, and CTF write-ups here.",
    ],
    approach: [
      "Start from the log source, not the alert title. If the evidence cannot be reproduced, it is not an incident yet.",
      "Scope before you contain. One host is a symptom; the identity and the network path are the case.",
      "Write the timeline while you work. The report is the deliverable, not an afterthought.",
    ],
    interests: [
      "Windows internals",
      "Detection engineering",
      "Threat hunting",
      "DFIR",
      "GRC",
    ],
  },

  stats: [
    { value: "10", label: "top 10 · dphish ctf" },
    { value: "26", label: "notes published" },
    { value: "10", label: "courses & certs" },
    { value: "01", label: "isms project" },
  ],

  skills: [
    {
      title: "SIEM & Forensics",
      items: [
        "Splunk",
        "ELK Stack",
        "Microsoft Sentinel",
        "Autopsy",
        "Volatility",
      ],
    },
    {
      title: "Network Security",
      items: ["Wireshark", "Snort", "Zeek", "Suricata", "NetworkMiner"],
    },
    {
      title: "Threat Intel & OSINT",
      items: ["OpenCTI", "VirusTotal", "MISP", "YARA", "OSINT"],
    },
    {
      title: "GRC & Compliance",
      items: [
        "ISO/IEC 27001:2022",
        "Risk assessment",
        "SoA",
        "ISMS documentation",
      ],
    },
    {
      title: "Systems & Identity",
      items: ["Linux", "Windows", "Active Directory", "Kerberos"],
    },
    {
      title: "Penetration Testing",
      items: ["OWASP Top 10", "Burp Suite", "SQLi/XSS", "Web app testing"],
    },
  ],

  experience: [
    {
      period: "2023 — present",
      role: "Basketball Referee",
      org: "Egyptian Basketball Federation (EBF)",
      points: [
        "Officiate competitive games while applying FIBA/EBF rules consistently and making real-time decisions under pressure.",
        "Coordinate with co-referees and organizers, and keep up with ongoing rule and training updates.",
      ],
    },
    {
      period: "Sep 2023 — Dec 2023",
      role: "Web Application Penetration Testing Intern",
      org: "Chaitanya Cyber Strix Technologies Pvt Ltd",
      points: [
        "Performed vulnerability assessments and penetration tests on web applications following OWASP Top 10 methodology.",
        "Identified and documented SQL injection and XSS issues with practical remediation recommendations.",
      ],
    },
    {
      period: "Apr 2023 — Dec 2023",
      role: "Telesales Representative",
      org: "Vodafone",
      points: [
        "Handled outbound customer calls, explained solutions clearly, and followed company protocols under pressure.",
        "Worked in a fast-paced team, prioritising tasks and meeting daily targets.",
      ],
    },
  ],

  projects: [
    {
      title: "dPhish CTF 2026 — Top 10 Contestant",
      summary:
        "Ranked in the top 10 of a phishing-focused CTF by analysing email evidence, classifying attacks, and documenting the investigation chain under time pressure.",
      tags: ["ctf", "phishing", "email-analysis", "threat-investigation"],
      href: "https://github.com/Zeus0x01/soc-portfolio/tree/main/content/ctf-writeups",
      featured: true,
    },
    {
      title: "ISO/IEC 27001:2022 ISMS Implementation — SoukLine",
      summary:
        "Designed a full ISMS for a fictional e-commerce platform: scope, risk assessment, Annex A controls, Statement of Applicability, and PDCA documentation.",
      tags: ["grc", "iso-27001", "isms", "risk-assessment"],
      featured: true,
    },
    {
      title: "SOC Notes — Portfolio & CMS",
      summary:
        "A Neon Postgres-backed Next.js portfolio and CMS for publishing investigation notes, course summaries, and CTF write-ups.",
      tags: ["nextjs", "neon", "postgres", "cms"],
      href: "https://github.com/Zeus0x01/soc-portfolio",
      featured: false,
    },
  ],

  certifications: [
    {
      name: "eLearnSecurity Junior Penetration Tester (eJPT)",
      issuer: "INE Security",
      year: "—",
    },
    {
      name: "Certified AppSec Practitioner (CAP)",
      issuer: "The SecOps Group",
      year: "—",
    },
    { name: "Cisco CyberOps Associate", issuer: "Cisco", year: "—" },
    { name: "CCNA v7 — Network Fundamentals", issuer: "Cisco", year: "—" },
  ],

  training: [
    {
      name: "ISO/IEC 27001:2022 ISMS Fundamentals",
      issuer: "ISO/IEC",
      year: "2026",
    },
    { name: "TryHackMe SOC Level 1", issuer: "TryHackMe", year: "2025" },
    { name: "SEC450 — Blue Team Fundamentals", issuer: "SANS", year: "2025" },
    { name: "MaharaTech Linux Admin I", issuer: "MaharaTech", year: "—" },
    {
      name: "OSINT Fundamentals & Pre-Security",
      issuer: "TryHackMe",
      year: "—",
    },
    {
      name: "MaharaTech Malware Analysis Fundamentals",
      issuer: "MaharaTech",
      year: "2025",
    },
  ],

  lab: {
    intro:
      "A small analysis range for replaying PCAPs, Windows event logs, and malware triage exercises before writing them up.",
    nodes: [
      { label: "hypervisor", detail: "virtualbox · 2 vms" },
      { label: "domain", detail: "windows server · active directory" },
      { label: "victim", detail: "windows 10 · sysmon" },
      { label: "siem", detail: "splunk free · sentinel" },
    ],
    stack: ["sysmon", "zeek", "suricata", "wireshark", "volatility", "yara"],
  },

  contact: {
    headline: "Let's talk detection.",
    body: "Open to SOC, detection, and GRC work. The fastest way to reach me is GitHub.",
    links: [{ label: "github", href: "https://github.com/Zeus0x01" }],
  },
};

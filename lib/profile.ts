/**
 * Every word on the portfolio page comes from this file.
 *
 * Everything below is placeholder copy so the layout has something to show.
 * It is only used to seed an empty database; after that the profile is edited
 * in /admin/profile. No component hard-codes personal content, and nothing
 * here is pulled from your notes.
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
  name: "YOUR NAME",
  role: "SOC Analyst · Blue Team · Detection Engineering",
  location: "Cairo, Egypt",
  summary:
    "I investigate alerts on Windows estates, write detections that survive contact with production, and document the work so the next analyst does not start from zero.",
  cv: { label: "download cv", href: "#" },
  links: [
    { label: "github", href: "https://github.com/your-handle" },
    { label: "linkedin", href: "https://linkedin.com/in/your-handle" },
    { label: "email", href: "mailto:you@example.com" },
  ],

  about: {
    intro: [
      "A short paragraph about how you got into security and what you actually do day to day.",
      "A second paragraph: the incidents you like working, how you document them, and what you are learning right now.",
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
    ],
  },

  stats: [
    { value: "00", label: "years in the soc" },
    { value: "000", label: "alerts triaged" },
    { value: "00", label: "detections shipped" },
    { value: "00", label: "notes published" },
  ],

  skills: [
    {
      title: "SIEM",
      items: ["Splunk", "Sentinel", "Elastic", "SPL", "KQL"],
    },
    {
      title: "Windows Security",
      items: ["Sysmon", "Event logs", "Defender", "PowerShell logs"],
    },
    {
      title: "Network Analysis",
      items: ["Wireshark", "Zeek", "Suricata", "DNS logs"],
    },
    {
      title: "Threat Hunting",
      items: ["MITRE ATT&CK", "Sigma", "YARA", "Atomic Red Team"],
    },
    {
      title: "DFIR",
      items: ["Volatility", "KAPE", "Autopsy", "Registry Explorer"],
    },
    {
      title: "Detection Engineering",
      items: ["Detection-as-code", "Tuning", "False positives", "CI checks"],
    },
  ],

  experience: [
    {
      period: "20XX — present",
      role: "Role title",
      org: "Organisation",
      points: [
        "One line on the scope you own and the queue you work.",
        "One line on a detection, playbook or process you changed.",
      ],
    },
    {
      period: "20XX — 20XX",
      role: "Role title",
      org: "Organisation",
      points: [
        "One line on what you built or investigated here.",
        "One line on the tooling you picked up.",
      ],
    },
  ],

  projects: [
    {
      title: "Investigation 01",
      summary:
        "What the case was, what the logs showed, how you scoped it, and what changed afterwards. Two or three lines. Add a screenshot from your SIEM in public/work/ and set `image`.",
      tags: ["investigation", "windows", "dfir"],
      featured: true,
    },
    {
      title: "Detection project",
      summary: "What it detects, why the rule is written that way, and what it replaced.",
      tags: ["sigma", "splunk"],
    },
    {
      title: "Hunting project",
      summary: "The hypothesis, the data source, and what the hunt found.",
      tags: ["hunting", "kql"],
    },
    {
      title: "Tooling project",
      summary: "A small script or pipeline that removed manual work from triage.",
      tags: ["python", "automation"],
    },
  ],

  certifications: [
    { name: "Certification name", issuer: "Issuer", year: "20XX" },
    { name: "Certification name", issuer: "Issuer", year: "20XX" },
  ],

  training: [
    { name: "Course or training name", issuer: "Provider", year: "20XX" },
    { name: "Course or training name", issuer: "Provider", year: "20XX" },
    { name: "Course or training name", issuer: "Provider", year: "20XX" },
  ],

  lab: {
    intro:
      "A small range I keep for testing detections before they go anywhere near production. Replace this with your own setup, or delete the section.",
    nodes: [
      { label: "hypervisor", detail: "proxmox · 3 vms" },
      { label: "domain", detail: "windows server" },
      { label: "victim", detail: "windows 10 · sysmon" },
      { label: "siem", detail: "splunk free" },
    ],
    stack: ["sysmon", "zeek", "suricata", "velociraptor", "atomic red team"],
  },

  contact: {
    headline: "Let's talk detection.",
    body: "Open to SOC and detection engineering work, and to questions about anything in the notes. The fastest way to reach me is email.",
    links: [
      { label: "email", href: "mailto:you@example.com" },
      { label: "github", href: "https://github.com/your-handle" },
      { label: "linkedin", href: "https://linkedin.com/in/your-handle" },
    ],
  },
};

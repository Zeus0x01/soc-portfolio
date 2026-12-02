---
title: "dPhish CTF 2026 Write-up"
date: "2026-09-30"
tags:
  - "dPhish"
  - "CTF"
  - "Phishing"
  - "Email Analysis"
note: "Top-10 dPhish CTF 2026 write-up covering realistic phishing and email investigation challenges."
dir: auto
---

## Introduction

I recently participated in the **dPhish CTF 2026**, and I was lucky enough to finish among the **Top 10 contestants**.

The CTF was a really valuable experience for me, especially because the challenges were based on realistic phishing and email investigation scenarios rather than just traditional CTF-style challenges.

In this write-up, I’ll share some of the investigations I worked through, the approaches I used, and a few things I learned along the way.

## The Investigation Platform

Before the actual investigation:

> **Investigation Environment — dPhish Discover Engine**
> The investigation was performed entirely through the dPhish Discover Engine within 30 seconds. The portal provided a view of the available phishing alerts and their associated email metadata, artifacts, relationships, and investigation data.
>
> Instead of analyzing each alert independently, I used the available information to correlate related emails, identify recurring indicators, and map them into campaigns.

### Alert Tab

Each alert contained the available email and artifact information needed for the initial triage, including the subject, sender, recipients, timestamps, authentication results, URLs, attachments, and other extracted indicators.

### Graph View

The **Graph View** was used to investigate relationships between alerts and their associated entities.

Instead of treating every alert as an isolated event, I used the graph to look for shared attributes and connections between emails. This helped identify alerts that were part of the same campaign, even when their subjects or other visible characteristics differed.

### Hunting

The **Hunting** section was used to search across the available investigation data and pivot from known indicators.

After identifying an interesting indicator from an alert, I could use the hunting capabilities to search for other occurrences and determine whether the same indicator was associated with additional alerts.

### Intelligence

The **Intel** section was used to investigate the threat intelligence associated with extracted indicators.

Indicators such as IP addresses, domains, URLs, hashes, and other artifacts could be investigated to provide additional context during the analysis.

---

## Challenges

## 1. Compromised Account

**Question 1**

> One internal account sent password-reset / IT emails to a large number of employees. In the Graph View, find the Person node with an unusually high number of outgoing 'Sent' edges.

Submit the full email address of that account.

**Answer**

I went to the Graph View tab and searched with the keyword "password", then deselected all the filters and kept only the email/person filter.

One person clearly sent a much higher number of emails than everyone else, so this is the compromised account:

**Question 2**

> Open any of the malicious emails from that account. What display name does it use in the 'From' field?

**Answer**

From the same person node, the **Related Entities** tab lists all the emails connected to that person. I opened any one of them (clicking an email node directly in the Graph View works too, and so does searching for it in the Alert tab). In the `From` field of any email sent by William we can see the display name:

**Question 3**

> Check the Authentication-Results header of the lure emails. Did they PASS or FAIL SPF/DKIM/DMARC?
>
> (This is the key insight: the mailbox is a real, compromised account, so authentication passes.)

**Answer**

In the email metadata we can see the authentication headers. Since the attacker is using a real internal mailbox and not spoofing the sender, all the checks pass:

## 2. Origin and Timeline

**Question 4**

> Find the earliest phishing email sent by this account. Based on its created_at timestamp, when was it sent? Answer format: Day, DD Mon YYYY HH:MM:SS

**Answer**

Now that we have the sender of the campaign, and the campaign is a password-reset phishing style, I went to the Hunting tab and ran this query:

```
william.smith@vector.com | password
```

The result gave me 51 emails, but we need the oldest one (the earliest email):

After identifying the earliest email from the results, I inspected its `created_at` field:

**Question 5**

> The lure emails were sent by an attacker operating the mailbox remotely. From the IP Address node (or the Received / X-Originating-IP header), what IP address were they sent from?

**Answer**

In the network hops of the same email we'll find the origin IP:

**Question 6**

> Geo-locate that IP address. Which country does it belong to?

**Answer**

I searched the IP in an online IP geolocation tool and it shows the country:

**Question 7**

> Who received that very first phishing email? Submit the full email address.

**Answer**

The recipient comes from the same earliest email I found in Question 4, so the first email was sent to george[.]perez@vector[.]com:

**Question 8**

> Open the first phishing email and follow it to its URL node. What is the full malicious link inside it?

**Answer**

In the same email, if we open the email content we'll find the full URL:

So the full link is: http[:]//vector-it-support[.]com/reset?u=a1b2c3d4e5f60718

**Question 9**

> Which domain does that URL point to?

**Answer**

Based on the URL from the previous question, the domain is `vector-it-support[.]com`

## 3. Attacker Infrastructure

**Question 10**

> Across all the malicious links, how many DISTINCT look-alike domains are used? Submit a number.

**Answer**

If we deselect the graph filters and keep only the domain filter, we'll find the three look-alike domains:

**Question 11**

> Besides the primary domain, name the OTHER two look-alike domains.

**Answer**

I really got stuck on this question and went down a rabbit hole for a few minutes.

I already had one look-alike domain from the first email (`vector-it-support[.]com`), so my first idea was to search by the domain name in the Graph View, using `vector-`. The result was not correct, it gave me these:

```
vector-it-support.com
vector.atlassian.net
vector-secure-reset.com
```

Then I made a new hypothesis: `vector-it-support[.]com` appears in all the campaign emails, so the other look-alike domains should be connected to the same emails. So I decided to search with one email from the same campaign in the Graph View and look at the domain nodes connected to it:

From the same campaign emails I found the other look-alike domains, so the answer is: `vector-secure-reset[.]com,vectorhelpdesk-online[.]com`

**Question 12**

> For the earliest phishing email, what classification explanation is shown in the Rule Engine Explanations?

**Answer**

If we go back to the earliest phishing email (Question 4), we'll find the explanation in the Rule Engine Explanations:

## 4. Malicious Attachment

**Question 13**

> Shortly after the first email, the account sent a mail asking recipients to run an attached 'updater' script. What is the filename of that .ps1 attachment?

**Answer**

If we search in the Graph View tab for `.ps1` or `updater`, we'll find a few emails:

**Question 14**

> Open the File Hash node for that script. What is its MD5 hash?

**Answer**

In the same email, from the related entities, I opened the File Hash node, and searching it for MD5 we'll find it:

**Question 15**

> What is the SHA256 hash of that same script?

**Answer**

In the same email, when we navigate to the related entities:

**Question 16**

> Review the suspicious YARA rule matches for the script. What suspicious YARA rule was triggered?

**Answer**

If we scroll through the scan results, especially the YARA section, we'll find the rule that was triggered:

## 5. Lateral Movement and Response

**Question 17**

> Attachments matching a YARA rule are detected by a specific Detection Rule. What is the name of that Detection Rule?

**Answer**

This one is different from the previous question: here we need the name of the **Detection Rule**, not the YARA rule. If we navigate to the related entity and go to the Rules tab, we'll find the detection rule that matched this script:

**Question 18**

> The attacker used an email address to collect victims' replies, which was later added to the TIP as an IOC. How many emails contain this address in their Reply-To field? (Submit a number)

**Answer**

First, we need to find the email address the attacker used to collect the replies. Since it was added to the TIP as an IOC, I went to the Intelligence tab:

There is one email address related to the vector campaign. I took it and searched for it in the Hunting tab:

**Question 19**

> Across how many Response Integration Modules were Response Actions executed? (Submit a number)

**Answer**

If we open the Response tab, we'll find the Response Actions, and counting the modules gives:

The answer is: 5

## 6. Capture the Flag

**Question 20**

> The flag is hidden in the body_text of one of the emails. Can you find it among the many emails and recover the flag?

**Answer**

This is the final question, and we only need a small query to get the flag. In the Hunting tab I wrote:

```
body_text:CTF
```

## Closing Thoughts

What made this CTF stand out was how every small clue led to another. An email led to an IOC, the IOC led to the attacker, and the attacker’s activity connected the whole campaign together.

By the end, it didn’t feel like I was answering questions anymore — I was piecing together the story of a real phishing attack, one clue at a time.

---
title: "Phishing Investigation — Wallet Verification Scam"
date: "2026-10-16"
tags:
  - "Phishing"
  - "Email Analysis"
  - "Threat Investigation"
  - "VirusTotal"
  - "OAuth"
note: "A full phishing investigation of a Trust Wallet support impersonation: headers, SPF/DKIM/DMARC, URL chain, VirusTotal, OAuth abuse, and response."
dir: auto
---

## 1. Investigation Overview

The purpose of this investigation is to analyze a suspicious email impersonating Trust Wallet support, examine its email headers and authentication results, investigate the URLs involved, and identify the potential attack techniques.

The email uses an account-suspension warning to create urgency and encourage the recipient to follow a link.

### Email Details

|Field|Value|
|---|---|
|Display Name|Trustwallet-Support|
|Sender|`7wq1vg3kn9woejk4@emails[.]gorgias[.]com`|
|Recipient|`emily[.]jenkins@potentialsecurity[.]net`|
|Subject|`FWD: All unverified accounts will be suspended on 10/30/2022. 2hwpexn64bmc7qrzvo0kyduajlgf3598`|
|Date|October 31, 2022, 07:03:57 UTC|
|Primary Concern|Brand impersonation and a suspicious destination URL|

**Initial assessment:** The account-suspension warning, impersonated sender identity, and embedded URL warrant further investigation.

_Evidence:
## 2. Initial Triage

The first step in an email investigation is to understand the message's context and identify the indicators that require further analysis.

### Findings

- **Urgency:** The subject claims that unverified accounts will be suspended, encouraging the recipient to act quickly.
- **Brand impersonation:** The display name claims to represent Trust Wallet support.
- **Sender domain:** The message uses `emails[.]gorgias[.]com`, rather than an official Trust Wallet domain.
- **Recipient:** The message targets `emily[.]jenkins@potentialsecurity[.]net`.
- **Embedded URL:** The message contains a link that leads through another domain to a Site44-hosted website.

Gorgias is a legitimate customer-support platform, so its presence does not independently establish malicious activity. The important question is whether the sender is authorized to represent Trust Wallet and whether the message's content and destination are legitimate.

**Triage decision:** Continue with header analysis and URL investigation.

## 3. Email Header and Authentication Analysis

Email headers help establish how a message was transmitted, which domains were involved, and whether the message passed authentication checks.

### 3.1 Sender Information

|Header|Value|
|---|---|
|From|`Trustwallet-Support <7wq1vg3kn9woejk4@emails[.]gorgias[.]com>`|
|Reply-To|`Trustwallet-Support <7wq1vg3kn9woejk4@emails[.]gorgias[.]com>`|
|Return-Path|`bounce+31a2a2.6303d-emily.jenkins=potentialsecurity[.]net@gorgias[.]io`|

The visible sender uses the `emails.gorgias.com` subdomain, while the Return-Path uses `gorgias.io`.

These domains are associated with the message's email delivery infrastructure, but they do not establish that Trust Wallet authorized the sender to represent its support team.

The Return-Path also contains the recipient's address in a bounce-tracking format. This is consistent with tracking commonly used by email delivery services and is not independently malicious.

### 3.2 Received Headers and Sending Infrastructure

The message contains the following observed mail-server entries:

|Host|IP Address|Role|
|---|---|---|
|`a227-147.mailgun.net`|`143.55.227.147`|External sending infrastructure|
|`VI1EUR06FT014.eop-eur06.prod.protection.outlook.com`|`2603:10a6:d10:1c:cafe::57`|Microsoft email protection infrastructure|
|`FR3P281CA0033.DEUP281.PROD.OUTLOOK.COM`|`2603:10a6:d10:1c::12`|Microsoft mail infrastructure|
|`S7PR19MB5808.namprd19.prod.outlook.com`|`::1`|Mailbox-server entry in the supplied headers|

The external sending IP identified in the headers is `143.55.227.147`, associated with `a227-147.mailgun.net`.

The Microsoft server entries are consistent with the message passing through Microsoft's email infrastructure. Their presence does not establish that the message is safe.

Received headers should be interpreted in their original order and trusted according to the mail systems that added them. The most useful evidence is the connection information recorded by a trusted receiving server.

### 3.3 SPF, DKIM, and DMARC

|Mechanism|Result|Interpretation|
|---|---|---|
|SPF|Pass|The connecting IP was authorized under the SPF policy evaluated for the relevant envelope-sender domain.|
|DKIM|Pass|The receiving system successfully verified the DKIM signature.|
|DMARC|Fail|The message did not satisfy DMARC's authentication and alignment requirements.|

The reported SPF result indicates that `143.55.227.147` was authorized to send for the relevant envelope-sender domain.

DKIM passing indicates that the signature was successfully verified. It does not establish that the sender is trustworthy.

DMARC requires an authenticated domain to align with the domain in the visible From header. A failure can occur when SPF and DKIM pass individually but neither satisfies the necessary alignment requirements.

The visible From domain is `emails.gorgias.com`, while the Return-Path domain is `gorgias.io`. These domains differ, but the exact reason for DMARC failure should be verified against the original authentication results, including the DKIM signing domain and SPF-authenticated domain.

**Important:** DMARC failure alone does not prove spoofing. Similarly, SPF and DKIM passing do not establish that an email is legitimate.

### 3.4 Message-ID

The message contains the following Message-ID:

`166719983695.1603003.167987655214941784.10334148-20347658@helpdesk-rules-worker-7d6b9ff7cb-hbpzp`

The identifier contains a hostname-like component associated with a helpdesk processing worker. This is consistent with a message generated by an automated email service, but the Message-ID alone cannot establish the sender's identity or the message's legitimacy.

### Header Analysis Conclusion

The available headers suggest that the email passed through third-party email delivery infrastructure and Microsoft mail systems.

Although SPF and DKIM passed, DMARC failed. These results do not establish whether the message was spoofed.

The stronger concern is the mismatch between the claimed Trust Wallet identity and the sender's domain, combined with the suspicious message content and destination URL.

## 4. URL Analysis

The email contains the following URL:

`hxxps://usertest.sciquest[.]com/apps/Router/ExternalSiteTransition?url=hxxps://drop-coin-availablenow.site44[.]com/`

The URL contains a destination parameter pointing to a Site44-hosted subdomain.

### 4.1 URL Components

|Component|Value|
|---|---|
|Initial URL host|`usertest.sciquest.com`|
|Path|`/apps/Router/ExternalSiteTransition`|
|Destination parameter|`url`|
|Final destination|`drop-coin-availablenow.site44.com`|
|Hosting service|Site44|

The path and destination parameter suggest that the initial endpoint may redirect users to the specified destination.

However, the presence of a `url` parameter alone does not prove an open-redirect vulnerability. Confirming that behavior requires evidence that the endpoint actually redirects to the destination and accepts an arbitrary or insufficiently validated external URL.

### 4.2 Initial URL Assessment

The initial domain differs from both the claimed sender's domain and the final destination.

A link that passes through an intermediary domain can obscure the ultimate destination from the recipient. It may also be used for legitimate external-link handling, so the domain difference alone is not conclusive.

In this case, the redirect is suspicious because it appears within an email impersonating Trust Wallet and points to an unrelated hosted destination.

### 4.3 Final Destination

The final URL is:

`hxxps://drop-coin-availablenow.site44[.]com/`

The subdomain uses cryptocurrency-related wording and is hosted under Site44 rather than an official Trust Wallet domain.

This is suspicious in the context of the email's wallet-verification theme.

Site44 is a website-hosting service. Hosting a site on a shared or free hosting platform is not inherently malicious, and the hosting provider should not be classified as malicious solely because a suspicious page uses its infrastructure.

**Finding:** The final destination warrants investigation as a potential phishing page. Its actual purpose should be established through page content or behavioral evidence.

## 5. VirusTotal Analysis

The VirusTotal report provided the following information for the final destination.

### 5.1 Observed URL Details

|Field|Value|
|---|---|
|Final URL|`https://drop-coin-availablenow.site44.com/`|
|Serving IP|`3.226.176.50`|
|HTTP Status Code|`200`|
|Reported Body Length|`1.07 KB`|
|Content-Type|`text/html`|
|Content-Encoding|`gzip`|
|Via|`1.1 varnish-v4`|
|Access-Control-Allow-Origin|`*`|

### 5.2 Interpretation

**HTTP status 200:** The server returned a successful response during the observed scan. This confirms reachability, not legitimacy.

**Content-Type** `**text/html**`**:** The response was identified as HTML content, consistent with a web page.

**Serving IP** `**3.226.176.50**`**:** This is an infrastructure indicator observed serving the destination. An IP address may host unrelated services, so it should not automatically be treated as exclusively malicious.

**Varnish-related headers:** The `X-Varnish` and `Via` headers indicate that Varnish caching infrastructure was involved in delivering the response. These headers do not establish malicious behavior.

**Access-Control-Allow-Origin** `*****`**:** This header permits cross-origin access under the applicable browser rules. It is not, by itself, an indicator of phishing or credential theft.

### 5.3 Limitations

The supplied VirusTotal details establish that the destination was reachable and provide information about its HTTP response.

They do not independently establish that the page collected credentials, requested a recovery phrase, or successfully compromised a wallet.

A stronger assessment would require the report's detection results, page content, URL relationships, or sandbox observations.

_Evidence:

## 6. Site44 and Dropbox OAuth Investigation

During URL analysis, a Dropbox OAuth URL associated with Site44's website-creation workflow was identified:

`hxxps://www.dropbox[.]com/oauth2/authorize?token_access_type=offline&state=86zc7YKLpNAdtjGe-R-hfw==&redirect_uri=hxxps://www.site44[.]com/admin/dropbox-authorized&response_type=code&client_id=wlb6dxwksr46l75`

The related website-creation path is:

`hxxps://www.site44[.]com/admin/create/drop-coin-availablenow.site44.com`

### 6.1 What the OAuth URL Indicates

The URL references Dropbox's OAuth authorization endpoint and includes several parameters.

|Parameter|Interpretation|
|---|---|
|`client_id`|Identifies the OAuth application requesting authorization.|
|`response_type=code`|Requests an authorization code as part of the OAuth flow.|
|`token_access_type=offline`|Requests offline access, which can allow a refresh token to be issued if authorization succeeds and the application supports it.|
|`state`|Carries a state value used in the authorization flow.|
|`redirect_uri`|Specifies the callback destination after authorization.|

These parameters are consistent with an OAuth authorization flow.

The presence of `token_access_type=offline` does not prove that a token was issued, that the application received authorization, or that data was accessed.

### 6.2 Potential Relationship to the Website

The website-creation path suggests that the OAuth URL may be associated with the process of creating or configuring a Site44-hosted website using Dropbox.

This provides a possible explanation for how the destination was established.

However, the available evidence does not demonstrate that the victim was redirected through this OAuth URL or asked to authorize Dropbox access as part of the phishing attempt.

It is therefore important to distinguish the possible website-creation process from the victim-facing attack chain.

## 7. Attack Chain Reconstruction

Based on the available evidence, the suspected attack sequence is:

```
Email impersonating Trust Wallet support
                  |
                  v
Urgent account-suspension warning
                  |
                  v
URL embedded in the email
                  |
                  v
usertest.sciquest.com
                  |
                  v
drop-coin-availablenow.site44.com
                  |
                  v
Potential phishing landing page
```

### Observed Evidence

- The sender display name impersonates Trust Wallet support.
- The subject warns that unverified accounts will be suspended.
- The email contains a URL with an external destination parameter.
- The destination uses a Site44-hosted subdomain.
- VirusTotal recorded a successful HTTP response from the final destination.
- A Dropbox OAuth URL references Site44's website-creation workflow.

## 8. Final Verdict

**Assessment: Suspected phishing email impersonating Trust Wallet support.**

### Evidence Supporting the Assessment

1. **Brand impersonation:** The sender display name claims to represent Trust Wallet support, but the visible sender uses a third-party email domain.
2. **Social engineering:** The account-suspension warning creates urgency and encourages the recipient to act.
3. **Suspicious URL chain:** The email directs the recipient through an intermediary URL to a Site44-hosted destination.
4. **Hosting context:** The final destination's domain name and hosting context are suspicious when considered alongside the email's content.
5. **Additional infrastructure clue:** The Dropbox OAuth URL may explain the website-creation workflow associated with the hosted destination.

### What Has Not Been Established

- Whether the email was technically spoofed.
- Whether the redirect endpoint performs an unrestricted open redirect.
- Whether the final page collected wallet credentials or recovery phrases.
- Whether the Dropbox OAuth flow was involved in the victim-facing attack.
- Whether any recipient interacted with the page or suffered a compromise.

The available evidence supports treating the email and destination as suspicious and investigating them as a potential phishing campaign. A definitive claim about credential theft would require additional evidence from the landing page or related telemetry.

## 9. Recommended SOC Response

### Immediate Actions

- Preserve the original email and its headers.
- Search the email environment for messages containing the same subject, sender, or destination URL.
- Block confirmed malicious indicators according to the organization's incident-response procedures.
- Review proxy, DNS, and endpoint logs for requests to the identified domains.
- Determine whether the recipient opened the link or submitted any information.

### If the Recipient Visited the Page

Investigate:

- Browser and proxy records showing the destination and redirect sequence.
- Form submissions or other network activity associated with the landing page.
- Any subsequent suspicious wallet activity reported by the user.
- Related messages sent to other recipients.

If the recipient submitted a wallet recovery phrase or private key, treat the wallet as potentially compromised and follow the appropriate incident-response process.

### Further Analysis

- Obtain the landing-page HTML or a safe sandbox capture.
- Review VirusTotal detection results and URL relationships.
- Confirm the redirect behavior before labeling it an open redirect.
- Investigate the OAuth application's identity and permissions if evidence links the authorization flow to the incident.
- Correlate the findings with other campaign indicators before attributing infrastructure to the same actor.

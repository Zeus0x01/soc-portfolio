---
title: "OhSINT — OSINT Challenge Walkthrough"
date: "2024-02-08"
tags:
  - "OSINT"
  - "CTF"
  - "TryHackMe"
  - "ExifTool"
note: "An OSINT challenge walkthrough using exiftool and public-source pivoting to answer questions about a target."
dir: auto
---

Open-Source Intelligence (OSINT) is defined as intelligence produced by collecting, evaluating and analyzing publicly available information with the purpose of answering a specific intelligence question.

**About the challenge:**

Find critical information about a person from a JPG image.

**Flag-1:**

What is this user’s avatar of?

at first i used exiftool to find an information of image that I've downloaded

> command: `exiftool name.jpg`

After running exiftool, we now have some information about the image.

There is copyright by **OWoodflint;** let’s search by this name.

There are three sites related to this name: a Twitter account, a WordPress blog, and a GitHub repo.

When we open a Twitter account, we can answer the first question in the challenge.

So the user’s avatar was **cat.**

---

**Flag-2:**

what city is this person in?

I noticed this tweet.

I don’t know what I should do with Bssid but when I searched on Google what I could do with Bssid number, I found many tools like **Wigle.**

but nothing happened.

When I scanned this Twitter account, I found a hint in replays of its tweets.

I tried the Android app version and found the SSID. Now we can solve the third flag, **UnileverWiFi.**

to solve the second flag I went to the github repo to find more information and got the flag; the city was **London.**

---

**Flag-4:**

What is his personal email address?

The answer in the repo is OWoodflint@gmail.com

---

**Flag-5:**

what site did you find his email address on?

github

---

**Flag-6:**

where has he gone on holiday?

Let’s discover the last site (a WordPress blog).,

so he gone in **New York**

---

**Flag-7:**

what is the person’s password?

When I scanned the source code, I found a hidden paragraph tag that contained his password, pennYDr0pper!

---

See you soon in a new challenge":

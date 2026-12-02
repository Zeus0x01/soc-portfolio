---
title: "Cynix — VulnHub Walkthrough"
date: "2024-02-08"
tags:
  - "CTF"
  - "VulnHub"
  - "Linux"
  - "Walkthrough"
note: "Beginner-intermediate VulnHub walkthrough for the Cynix Linux machine."
dir: auto
---

hey hackers, Cynix is a vulnerable Linux machine, and I hope you all will enjoy it. You can download this machine from Vulnhub.

> level: beginner-intermediate

at first i used `Angry IP scanner` to get the machine ip, then after scanning i got `192.168.1.6` so, i access the Apache home page

after that i used Nmap to scan IP by this command

> `nmap -A -p- -sV 192.168.1.6`

and got this result

I notice the ssh port `6688`.

Let’s move to the next step. I used the dirsearch tool to brute force directories using Kali Wordlist.

So I go to access this path, /lavalamp. It’s a static web page, but I notice a contact us form. I tried to send any info and turn on burp proxy, and I noticed the form request sent to /lavalamp/canyoubypassme.php. After accessing this new path, I got a GIF.

he told me can you bypass me? ok let’s try

first thing i read source code

There is something under image, then I open inspect and change opacity to 1 instead of 0.0.

He needs an integer in this input field, and after entering the number, he shows me a textarea.

first thing i thinking about to try os injection but Nothing happened

at second i tried LFI vulnerability by adding number + Payload

like that

boom!! It’s working, and I know the user named Ford.

So I decided to improve LFI to RCE with this command.

> `111../../../../../../../../../../../home/ford/.ssh/id_rsa`

and got rsa private key, let’s connect to ssh

by this command

> `ssh -i sshkey.txt` `ford@192.168.1.6` `-p 6688`

I connected successfully and got an RCE from LFI.

---

Now that I've finished half of the machine, let’s solve the harder half and make a privilege escalation from the normal user to the root user. At first, I used the `uname -a` command to know the version of kernel.

Copy this and search for exploits on Google. I found on hacktricks site an exploit with internet with lxc.

and finally got the root flag in the directory /mnt/root/root.

See you soon in another machine.”

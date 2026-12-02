---
title: "Mr. Robot — VulnHub/TryHackMe Walkthrough"
date: "2024-02-08"
tags:
  - "CTF"
  - "VulnHub"
  - "TryHackMe"
  - "Linux"
  - "Walkthrough"
note: "Beginner-intermediate Mr. Robot VulnHub/TryHackMe walkthrough."
dir: auto
---

hey hackers, Mr.Robot is a vulnerable Linux machine, and I hope you all will enjoy it. You can download this machine from Vulnhub or access it from Tryhackme.

> level: beginner-intermediate

At first, I’m using Angry IP Scanner to find the IP address of the machine.

After finding the IP address of the machine, I run nmap to find all open ports and services.

> nmap -T4 -p- -A 192.168.1.10

From the Nmap scan, we notice that the **http** service is running **on port 80** and port 443 tcp. After accessing the website, you see the Mr. Robot series and a terminal like a Linux terminal.

I discovered these commands, and I noticed these commands are directories on the server, so I decided to brute force directories by dirsearch.

> dirsearch -u [http://192.168.1.10/](http://192.168.1.10/) -e -x 403 -w /usr/share/wordlists/dirbuster/directories.jbrofuzz

I discovered the path /robots.txt.

Oh, there is the first key of 3! i’m lucky

> **Key-1:** 073403c8a58a1f80d943455fb30724b9

Let’s discover the first path. fsocity.dic

This path downloaded a wordlist, so I’ll sort it and save it in another file.

then we go to path /wp-login.php

I tried to go to the Lost your password page.

Let’s try to brute force using the burp intruder with the wordlist that we downloaded before. I got the user name **Elliott**. After that, go to the login page, then try to brute force the password with the same wordlist.

I got only one payload with the status code 302.

the password is **ER28-0652,** and I am able to access the WordPress admin panel.

After scanning this site, I decided to try uploading a backdoor in the plugin's functionality.

At first, go to Metasploit and run this command.

> use exploit/multi/http/wp_responsive_thumbnail_slider_upload

and set all required options, like: **RHOAT**: the IP of your WordPress server

**TARGETI**: the path of the wordpress site

**WPUSERNAME**: the login username

**WPPASSWORD**: the login password

but returned **The target is not exploitable.**

Let’s try another method with the theme template. I edit the 404 template and add my shell because if any user enters any incorrect path, he will return to the malicious page that I created.

I upload WSO Shell, and I enter a random path to get a 404 page.

and successfully, the shell is working.

> **password wso**: ghost287

I need to show users on this server, so I go home and find a robot user. I discover the user and find the second key!

but I see [**-r--------**](http://192.168.1.10/js/fdf) This means the root user can only read this file.

But there is a password file hashed. You can read this.

> password hash: `robot:c3fcd3d76192e4007dfb496cca67e13b`

After decrypting the md5 hash, the result is `abcdefghijklmnopqrstuvwxyz.`

Now we need to make a reverse shell to get the root user.

First thing, googling on reverse shell PHP and making the same way in the first shell, don’t forget to add your IP and random port to listen on.

> **Netcat command:** nc -lvnp 1234

Write any path to get the 404 page and the shell working.

Now we need to upgrade the shell. After searching, I found simple Python code.

> `python -c 'import pty; pty.spawn("/bin/bash")'`

Do you remember the password found in Path Robot?

Let’s try to make root privilege by it.

> `su robot`

It’s working also; try to read the key file.

> **Key-2**:822c73956184f694993bede3eb39f959

I used a hint in tryhackme lab to obtain the third key.

He told me, Nmap, let’s use Google to search for Nmap privilege escalation, and I found this command.

> `nmap —interactive`

Use this command !sh to get root

The first path I'm considering is the root path, which may include the third key.

> **key-3**:04787ddef27c3dee1ee161b21670b4e4

The machine Has Been Pwned!

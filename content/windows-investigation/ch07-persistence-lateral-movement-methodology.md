# Chapter 7 — منهجية تحقيق عملية
## Persistence & Lateral Movement من Windows Event Logs

**النسخة:** 1.0 · **التاريخ:** 2026-11-30
**الأساس:** نص Chapter 7 المرفق + تحقق عملي على جهاز Windows حقيقي (Windows 10/11 client، حساب غير إداري).

**دلالات الرموز:**
- 🔒 = يحتاج **Admin / elevated** (لو مش Admin، الأمر هيفشل مش هيرجع فاضي — الفرق مهم).
- ⚠️ = **بيغيّر إعدادات النظام** (Audit Policy / تفعيل Log / تثبيت Sysmon). في تحقيق حقيقي ده محتاج موافقة وتوثيق، وممنوع تعمله على جهاز مش بتاعك.
- ✅ = اتحقق منه عمليًا على الجهاز المذكور (التفاصيل في القسم 14).

---

## 0) إزاي تستخدم الوثيقة

الوثيقة دي مش فصل شرح، دي **إجراء تحقيق**. فيه 3 استخدامات مشروعة:

1. **تحقيق حقيقي:** اتبع 1 → 3 بالترتيب قبل أي استنتاج، بعد كده اقفز على التقنية اللي تخصك في 4 أو 5.
2. **تحويلها لفصل في الكتاب:** كل قسم هنا مبني على نفس ترتيب الفصل (Part 1 / Part 2)، فتقدر تنقل الأقسام مع الحفاظ على الأمثلة.
3. **بناء Detection:** الجداول في 4 و5 و9 هي خريطة الـ Event IDs اللي الـ rule هتقرأ منها.

**قاعدة الترتيب:** 1 (هل التلمتري موجودة أصلًا؟) → 2 (ترياج) → 3 (جمع) → 4/5 (تحليل) → 6 (ربط) → 8 (قرار). أي قفزة من 2 لـ 4 معناها إنك هتفسّر **غياب الحدث على إنه غياب النشاط**، وده أكبر خطأ في الفصل الحالي.

كل تقنية في 4 و5 مبنية على نفس 6 عناصر ثابتة: إيه اللي بيدور → الدليل المطلوب → الجمع → معايير التأكيد → False positives → لو الحدث مش موجود.

---

## 1) شروط السببية — قبل ما تفتح أي Log

### 1.1 الفكرة الأساسية

معظم الأحداث اللي الفصل بيعتمد عليها **مش متولّدة افتراضيًا**. يعني لو بصّيت على Security.evtx ومليش 4657 ولا 5145، الاستنتاج الصح مش "مفيش حركة على الـ Run keys ولا على الـ shares"، الاستنتاج الصح: **"مفيش دليل، لأن الـ audit مش مفعّل"**.

فأول حاجة في أي تحقيق: تحدد لكل تقنية **الحدث اللي بيدل عليها** و**هل الحدث ده بيتولّد على الجهاز ده ولا لأ**.

### 1.2 جدول الـ Audit Policy المطلوب

| التقنية | الـ Subcategory المطلوبة | الأحداث اللي بتتولد | الحالة الافتراضية |
|---|---|---|---|
| Run Keys | **Audit Registry** + SACL «Set Value» على المفتاح نفسه | 4656, 4657 | ❌ مقفول (والـ SACL مش موجود أصلًا) |
| Scheduled Tasks | **Audit Other Object Access Events** | 4698, 4699, 4700, 4701, 4702 | ❌ مقفول |
| Services | **Audit Security System Extension** | 4697 | ❌ مقفول |
| Services (بديل) | لا يحتاج Audit — System log | 7045, 7040, 7036 | ✅ شغال دايمًا |
| WMI Subscription | لا يحتاج Audit — Operational log | 5857–5861 | ✅ شغال ✅ |
| RDP | **Audit Logon** + **Audit Logoff** | 4624 (Type 10), 4625, 4634, 4647 | ⚠️ النجاح غالبًا مفعّل، **الفشل غالبًا لأ** |
| Admin Shares | **Audit File Share** + **Audit Detailed File Share** | 5140, 5145 | ❌ مقفول |
| PsExec | **Audit Security System Extension** + Process Creation | 7045, 4697, 4688 | 7045 ✅ / 4697 ❌ |
| WinRM | **Audit Logon** + WinRM Operational | 4624 (Type 3), 91, 145 | ✅ غالبًا |
| Process Command Line | **Audit Process Creation** + Registry switch | 4688 مع CommandLine | ❌ مقفول، والـ switch مش موجود |
| PowerShell Script Block | GPO: Script Block Logging | 4104 | ⚠️ بيتفعّل بالـ GPO |

> ✅ **متحقق:** على الجهاز اللي اتفحص، `Microsoft-Windows-WMI-Activity/Operational` مفعّل (1200 سجل) و`7045` موجود، بينما `Microsoft-Windows-TaskScheduler/Operational` **متوقف** و`Microsoft-Windows-Sysmon/Operational` **غير موجود**، و`ProcessCreationIncludeCmdLine_Enabled` **غير موجود**. يعني نص الأحداث اللي الفصل بيعتبرها مسلّمة مش موجودة على نسخة Windows عادية.

### 1.3 أوامر التمكين 🔒⚠️

```powershell
# لازم elevated. كل أمر هنا بيغيّر سياسة التدقيق — سجّله في تقريرك.
auditpol /set /subcategory:"Registry"                  /success:enable /failure:enable
auditpol /set /subcategory:"Process Creation"           /success:enable
auditpol /set /subcategory:"Security System Extension"   /success:enable
auditpol /set /subcategory:"Other Object Access Events"  /success:enable /failure:enable
auditpol /set /subcategory:"File Share"                  /success:enable /failure:enable
auditpol /set /subcategory:"Detailed File Share"         /success:enable /failure:enable
auditpol /set /subcategory:"Logon"                       /success:enable /failure:enable
auditpol /set /subcategory:"Logoff"                      /success:enable
auditpol /set /subcategory:"Special Logon"               /success:enable
auditpol /set /subcategory:"Audit Policy Change"         /success:enable
auditpol /set /subcategory:"System Integrity"            /success:enable /failure:enable

# التحقق (مش تخمين)
auditpol /get /category:*
```

**Command Line في 4688** (من غير الـ switch ده، 4688 بيطلع بدون CommandLine):

```powershell
reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Audit" `
  /v ProcessCreationIncludeCmdLine_Enabled /t REG_DWORD /d 1 /f
```

**4657 مش هيتولد بمجرد تفعيل Audit Registry.** محتاج SACL على المفتاح نفسه:

```powershell
$k = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'
$acl = Get-Acl $k
$rule = New-Object System.Security.AccessControl.RegistryAuditRule(
  'Everyone','SetValue','ContainerInherit','None','Success')
$acl.AddAuditRule($rule)
Set-Acl $k $acl
```

**تفعيل Logs المقفولة:**

```powershell
wevtutil sl Microsoft-Windows-TaskScheduler/Operational /e:true
wevtutil sl Microsoft-Windows-Sysmon/Operational /e:true   # بعد تثبيت Sysmon
```

**Script Block Logging** — الأثر الأقوى في WinRM وPowerShell:

```powershell
$p = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging'
New-Item -Path $p -Force | Out-Null
Set-ItemProperty $p -Name EnableScriptBlockLogging -Type DWord -Value 1
```

### 1.4 التلمتري اللي الفصل مبيلزمهاش لكن التحقيق الحقيقي محتاجها

| المصدر | الأحداث | بيغطي إيه |
|---|---|---|
| Sysmon | 1 (ProcessCreate), 3 (NetworkConnect), 11 (FileCreate), 12/13/14 (Registry), 19/20/21 (WMI), 22 (DNS), 2 (TimeChange) | الـ Run keys والـ WMI والـ file drops **بدون** ما تحتاج SACL |
| 4688 + CommandLine | كل تنفيذ | `reg add`, `schtasks`, `sc create`, `wmic`, `-enc` |
| 4104 | ScriptBlockText | الأوامر المخفية والـ base64 |
| 4648 | Explicit credentials | `runas`, PsExec بـ `-u/-p`, scheduled task بكرِدِنشال |
| 4672 | Special privileges | هل الجلسة اللي حركت كانت Admin؟ |
| 4776 | NTLM validation | مصدر محاولات NTLM (بيفضل موجود حتى لو 4625 مش مفعّل) |
| 1102 / 104 | Log cleared | Anti-forensics (القسم 7) |

### 1.5 لو التلمتري مش متاحة — البدائل

| الحدث الناقص | البديل الواقعي |
|---|---|
| 4657 | مراجعة القيم نفسها + Sysmon 13 + 4688 لـ `reg add` |
| 4698 | ملفات `C:\Windows\System32\Tasks\**` (وقت الإنشاء) + TaskScheduler 106/200 |
| 4697 | 7045 في System log (نفس المحتوى تقريبًا) |
| 5145 | Sysmon 3 (SMB) + Sysmon 11 (الملف اتنزل فعلًا) + 5140 |
| 4104 | 4688 CommandLine + WinRM 91 + `wsmprovhost.exe` children |
| Sysmon كله | Security 4688 + 4657 + 4697 + 5140 (أضعف بكتير، وده اللي لازم يتقال في التقرير) |

---

## 2) الترياج الأولي (أول 15 دقيقة)

### 2.1 إشارات البدء

- EDR alert على `reg.exe`/`powershell.exe` بيكتب في `CurrentVersion\Run`.
- SIEM rule على 7045 جديد بـ ImagePath غريب.
- مستخدم بيقول الجهاز بطيء/بيرجع لوحده بعد restart.
- 4624 Type 10 من IP خارجي/غير معتاد.
- 5145 على `ADMIN$` من محطة مش في نطاق الـ IT.
- 4698 جديد في وقت غريب.

**مهم:** إشارة واحدة مش تحقيق. لازم تحدد **أي تقنية** من الـ 8 قبل ما تجمع، وإلا هتغرق في اللوج.

### 2.2 أسئلة النطاق (اتجاوب عليها قبل التحليل)

1. الجهاز ده **مصدر** ولا **هدف**؟
2. إمتى بدأ النشاط (أول دليل) وإمتى آخر دليل؟
3. الحساب اللي اتنفّذ بيه إيه؟ Admin ولا User عادي؟ (4672 يحدد)
4. هل فيه نفس الـ IOC على أجهزة تانية؟ (نفس المفتاح/نفس الـ service name/نفس الـ IP)
5. هل فيه **حركة جانبية** حصلت *قبل* أو *بعد* الـ persistence؟
6. مين كان مسجل دخول على الجهاز في نفس الوقت؟
7. هل الجهاز عليه Sysmon؟ لو لأ، اكتب ده صريح في التقرير.
8. هل الـ Audit Policy كانت مفعّلة **وقت** الحادثة (مش دلوقتي)؟ لو مش عارف، اعتبر الغياب غير حاسم.

### 2.3 مفاتيح الربط (Pivot Keys) — الستة

 | المفتاح | بيتلاقى في | بيربط إيه |
|---|---|---|
| **Logon ID** | 4624 `Target Logon ID` ↔ 4672/4634/4647/4688/5140/5145 `Subject Logon ID` | كل نشاط نفس الجلسة على نفس الجهاز |
| **Source IP** | 4624/4625 `Source Network Address` ↔ 5140/5145 `Source Address` ↔ 1149 | مصدر الحركة بين الأجهزة |
| **Account** | 4624 `Target User Name` ↔ 4698 `Subject User Name` ↔ 7045؟ (مش موجود) | مين عمل إيه |
| **Process** | 4688 `New Process Name` + `Creator Process ID` ↔ Sysmon 1 ProcessGuid/ParentProcessGuid | شجرة التنفيذ |
| **Artifact** | `Service File Name` / `Task Content` / `Object Name` / `Relative Target Name` | نفس الـ payload على أجهزة تانية |
| **Time** | كل الأحداث UTC | بناء الـ timeline |

> ⚠️ **تحذير مهم:** `Workstation Name` في 4624 **غير موثوق** (كثيرًا ما يكون فاضي أو غلط). اعتمد على `Source Network Address`، و`4778/4779` أو `1149` لتأكيد اسم العميل.

---

## 3) الجمع (Collection) — قبل أي تحليل

### 3.1 قواعد الأدلة

1. **صوّر قبل ما تلمس.** أي `wevtutil cl` أو `Clear-EventLog` بيدمّر الدليل (وبيولّد 1102 — اللي هو نفسه دليل).
2. **صدّر الـ log كامل، مش نتيجة فلتر.** الفلتر بيضيّع الـ context.
3. **هاش لكل ملف** + وقت الجمع + اسم الجامع + اسم الجهاز.
4. **جمع الـ System log كمان.** 7045 مش في Security.
5. **RecordId check** — فجوة في الـ RecordId بتديك **lead** مش حكم. ممكن تكون مسح/لفّ، وممكن filtering أو forwarding loss أو collection gap. سجّلها، وبعدين فسّرها بمؤشر تاني (1102/104/4719):

```powershell
Get-WinEvent -LogName System -MaxEvents 1 | Select-Object RecordId, TimeCreated
Get-WinEvent -LogName System -Oldest | Select-Object -First 1 RecordId, TimeCreated
```

### 3.2 أوامر الجمع 🔒

```powershell
$out = "C:\IR\$(hostname)-$(Get-Date -f yyyyMMdd-HHmmss)"
New-Item -ItemType Directory $out -Force | Out-Null

$logs = @(
  'Security','System',
  'Microsoft-Windows-WMI-Activity/Operational',
  'Microsoft-Windows-TaskScheduler/Operational',
  'Microsoft-Windows-PowerShell/Operational',
  'Windows PowerShell',
  'Microsoft-Windows-TerminalServices-LocalSessionManager/Operational',
  'Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational',
  'Microsoft-Windows-WinRM/Operational',
  'Microsoft-Windows-Sysmon/Operational'
)

foreach ($l in $logs) {
  $info = Get-WinEvent -ListLog $l -ErrorAction SilentlyContinue
  if (-not $info) { "$l : NOT PRESENT" | Tee-Object "$out\_missing.txt" -Append; continue }
  $file = Join-Path $out (($l -replace '[\\/]','_') + '.evtx')
  wevtutil epl $l $file
  if ($LASTEXITCODE -eq 0) { "OK $l -> $file" } else { "FAIL $l (access denied?)" }
}

Get-ChildItem $out -Filter *.evtx |
  Get-FileHash -Algorithm SHA256 |
  Select-Object Path, Hash | Export-Csv "$out\hashes.csv" -NoTypeInformation
```

**ملاحظة ✅:** على حساب غير Admin، `Get-WinEvent -ListLog Security` بيرجع «NOT_FOUND» وقراءة Security بترجع **unauthorized** — وده **مش** معناه إن اللوج مش موجود. لازم Admin أو نسخة `.evtx` من الـ IR team.

**بديل أوفلاين:** `EvtxECmd.exe -f Security.evtx --csv out\` (Eric Zimmerman) لبناء CSV قابل للفلترة.

### 3.3 Helper لقراءة الحقول بالاسم (بدل indexes)

الاعتماد على `$_.Properties[8]` خطر (ترتيب الحقول بيختلف بين الأحداث). استخدم ده:

```powershell
function Convert-EventXml {
  param([Parameter(ValueFromPipeline)]$Event)
  process {
    $xml = [xml]$Event.ToXml()
    $h = [ordered]@{ TimeCreated=$Event.TimeCreated; Id=$Event.Id; RecordId=$Event.RecordId }
    foreach ($d in $xml.Event.EventData.Data) { if ($d.Name) { $h[$d.Name] = $d.'#text' } }
    [pscustomobject]$h
  }
}
```

استخدام:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624; StartTime=(Get-Date).AddDays(-2)} |
  Convert-EventXml |
  Where-Object { $_.LogonType -eq '10' } |
  Select-Object TimeCreated, TargetUserName, TargetDomainName, IpAddress, WorkstationName, TargetLogonId, AuthenticationPackageName
```

---

## 4) Part 1 — Persistence

### 4.1 Run Keys — T1547.001

**إيه اللي بيدور:** قيمة في `Run`/`RunOnce` بتخلي أي برنامج يشتغل مع كل logon. أرخص persistence وأكترها شيوعًا.

**الأماكن الحقيقية (مش بس اتنين):**

```
HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run
HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce
HKLM\SOFTWARE\Wow6432Node\Microsoft\Windows\CurrentVersion\Run
HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Run
HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce
HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon   (Shell / Userinit)
HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Windows    (AppInit_DLLs, LoadAppInit_DLLs)
NTUSER.DAT\...\Run  (لكل profile — لازم تحليل hive أوفلاين)
```

**الدليل المطلوب:**

| Log | Event | الحقول الحاسمة | الشرط |
|---|---|---|---|
| Security | **4657** | `Object Name`, `Object Value Name`, `New Value`, `Operation Type`, `Process Name` | Audit Registry + SACL ✅مقفول افتراضيًا |
| Security | 4656 | `Object Name`, `Accesses` (SetValue) | نفس الشرط |
| Sysmon | **13** | `TargetObject`, `Details`, `Image` | Sysmon شغال |
| Sysmon | 12 | `TargetObject`, `EventType=CreateKey` | إنشاء مفتاح جديد |
| Security | 4688 | `CommandLine` = `reg add ...\Run ...` | CmdLine audit |
| Security | 4624 Type 2/11 + 4688 | البرنامج اللي اشتغل بعد الـ logon | إثبات التنفيذ |

**الجمع:**

```powershell
# 1) الحالة الحالية (مش دليل على الماضي، لكن أساس المقارنة)
$runKeys = @(
 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run',
 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce',
 'HKLM:\SOFTWARE\Wow6432Node\Microsoft\Windows\CurrentVersion\Run',
 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run',
 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce',
 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon',
 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Windows'
)
foreach ($k in $runKeys) {
  if (Test-Path $k) {
    $p = Get-ItemProperty $k
    $p.PSObject.Properties |
      Where-Object { $_.Name -notmatch '^PS' } |
      Select-Object @{n='Key';e={$k}}, Name, Value
  }
}

# 2) الأحداث
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4657; StartTime=(Get-Date).AddDays(-14)} |
  Convert-EventXml |
  Where-Object { $_.ObjectName -match 'CurrentVersion\\Run|Winlogon|AppInit' } |
  Select-Object TimeCreated, ObjectName, ObjectValueName, OperationType, NewValue, ProcessName

# 3) لو Sysmon موجود
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=12,13,14} |
  Convert-EventXml |
  Where-Object { $_.TargetObject -match 'CurrentVersion\\Run|Winlogon|AppInit' } |
  Select-Object TimeCreated, EventType, TargetObject, Details, Image
```

**معايير التأكيد (لازم 3 على الأقل):**

1. القيمة بتشاور على مسار **قابل للكتابة للمستخدم**: `%TEMP%`, `%APPDATA%`, `C:\Users\Public`, `C:\ProgramData`, `C:\Windows\Temp`.
2. الملف **مش موقّع** أو التوقيع مش متطابق مع الاسم.
3. فيه **4688** لنفس الملف بعد الـ logon مباشرة (يعني القيمة اشتغلت فعلًا).
4. القيمة **اتكتبت** بـ 4657/Sysmon 13 من process مش `msiexec`/`setup.exe` (أدوات التثبيت بتكتب Run keys بشكل شرعي).
5. الاسم بيقلّد حاجة نظامية (`WindowsUpdate`, `SecurityHealth`) لكن المسار غريب.
6. فيه **اتصال شبكي** (Sysmon 3 / 5156) من نفس الملف بعد التنفيذ.

**False positives:** برامج الـ updaters (Google, Teams, OneDrive), تعريفات الطابعات, MSI installers, `ctfmon.exe`, `SecurityHealthSystray.exe`.

**لو الحدث مش موجود:** راجع القيم + `C:\Users\*\NTUSER.DAT` أوفلاين (`reg load`) + `Autorunsc64.exe -a * -s -h -c -o csv`.

**ATT&CK:** T1547.001 · **Detection:** Sysmon 13 على مسار Run + مسار قابل للكتابة = إشارة قوية، مش مجرد وجود قيمة.

---

### 4.2 Scheduled Tasks — T1053.005

**إيه اللي بيدور:** مهمة بتشتغل بصلاحية SYSTEM أو مستخدم، بtrigger (logon/startup/كل دقيقة)، وبتنفّذ payload. الميزة لل attacker: تشتغل بعد reboot وبدون تفاعل.

**الدليل المطلوب:**

| Log | Event | الحقول الحاسمة |
|---|---|---|
| Security | **4698** | `Task Name`, `Task Content` (XML كامل), `Subject User Name` |
| Security | 4699 / 4700 / 4701 / 4702 | حذف / تفعيل / تعطيل / تعديل المهمة |
| TaskScheduler/Operational | 106 / 140 / 141 | register / update / delete + `User` |
| TaskScheduler/Operational | 200 / 201 / 129 | تشغيل الـ action + اسمه |
| Security | 4624 **Type 4** (batch) أو **5** (service) | إثبات إن المهمة اشتغلت |
| Security | 4688 | `schtasks /create`, `Register-ScheduledTask` |

**قراءة `Task Content` (ده أهم جزء):**

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4698} |
  Convert-EventXml |
  ForEach-Object {
    [xml]$t = $_.TaskContent
    [pscustomobject]@{
      Time      = $_.TimeCreated
      Author    = $_.SubjectUserName
      Task      = $_.TaskName
      Command   = $t.Task.Actions.Exec.Command
      Arguments = $t.Task.Actions.Exec.Arguments
      UserId    = $t.Task.Principals.Principal.UserId
      LogonType = $t.Task.Principals.Principal.LogonType
      RunLevel  = $t.Task.Principals.Principal.RunLevel
      Hidden    = $t.Task.Settings.Hidden
      Trigger   = ($t.Task.Triggers.ChildNodes | ForEach-Object { $_.LocalName }) -join ','
    }
  }
```

**الحالة الحالية + الملفات:**

```powershell
Get-ScheduledTask | ForEach-Object {
  [pscustomobject]@{
    Path      = $_.TaskPath
    Name      = $_.TaskName
    State     = $_.State
    Author    = $_.Author
    UserId    = $_.Principal.UserId
    LogonType = $_.Principal.LogonType
    RunLevel  = $_.Principal.RunLevel
    Execute   = ($_.Actions.Execute -join ';')
    Args      = ($_.Actions.Arguments -join ';')
    Hidden    = $_.Settings.Hidden
    Modified  = (Get-Item "$env:SystemRoot\System32\Tasks$($_.TaskPath)$($_.TaskName)" -EA 0).LastWriteTime
  }
}
```

**معايير التأكيد:**

1. `Command` في مسار قابل للكتابة، أو `powershell.exe -enc` / `mshta` / `rundll32` / `regsvr32`.
2. `Hidden=true` + `Trigger=LogonTrigger` + `RunLevel=HighestAvailable`.
3. `UserId` = SYSTEM لكن الـ `Author` مستخدم عادي (تناقض).
4. ملف المهمة في `C:\Windows\System32\Tasks` اتعمل في نفس نافذة الحادثة (وقت الإنشاء دليل قوي حتى بدون 4698).
5. سلسلة `4624 Type 4` + `4688` للـ payload في نفس الثانية تقريبًا.
6. اسم المهمة بيقلّد `\Microsoft\Windows\...` لكن مش موقّعة/مش أصلية.

**False positives:** updaters (Adobe, Chrome, Edge), `Microsoft\Windows\UpdateOrchestrator`, backup agents, `\Microsoft\Windows\Defrag\ScheduledDefrag`.

**لو 4698 مش موجود:** `Get-ChildItem C:\Windows\System32\Tasks -Recurse | Sort LastWriteTime -Desc` + TaskScheduler 106/200 (لو مفعّل) + 4688 لـ `schtasks`.

**ATT&CK:** T1053.005 · **Detection:** 4698 مع `Command` خارج Program Files/System32.

---

### 4.3 Services — T1543.003

**إيه اللي بيدور:** خدمة بتشتغل SYSTEM عند الـ boot. الـ attacker بيعمل `sc create` أو بيسرق خدمة موجودة (`svchost` + `ServiceDll`).

**الدليل المطلوب:**

| Log | Event | الحقول الحاسمة |
|---|---|---|
| System | **7045** | `Service Name`, `Service File Name`, `Service Type`, `Service Start Type` ✅شغال دائمًا |
| Security | 4697 | `Service Name`, `Service File Name`, `Service Account` 🔒 Audit Security System Extension |
| System | 7036 / 7040 | تشغيل/إيقاف + تغيير نوع البدء |
| System | 7000 / 7009 / 7011 | فشل التحميل (مؤشر قوي على payload ناقص) |
| Security | 4688 | `sc.exe create`, `New-Service`, `services.exe` → child |
| Sysmon | 12/13 | `HKLM\SYSTEM\CurrentControlSet\Services\<name>` |

**الجمع:**

```powershell
Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045} | Convert-EventXml |
  Select-Object TimeCreated, ServiceName, ImagePath, ServiceType, StartType

# الخدمات الحالية + مسار الـ ImagePath الحقيقي من الريجستري
Get-ChildItem 'HKLM:\SYSTEM\CurrentControlSet\Services' | ForEach-Object {
  $p = Get-ItemProperty $_.PSPath -EA 0
  [pscustomobject]@{
    Name     = $_.PSChildName
    Image    = $p.ImagePath
    Start    = $p.Start          # 0 boot, 1 system, 2 auto, 3 demand, 4 disabled
    Account  = $p.ObjectName
    Dll      = (Get-ItemProperty "$($_.PSPath)\Parameters" -EA 0).ServiceDll
  }
} | Where-Object { $_.Image -match 'Temp|Users|ProgramData|Public|AppData' -or $_.Dll -match 'Temp|Users|ProgramData' }
```

**معايير التأكيد:**

1. `Service File Name` في `C:\Windows\Temp`, `C:\Users\`, `C:\ProgramData`, أو `\..\` (path traversal).
2. `Start Type = demand` (3) + اسم عشوائي أو بيقلّد خدمة Microsoft.
3. `ServiceDll` بيشاور على DLL بره `System32`.
4. بعد 7045 مباشرة: `4688` فيه `services.exe` كـ parent والـ payload كـ child (ده **إثبات التنفيذ**).
5. `PSEXESVC` / `PSEXESVC<hex>` / `RemCom` / `paexec` = أداة حركة جانبية (روح لـ 5.3).
6. مسار بـ spaces بدون quotes (`C:\Program Files\My App\svc.exe` → `C:\Program.exe` hijack).

**False positives:** تثبيت برامج شرعية، تعريفات (MSI Center Service, NVIDIA), agents بتتحدث.

> ✅ **مثال حقيقي من الجهاز:** 7045 لـ `MSI Center Service` بـ `C:\Program Files (x86)\MSI\MSI Center\MSI_Central_Service.exe` و`Start Type: auto start`. الشكل ده **benign** لأن المسار Program Files والتوقيع سليم — بينما `C:\Windows\Temp\x.exe` بـ `demand` هو الـ pattern المشبوه. لاحظ إن 7045 **مفيهوش** الحساب اللي أنشأ الخدمة ولا الـ SID — عشان كده 4697 (لو مفعّل) أو 4688 ضروريين.

**لو 4697 مش موجود:** 7045 كافي للـ *install*, لكنه **مش** بيقولك مين عملها. استخدم 4688 حوالين نفس الثانية.

**ATT&CK:** T1543.003 · **Detection:** 7045 + ImagePath قابل للكتابة + خدمة اتشغلت خلال 60 ثانية.

---

### 4.4 WMI Event Subscription — T1546.003

**إيه اللي بيدور:** persistence من غير payload file مستقل (مش artifact-free): 3 كائنات في `root\subscription`:

```
__EventFilter          → إمتى يشتغل (WQL: كل دقيقة / عند process start)
__EventConsumer        → يعمل إيه (CommandLineEventConsumer / ActiveScriptEventConsumer)
__FilterToConsumerBinding → الربط بينهم
```

**الدليل المطلوب:**

| Log | Event | الحقول |
|---|---|---|
| WMI-Activity/Operational | **5861** | `Namespace`, `Eventfilter`, `Consumer`, `PossibleCause` (فيه تعريف الكائنين كامل) ✅ |
| WMI-Activity/Operational | 5857/5858/5859/5860 | provider start / client operation / notification query |
| Sysmon | **19 / 20 / 21** | `EventNamespace`, `Name`, `Query`, `Consumer`, `Destination` |
| Security | 4688 | `wmic /namespace:\\root\subscription`, `powershell -enc` فيه `Set-WmiInstance` |
| Security | 4657 | تعديل على `HKLM\SOFTWARE\Microsoft\Wbem` (أقل شيوعًا) |

**الجمع (بيشتغل حتى بدون Admin على الجهاز ده ✅):**

```powershell
$ns = 'root/subscription'
Get-CimInstance -Namespace $ns -ClassName __EventFilter |
  Select-Object Name, Query, QueryLanguage, EventNamespace, CreatorSID
Get-CimInstance -Namespace $ns -ClassName __EventConsumer |
  Select-Object Name, __CLASS
# للتفاصيل الكاملة (CommandLineTemplate / ScriptText):
Get-CimInstance -Namespace $ns -ClassName CommandLineEventConsumer -EA 0 |
  Select-Object Name, CommandLineTemplate, ExecutablePath, WorkingDirectory
Get-CimInstance -Namespace $ns -ClassName ActiveScriptEventConsumer -EA 0 |
  Select-Object Name, ScriptText, ScriptingEngine
Get-CimInstance -Namespace $ns -ClassName __FilterToConsumerBinding |
  Select-Object Filter, Consumer
```

**قراءة 5861 (أهم حدث):**

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-WMI-Activity/Operational'; Id=5861} |
  Convert-EventXml |
  Select-Object TimeCreated, Namespace, Eventfilter, Consumer, PossibleCause
```

> ✅ **متحقق:** الـ `PossibleCause` في 5861 بيحتوي على تعريف `__EventFilter` و`__EventConsumer` كاملين (CreatorSID + Name + Query) **على الجهاز اللي اتفحص**. ده يخليه مصدر قوي، لكنه **مش مضمون** كسجل كامل لكل subscription على كل نسخة Windows أو مع كل إعداد جمع — اعتبره دليل أساسي، وأكّده بـ Sysmon 19/20/21 أو بـ snapshot مباشر من `root/subscription`.

**معايير التأكيد:**

1. `CommandLineEventConsumer` بـ `CommandLineTemplate` فيه `powershell -enc` أو مسار في Temp.
2. `ActiveScriptEventConsumer` بـ `ScriptText` (VBScript/JScript) — نادر جدًا في البيئات الشرعية.
3. `__EventFilter.Query` = `SELECT * FROM __InstanceModificationEvent WITHIN 60 ...` (timer persistence) أو `__InstanceCreationEvent` على `Win32_Process` (تشغيل عند فتح برنامج).
4. `CreatorSID` مستخدم غير Admin/غير SYSTEM.
5. Binding اتعمل قريب (وقت 5861/21) ومش موجود في baseline.

**False positives ✅:** في الجهاز ده فيه **3 كائنات شرعية**: `SCM Event Log Filter` + `NTEventLogEventConsumer("SCM Event Log Consumer")` + binding، بـ `Query = select * from MSFT_SCMEventLogEvent`. **الأسماء لوحدها مش دليل** — لازم تقرأ الـ Query والـ Consumer type.

**لو Sysmon مش موجود:** 5861 غالبًا موجود، لكنه **مش بديل مضمون** — توفره بيعتمد على حالة الـ channel وإعداد الجمع، وممكن ميسجلش كل تفاصيل الإنشاء. خد snapshot دوري من `root/subscription` كضمان، وسجّل غياب 19/20/21 كـ **Gap** في التقرير.

**ATT&CK:** T1546.003 · **Detection:** 5861 + 19/20/21 + `wsmprovhost`/`WmiPrvSE` spawning `powershell`.

---

## 5) Part 2 — Lateral Movement

### 5.1 RDP — T1021.001

**إيه اللي بيدور:** دخول تفاعلي بـ 3389. بيسيب **بصمة على الجهازين** (مصدر وهدف)، وده اللي بيخلي الربط ممكن.

**الدليل المطلوب (الهدف):**

| Log | Event | الحقول |
|---|---|---|
| Security | **4624 Type 10** | `Target User Name`, `IpAddress`, `WorkstationName` (غير موثوق), `TargetLogonId`, `AuthenticationPackageName` |
| Security | 4625 Type 10 | `IpAddress`, `Status`/`Sub Status` (0xC000006A كلمة سر غلط) |
| RCM/Operational | **1149** | `User`, `Domain`, `Source Network Address` — نجاح NLA |
| LSM/Operational | **21 / 24 / 25** | `User`, `Session ID`, `Source Network Address` — logon / disconnect / reconnect |
| LSM/Operational | 39 / 40 | فصل بجلسة تانية / reason code |
| Security | 4634 / 4647 | نهاية الجلسة (مدة الاتصال) |

> ✅ **متحقق:** الـ provider metadata بيأكد الحقول: `21 = Session logon succeeded: User / Session ID / Source Network Address`، `1149 = User authentication succeeded: User / Domain / Source Network Address`. الأحداث دي **موجودة كتعريف** على الجهاز حتى لو مفيش سجلات (مفيش RDP داخلي عليه).

**الجمع:**

```powershell
$since = (Get-Date).AddDays(-7)

# نجاح RDP (Type 10)
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624; StartTime=$since} |
  Convert-EventXml | Where-Object LogonType -eq '10' |
  Select-Object TimeCreated, TargetUserName, TargetDomainName, IpAddress, TargetLogonId,
                AuthenticationPackageName, LogonProcessName, WorkstationName

# فشل RDP
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625; StartTime=$since} |
  Convert-EventXml | Where-Object LogonType -eq '10' |
  Select-Object TimeCreated, TargetUserName, IpAddress, Status, SubStatus

# طبقة RDP نفسها
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational'; Id=1149; StartTime=$since}
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-TerminalServices-LocalSessionManager/Operational'; Id=21,24,25; StartTime=$since}
```

**دليل على المصدر (Source host):**

```powershell
Get-ChildItem 'HKCU:\Software\Microsoft\Terminal Server Client\Servers' -EA 0 |
  ForEach-Object { $t = Get-ItemProperty $_.PSPath; "$($_.PSChildName)  UserHint=$($t.UsernameHint)" }
Get-ChildItem "$env:APPDATA\Microsoft\Windows\Recent\AutomaticDestinations" -Filter *.automaticDestinations-ms -EA 0 |
  Sort-Object LastWriteTime -Desc | Select-Object -First 10 Name, LastWriteTime
# وكمان: %USERPROFILE%\Documents\Default.rdp
```

**معايير التأكيد:**

1. `4624 Type 10` + `1149` نفس الـ IP في نفس الدقيقة.
2. IP خارجي / خارج نطاق الشركة / Tor / VPS.
3. سلسلة: 4625 متكرر ثم 4624 ناجح (brute force ناجح).
4. بعد الدخول مباشرة: 4672 (لو Admin) + 4688 (أوامر) + 5140/5145 (سرقة ملفات).
5. `LogonProcessName = User32` / `AuthenticationPackageName = NTLM` (بدل Negotiate) = مؤشر تخمين.
6. جلسة قصيرة جدًا متكررة = automated.

**False positives:** IT admins, helpdesk, jump servers, penetration tests, monitoring agents.

**تحذير:** في إعدادات **Restricted Admin / Remote Credential Guard** الـ logon ممكن يتسجّل **Type 3** مش 10. فمتعتمدش على الـ Type لوحده — اربط مع 1149/21.

**لو 4625 مش مفعّل** (default): هتشوف الـ نجاحات بس، ومش هتعرف إن فيه brute force. ده لازم يتقال في التقرير.

**ATT&CK:** T1021.001 (+ T1110 brute force) · **Detection:** 4624 Type 10 من IP جديد + 1149.

---

### 5.2 Admin Shares — T1021.002

**إيه اللي بيدور:** استخدام `\\host\C$`, `ADMIN$`, `IPC$` لنسخ payload أو تشغيل أوامر (ده الـ transport بتاع PsExec كمان).

**الدليل المطلوب:**

| Log | Event | الحقول | الشرط |
|---|---|---|---|
| Security | **5140** | `Share Name`, `Source Address`, `Subject Logon ID` | Audit File Share 🔒 |
| Security | **5145** | `Share Name`, `Share Path`, `Relative Target Name`, `Access Mask`, `Access Check Results` | Audit Detailed File Share 🔒 |
| Security | 5142 / 5143 / 5144 | إنشاء/تعديل/حذف share | ✅ |
| Security | 4624 Type 3 | `IpAddress`, `AuthenticationPackageName=NTLM` | ✅ |
| Security | 4672 | الجلسة Admin | ✅ |
| Sysmon | 3 | `DestinationPort=445`, `Image` | Sysmon |
| Sysmon | 11 | `TargetFilename` (الملف اتنزل فعلًا) | Sysmon |

**الجمع:**

```powershell
# 5140: الاتصال بالـ share
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=5140; StartTime=$since} |
  Convert-EventXml |
  Select-Object TimeCreated, SubjectUserName, SubjectLogonId, ShareName, SourceAddress

# 5145: الملف المطلوب + نتيجة الـ access check
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=5145; StartTime=$since} |
  Convert-EventXml |
  Where-Object { $_.ShareName -match '\\\\(ADMIN\$|C\$|IPC\$)' -or $_.ShareName -match 'ADMIN\$|C\$' } |
  Select-Object TimeCreated, SubjectUserName, ShareName, SharePath,
                RelativeTargetName, AccessMask, Accesses, @{n='Result';e={$_.'Access Check Results'}}
```

**قراءة `Relative Target Name` (أهم حقل):**

- `ADMIN$` + `RelativeTargetName = Temp\python.exe` ⇒ الملف الفعلي `C:\Windows\Temp\python.exe`.
- `ADMIN$` + `PSEXESVC.exe` ⇒ PsExec (روح 5.3).
- `C$` + `Users\Public\x.bat` ⇒ `C:\Users\Public\x.bat`.
- `IPC$` + `svcctl` ⇒ محاولة تحكم في الـ Service Control Manager (**بداية PsExec**).

**معايير التأكيد:**

1. `5140` على `ADMIN$` أو `C$` من IP مش في نطاق الإدارة.
2. `5145` بـ `RelativeTargetName` لمنفّذ (`.exe/.dll/.bat/.ps1/.scr`) داخل `Temp` أو `Windows`.
3. `AccessMask` بيدل على كتابة (0x2 / 0x40000000) مش قراءة بس.
4. `Source Address` متكرر على **أكتر من جهاز** في نفس الدقائق (spray).
5. بعده `4688` للـ ملف ده على نفس الجهاز (إثبات التنفيذ).

**⚠️ تصحيح جوهري للفصل:** `5145` هو **فحص صلاحية** (access check) — بيتسجل حتى لو الـ access **مرفوض**. مش دليل إن الملف اتنقل ولا اتنفّذ. الإثبات الحقيقي: Sysmon 11 (اتكتب) أو 4663 (Object Access بـ SACL) أو `4688/7045` بعد كده.

**False positives:** backup (Veeam/Commvault), AV scans, SCCM/Intune distribution, sysadmin scripts.

**ATT&CK:** T1021.002 (+ T1570 نقل أدوات) · **Detection:** 5145 على ADMIN$ بامتداد تنفيذي.

---

### 5.3 PsExec — T1569.002

**إيه اللي بيدور:** PsExec بيعمل 4 خطوات:

```
1) SMB → IPC$  (5140 IPC$)            مصادقة + \PIPE\svcctl
2) نسخ PSEXESVC.exe → ADMIN$\ (5145)   staging على C:\Windows\
3) إنشاء خدمة PSEXESVC (Start=3)      7045 / 4697
4) services.exe → PSEXESVC.exe → cmd 4688 (سلسلة العمليات)
```

**الدليل المطلوب:**

| الخطوة | الحدث | الحقل المميز |
|---|---|---|
| الاتصال | 5140 | `ShareName = \\*\IPC$` |
| النسخ | 5145 | `RelativeTargetName = PSEXESVC.exe` (أو `Temp\x.exe`) |
| التركيب | **7045** | `ServiceName = PSEXESVC` / `PSEXESVC-<hex>` / `PSEXESVC<random>` |
| التركيب (Security) | 4697 | نفس الاسم + `Service Account` (SYSTEM أو الحساب) |
| التنفيذ | **4688 / Sysmon 1** | `ParentImage = services.exe` → `PSEXESVC.exe` → `cmd.exe`/payload |
| الريجستري | Sysmon 13 | `HKLM\SYSTEM\CurrentControlSet\Services\PSEXESVC\ImagePath` |
| المصادقة | 4624 Type 3 | `AuthenticationPackageName = NTLM` (افتراضيًا) |
| Credentials صريحة | 4648 | لو استخدم `-u/-p` |

**الجمع:**

```powershell
# 1) الخدمة نفسها
Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045} |
  Convert-EventXml |
  Where-Object { $_.ServiceName -match 'PSEXESVC|RemCom|paexec|PSEXEC' -or $_.ImagePath -match 'PSEXESVC|paexec' } |
  Select-Object TimeCreated, ServiceName, ImagePath, StartType

# 2) هل الخدمة موجودة دلوقتي؟
Get-Service PSEXESVC -EA 0 | Select-Object Name, Status, StartType
Test-Path "$env:SystemRoot\PSEXESVC.exe"

# 3) سلسلة العمليات
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688; StartTime=$since} |
  Convert-EventXml |
  Where-Object { $_.NewProcessName -match 'PSEXESVC|paexec' -or $_.ParentProcessName -match 'services.exe' } |
  Select-Object TimeCreated, SubjectUserName, NewProcessName, CommandLine, CreatorProcessId

# 4) الـ staging عبر SMB
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=5145; StartTime=$since} |
  Convert-EventXml | Where-Object { $_.RelativeTargetName -match 'PSEXESVC|\.exe$' } |
  Select-Object TimeCreated, SubjectUserName, ShareName, RelativeTargetName, SourceAddress
```

**معايير التأكيد:**

1. `7045` بـ `ServiceName` بيبدأ بـ `PSEXESVC` **و** `ImagePath` في `C:\Windows\`.
2. بعده `4688`: `services.exe` → `PSEXESVC.exe` → child (ده **إثبات التنفيذ** مش مجرد install).
3. `5145` على `ADMIN$` لنفس الاسم في نفس الدقيقة.
4. `4624 Type 3` من نفس الـ IP قبلهم بـ ثواني.
5. الـ child هو `cmd.exe /c ...`, `powershell -enc`, أو payload مباشر.

**⚠️ تصحيح جوهري:** وجود `psexec.exe` على محطة Admin **مش** مؤشر اختراق. كتير من فرق الـ IT بتستخدمه شرعيًا. الـ pivot الصح: **خدمة على الجهاز الهدف + child process**. سجّل الـ tooling baseline عشان تفرّق.

**False positives:** SCCM, PsExec من jump server, بعض أدوات الـ monitoring, أدوات الـ deployment.

**ATT&CK:** T1569.002 (+ T1021.002, T1570) · **Detection:** 7045 بـ PSEXESVC + child من services.exe.

---

### 5.4 WinRM / PowerShell Remoting — T1021.006

**إيه اللي بيدور:** 5985 (HTTP) / 5986 (HTTPS) → `wsmprovhost.exe` على الهدف → child processes. أخطر من PsExec لأنه **مش محتاج ملف يتنسخ** وممكن يشتغل بالكامل في الذاكرة.

**الدليل المطلوب:**

| Log | Event | الحقول |
|---|---|---|
| Security | 4624 Type 3 | `IpAddress`, `AuthenticationPackageName = Negotiate/NTLM/Kerberos` |
| WinRM/Operational | **91** | `ResourceUri` (Creating WSMan shell) ✅ |
| WinRM/Operational | 145 / 142 | operation started / failed |
| WinRM/Operational | 6 / 8 / 15 / 16 | إنشاء/إغلاق session/shell |
| Security / Sysmon | 4688 / 1 | `wsmprovhost.exe` + children (`cmd`, `powershell`) |
| PowerShell/Operational | **4104** | `ScriptBlockText` — الأمر الحقيقي |
| Windows PowerShell | 800 | Pipeline execution (لو Module Logging مفعّل) |
| Security | 4648 | لو `-Credential` صريح |

**الجمع:**

```powershell
# 1) WinRM shell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-WinRM/Operational'; Id=91,145,142,6,8,15,16; StartTime=$since} |
  Convert-EventXml | Select-Object TimeCreated, Id, ResourceUri

# 2) العمليات
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688; StartTime=$since} |
  Convert-EventXml |
  Where-Object { $_.ParentProcessName -match 'wsmprovhost' -or $_.NewProcessName -match 'wsmprovhost' } |
  Select-Object TimeCreated, SubjectUserName, NewProcessName, CommandLine, ParentProcessName

# 3) الأوامر نفسها
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-PowerShell/Operational'; Id=4104; StartTime=$since} |
  Convert-EventXml |
  Select-Object TimeCreated, ScriptBlockId, MessageNumber, MessageTotal, ScriptBlockText
```

**معايير التأكيد:**

1. `91` + `wsmprovhost.exe` + child في نفس الثانية.
2. `4104` فيه `-enc`, `FromBase64String`, `IEX`, `DownloadString`, `AMSI`.
3. IP المصدر في 4624 Type 3 هو نفس IP بتاع 91.
4. `ResourceUri` غريب أو متكرر من نفس المصدر على أجهزة كتير.
5. مفيش ملفات اتنسخت (5145 فاضي) لكن فيه تنفيذ ⇒ تنفيذ **من غير payload file على الديسك** (سجّلها بالوصف ده، مش "fileless" كحكم مطلق).

**⚠️ تصحيح:** الفصل بيربط أحيانًا WinRM بـ 168/169. على الجهاز اللي اتحقق منه (**Windows client**) الـ provider **معرّفش** 168 ولا 169؛ الـ IDs المتاحة فعليًا: `6, 8, 15, 16, 91, 142, 145`. يعني الاعتماد على 168 في rule هيفشل على نسخ كتير. الأساس: **91 + 4624 Type 3 + wsmprovhost**.

**False positives:** SCCM, Ansible, Azure Arc, monitoring, `Invoke-Command` من IT.

**ATT&CK:** T1021.006 (+ T1059.001, T1027) · **Detection:** 91 + child of wsmprovhost + 4104 مشفّر.

---

## 6) الربط بين الأجهزة (Cross-Host Correlation)

### 6.1 سلسلة الجلسة (Logon Session Chain)

ده **العمود الفقري** للتحقيق. نفس `Logon ID` بيربط كل حاجة حصلت في جلسة واحدة على جهاز واحد. و`Source Address` بيربط الجهازين.

```
[المصدر A]                          [الهدف B]
4688: psexec.exe                    4624 Type 3  (IpAddress = A, TargetLogonId = 0x3E7)
  └─ 4648 (لو -u/-p)                  ├─ 4672        (نفس 0x3E7) → الجلسة Admin
                                      ├─ 5140 IPC$   (نفس 0x3E7)
                                      ├─ 5145 ADMIN$\PSEXESVC.exe
                                      ├─ 7045 PSEXESVC
                                      └─ 4688 PSEXESVC.exe → cmd.exe
                                            └─ 4688/4104  (الأوامر)
```

### 6.2 جدول الربط

| من | إلى | المفتاح |
|---|---|---|
| 4624 | 4672, 4634, 4647 | `TargetLogonId` = `SubjectLogonId` |
| 4624 | 4688 | `TargetLogonId` = `SubjectLogonId` |
| 4624 | 5140, 5145, 4663 | `TargetLogonId` = `SubjectLogonId` |
| 4624 (A→B) | 5145 على B | `IpAddress` = `SourceAddress` |
| 4624 (A→B) | 1149 على B | `IpAddress` = `Source Network Address` |
| 4625 | 4624 | نفس `IpAddress` + نفس الحساب + ترتيب زمني |
| 4648 | 4624 على الهدف | `Target Server Name` = اسم الجهاز |
| 7045 | 4688 | نفس الثانية + `services.exe` كـ parent |
| 4698 | 4624 Type 4/5 | نفس الحساب + وقت التشغيل |
| 5861 | Sysmon 19/20/21 | نفس `Name` للـ filter/consumer |

### 6.3 سيناريو مركب (3 أجهزة)

1. **WS-01:** `4625` × 40 على `svc_backup` من `10.0.0.55` ثم `4624 Type 3` ناجح.
2. **WS-01:** `5145 ADMIN$\Temp\svchost.exe` ثم `7045` خدمة `WinUpdateSvc` بـ `demand`.
3. **WS-01:** `4688` `services.exe → svchost.exe → powershell -enc`.
4. **WS-01 → SRV-02:** `4624 Type 3` من نفس الـ IP، `5140 IPC$`, `5145 ADMIN$\PSEXESVC.exe`, `7045 PSEXESVC`.
5. **SRV-02:** `4688 PSEXESVC.exe → rundll32.exe` + `4104` فيه `Invoke-Mimikatz`-ish.
6. **SRV-02 → DC-01:** `4624 Type 3` بحساب Domain Admin + `4672`.

الاستنتاج: مش 3 حوادث منفصلة — **سلسلة واحدة**. الـ persistence الأولى كانت نقطة الدخول لإعادة الدخول، والحركة الجانبية بدأت بعد سرقة credentials. ده اللي التقرير لازم يقوله.

---

## 7) Anti-Forensics — علامات إن اللي قدامك مسح آثار

| الحدث | المعنى | الملاحظة |
|---|---|---|
| **1102** (Security) | Security log اتمسح | بيتسجل **بعد** المسح، فممكن يكون هو نفسه آخر سجل |
| **104** (System) | System log اتمسح | مع 1102 = مسح متعمد |
| 4719 | تغيير Audit Policy | attacker بيعطّل التدقيق قبل الهجوم |
| 4907 | تغيير SACL على object | إزالة الـ SACL بتاعت الـ Run key → 4657 يختفي |
| Sysmon 4 | تغيير حالة service | إيقاف Sysmon/Defender |
| Sysmon 16 | تغيير إعدادات Sysmon | تعديل الـ config |
| Sysmon 2 | تغيير وقت إنشاء ملف | timestomping |
| 4699 / TaskScheduler 141 | حذف مهمة | التنظيف بعد الاستخدام |
| **فجوة في RecordId** | مسح، أو لفّ، أو filtering/forwarding loss | **Lead مش دليل** — لازم تتفسر بمؤشر تاني (راجع 3.1) |

**إجراء:** لو لقيت 1102/104 (أو فجوة RecordId مع مؤشر مؤكد)، **الغياب مش دليل**، ولازم:
1. تطلب النسخة المرفوعة للـ SIEM (لو موجودة).
2. تفحص `C:\Windows\System32\winevt\Logs\*.evtx` للـ `.evtx` orphaned/old.
3. تفحص USN journal / MFT للفترة دي (`fsutil usn readjournal C:`).
4. تفحص memory (لو لسه الجهاز شغال) — القسم ده بيخرج عن الـ event logs لكنه مطلوب.

> ملاحظة: 1102 مش محتاج تفعيل Audit Policy — بيتسجل دايمًا، لكن **لو الـ log اتمسح هو نفسه مش هتلاقيه**. عشان كده الـ forwarding شرط، مش رفاهية.

---

## 8) مصفوفة القرار: Benign ولا Malicious

متحسمش بالإحساس. احسب:

| # | المعيار | نقطة |
|---|---|---|
| 1 | المسار قابل للكتابة للمستخدم (Temp/AppData/Public/ProgramData) | +2 |
| 2 | الملف غير موقّع أو التوقيع غير متطابق | +2 |
| 3 | الـ parent process غير منطقي (Word → cmd، services.exe → powershell) | +2 |
| 4 | تشفير/تعمية (`-enc`, base64, `IEX`, `FromBase64String`) | +2 |
| 5 | الاسم بيقلّد مكوّن Microsoft | +1 |
| 6 | النشاط بره نافذة التغيير/الصيانة | +1 |
| 7 | نفس الأثر على أكتر من جهاز في وقت قصير | +2 |
| 8 | مصدر خارجي / IP غير معتاد | +1 |
| 9 | الحساب مستخدم عادي وقام بعمل إداري | +2 |
| 10 | persistence + حركة جانبية على نفس الجهاز في 24 ساعة | +3 |

**النتيجة:** 0–3 = يحتاج مراجعة/احتمال شرعي · 4–6 = مشبوه، استمر في التحقيق · **7+ = malicious بدرجة عالية**.

**تصنيف إلزامي للـ "غير حاسم":** أي بند مش قادر تتحقق منه (مثلًا Sysmon مش مثبّت) اكتبه `UNKNOWN` و**متضيفوش** في المجموع، لكن اذكره في التقرير كـ **فجوة تلمتري**.

---

## 9) MITRE Mapping

| التقنية | ID | الأحداث الأساسية | التلمتري الحرجة |
|---|---|---|---|
| Registry Run Keys | T1547.001 | 4657, Sysmon 13 | SACL / Sysmon |
| Scheduled Task | T1053.005 | 4698–4702, TaskScheduler 106/200 | Other Object Access |
| Windows Service | T1543.003 | 7045, 4697, 4688 | System log (دايمًا) |
| WMI Subscription | T1546.003 | 5861, Sysmon 19/20/21 | WMI-Activity (دايمًا) |
| RDP | T1021.001 | 4624 T10, 1149, 21 | Logon audit |
| Admin Shares | T1021.002 | 5140, 5145 | File Share audit |
| PsExec | T1569.002 | 7045, 5145, 4688 | System + File Share |
| WinRM | T1021.006 | 91, 4624 T3, 4104 | WinRM + ScriptBlock |
| Defense Evasion | T1070.001 | 1102, 104 | forwarding |
| Credential Access | T1003 | 4688 (comsvcs.dll, procdump) | CmdLine audit |

---

## 10) ملحق الاستعلامات (Fleet Hunting)

```powershell
# A) كل خدمات اتركبت آخر 30 يوم على مجموعة أجهزة
Invoke-Command -ComputerName (Get-Content hosts.txt) -ScriptBlock {
  Get-WinEvent -FilterHashtable @{LogName='System'; Id=7045; StartTime=(Get-Date).AddDays(-30)} |
    Convert-EventXml | Select-Object @{n='Host';e={$env:COMPUTERNAME}}, TimeCreated, ServiceName, ImagePath, StartType
} | Select-Object * -ExcludeProperty PSComputerName, RunspaceId

# B) كل Run key اتكتبت من غير توقيع (يحتاج Sysmon)
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Sysmon/Operational'; Id=13} |
  Convert-EventXml | Where-Object { $_.TargetObject -match 'CurrentVersion\\Run' } |
  Select-Object TimeCreated, Image, TargetObject, Details

# C) RDP من بره النطاق
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624} | Convert-EventXml |
  Where-Object { $_.LogonType -eq '10' -and $_.IpAddress -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -and $_.IpAddress -ne '-' } |
  Select-Object TimeCreated, TargetUserName, IpAddress, TargetLogonId

# D) WMI persistence في كل الأجهزة (يعمل بدون Sysmon)
Invoke-Command -ComputerName (Get-Content hosts.txt) -ScriptBlock {
  Get-CimInstance -Namespace root/subscription -ClassName __EventFilter |
    Select-Object @{n='Host';e={$env:COMPUTERNAME}}, Name, Query
}
```

---

## 11) قالب التقرير

```
INCIDENT: IR-YYYY-NNN
الحالة: Confirmed / Suspected / Benign / Inconclusive
الفترة: <UTC start> → <UTC end>
التقنيات: T1547.001, T1543.003, T1021.002 ...

1. الملخص (3 جمل: إيه حصل، إزاي، إيه المتأثر)
2. النطاق
   - أجهزة (Host | Role | Evidence source)
   - حسابات (Account | Priv | First seen | Last seen)
3. التلمتري المتاحة والناقصة  ← إلزامي
   - Audit policy وقت الحادثة / Sysmon / forwarding
   - كل حدث مهم مش موجود = UNKNOWN مش "لا شيء"
4. Timeline (UTC | Host | Event ID | Key fields | Interpretation)
5. سلسلة الحركة الجانبية (A → B → C)
6. IOCs (type | value | first seen | confidence)
7. الرد (Containment / Eradication / Recovery) + الأدلة على النجاح
8. فجوات التحقيق (إيه اللي مش قادرين نأكده وليه)
```

**قاعدة الكتابة:** كل سطر في الـ Timeline لازم يكون **حدث مسجّل**، مش استنتاج. الاستنتاج مكانه عمود `Interpretation`.

---

## 12) Lab Validation — إثبات إن الخطوات مش وهمية

كل تقنية تتختبر في lab معزول (VM + snapshot) بـ **Atomic Red Team**. لكل اختبار: شغّل، وصدّر اللوج، وقارن.

| التقنية | Atomic Test | المتوقع لو التلمتري صح | لو مش لاقي حاجة |
|---|---|---|---|
| T1547.001 | `Run Key Persistence via reg.exe` | 4657 (لو SACL) **و** Sysmon 13 | فعّل SACL / ركّب Sysmon |
| T1053.005 | `Scheduled Task via schtasks.exe` | 4698 + TaskScheduler 106 + 4624 T4 + 4688 | فعّل Other Object Access |
| T1543.003 | `New Service via sc.exe` | 7045 + 4697 + 4688 من services.exe | فعّل Security System Extension |
| T1546.003 | `WMI Event Subscription via PowerShell` | 5861 + Sysmon 19/20/21 | لو 5861 مش موجود = WMI log مقفول |
| T1021.001 | `RDP to remote host` | 4624 T10 + 1149 + 21 على الهدف | فعّل Logon audit |
| T1021.002 | `Copy file over admin share` | 5140 ADMIN$ + 5145 RelativeTargetName | فعّل File Share + Detailed |
| T1569.002 | `PsExec` | 7045 PSEXESVC + 5145 + 4688 | نفس 1543.003 |
| T1021.006 | `PowerShell Remoting` | 91 + wsmprovhost child + 4104 | فعّل ScriptBlock logging |

**معيار النجاح الحقيقي:** الاختبار مش ناجح لما الـ attack ينجح — ناجح لما **الـ events اللي في الجداول فوق تظهر فعلًا بالحقول المذكورة**. لو ظهر الحدث بدون الحقل (مثلًا 4688 بدون CommandLine) يبقى الـ playbook ده هيضللك في تحقيق حقيقي.

**اختبار إضافي مهم (Negative Test):** اقفل الـ audit policy، كرر نفس الـ attack، وتأكد إنك **مش** شايف الحدث. ده اللي بيثبت إن غياب الحدث = غياب تلمتري، مش غياب هجوم.

---

## 13) Erratum — أخطاء/مخاطر في الفصل الحالي

مرتبة بالأهمية. كل بند: المشكلة → ليه مهم → التصحيح.

1. **الاعتماد على 4657/4697/5145/4688-cmdline/4104 كأنها default.**
   *ليه مهم:* دي كلها **مقفولة افتراضيًا** (و4657 محتاج SACL كمان). القارئ هيستنتج "مفيش هجوم" من لوج فاضي.
   *التصحيح:* جدول 1.2 + جملة صريحة «غياب الحدث ≠ غياب النشاط» في أول كل تقنية.

2. **مفيش ربط بـ Logon ID.**
   *ليه مهم:* 4624 و4672 و5145 كلهم على نفس الجلسة، ومن غير الربط ده بتتعامل معاهم كأحداث منفصلة.
   *التصحيح:* جدول 6.2.

3. **`5145` متفسّر كإثبات نقل ملف.**
   *ليه مهم:* 5145 = access check، بيتسجل حتى لو مرفوض.
   *التصحيح:* الإثبات من Sysmon 11 / 4663 / 4688.

4. **`Workstation Name` في 4624 كدليل على المصدر.**
   *ليه مهم:* غير موثوق وفاضي كتير.
   *التصحيح:* `Source Network Address` + 1149/4778/4779.

5. **RDP = Type 10 دايمًا.**
   *ليه مهم:* Restricted Admin / Remote Credential Guard ممكن يسجّل Type 3.
   *التصحيح:* اربط 4624 مع 1149/21، متعتمدش على النوع.

6. **WinRM 168/169 كأحداث أساسية.**
   *ليه مهم:* ✅ غير معرّفة على نسخة Windows client اللي اتحققت منها؛ الـ rule هتفشل.
   *التصحيح:* 91 + 145 + 4624 T3 + wsmprovhost + 4104.

7. **ذكر `Microsoft-Windows-SMBClient/Security` كمصدر.**
   *ليه مهم:* ✅ غير موجود على الجهاز (فيه بس SMBWitnessClient). على السيرفر اسمه `SMBServer`.
   *التصحيح:* للـ server side استخدم Security 5140/5145 + Sysmon 3/11.

8. **TaskScheduler/Operational كأنه مضمون.**
   *ليه مهم:* ✅ لقى **متوقف** على الجهاز. ولو متوقف مفيش 106/200.
   *التصحيح:* تحقق قبل الاعتماد + بديل 4698 أو ملفات Tasks.

9. **PsExec presence = compromise.**
   *ليه مهم:* IT بتستخدمه شرعيًا.
   *التصحيح:* الـ pivot على 7045 + child من services.exe.

10. **WMI: الأسماء كافية.**
    *ليه مهم:* ✅ الجهاز فيه subscription شرعي (`SCM Event Log Filter`).
    *التصحيح:* اقرأ `Query` و`Consumer type` و`CreatorSID`.

11. **Sysmon غيابه مش مذكور كـ gap.**
    *ليه مهم:* معظم الأمثلة في الفصل معتمدة عليه.
    *التصحيح:* قسم «لو الحدث مش موجود» في كل تقنية + سطر UNKNOWN في التقرير.

12. **مفيش anti-forensics ولا RecordId gap check.**
    *ليه مهم:* attacker بيمسح اللوج، والقارئ هياخد «مفيش حدث» على إنه نظافة.
    *التصحيح:* القسم 7 + فحص RecordId في 3.1.

13. **مفيش مدة احتفاظ (retention).**
    *ليه مهم:* Security default ~20MB وبيلفّ في أيام على جهاز مشغول؛ الحدث اللي بتدور عليه ممكن يكون اتمسح.
    *التصحيح:* `wevtutil sl Security /ms:1073741824` (⚠️) + forwarding، وذكر فترة التغطية في التقرير.

14. **7045 مش بيقول مين أنشأ الخدمة.**
    *ليه مهم:* الفصل ممكن يوحي إنه كافي لتحديد الفاعل.
    *التصحيح:* 4697 (لو مفعّل) أو 4688 في نفس الثانية.

---

## 14) سجل التحقق العملي (2026-11-30)

الجهاز: Windows client، الحساب `MSI\user`، **غير إداري**.

| # | الفحص | النتيجة | الأثر على المنهجية |
|---|---|---|---|
| 1 | `Get-WinEvent -ListLog Security` | ❌ NOT_FOUND | مش معناه اللوج مش موجود — الحساب مش Admin |
| 2 | قراءة Security مباشرة | ❌ «unauthorized operation» | الجمع من Security **لازم** Admin أو نسخة أوفلاين |
| 3 | `auditpol /get /category:*` | ❌ Error `0x522` (privilege not held) | جدول 1.2 لازم يذكر شرط الـ elevation |
| 4 | provider metadata للـ Security-Auditing | ✅ متاح بدون Admin | أسماء الحقول في 4/5 مأخوذة من التعريف الرسمي |
| 5 | قوالب 4624/4625/4688/4697/4698/4657/5140/5145/4648/4672 | ✅ | تأكيد أسماء الحقول (مثل `Relative Target Name`, `Task Content`, `Object Value Name`) |
| 6 | `4624` الحقول: `IpAddress` vs `Workstation Name` | ✅ التعريف نفسه بيقول «Workstation name is not always available» | تصحيح erratum #4 |
| 7 | `System` log / 7045 | ✅ موجود (38506 سجل) | مصادر الخدمات متاحة بدون audit policy |
| 8 | `WMI-Activity/Operational` | ✅ Enabled، 1200 سجل **على الجهاز ده** | متاح هنا، لكن متعممش — التفعيل بيتفاوت |
| 9 | 5861 فعلي | ✅ `PossibleCause` فيه تعريف الـ filter والـ consumer كامل | مصدر قوي، مش مضمون لكل subscription — يتأكد بـ Sysmon 19/20/21 |
| 10 | `root/subscription` query | ✅ 1 filter / 1 consumer / 1 binding | baseline شرعي (`SCM Event Log Filter`) |
| 11 | `TaskScheduler/Operational` | ⚠️ **Disabled** | erratum #8 |
| 12 | `Sysmon/Operational` | ❌ غير موجود | erratum #11؛ لازم sysmon للأحداث 12/13/19/20/21 |
| 13 | `ProcessCreationIncludeCmdLine_Enabled` | ❌ المفتاح غير موجود | 4688 بدون CommandLine = متوقع |
| 14 | `PowerShell/Operational` 4104 | ✅ موجود | Script Block Logging شغال على الجهاز |
| 15 | WinRM 168/169 في provider metadata | ❌ غير معرّفة (المتاح 6/8/15/16/91/142/145) | erratum #6 |
| 16 | LSM 21/25 و RCM 1149 | ✅ معرّفة بالحقول، **0 سجلات** | «مفيش حدث» هنا = مفيش RDP، **مش** ID غلط |
| 17 | `*SMB*` logs | ❌ فيه SMBWitness بس | erratum #7 |
| 18 | `Get-WinEvent -FilterXPath "*[System[(EventID=7045)]]"` | ✅ رجع 7045 | XPath في الملحق صالح |
| 19 | `wevtutil.exe` | ✅ `C:\Windows\system32\wevtutil.exe` | أوامر التصدير صالحة |
| 20 | سكربت الجمع `collect-ch07-evidence.ps1` | ✅ Syntax-checked (لم يُنفَّذ — يحتاج Admin) | القسم 3.2 قابل للتشغيل |

**الخلاصة:** الخطوات مش placeholder — أسماء الـ Logs والـ Event IDs والحقول اتأكدت من **provider metadata** الرسمي، والأوامر اتفحصت على PowerShell، والقيود (Admin / Audit Policy / Sysmon) اتأكدت عمليًا بفشل حقيقي مش بتخمين. الجزء الوحيد اللي **مش** مُتحقق منه هو *التشغيل الكامل* لسكربت الجمع وسيناريوهات الهجوم — وده موضوع القسم 12 (lab validation) لأنه بيغيّر حالة النظام.

---

**ملف مساعد:** `collect-ch07-evidence.ps1` — يجمع الأدلة (logs + snapshots + hashes) بدون أي تعديل على النظام.

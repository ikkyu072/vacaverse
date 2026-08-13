# PaliVerse — Game Specification

## 1. Project Overview

**PaliVerse** คือเกมการ์ดออนไลน์ 2 ผู้เล่นที่นำคำศัพท์และหลักไวยากรณ์ภาษาบาลีจากหนังสือบาลีไวยากรณ์มาสร้างเป็นการ์ด Unit และ Event เพื่อใช้ต่อสู้กัน

เกมมีโครงสร้างการเล่นแบบ Turn-Based Card Battle โดยมีระบบหลัก:

* Main Unit
* Side Unit
* Ride
* Grade
* Soul
* Soul Charge
* Soul Blast
* Call
* Attack
* Boost
* Guard
* Drive Check
* Damage
* Heal
* Event
* Emperor Zone

ระบบเกมต้องแยก **Game Logic** ออกจาก **UI** อย่างชัดเจน เพื่อให้สามารถเปลี่ยนหน้าตาเกมโดยไม่กระทบกฎของเกม

---

# 2. Core Design Principle

กฎในเอกสารนี้ถือเป็น **Core Rules**

ห้าม Agent เปลี่ยนกฎเหล่านี้เองระหว่างการพัฒนา

หากพบว่ากฎข้อใดขัดแย้งกัน ให้หยุดการแก้ไขกฎและแจ้งผู้พัฒนาแทน

Card Skill สามารถแก้ไข Core Rules ได้เฉพาะเมื่อ Skill ระบุไว้อย่างชัดเจน

ตัวอย่าง:

> ปกติ Ride ได้ 1 ครั้งต่อเทิร์น

Skill อาจระบุ:

> "Ride เพิ่มอีก 1 ครั้ง"

ดังนั้น Skill จึง Override กฎปกติของ Ride ได้

---

# 3. Game Field

สนามของผู้เล่นแต่ละฝ่ายประกอบด้วย:

```text
                    [ MAIN UNIT ]

          [ FRONT LEFT ]     [ FRONT RIGHT ]

       [ BACK LEFT ] [ BACK MID ] [ BACK RIGHT ]
```

## 3.1 Main Unit

Main Unit คือ Unit หลักของผู้เล่น

Main Unit มี:

* Grade
* Power
* Guard
* Drive
* Soul

Main Unit เป็นศูนย์กลางของระบบ Ride

---

# 4. Side Unit

Side Unit คือ Unit ทุกใบที่อยู่บนสนาม ยกเว้น Main Unit

มี 5 ช่อง:

* FRONT_LEFT
* FRONT_RIGHT
* BACK_LEFT
* BACK_MID
* BACK_RIGHT

## 4.1 Front Row

Front Left และ Front Right สามารถโจมตีได้

Front Unit สามารถโจมตี:

* Main Unit
* Front Unit ของฝ่ายตรงข้าม

## 4.2 Back Row

Back Left, Back Mid และ Back Right มีหน้าที่หลักในการ Boost

โดยปกติ:

* Back Row โจมตีไม่ได้
* Back Row ไม่สามารถถูกโจมตีได้
* Back Row สามารถ Boost Unit ที่อยู่ด้านหน้าใน Column เดียวกัน

Skill สามารถ Override กฎนี้ได้

---

# 5. Turn Structure

ลำดับ Turn ต้องเป็น:

```text
1. Stand Phase
2. Draw Phase
3. Ride Phase
4. Main Phase
5. Battle Phase
6. End Phase
```

เมื่อจบ End Phase ให้เปลี่ยน Turn ไปยังผู้เล่นฝ่ายตรงข้าม

---

# 6. Stand Phase

เมื่อเริ่มเทิร์น:

> Stand Unit ทุกใบของผู้เล่น

เปลี่ยนสถานะ:

```text
REST → STAND
```

เว้นแต่ Skill ของการ์ดกำหนดเป็นอย่างอื่น

---

# 7. Draw Phase

ผู้เล่นจั่วการ์ดจาก Deck:

> 1 ใบ

จากนั้นเข้าสู่ Ride Phase

---

# 8. Ride Phase

ผู้เล่นสามารถ Ride:

> 1 ครั้งต่อเทิร์น

ลำดับ Grade ปกติ:

```text
Grade 0
↓
Grade 1
↓
Grade 2
↓
Grade 3
```

ห้ามข้าม Grade

เว้นแต่ Skill อนุญาต

## 8.1 Ride Procedure

เมื่อ Ride:

1. เลือก Main Unit ใหม่จากมือ
2. ตรวจสอบ Grade
3. นำ Main Unit ใหม่ขึ้นทับ Main Unit เดิม
4. Main Unit เดิมย้ายไปอยู่ใต้ Main Unit ใหม่
5. Main Unit เดิมกลายเป็น Soul

การ์ดใน Soul:

* หงายหน้า
* ไม่คว่ำ
* ไม่ถือว่าเป็น Unit บนสนาม
* สามารถถูกอ้างอิงโดย Skill ที่ระบุ "จาก Soul"

## 8.2 Invalid Ride

หากผู้เล่นไม่มี Grade ที่สามารถ Ride ได้:

> ไม่สามารถ Ride ได้

ห้ามผู้เล่นเลือกข้าม Grade ด้วยตัวเอง

---

# 9. Soul

Soul คือการ์ดทั้งหมดที่อยู่ใต้ Main Unit

ตัวอย่าง:

```text
Main Unit
│
├── Soul Card
├── Soul Card
└── Soul Card
```

Soul ไม่มีผลต่อสนามโดยตรง

Skill สามารถอ้างอิง Soul ได้

ตัวอย่าง:

> Soul Blast 1

หรือ

> ถ้ามีการ์ด X อยู่ใน Soul ให้...

---

# 10. Soul Charge

Soul Charge คือการนำการ์ดเข้าสู่ Soul

ค่าปกติ:

> จากด้านบนของ Deck → Soul

จำนวนการ์ดขึ้นอยู่กับ Skill

ตัวอย่าง:

```text
Soul Charge 1
```

หมายถึง:

```text
Deck Top Card
↓
Soul
```

Skill สามารถกำหนดแหล่งอื่นได้ เช่น:

* Hand
* Drop Zone
* แหล่งอื่นที่ Skill ระบุ

---

# 11. Soul Blast

Soul Blast คือการนำการ์ดออกจาก Soul ตามจำนวนที่ Skill กำหนด

ตัวอย่าง:

```text
Soul Blast 2
```

หมายถึง:

```text
Soul
↓
Drop Zone
```

จำนวนการ์ดต้องตรวจสอบก่อนดำเนินการ

หาก Soul มีการ์ดไม่เพียงพอ:

> ไม่สามารถจ่าย Cost ได้

เว้นแต่ Skill จะกำหนดเป็นอย่างอื่น

---

# 12. Main Phase

ผู้เล่นสามารถดำเนินการที่เกมอนุญาต เช่น:

* Call
* ใช้ Skill
* Soul Charge
* Soul Blast
* ใช้ Event
* ใช้ความสามารถจาก Emperor Zone
* จัดตำแหน่ง Side Unit
* การกระทำอื่นที่ Skill อนุญาต

ผู้เล่นสามารถทำการกระทำเหล่านี้ได้ตามลำดับที่กฎหรือ Skill อนุญาต

---

# 13. Call

Call คือการนำ Unit จากมือมาลง Side Unit

เลือกช่อง Side Unit ที่ว่าง

สามารถ Call ได้หลายครั้งต่อ Main Phase หากไม่มีข้อจำกัดจากเกมหรือ Skill

หาก Call ทับช่องที่มี Unit:

```text
Unit เดิม
↓
Drop Zone

Unit ใหม่
↓
ช่องนั้น
```

---

# 14. Attack

เฉพาะ Unit ที่สามารถโจมตีได้เท่านั้นที่สามารถประกาศ Attack

โดยปกติ Front Unit สามารถโจมตี:

* Main Unit
* Front Left
* Front Right

Back Row ไม่สามารถโจมตีได้ตามปกติ

เว้นแต่ Skill ระบุว่าสามารถโจมตีได้

## 14.1 Attack Procedure

```text
เลือกผู้โจมตี
↓
เลือกเป้าหมาย
↓
ฝ่ายรับเลือก Guard
↓
Drive Check ถ้าผู้โจมตีเป็น Main Unit
↓
คำนวณ Battle
↓
จัดการ Damage / Destroy
↓
ผู้โจมตี Rest
```

---

# 15. Boost

Back Unit สามารถ Boost Unit ด้านหน้าใน Column เดียวกัน

Mapping:

```text
BACK_LEFT → FRONT_LEFT

BACK_MID → MAIN_UNIT

BACK_RIGHT → FRONT_RIGHT
```

เมื่อ Boost:

```text
Attack Power
=
Base Power
+
Boost Power
+
Power Modifier
```

หลังจาก Boost:

> Booster → Rest

Boost เป็น Effect ชั่วคราวของ Battle นั้น

เมื่อ Unit ที่ได้รับ Boost กลับมา Stand:

> Boost เดิมต้องหมดผล

---

# 16. Guard

Guard ใช้ป้องกันการโจมตี

ผู้เล่นสามารถ:

* ไม่ Guard
* ใช้การ์ดจากมือ
* ใช้ Skill ป้องกัน
* ใช้ Grade 2 จากสนามตามกฎ Guardian

การ์ดที่ใช้ Guard จะเข้าสู่:

> Guardian Zone / แดนพิทักษ์สมบูรณ์

หลัง Battle:

```text
Guardian
↓
Drop Zone
```

เว้นแต่ Skill ระบุเป็นอย่างอื่น

---

# 17. Grade 2 Guardian

Grade 2 ที่อยู่บนสนามสามารถถูกนำมาใช้ Guard ได้

ข้อจำกัด:

> Grade 2 จากสนามสามารถใช้ Guard ได้เฉพาะการโจมตี Front Unit

ไม่สามารถใช้เป็น Guardian เพื่อป้องกัน Main Unit เว้นแต่ Skill จะอนุญาต

หลัง Battle:

```text
Grade 2 Guardian
↓
Drop Zone
```

---

# 18. Guard Value

Guard มีค่าพื้นฐานจากการ์ด

ตัวอย่าง:

```text
Guard = 6
```

Skill สามารถเพิ่ม Guard

ตัวอย่าง:

```text
Guard = 6
Skill = +2 Guard

Final Guard = 8
```

หาก Skill มีเงื่อนไข:

```text
ถ้าฝ่ายตรงข้ามเป็น Grade 3:
Guard +4 แทน
```

ระบบต้องใช้ค่าที่ตรงตามเงื่อนไข

---

# 19. Drive Check

เมื่อ Main Unit ประกาศ Attack:

หลังฝ่ายรับตัดสินใจ Guard:

> ทำ Drive Check

จำนวน Drive พื้นฐาน:

| Main Unit Grade | Drive |
| --------------- | ----: |
| Grade 0         |     1 |
| Grade 1         |     1 |
| Grade 2         |     1 |
| Grade 3         |     2 |

Skill สามารถ:

```text
Drive +1
Drive -1
```

หรือเปลี่ยนจำนวน Drive ตามเงื่อนไข

## 19.1 Drive Procedure

สำหรับ Drive แต่ละครั้ง:

1. เปิดการ์ดบนสุดของ Deck
2. แสดงให้ผู้เล่นทั้งสองฝ่ายเห็น
3. ตรวจสอบ Skill
4. หากเป็น Quick Event ให้ทำ Skill
5. การ์ดที่ Drive Check แล้วนำเข้าสู่ Hand

เมื่อ Drive Check ครบ:

> ดำเนินการ Battle ต่อ

---

# 20. Quick Event

Quick Event คือ Event ที่สามารถทำงานเมื่อถูกเปิดจาก Drive Check

เมื่อเปิดพบ Quick Event:

```text
Reveal Card
↓
ตรวจสอบ Quick Event
↓
Resolve Skill
↓
นำการ์ดเข้า Hand
```

Skill ของ Quick Event ต้องทำงานตาม Effect ที่กำหนดไว้ในการ์ด

---

# 21. Battle Calculation

ใช้สูตรหลัก:

```text
Damage
=
Attack Power ของฝ่ายโจมตี
-
(Attack Power ของเป้าหมาย + Guard รวม)
```

## 21.1 Attack Power

Attack Power ของผู้โจมตีต้องรวม:

```text
Base Power
+
Boost
+
Power Modifier
```

## 21.2 Defensive Power

ค่าป้องกันของเป้าหมาย:

```text
Target Power
+
Total Guard
```

---

# 22. Battle Result

หาก:

```text
Attack Power - Defensive Power <= 0
```

ผลลัพธ์:

> ไม่เกิด Damage

หาก:

```text
Attack Power - Defensive Power > 0
```

ผลลัพธ์ขึ้นอยู่กับเป้าหมาย

---

# 23. Attack Main Unit

หากเป้าหมายคือ Main Unit และการโจมตีผ่านการป้องกัน:

```text
Damage
=
Attack Power
-
(Target Power + Guard)
```

ผู้เล่นเจ้าของ Main Unit ได้รับ Damage ตามค่าที่คำนวณได้

Main Unit:

> ยังคงอยู่บนสนาม

---

# 24. Attack Front Unit

หากเป้าหมายคือ Front Unit และการโจมตีผ่านการป้องกัน:

> Front Unit ถูกทำลาย

จากนั้น:

```text
Front Unit
↓
Drop Zone
```

การทำลาย Front Unit:

> ไม่สร้าง Damage ต่อผู้เล่น

เว้นแต่ Skill ระบุเป็นอย่างอื่น

---

# 25. Rest After Attack

หลังจาก Unit โจมตี:

```text
STAND
↓
REST
```

Unit ที่โจมตีต้อง Rest หลัง Battle

---

# 26. Damage System

Damage เป็นค่าที่สะสมอยู่กับผู้เล่น

Damage สามารถเกิดจาก:

* Attack Main Unit
* Skill
* Event
* Cost
* Effect อื่นที่ระบุ Damage

ตัวอย่าง:

```text
Current Damage = 10

Effect:
Deal 2 Damage

Result:
Current Damage = 12
```

---

# 27. Heal System

Heal ใช้ลด Damage ที่สะสม

ตัวอย่าง:

```text
Current Damage = 18

Heal 4

Current Damage = 14
```

Damage ไม่สามารถต่ำกว่า 0

ดังนั้น:

```text
Damage = 2
Heal 5

Result:
Damage = 0
```

---

# 28. Emperor Zone

Emperor เริ่มต้นอยู่ใน Deck

เมื่อถูกนำมาใช้:

```text
Deck
↓
Emperor Zone
```

Emperor Zone เป็น Zone แยกจากสนาม Unit

Emperor สามารถมี Skill ของตัวเอง

Skill ของ Emperor สามารถทำงานตามเงื่อนไขที่ระบุ

ตัวอย่าง:

> 1/เทิร์น: Unit ทุกใบในสนามของคุณ +2 Attack ในเทิร์นของคุณ

ระบบต้องรองรับ Skill ที่สามารถทำงานนอก Turn ปกติได้ หาก Card Skill ระบุ

---

# 29. End Phase

เมื่อผู้เล่นดำเนินการในเทิร์นเสร็จ:

> End Phase

Effect ที่มีข้อความ:

> "จนจบเทิร์น"

ต้องถูกล้างออก

จากนั้น:

```text
End Phase
↓
Opponent Turn
```

---

# 30. Unit State

ทุก Unit ต้องมี State อย่างน้อย:

```text
STAND
REST
```

และต้องสามารถเปลี่ยน State ได้ด้วย:

```text
stand(unit)
rest(unit)
```

ห้าม Unit ที่ REST อยู่ถูกสั่ง REST ซ้ำโดยถือว่าเป็นการ Stand

---

# 31. Zone System

ระบบต้องรองรับ Zone ต่อไปนี้:

```text
Deck
Hand
Main Unit
Side Unit
Soul
Guardian Zone
Drop Zone
Event Zone
Emperor Zone
Damage
```

แต่ละ Zone ต้องมีหน้าที่แยกกันอย่างชัดเจน

---

# 32. Card Data Model

การ์ด Unit ควรรองรับข้อมูล:

```text
id
name
type
grade
power
guard
drive
clan
race
image
skills
```

ตัวอย่าง:

```json
{
  "id": "pali_001",
  "name": "ปุริโส",
  "type": "UNIT",
  "grade": 1,
  "power": 1,
  "guard": 2,
  "drive": 1,
  "clan": "PALI",
  "race": "บุรุษ",
  "skills": []
}
```

---

# 33. Skill System

ห้ามเขียน Skill ของการ์ดแต่ละใบแบบ Hardcode กระจายอยู่ทั่ว UI

ให้สร้างระบบ Effect กลาง

ระบบควรรองรับ Effect เช่น:

```text
DRAW
POWER_UP
GUARD_UP
DRIVE_UP
DRIVE_DOWN
STAND
REST
CALL
RIDE
SOUL_CHARGE
SOUL_BLAST
DAMAGE
HEAL
SEARCH
MOVE
DESTROY
```

Effect ต้องมี:

```text
condition
cost
target
amount
duration
timing
```

---

# 34. Game State

Game State ต้องสามารถเก็บข้อมูลอย่างน้อย:

```text
currentPlayer
turnNumber
phase
players
board
deck
hand
damage
dropZone
guardianZone
emperorZone
events
```

Game State ต้องเป็น Source of Truth ของเกม

UI ห้ามเป็นตัวตัดสินกฎเกมเอง

---

# 35. Validation

ทุก Action ต้องผ่าน Game Rule Validation ก่อน

ตัวอย่าง:

```text
canRide()
canCall()
canAttack()
canBoost()
canGuard()
canSoulCharge()
canSoulBlast()
canStand()
```

หาก Action ไม่ถูกต้อง:

> Action ต้องถูกปฏิเสธ

และต้องไม่เปลี่ยน Game State

---

# 36. Important Implementation Rule

แยก:

```text
Game Engine
```

ออกจาก:

```text
UI
```

Game Engine เป็นผู้ตัดสิน:

* Phase
* Turn
* Ride
* Call
* Attack
* Guard
* Boost
* Drive Check
* Damage
* Heal
* Soul
* Card Effect

UI มีหน้าที่:

* แสดง Game State
* รับ Input
* แสดง Animation
* แสดง Card
* แสดง Phase
* แสดง Damage
* แสดง Effect
* แสดงข้อความ Error

---

# 37. Development Priority

ให้ Agent พัฒนาตามลำดับ:

```text
1. Project Structure
2. Card Data Model
3. Player Data
4. Game State
5. Zone System
6. Turn / Phase System
7. Stand / Rest
8. Ride / Grade
9. Soul
10. Call
11. Attack
12. Boost
13. Guard
14. Drive Check
15. Battle Calculation
16. Damage
17. Heal
18. Emperor Zone
19. Skill / Effect System
20. UI
21. Animation
22. Multiplayer
23. Testing
```

ห้ามข้าม Game Engine ไปสร้าง Animation ก่อน

---

# 38. Testing Requirements

ทุกระบบหลักต้องมี Test

อย่างน้อยต้องทดสอบ:

```text
Ride Grade 0 → Grade 1
Ride Grade 1 → Grade 2
Ride Grade 2 → Grade 3

ห้าม Ride ข้าม Grade

Soul ถูกสร้างจาก Ride

Soul Charge

Soul Blast

Stand

Rest

Call

Attack Main Unit

Attack Front Unit

Boost

Guard

Grade 2 Guardian

Drive Check

Drive Grade 3 = 2

Damage

Heal

Emperor Zone

End Phase

Temporary Effect
```

ต้องทดสอบทั้ง:

```text
Valid Action
Invalid Action
Edge Case
```

---

# 39. Rule Priority

เมื่อเกิดความขัดแย้ง:

```text
Card Skill
↓
Core Rule
↓
Default Game Behavior
```

หมายความว่า Card Skill สามารถ Override กฎปกติได้ หาก Skill ระบุอย่างชัดเจน

แต่ห้าม Agent สร้าง Override เองโดยไม่มีข้อความจาก Card Skill

---

# 40. Non-Goals

ในระยะแรก Agent ไม่ต้องสร้าง:

* ระบบจัดอันดับ
* ระบบซื้อขายการ์ด
* ระบบเงินจริง
* ระบบกาชา
* ระบบร้านค้า
* ระบบ Tournament
* ระบบ Social
* ระบบ Account ขั้นสูง

ให้สร้าง Core Gameplay ให้สมบูรณ์ก่อน

---

# 41. Final Requirement

เป้าหมายของ Prototype คือ:

> สร้างเกม PaliVerse แบบเล่นได้จริงตั้งแต่ต้นจนจบหนึ่งเกม โดยใช้ Core Rules ในเอกสารนี้เป็นกฎกลาง

ผู้เล่นต้องสามารถ:

```text
Start Game
↓
Draw Starting Hand
↓
Ride
↓
Call
↓
Attack
↓
Boost
↓
Guard
↓
Drive Check
↓
Calculate Damage
↓
Heal
↓
Continue Turns
↓
Win / Lose
```

ทุก Action ต้องผ่าน Game Engine และ Game Rule Validation

ห้ามใช้ UI เป็นตัวควบคุมกฎโดยตรง

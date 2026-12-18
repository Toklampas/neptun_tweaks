# Neptun Tweaks

**Jelenleg ez a bővítmény csak a BME Neptunon működik és ott is lett tesztelve.**

Egy egyszerű böngésző bővítmény, aminek a célja, hogy kényelmesebbé tegye a Neptun új felületének és kezdőlapjának használatát.

## ✨ Funkciók
* **Sötét mód:** Kíméld a szemed a beépített, prémium sötét témával, amely az egész Neptun felületén (és immár az Unipoll vizsgáztató felületen is) működik!
* **Automata vizsgajelentkezés:** A vizsgajelentkezés oldalon bejelölheted a kiszemelt vizsgákat, és a bővítmény villámgyorsan, automatikusan rákattint a "Felvétel" gombra, amint az aktívvá válik. Ne maradj le a legjobb időpontokról!
* **Automata tárgyfelvétel és átirányítás:** Az Órarendtervező oldalon automatikusan rákattint a "Tárgy felvétele" gombra a megtervezett tárgyaidnál (a zárthelyiket kihagyja). Opcionálisan bejelentkezés után rögtön át is irányít a Tárgyfelvétel oldalra.
* **Egyedi háttér a kezdőlapon:** Lecseréli az alapértelmezett kék/lila felső sávot egy általad megadott képre, vagy egy letisztult, általad választott egyszínű háttérre (sötét módban is). Az üdvözlő szöveg színét és árnyékát a háttér fényességéhez igazítja, így világos és sötét háttéren egyaránt tökéletesen olvasható marad. Kép esetén az extension menüjében még finomhangolni is tudod a kép fókuszpontját!
* **Gyors Naptár gomb:** A felső sávba, a keresőmező mellé automatikusan bekerül egy "Naptár" gomb, mellyel egyetlen kattintással elérheted a hallgatói órarendet, anélkül, hogy a menüben kéne keresgélned.
* **Panelek automatikus kinyitása:** Unod már, hogy mindig kattintgatni kell a jegyeidhez vagy az üzeneteidhez? Ez a funkció a betöltés pillanatában rögtön lenyitja az összes összecsukott menüt a kezdőlapon (pl. *Vizsgák*, *Hírek*, *Eredmények*).
* **Turbó listabetöltő:** Amikor egy hosszú listát nézel (pl. hallgatók a kurzuson, felvett tárgyak, vizsgák), a Neptun elrejti őket egy „Továbbiak betöltése" gomb mögé. A script a háttérben gyorsan és láthatatlanul rákattint erre a gombra. Az automatikusan betöltendő elemek maximum számát te magad tudod szabályozni a kiegészítő beállításaiban (50, 100, 250 vagy 500 elem). Ha ennél is több kell, csak kattints rá te magad az oldal alján, és újra betöltődik az adott mennyiség!
* **Szerver infó a bejelentkezési oldalon:** A bejelentkezési képernyőn megmutatja a csatlakozott szerver nevét és a szabad helyek számát közvetlenül a nyelvválasztó mellett, így nem kell a láblécben keresgélned.
* **Lekérdezés-kezelő és IMSc összesítő:** A lekérdezések oldalon automatikusan megnyitja a szűrőpanelt, és a legördülő menüből választás után azonnal elküldi a szűrést — nem kell külön rákattintanod a „Lista szűrése" gombra. Az *IMSc pontjaim* lekérdezésnél félévenként és összesen is összegzi a megszerzett IMSc pontokat az oldal tetején (és jelez, ha még nincs betöltve az összes sor).
* **Pénzügyi összesítők (Számlák és Ösztöndíjak):** A *Számlák* oldalon összegzi az összes megjelenített számla értékét, az *Ösztöndíjak* oldalon pedig teljes és félévenkénti bontásban is mutatja a megszerzett ösztöndíjak összegét (mindkettőnél figyelmeztetéssel, ha a lista nem teljes).
* **Átlátható színezett táblázatsorok:** Lágy zöld, piros és kék háttérkiemelés a felvett/teljesített/sikertelen vizsgáknál, a teljesített tárgyaknál, az ösztöndíjaknál és a tranzakcióknál, világos és sötét módban egyaránt.
* **Verziószám és gyorslink:** Egy letisztult verziójelvény a Neptun láblécében és a bővítmény menüjében, melyre kattintva közvetlenül erre a GitHub oldalra jutsz.

## 🚀 Telepítés

### 🌐 Chrome / Edge / Brave / Chromium

1. **Töltsd le a kódot:** Klónozd a repót Git-tel, vagy kattints a zöld **"Code"** gombra az oldal tetején, és válaszd a **"Download ZIP"** opciót. Ha a ZIP-et választottad, csomagold ki egy mappába a gépeden (a `Neptun_tweaks` mappára lesz szükséged).
2. **Nyisd meg a Bővítményeket:** Írd be a böngésző címsorába, hogy `chrome://extensions/` (Edge esetén `edge://extensions/`), majd nyomj Entert.
3. **Fejlesztői mód bekapcsolása:** A jobb felső sarokban kapcsold be a **"Fejlesztői mód"** (Developer mode) kapcsolót.
4. **Bővítmény betöltése:** Kattints a bal felső sarokban megjelenő **"Kicsomagolt bővítmény betöltése"** (Load unpacked) gombra.
5. **Válaszd ki a mappát:** Válaszd ki azt a `Neptun_tweaks` mappát, ahova kicsomagoltad a letöltött fájlokat (ahol a `manifest.json` is található).

### 🦊 Firefox

Töltsd le és telepítsd a bővítményt közvetlenül a hivatalos Firefox Add-ons oldalról:
👉 **[Neptun Tweaks letöltése Firefoxra](https://addons.mozilla.org/en-US/firefox/addon/neptun-tweaks/)**

---
**Kész is vagy!** A bővítmény most már aktív. Csak lépj be a Neptunba, vagy frissítsd az oldalt!
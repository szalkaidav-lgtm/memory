## Fejlesztési megjegyzés

![AI támogatás](https://img.shields.io/badge/K%C3%B3d-AI_t%C3%A1mogat%C3%A1ssal-2563eb?style=flat-square)

A projekt koncepciója, a valós élethelyzeteken alapuló követelmények, a tesztelés és a hardveres kialakítás emberi tervezés eredménye; a HTML/CSS/JavaScript forráskód és a dokumentáció generatív AI támogatásával készült.

# Napi Óra és Gyógyszer Emlékeztető (Demencia-barát Kioszk Kijelző)

Emberközpontú, kognitívan tehermentesítő webes kijelző **súlyos demenciával élő, meggyengült beszédértésű, de olvasni még képes** idős hozzátartozó számára.  
A rendszer célja a napszakhoz és a napi rutinhoz kötött egyértelmű, feszültségmentes orientáció – elsősorban az éjszakai ébredésből adódó téves reggelizés és gyógyszerbevétel megelőzésére.

---

## Fő tervezési alapelvek

1. **Szigorúan jelen idejű, egyszerű üzenetek:** Nincs múlt vagy jövő idő (*„hamarosan”*, *„később”*), nincs számonkérés vagy bonyolult tagadás – csak az adott pillanatra vonatkozó, nyugodt tényközlés.
2. **Egész órás kijelzés:** A beteg felületén a percek nem jelennek meg (pl. `KEDD • ÉJSZAKA, 11 óra van`), miközben a háttérben az üzenetek akár félórás pontossággal is válthatnak.
3. **Színpszichológia és magas kontraszt:**
   - **Éjszaka (`20:00–04:00`):** Valódi fekete (`#000000`) AMOLED háttér meleg borostyánsárga szöveggel (nem vakít, védi a melatonintermelést és az alvást).
   - **Nappali nyugalom:** Szorongáskeltő piros helyett óránként változó kék árnyalatok (kora reggel és este sötétebb, délben világosabb).
   - **Gyógyszeridő:** Erős kontrasztú erdőzöld háttér egyértelmű pipa ikonnal és a rekeszes adagoló ellenőrzésére utaló rövid szöveggel.
   - **Klubnap / Esti átmenet:** Jól elkülönülő türkiz (klubnap) és lágy alkonyati (lefekvés előtti) téma.
4. **Offline-első (PWA) működés és hibavédelem:** Egyszeri megnyitás után internet nélkül is fut (`sw.js`). A távoli menetrend (`schedule.json`) csendben, oldal-újratöltés nélkül frissül a háttérben; hiba esetén az utolsó érvényes menetrend vagy a beépített vészhelyzeti tartalék fut tovább.
5. **Adatvédelem:** A rendszer sem a kódban, sem a távoli naplózásban nem tárol és nem küld személyes vagy egészségügyi adatot.

---

## Fájlszerkezet

```text
├── index.html               # A beteg számára megjelenő fő kijelző
├── editor.html              # Gondozói webes szerkesztő (nem elérhető a kijelzőről)
├── schedule.json            # Heti napirend (H–V), klub-tiltások, dátumkivételek
├── manifest.json            # PWA teljes képernyős Android telepítéshez
├── sw.js                    # Service Worker (offline gyorsítótárazás)
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
├── css/
│   ├── main.css             # Elrendezés, Galaxy A51 fekvő optimalizálás, OLED eltolás
│   ├── themes.css           # Összes szín, AMOLED éjszakai mód és óránkénti árnyalatok
│   ├── testMode.css         # Tesztüzemmód vezérlőpult stílusa
│   └── editor.css           # Gondozói szerkesztő stílusa
└── js/
    ├── config.js            # Rendszerkapcsolók, szinkronizálási idők, telemetria URL
    ├── app.js               # Fő vezérlő és ébredési képernyő-visszaállító
    ├── timeService.js       # Egész órás magyar időformázás és napszakok
    ├── scheduleService.js   # Háttérbeli schedule.json szinkronizálás + localStorage cache
    ├── scheduleEngine.js    # Napi ütemezés, klub- és dátumkivételek kiértékelése
    ├── uiRenderer.js        # DOM frissítés, Lucide ikonok (+ offline SVG tartalék)
    ├── kioskGuard.js        # Wake Lock ébrentartás, OLED Pixel Shift, érintés/Vissza védelem
    ├── telemetryService.js  # Óránkénti eszközállapot-naplózás (Google Táblázatba)
    ├── testMode.js          # Szimulált idő/dátum tesztelő (?teszt=1)
    └── editor.js            # Gondozói szerkesztő, 24 órás ellenőrző és GitHub API mentés
```

---

## Használat és funkciók

### 1. Beteg kijelző (`index.html`)
* Normál megnyitásakor semmilyen gomb, menü vagy zavaró elem nem látható.
* **Ikonok:** Név alapján használható bármelyik [Lucide ikon](https://lucide.dev/icons/categories#accessibility) (beépített offline tartalék SVG-vel).
* **OLED beégés elleni védelem:** A képernyő tartalma 3 percenként láthatatlanul elmozdul ±4–6 pixelt (`kioskGuard.js`), éjszaka pedig `#000000` fekete hátteret használ.

### 2. Gondozói szerkesztő (`editor.html`)
* Külön oldalon nyitható meg a gondozók telefonjáról/gépéről.
* **Funkciók:**
  * A hét minden napja (`Hétfő–Vasárnap`) külön szerkeszthető, félórás lépésközzel.
  * *„Másolás minden hétköznapra (H–P)”* és *„Időrendbe rendezés”* gombok.
  * Beépített **24 órás ellenőrző** (jelez, ha üres lyuk vagy átfedés marad a napban).
  * **„Klub zárva” dátumok** (pl. ünnepnapokon hétköznap is az itthoni pihenős üzenet jelenik meg).
  * **Teljes szüneteltetés dátumai** (elutazás/kórház esetére).
  * Opcionális **„Már bevettem”** gomb és a nyomás utáni képernyő testreszabása.
  * **Mentés:** `.json` letöltés / vágólapra másolás, vagy 1-kattintásos mentés GitHubra (a böngészőben helyben tárolt, repóra korlátozott Fine-grained Personal Access Tokennel).

### 3. Tesztüzemmód (`?teszt=1`)
* Az URL végére illesztve (`index.html?teszt=1`) megjelenik egy alsó tesztsáv.
* Lehetővé teszi dátum és félórás időpontok szimulálását, 24 órás gyorslejátszást, a `schedule.json` azonnali újratöltését, valamint az eszközállapot-napló tesztküldését.

### 4. Eszközállapot-naplózás (Google Táblázat)
* A `telemetryService.js` óránként elküldi egy Google Apps Script végpontra:
  `Időbélyeg | Eszköz ID | Állapot | Akkumulátor (%) | Töltés | Aktív üzenet | Verzió`
* Segítségével a gondozók távolról ellenőrizhetik, hogy a kijelző online van-e és megfelelően tölt-e.

---

## Ajánlott hardver és beállítás (Samsung Galaxy A51 – Android 13 / One UI 5.1)

A projektet fekvő módú **Samsung Galaxy A51** készülékre optimalizáltuk (tiszta, vízjel- és root-mentes kioszk beállítással):

1. **PWA telepítés:** Bejelentkezett Google Play fiók mellett Chrome-ból az **„Alkalmazás telepítése”** opcióval telepítve (teljes képernyő, címsor nélkül).
2. **Akkumulátor- és fényerő-védelem:**
   * A telefon beállításaiban az **Akkumulátor védelme** (85%-os töltési korlát) bekapcsolva.
   * A töltő elé **időzítő konnektor** kötve (napi több rövid töltési ciklus, elkerülve a 0–24-es túlmelegedést).
   * **90°-os (L-alakú) USB-C kábel** a tokhoz rögzítve (tehermentesítés kicsúszás ellen).
   * Samsung **Módok és Rutinok**: nappal 45–55% fényerő, éjjel (`20:00–04:00`) 5–10% fényerő + Szemkímélő mód.
   * *Beállítások → Alkalmazások → Chrome → Akkumulátor* átállítva **Nem korlátozott** módra.
3. **Kioszk-zár (fizikai gomb + érintés tiltása):**
   * PIN-kódos képernyőzár kikapcsolva (ne záródhasson ki a beteg).
   * Samsung **Interakcióvezérlés** (*Beállítások → Kisegítő lehetőségek → Ügyesség és interakció → Interakcióvezérlés*) aktiválva **„Teljes képernyő blokkolása”** módban (időkorlát nélkül). Ez letiltja az érintést, az alsó navigációs gombokat, az értesítési sávot és a fizikai képernyőzár gombot is. Feloldás kizárólag az *Oldalsó gomb + Hangerő Fel* együttes megnyomásával lehetséges.

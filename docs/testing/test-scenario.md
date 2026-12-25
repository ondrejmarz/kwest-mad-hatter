# Testovací scénář

Ruční end-to-end test celé hry na třech zařízeních. Prochází aplikaci tak, jak ji používá skupina:
vstup, založení postav, příprava katalogu a šest herních kol, každé zakončené vyhodnocením. Kroky na
sebe navazují, proto je neprohazuj a nepřeskakuj. Pozdější kola počítají se stavem z předchozích,
hlavně se zůstatky mincí.

Pouštěj ho po každém vydání, které mění herní logiku nebo obrazovky. Na drobné opravy stačí
[rychlá verze](#rychlá-verze-smoke-test). Celý průchod trvá zhruba hodinu a půl.

Tlačítka a volby jsou **tučně**, texty, které má aplikace ukázat, jsou v „uvozovkách“. Kroky mají
čísla (např. **K2.6**), aby šlo chybu nahlásit jako „padá v K2.6“.

## Zařízení a postavy

|       | Zařízení | Prohlížeč     | Postava | PIN  | Role                   |
| ----- | -------- | ------------- | ------- | ---- | ---------------------- |
| **A** | Android  | Chrome        | Adam    | 1111 | hráč                   |
| **B** | iPhone   | Safari        | Bára    | 2222 | hráč                   |
| **C** | Windows  | Chrome / Edge | Cyril   | 3333 | hráč **a** organizátor |

Organizátorem je C, protože import katalogu znamená kopírovat řádky z tabulky, a to jde nejlíp na
počítači.

## Příprava

1. Nasaď verzi, kterou chceš testovat, a poznamenej si její číslo (build ho tvoří jako
   `RRRR.MM.DD.HHmm`).
2. Založ **novou skupinu**, na každý průchod novou, např. s id `test-20260926`. Buď v aplikaci
   jako správce, nebo ručně v konzoli:
   - **V aplikaci** projdi na C [Správu aplikace](#správa-aplikace) (S.1 až S.6): testovací katalog
     nahraješ do knihovny a skupinu založíš průvodcem s výběrem podle kategorií. Skupina pak nemá
     kód organizátora a C se v kroku 3.1 stane organizátorem pozvánkou.
   - **V konzoli** (bez účtu správce) založíš prázdnou skupinu. Krok 3.6 pak začni až importem,
     který ukáže „Náhled: 15 nových, 0 úprav“ (v 3.7 „5 nových“), a kroky Z.24, Z.25 a Z.27 vynech:
   - dokument `turnuses/test-20260926` s poli `name` (string, např. „Test 26. 9.“), `slug`
     (string, stejné jako id), `archived` = `false`, `currentDay` = `1`, `dayLocked` = `false`,
     `publicProfiles` = `false`, `startingCoins` = `0`, `failPenalty` = `100`, `noPickPenalty` =
     `100`, `allowNegativeBalance` = `true`, `maxActiveRewardsPerPlayer` = `1`,
     `maxActivePunishesPerPlayer` = `1`, `allowTaskSwitch` = `true`, `currentDayCategories` a `nextDayCategories` (prázdná pole).
     Čísla zadej jako typ `number`, ne `string`. Na hodnotách nezáleží, v kroku 3.2 je
     organizátor přepíše. (V kódu se kolu říká `day`, proto `currentDay` a `dayLocked`.)
   - dokument `turnuses/test-20260926/private/config` s poli `playerCode` (např. `TEST1`) a
     `adminCode` (např. `ADMTEST1`).
3. Na C otevři testovací data [`tasks.tsv`](tasks.tsv) (15 úkolů) a [`rewards.tsv`](rewards.tsv)
   (5 odměn). Budeš je kopírovat do importu.
4. Pokud si zařízení pamatuje jinou skupinu a rovnou do ní skočí, odejdi z ní ikonou vlevo v
   hlavičce.

### Tahák: zůstatky mincí

Pro test platí: počáteční mince 100, pokuta za nesplnění 50, pokuta za kolo bez úkolu 30. Úkol
vynese `80 + 20 × obtížnost`, takže obtížnost 1 dá 100 a obtížnost 4 dá 160.

| Po kroku                 | Adam (A) | Bára (B) | Cyril (C) |
| ------------------------ | -------: | -------: | --------: |
| 3.3 schválení            |      100 |      100 |       100 |
| K1.14 vyhodnocení kola 1 |      200 |      220 |       240 |
| K2.12 bonus +40          |      240 |      260 |       280 |
| K2.17 vyhodnocení kola 2 |      290 |      260 |       150 |
| K3.6 vyhodnocení kola 3  |      410 |      280 |       270 |
| K4.5 vyhodnocení kola 4  |      560 |      430 |       390 |
| K5.6 vyhodnocení kola 5  |      360 |      280 |       250 |
| K6.10 vyhodnocení kola 6 |      380 |      380 |       170 |
| Z.2 test podlahy         |      380 |      380 |         0 |
| Z.21 schválený návrh     |      400 |      380 |         0 |

Když se po vyhodnocení zůstatek liší, zastav se a zjisti proč. Další kola na něm stojí.

---

## Správa aplikace

Jen když skupinu zakládáš v aplikaci. Potřebuješ účet Google zapsaný jako správce (README, „Firebase
project setup“). Všechno na C, ještě před Fází 0.

- [ ] **S.1** · C — Na úvodní obrazovce stiskni a 3 s drž název aplikace v hlavičce.
  - Otevře se „Správa aplikace“ se šipkou zpět a kartou **Přihlásit se přes Google**. Šipka vrátí
    na úvodní obrazovku.
  - Volitelně v anonymním okně prohlížeče s účtem, který správce není: po přihlášení „Tenhle účet
    není správce“, „Přihlášen jako …“, uid a **Zkopírovat uid**, ale žádný návod, jak se
    správcem stát.
- [ ] **S.2** · C — **Přihlásit se přes Google** účtem správce.
  - Pod nadpisem hned sekce „Skupiny“, bez úvodního textu a bez „Přihlášen jako …“. Nadpis je
    stejně velký jako „Na jaké dobrodružství se vydáš?“ na úvodní obrazovce. Odkaz **Nová
    skupina** nad kartou se všemi skupinami, i skrytými, každá s adresou, počtem organizátorů a
    štítkem „Otevřená“ nebo „Skrytá“.
  - Pod ní sekce „Knihovna“ s řádky **Úkoly** a **Odměny**, každý s počtem, a **Import z tabulky**.
  - Zpět na úvodní obrazovce má sekce „Aplikace“ nový poslední řádek **Správa aplikace**, pod
    **O aplikaci**.
- [ ] **S.3** · C — Knihovna → **Import z tabulky**: obrazovka „Import do knihovny“ → **Úkoly** →
      vlož celý `tasks.tsv`.
  - V prázdné knihovně „Náhled: 15 nových, 0 úprav“ → **Naimportovat** → „Hotovo: 15 nových, 0
    úprav.“ Má-li knihovna úkoly z minulého průchodu, ukáže „0 nových, 0 úprav“: řádek, který nic
    nemění, nic nepřepíše. Po kroku Z.24 minulého průchodu jsou to „0 nových, 2 úprav“ (S1 a S4),
    import je vrátí podle tabulky. Počty v dalších krocích platí pro knihovnu jen s testovacími
    daty.
  - Vlož to samé znovu: „Náhled: 0 nových, 0 úprav“.
  - **Odměny** → vlož `rewards.tsv` → „Náhled: 5 nových, 0 úprav“ (nebo 0 nových) →
    **Naimportovat**.
- [ ] **S.4** · C — Šipkou zpět a v Knihovně **Úkoly**.
  - „Úkoly v knihovně“ se šipkou zpět a **+**, pod tím hledání a výběr kategorie a obtížnosti.
    Karty vypadají jako ve hře: S1 má +100 a pruh obtížnosti, P1–P4 chip „Dvojice“.
  - Hledej „schody“: zbude S4. Hledání vyčisti, kategorie **Dvojice** nechá P1–P4. Kategorii vrať
    na všechny a **Obtížnost 4** nechá G2 a S6. Filtry vrať.
  - Ťukni na S1: nabídka s celým popisem, chipem „Verze …“ a **Upravit úkol**. Zavři ji.
- [ ] **S.5** · C — Šipkou zpět a v Skupinách **Nová skupina**: obrazovka „Nová skupina“ a pod
      nadpisem kroky „1. Základ 2. Nastavení 3. Úkoly 4. Odměny 5. Shrnutí“, Základ zvýrazněný.
  - Napiš název „Test 26. 9.“: adresa se sama vyplní `test-26-9`. Přepiš adresu na adresu některé
    existující skupiny → **Pokračovat**: „Tuhle adresu už má jiná skupina.“
  - Adresa `test-20260926`, kód přepiš na `ab` (pole ho zvětší na `AB`): „Kód musí mít aspoň 4
    znaky.“ Pak `TEST1` → **Pokračovat**.
  - Nastavení: nahoře řádek **Zkopírovat ze skupiny…**, pod ním nastavení. Nech, jak je (100, 50,
    30, 1, 1, záporný zůstatek a měnění úkolů zapnuté, veřejné profily vypnuté) → **Pokračovat**.
  - Úkoly: „Úkoly z knihovny“, vpravo „0 / 15“, pilulky **Vše**, **Podle kategorií** a **Po
    jednom**. Podle kategorií jsou nahoře Jednotlivci 9, Dvojice 4, Skupiny 2, pod nimi štítky
    Hlava, Pohyb, Spolupráce a Tým. Zaškrtni **Jednotlivci** a **Dvojice**: „13 / 15“ a dole
    „Vybráno: 13 úkolů“. Hlava, Pohyb i Spolupráce mají fajfku samy, Skupiny a Tým ne.
  - **Po jednom**: hledej „G1“, ťukni na něj („14 / 15“) a zase zpátky („13 / 15“) →
    **Pokračovat**.
  - Odměny: **Vše** → „5 / 5“, „Vybráno: 5 odměn“. Druhé ťuknutí na **Vše** vybere zase nic,
    třetí všech pět → **Pokračovat**.
  - Shrnutí: Název, Adresa, Kód, „Úkoly 13 úkolů“, „Odměny 5 odměn“ a „Skupina bude zatím
    skrytá…“. Šipka zpět vede krokem zpět a výběr zůstal. → **Založit skupinu**.
  - Chvíli „Zakládám skupinu…“, pak „Skupina Test 26. 9. je založená a zatím skrytá…“,
    „Zkopírováno: 13 úkolů a 5 odměn.“ a pod tím
    velký osmiznakový kód pozvánky, „Platí do …“ (zítra ve stejnou dobu), **Zkopírovat kód** a
    **Sdílet odkaz** (nebo **Zkopírovat odkaz**). Kód si opiš na krok 3.1 → **Hotovo** vrátí na
    Správu aplikace.
- [ ] **S.6** · C — Nová skupina je v seznamu se štítkem „Skrytá“ a „test-20260926 · Organizátoři:
      0“. Na úvodní obrazovce v „Skupinách“ není.
  - Ťukni na ni: nabídka se štítkem „Skrytá“ a adresou, pod tím **Organizátoři: 0**, **Nová
    pozvánka organizátora** a **Vypnout kód organizátora**, po mezeře zvlášť **Otevřít hráčům**.
    Žádný vysvětlující text pod tím není.
  - **Organizátoři: 0** otevře samostatnou stránku se šipkou zpět: „Skupina zatím nemá žádného
    organizátora.“ a pod tím „Nepoužité pozvánky“ s kódem ze S.5 a **Zrušit**. Šipka vrátí na
    Správu aplikace. Stejně **Nová pozvánka organizátora** a **Vypnout kód organizátora**: každá
    je stránka se šipkou zpět, ne další dialog.
  - **Otevřít hráčům**: štítek se změní na „Otevřená“ a poslední řádek na **Archivovat**. Na
    úvodní obrazovce je skupina v „Skupinách“.

## Fáze 0 — Před vstupem: instalace a vzhled

- [ ] **0.1** · všichni — Otevři adresu aplikace.
  - Jedna stránka bez lišty dole. Nahoře vlevo název aplikace velkým písmem, vpravo verze a ©.
    Pod nimi banner pro instalaci, „Na jaké dobrodružství se vydáš?“, sekce „Skupiny“ se
    seznamem skupin a sekce „Aplikace“: Jazyk, **Pravidla hry**, **Nainstalovat aplikaci** a
    **O aplikaci**.
  - Odroluj dolů. Co mizí nahoře, se rozmaže a vytratí, nesekne se. Dokud je pod tím ještě
    obsah, stejně se rozmazává i spodní okraj.
  - **O aplikaci** otevře stránku se šipkou zpět a nadpisem „O aplikaci“: popis aplikace, sekce
    „Co umí“ s kartičkami „Nainstaluj si ji“ a „Světlý i tmavý režim“ a sekce „Kontakt“ s odkazem
    **GitHub Projekt**. Šipka vrátí na úvodní stránku.
  - **Pravidla hry**: šipka zpět a nadpis „Pravidla hry“, pod ním zkratky sekcí a karty s
    pravidly. Zkratka **Rezervace** posune stránku na sekci „Rezervace na příští kolo“.
  - Ťukni na „Když o stejný úkol stojí víc hráčů, dostane ho chudší.“ Otevře se „Pravidlo
    chudšího“ s příkladem a dole „Souvisí“. Odkaz **Skupinové úkoly** přepne dialog na jiné
    pravidlo. Dole na stránce stojí „Pravidla odpovídají hře ke dni …“ s datem. Šipka zpět
    vrátí na úvodní stránku.
- [ ] **0.2** · všichni — Nainstaluj aplikaci ještě **před** vstupem do skupiny. Na iPhonu má
      aplikace na ploše vlastní úložiště, oddělené od Safari. Kdo vstoupí v Safari a teprve pak
      nainstaluje, je v nainstalované aplikaci nové zařízení.
  - A: banner „Přidej si aplikaci na plochu“ → **Nainstalovat** → objeví se systémové okno Chromu →
    nainstaluj a spusť z plochy. Banner už tam není.
  - B: banner → **Jak na to** → návod pro Safari → přidej na plochu a spusť. Volitelně otevři odkaz
    v Chromu na iPhonu, návod má varovat „Otevři odkaz v Safari…“.
  - B v nainstalované aplikaci: název aplikace i verze nahoře jsou ostré, ne rozmazané pod
    stavovým řádkem.
  - C: **Nainstalovat** v Chromu nebo Edgi → aplikace se otevře ve vlastním okně.
  - Zbytek testu dělej na A a B v nainstalované aplikaci.
- [ ] **0.3** · A, B — Přepni telefon do tmavého režimu.
  - Aplikace ztmavne. Na iPhonu jsou u výběrových polí vidět šipky. Pak přepni zpátky.
- [ ] **0.4** · A nebo B — V prohlížeči (ne v nainstalované aplikaci) otoč telefon naležato.
  - Zobrazí se obrys telefonu s logem aplikace, který se sám otáčí na výšku, pod ním „Otoč telefon
    na výšku“ a „Hraje se na výšku, všechno tam na tebe čeká.“
  - Otoč ho zpátky a zase naležato a na výšku: úvodní stránka sedí jako předtím a jde
    vyscrollovat až k nadpisu.
  - Na Androidu otoč telefon vzhůru nohama a chvilku počkej: „Vzhůru nohama?“ a „Takhle se úkoly
    plní těžko. Otoč telefon zpátky.“, napsané tak, aby se dalo přečíst. Na iPhonu se nic nestane,
    ten otočení vzhůru nohama stránce neprozradí.
- [ ] **0.5** · kdokoli — Přepínačem jazyka v sekci „Aplikace“ zkus CS → EN → DE a zase CS.
  - Texty rozhraní se přeloží celé, včetně pravidel. Názvy skupin zůstanou, jak je organizátor
    napsal.

## Fáze 1 — Vstup do skupiny

- [ ] **1.1** · všichni — Sekce **Skupiny** na úvodní stránce.
  - V seznamu je testovací skupina a vlevo u ní zámek: tohle zařízení v ní ještě nebylo, takže
    bude chtít kód. Skupina, ve které zařízení už je, má místo zámku ikonu vstupu (šipku do
    dveří) a pustí dovnitř bez kódu.
- [ ] **1.2** · A — Ťukni na skupinu, zadej špatný kód a dej **Vstoupit**.
  - Pozadí za dialogem je ztmavené a rozostřené.
  - „Neplatný kód. Zkus to znovu.“
  - Se správným hráčským kódem se otevře **Nástěnka** a zespodu vyjede lišta s pěti ikonami:
    **Nástěnka**, **Úkoly**, **Odměny**, **Hráči**, **Profil**. Lišta se vznáší nad spodním
    okrajem, od krajů má stejný odstup jako karty, má zaoblené rohy a obsah pod ní je trochu vidět.
    Karty a dialogy mají stejně kulaté rohy jako lišta. Všechno uvnitř karty nebo dialogu
    (tlačítka, pole, štítky, vnitřní karty, výběr hráčů) má jeden menší poloměr, všude stejný.
    Nízký štítek tak vypadá jako ovál. Kruhy jsou jen kulatá ikonová tlačítka, třeba **+**.
    Ikona Nástěnky je zabarvená a nad ní je krátká čára. Žádná hlavička, každá obrazovka začíná
    svým nadpisem.
  - Na Nástěnce je jen „Současné kolo“ se dvěma dlaždicemi nad sebou, „Současné kategorie“ a
    „Příští kategorie“, obě „Zatím nic“. Na Hráčích „Zatím tu nejsou žádní hráči.“, na Odměnách „Zatím žádné
    odměny.“
- [ ] **1.3** · B, C — Vstupte do skupiny hráčským kódem. Organizátorem se C stane až v 3.1.
  - B: nadpis „Nástěnka“ je ostrý, nic nahoře není rozmazané. Lišta dole sedí nad proužkem pro
    návrat na plochu a nepřekrývá ho.
- [ ] **1.4** · A — **Profil**.
  - „Nemáš vybranou postavu“, „Vyber si postavu mezi hráči.“ Tlačítko **Přejít na hráče** přepne
    na Hráče.
  - Pod Statistikami a Historií sekce „Aplikace“: Jazyk, **Pravidla hry**, **Nainstalovat
    aplikaci** (jen mimo nainstalovanou aplikaci) a **O aplikaci**, stejně jako na úvodní stránce.
    Pod ní samostatná karta bez nadpisu s červeným **Odejít ze skupiny** a úplně dole verze.
  - **Pravidla hry** otevřou pravidla se šipkou zpět a nadpisem „Pravidla hry“, žádná ikona dole
    nesvítí a čára nad ikonami zmizí. Šipka vrátí na Profil. **O aplikaci** se otevře stejně:
    nadpis „O aplikaci“, žádná ikona nesvítí, šipka i systémové zpět vrátí na Profil.
- [ ] **1.5** · A — Aplikaci úplně zavři a spusť znovu.
  - Otevře se rovnou ve skupině, bez kódu.
- [ ] **1.6** · A — Přejížděj prstem po obsahu doleva a doprava.
  - Obrazovka jede s prstem a trochu bledne. Po krátkém tahu se plynule vrátí. Po delším tahu
    nebo rychlém švihnutí odjede dál stejným směrem a stejnou rychlostí a další záložka připluje
    z druhé strany, bez cuknutí a bez odskoku. Na první a poslední záložce jde obrazovka jen
    kousek s odporem a vrátí se.
  - Záložky se přepínají ve stejném pořadí jako na liště a čára nad ikonou plynule přejede na
    novou. Každá se otevře nahoře, i když byla předchozí odrolovaná.
  - Na delší obrazovce odroluj dolů. Co mizí nahoře, se rozmaže a vytratí. Dole kolem lišty se
    obsah rozmazává, dokud je co rolovat, a konec obrazovky se dá vyrolovat nad lištu.
- [ ] **1.7** · A — Zpět na Androidu (tlačítko i gesto).
  - Ťukni postupně na Úkoly, Odměny a Hráče. Zpět vrátí na Nástěnku, ne na předchozí záložku.
    Swipem je to stejné.
  - Profil → **Pravidla hry** → ťukni na pravidlo, které otevře dialog. Zpět zavře dialog a
    pravidla zůstanou. Další zpět vrátí na Profil, další na Nástěnku a na Nástěnce zpět aplikaci
    zavře. Šipka vlevo od nadpisu pravidel vede taky na Profil a zpět pak na Nástěnku.
  - Dialog zavřený křížkem nebo ťuknutím vedle nenechá v historii nic: další zpět jde rovnou o
    obrazovku dál.

## Fáze 2 — Postavy

- [ ] **2.1** · A — **Hráči** → **+** → „Nový hráč“.
  - Otevře se samostatná obrazovka se šipkou zpět a nadpisem „Nový hráč“. V liště dole dál svítí
    Hráči. Šipka i systémové zpět vrátí na Hráče, pak **+** znovu.
  - S prázdným jménem **Přidat** ukáže „Zadej jméno.“
  - Jméno „Adam“ a PIN `12`: „PIN musí být 4 číslice.“
  - S PINem `1111` se obrazovka zavře a Adam se objeví všem v sekci „Čeká na schválení“, šedě a bez
    tlačítek (zatím tu není organizátor).
- [ ] **2.2** · B, C — B založí Báru (PIN 2222), C Cyrila (3333) a navíc postavu „Omyl“ (0000).
  - C nejdřív zkusí jméno „ádam“: „Tohle jméno už má jiná postava.“ Velikost písmen ani
    diakritika jména neodliší.
  - B: když ťukneš do textového pole, stránka se nepřiblíží.
- [ ] **2.3** · všichni — Zkus ťuknout na čekající postavu.
  - Nic se neotevře. Čekající postavu si nejde vzít.

## Fáze 3 — Organizátor, nastavení a katalog

- [ ] **3.1** · C — Stiskni a 3 s drž nadpis „Nástěnka“ (na PC drž tlačítko myši).
  - Otevře se „Přístup organizátora“ s textem „Kód organizátora nebo jednorázová pozvánka.“ Se
    špatným kódem **Odemknout** ukáže „Kód neplatí. Pozvánka mohla vypršet nebo
    ji už někdo použil.“
  - Zadej kód organizátora (`adminCode`, skupina z konzole) nebo kód pozvánky ze S.5 (skupina z
    aplikace). Pak
    přibudou na Nástěnce v „Současném kole“ tlačítka **Kategorie** a **Vyhodnotit
    kolo** a pod nimi sekce „Ankety“ s odkazem **Nová anketa** a „Zatím tu není žádná anketa.“
    Na Profilu je nad „Aplikací“ nová sekce „Organizátor“ ze tří karet bez nadpisů: **Import z
    tabulky**, **Aktualizace z knihovny**, **Změnit kód skupiny** a **Nastavení skupiny**, pak
    samotné **Mince více hráčům**, pak **Seznam organizátorů**, **Pozvat organizátora** a červené
    **Rezignovat na organizátora**. Každá položka kromě poslední se otevře na samostatné obrazovce
    se šipkou zpět, Profil v liště dál svítí. Na Úkolech a Odměnách je vpravo v řádku nadpisu
    jedna průsvitná kapsle, vysoká jako lišta dole, s knihou a **+**. Na Hráčích je vpravo kulaté
    **+**, plus přesně uprostřed (i na iPhonu), a u čekajících postav **Zamítnout** /
    **Schválit**. Žádná karta nemá tužku.
  - Nástěnka má u ikony číslo a nahoře v „Čeká na tebe“ stojí „Čekají na schválení: Adam, Bára,
    Cyril, Omyl“ se **Skrýt** a **Zobrazit hráče**, které přepne na Hráče. Nadpis sekce nemá číslo
    ani barevný rámeček.
  - A a B nic z toho nevidí.
- [ ] **3.2** · C — Profil → Organizátor → **Nastavení skupiny**. Musí to být **před**
      schválením hráčů, protože počáteční mince se připisují v okamžiku schválení.
  - Nastav: Počáteční mince **100**, Pokuta za nesplnění **50**, Pokuta bez úkolu **30**,
    Maximální počet odměn pro hráče během jednoho kola **1**, Maximální počet, kolikrát hráč může
    být zvolen jako terč během jednoho kola **1**, ✓ Povolit záporný zůstatek, ✓ Lze měnit probíhající úkoly, ☐ Veřejné
    profily → **Uložit**. Obrazovka se zavře a jsi zpátky na Profilu.
  - Po znovuotevření jsou hodnoty uložené.
- [ ] **3.3** · C — **Schválit** Adama, Báru a Cyrila, **Zamítnout** Omyl.
  - Všichni: Omyl zmizel. Tři karty mají **100** mincí a chipy „Nemá úkol“ a „Nemá rezervaci“.
  - C: připomínka „Čekají na schválení“ zmizela a s ní celé „Čeká na tebe“ i číslo u Nástěnky.
- [ ] **3.4** · A — Ťukni na Adama.
  - Otevře se nabídka: nahoře karta Adama se 100 mincemi, pod ní jediná akce **Přihlásit se k
    postavě**. Zvol ji: samostatná obrazovka „Přihlásit se k postavě“ s textem „Zadej PIN a
    přihlas se jako Adam…“. PIN `9999` ukáže „Špatný PIN.“
  - `1111` → **Přihlásit se**: obrazovka se zavře a na Hráčích je Adam nahoře, zvýrazněný a s
    chipem „Ty“, ale jen na A. Zpět z Hráčů vede na Nástěnku, ne do nabídky ani na PIN.
  - B si stejně vezme Báru (2222) a C Cyrila (3333).
  - Nástěnka je zatím bez čísla. Na probíhající kolo není otevřená žádná kategorie, takže
    připomínka „Nemáš úkol na probíhající kolo“ ještě nemá smysl. V „Kdo co dělá“ jsou Adam, Bára
    a Cyril na jednom řádku s „Bez úkolu“.
  - **Profil**: karta postavy a v ní „Tvoje rezervace na příští kolo“ „Zatím žádná“. Pod ní
    Statistiky samé nuly a Historie „Zatím žádné transakce.“ Nadpisy obou sekcí i odkazy
    **Zobrazit více** stojí nad kartou, ne v ní. Pod Historií je sekce „Postava“: „Přihlášená
    zařízení“ 1, **Změnit PIN** a červené **Odpojit postavu od tohoto zařízení**. Pak „Aplikace“
    a pod ní samostatně **Odejít ze skupiny**.
- [ ] **3.5** · C — Ťukni na Báru → **Přihlásit se k postavě** → PIN 2222.
  - C má teď „Ty“ u Báry a Cyril ho ztratil. Jedno zařízení drží jednu postavu.
  - B má Báru pořád. Jedna postava může být na víc zařízeních. B, Profil: „Přihlášená zařízení“ 2.
  - C se vrátí na Cyrila (3333). Na B se nic nezmění.
  - C ťukne na svou kartu: v nabídce není **Přihlásit se k postavě** (tu postavu už má), jsou tam
    **Přidat nebo odebrat mince**, **Historie mincí**, **Upravit postavu** a **Přístup k postavě**.
    A na své kartě vidí jen **Historii mincí**, na cizí jen **Přihlásit se k postavě**. Nabídku
    zavři.
- [ ] **3.6** · C — **Úkoly**: v kapsli vedle nadpisu je vlevo kniha **Přidat z knihovny** (A ani B
      ji nemají). Otevře samostatnou obrazovku „Přidat z knihovny“, Úkoly v liště dál svítí.
  - Vpravo „0 / 2“. **Po jednom** ukáže 13 úkolů zašedlých s „Ve skupině“, nejdou zaškrtnout.
    **Podle kategorií**: Jednotlivci a Dvojice jsou zašedlé, zaškrtni **Skupiny** → „Vybráno: 2
    úkoly“ → **Přidat 2 úkoly**. Obrazovka se zavře a na Úkolech jsou i G1 a G2.
  - **Profil** → **Import z tabulky** (samostatná obrazovka) → **Úkoly** → vlož celý `tasks.tsv`.
    Ukáže se „Náhled: 0 nových, 15 úprav“. **Naimportovat** → „Hotovo: 0 nových, 15 úprav.“
  - Všichni vidí na Úkolech 15 úkolů, žádný dvakrát. P1–P4 mají chip „Dvojice“, G1 „Skupina
    (3–4)“, G2 „Skupina (4–6)“. Karty úkolů vypadají jako karty odměn, obtížnost je pruh u
    pravého okraje, plněný zdola: S1 má +100 a pruh plný z jedné šestiny, S6 +160 a ze čtyř.
- [ ] **3.7** · C — Import → **Odměny** → vlož `rewards.tsv`.
  - Ukáže se „Náhled: 0 nových, 5 úprav“ → **Naimportovat**.
  - Pět odměn a každá má chip formy (Odměna / Trest pro někoho / Trest pro všechny).
- [ ] **3.8** · C — Ťukni na **S4 Schody**.
  - Nabídka ukáže úkol celý, s popisem, „Tahle kategorie není v příštím kole otevřená.“ (kategorie
    se otevírají až v kolech) a **Upravit úkol**. Ta otevře samostatnou obrazovku, Úkoly v liště
    dál svítí. Obtížnost **1**.
  - Formulář ukazuje „Podle obtížnosti: +100“. Po **Uložit** jsi zpátky v seznamu na stejném
    místě a S4 má +100 a pruh plný z jedné šestiny.
- [ ] **3.9** · C — **P3 Tandem** → **Upravit úkol**, ✓ **Ruční mince**, Odměna **150** →
      **Uložit**.
  - P3 má +150. Po znovuotevření je Ruční mince pořád zaškrtnuté.
- [ ] **3.10** · C — **+** na Úkolech otevře obrazovku „Nový úkol“.
  - Bez názvu **Uložit** ukáže „Zadej název.“
  - Vyplň: Název „H4 Origami“, Popis „Poskládej z papíru zvířátko.“, Štítky „Hlava|Head|Kopf“,
    Obtížnost 2, Min. hráčů 1, Max. hráčů 1. Ukáže se „Podle obtížnosti: +120“ → **Uložit**.
  - Úkolů je 16 a H4 má chip „Hlava“.
- [ ] **3.11** · C — **R1 Dezert navíc** → **Upravit odměnu**, Cena **50** → **Uložit**.
- [ ] **3.12** · C — **+** na Odměnách.
  - Vyplň: „R6 Nosič batohu“, „Vybraní hráči ponesou na výletě batoh.“, Cena 90, Forma **Trest
    pro někoho**. Objeví se Min. terčů / Max. terčů, dej **1** a **2** → **Uložit**.
- [ ] **3.13** · A — Řazení a filtry.
  - Úkoly: **Nejtěžší** dá nahoru úkoly s obtížností 4 (G2, S6). Filtr **Dvojice** nechá P1–P4,
    **Skupiny** G1 a G2, **Hlava** H1–H4.
  - Odměny: filtr **Trest pro někoho** nechá R4 a R6.
  - Zavři a spusť aplikaci. Řazení i filtry zůstaly. Pak vrať **Abecedně A–Z** a všechny
    kategorie/formy.
  - B: při rolování dlouhého seznamu odjede nadpis se seznamem a lišta dole zůstává na místě.
- [ ] **3.14** · C — **Nástěnka** → u Anket **Nová anketa** (samostatná obrazovka, Nástěnka v
      liště dál svítí).
  - Bez otázky **Vytvořit** ukáže „Napiš otázku.“ S jedinou vyplněnou možností „Anketa potřebuje
    aspoň 2 možnosti.“
  - Otázka „Kam pojedeme na výlet?“, popis „Celodenní výlet ve čtvrtek.“, možnosti Hory, Voda a
    přes **Přidat možnost** Les. Odebírací křížek u možnosti je ikona přesně uprostřed. Nech ✓
    **Anonymní**, bez konce hlasování → **Vytvořit**. Obrazovka se zavře.
  - Druhá anketa: „Co si dáme k večeři?“, možnosti Pizza, Těstoviny, Guláš, ✓ **Více odpovědí**,
    ☐ **Anonymní** → **Vytvořit**.
- [ ] **3.15** · všichni — Ankety na **Nástěnce**.
  - A: pod „Současným kolem“ sekce „Ankety“ s kartou „Co si dáme k večeři?“, chipy „Veřejná“ a
    „Více odpovědí“ (výlet má „Anonymní“ a „Jedna odpověď“), „Hlasuje se, dokud ji organizátor
    neukončí“ a dole „Tvůj hlas zatím chybí.“ Tlačítko ani tužka na kartě nejsou. Vpravo vykukuje
    další anketa až k okraji obrazovky, žádné tečky. Obě karty jsou stejně vysoké, i když popis má
    jen výlet.
  - Ťuknutí na kartu otevře nabídku s celou anketou a jedinou akcí **Zobrazit detail** (C tam má
    navíc **Upravit anketu**).
  - Nástěnka má u ikony 2 a nahoře v „Čeká na tebe“ „Hlasuj v anketě: Co si dáme k večeři?“ a
    „Hlasuj v anketě: Kam pojedeme na výlet?“, každá se **Skrýt** a **Hlasovat**. **Hlasovat** u
    výletu otevře detail té ankety na samostatné obrazovce „Anketa“. Šipka vrátí na Nástěnku.
  - A: večeře → **Zobrazit detail** → ✓ Pizza a ✓ Guláš → **Hlasovat**. Detail hned ukáže
    výsledky, Pizza i Guláš s ✓ a 1 · 100 %, pod nimi Adam, dole „Hlasovali: 1 z 3“. Řádek „Tvůj
    hlas“ v detailu není. Zpátky na Nástěnce karta říká „Tvůj hlas: Pizza, Guláš“ a u Nástěnky je 1.
  - B: v detailu ankety o večeři výsledky nejsou, dokud nehlasuje. ✓ Pizza → **Hlasovat**:
    Pizza 2 · 100 % „Adam, Bára“, Guláš 1 · 50 % „Adam“.
  - A: přejeď anketu doleva. Výlet zapadne na místo a večeře vykukuje vlevo až od okraje
    obrazovky. „Kam pojedeme na výlet?“ s chipem „Anonymní“ → **Zobrazit detail** → Voda →
    **Hlasovat**.
    Výsledky: Voda 1 · 100 %, bez jmen.
  - B ve výletu hlasuje pro Hory. C hlasuje ve výletu pro Hory a ve večeři pro Těstoviny. Ani
    organizátor ve výsledcích výletu nevidí, kdo jak hlasoval.
  - B: výlet → **Zobrazit detail** → **Změnit hlas** → Les → **Hlasovat**. Výsledky: Hory 1, Voda
    1, Les 1, „Hlasovali: 3 z 3“.
  - C: výlet → **Upravit anketu**. Možnosti, Více odpovědí a Anonymní jsou zašedlé a pod nimi „Už
    se hlasovalo, takže možnosti, typ ankety ani anonymitu nejde měnit.“ Vrať se šipkou.
  - Všem zmizelo „Čeká na tebe“ i číslo u Nástěnky. Po spuštění aplikace jsou Ankety na anketě o
    večeři.

---

## Herní kola

Každé kolo má stejný rytmus: organizátor otevře kategorie, hráči si berou úkol na probíhající kolo
a rezervují na příští, na konci organizátor kolo vyhodnotí. Kol může být víc za den nebo jedno na
několik dní, podle toho, jak skupina hraje. Při vyhodnocení se kategorie pro příští kolo stanou
kategoriemi probíhajícího kola a nabídka na příští kolo se vyprázdní. Proto každé kolo začíná
otevřením kategorií.

Ťuknutí na úkol nebo odměnu otevře nabídku: kartu celou, s popisem, pod ní řádek s tím, proč něco
nejde, a akce, které hráč teď může udělat. Každá akce se otevře na samostatné obrazovce se šipkou
zpět. Zápis „**S5 Kliky** → **Rezervovat na příští kolo**“ nebo „**R1** → 50 → **Přihodit**“
znamená: ťukni na kartu, v nabídce zvol akci, která se jmenuje jako poslední tlačítko kroku, na
její obrazovce vyplň, co krok říká, a tím tlačítkem potvrď. Obrazovka se pak sama zavře a jsi zpátky
v seznamu. Zpět z obrazovky vede do seznamu, ne do nabídky.

Dokud je kolo otevřené, nabízí úkol i **Přepnout na tenhle úkol**, **Vzít na probíhající kolo**
nebo **Vzít ve dvojici na probíhající kolo**. Ťukej na ně jen tam, kde to krok výslovně říká.

Dvojice se dělá spolu, nebo vůbec: kdo z dvojice zruší rezervaci, zarezervuje si něco jiného nebo
se v probíhajícím kole přepne na jiný úkol, zruší dvojici i parťákovi.

Vyhodnocení je průvodce ve třech krocích: „1. Úkoly“ (kdo splnil), „2. Odměny“ (kdo co vydražil) a
„3. Rezervace“ (kdo dostane jaký úkol na příští kolo). Je to samostatná stránka se šipkou zpět,
kroky jsou nahoře jako při zakládání skupiny. Dál se jde **Pokračovat**, zpět šipkou nebo
systémovým zpět, zapíše se až po **Dokončit**. Odměny jsou v kroku 2 v pořadí dražby, ne podle
abecedy.

Po každém vyhodnocení nic nevyskočí. Všem přibude nahoře na Nástěnce v „Čeká na tebe“ karta
„Výsledky minulého kola“ s mincemi za kolo a jen tlačítkem **Zobrazit**, bez popisu. To otevře
samostatnou stránku výsledků se šipkou zpět. Kroky „Kontrola“ říkají, co na ní má být. Karta čeká,
dokud výsledky nepřijmeš tlačítkem **Přijmout** dole na stránce. Na konci každé kontroly výsledky
všichni přijmou.

„Čeká na tebe“ ukazuje jen to, co od hráče hra potřebuje: výsledky, pozvánky do dvojic čekající na
odpověď, pozvánky, které hráč poslal, a připomínky (bez úkolu, bez rezervace, postavy ke
schválení, anketa bez tvého hlasu). Každou připomínku jde skrýt tlačítkem **Skrýt**. Když hráče o
úkol nebo rezervaci připraví parťák, připomínka řekne proč. Nic z toho samo nevyskočí, ani nová
pozvánka. Odeslaná pozvánka má „Čeká na odpověď“ a po odpovědi „✓ Přijato“ nebo „✗ Odmítnuto“ s
tlačítkem **Skrýt**. Pozvánky jsou i na Profilu na kartě postavy. Číslo u ikony Nástěnky počítá
všechno, co v „Čeká na tebe“ je, kromě odeslané pozvánky, která ještě čeká. Když tam nic není,
sekce zmizí.

## Kolo 1 — úkol na probíhající kolo, rezervace na příští

- [ ] **K1.1** · C — Nástěnka → **Kategorie**. Otevře se samostatná stránka „Výběr kategorií
      úkolů“ se šipkou zpět.
  - Obě karty nabízejí štítky Jednotlivci, Dvojice, Skupiny, Hlava, Pohyb, Spolupráce, Tým, stejné
    jako výběr terčů u odměny. Ťuknutí štítek zapne, další ho vypne.
  - Kategorie pro probíhající kolo: **Jednotlivci**. Kategorie pro příští kolo: **Pohyb**. Šipkou
    zpět na Nástěnku.
  - Všichni mají v „Současném kole“ u „Probíhajícího kola“ Jednotlivci a u „Příštího kola“ Pohyb.
  - Všichni mají u Nástěnky 2: v „Čeká na tebe“ „Nemáš úkol na probíhající kolo“ („Kdo nemá úkol,
    zaplatí při vyhodnocení pokutu.“) a „Nemáš rezervaci na příští kolo“ („Kategorie na příští
    kolo jsou otevřené.“).
  - B u „Nemáš rezervaci na příští kolo“ ťukne **Skrýt**. Připomínka zmizí a číslo klesne na 1.
    Skrytá zůstane i po novém spuštění aplikace.
- [ ] **K1.2** · A — Na Úkolech vyber kategorii **Pohyb**. Pak na Nástěnce u „Nemáš úkol na
      probíhající kolo“ ťukni **Vybrat úkol**.
  - Otevřou se Úkoly se zaškrtnutým **Jen na probíhající kolo**, vypnutým **Jen na příští kolo** a
    se **Všemi kategoriemi**. Zůstanou jen úkoly pro jednotlivce (S1–S6, H1–H4), bez dvojic a
    skupin.
  - Na Nástěnce u „Nemáš rezervaci na příští kolo“ ťukni **Rezervovat**. Teď je zaškrtnuté jen
    **Jen na příští kolo** a zůstanou jen úkoly z Pohybu.
  - Na Nástěnce ťukni na dlaždici „Současné kategorie“: filtry jsou zase jako po **Vybrat úkol**.
    Dlaždice „Příští kategorie“ nastaví ty z **Rezervovat**. Filtr pak vypni.
- [ ] **K1.3** · A, B — Oba ťukněte na **S1 Dřepy**: nabídka má **Vzít na probíhající kolo** a
      **Rezervovat na příští kolo**. Oba zvolte **Vzít na probíhající kolo**. Obrazovka ukáže úkol
      a pod ním stejně pojmenované tlačítko. A na něj ťukne.
  - A: S1 má chip „Vybraný“. Na Hráčích má Adam „Má úkol“ a kartu „Úkol“ s názvem a popisem.
    Z „Čeká na tebe“ zmizelo „Nemáš úkol na probíhající kolo“. V „Kdo co dělá“ je Adam u S1 Dřepy,
    Bára a Cyril dole s „Bez úkolu“.
  - B: tlačítko na otevřené obrazovce zmizí a místo něj stojí „Tenhle úkol už si v tomhle kole
    někdo vzal.“ Když B ťukne ve stejnou chvíli, dostane stejnou hlášku. V seznamu má S1 u B i C
    chip „Zabraný“.
- [ ] **K1.4** · B — Vezmi si **S2 Běh kolem budovy** na probíhající kolo.
- [ ] **K1.5** · C — Vezmi si **H1 Hádanka**. Pak **S3 Plank** → **Přepnout na tenhle úkol**.
  - C má S3. H1 už u nikoho nemá „Zabraný“, uvolnil se.
- [ ] **K1.6** · C, B — Měnění úkolů jde vypnout. C: Profil → **Nastavení skupiny** → odškrtni
      **Lze měnit probíhající úkoly** → **Uložit**.
  - B ťukne na **H1 Hádanka**. Akce **Přepnout na tenhle úkol** v nabídce není, místo ní stojí
    „Úkol v probíhajícím kole teď měnit nejde.“ Hráč bez úkolu by si úkol vzít mohl, zakázané je
    jen měnění.
  - C nastavení zase zaškrtne. U B se **Přepnout na tenhle úkol** v otevřené nabídce vrátí,
    neťukej na něj.
- [ ] **K1.7** · A — ✓ **Jen na příští kolo**.
  - Zbudou jen S2–S6. S1 máš v tomhle kole, takže ho rezervovat nejde. Filtr vypni.
- [ ] **K1.8** · A — Ťukni na **H2 Básnička**, pak na **S1 Dřepy**.
  - H2: „Tahle kategorie není v příštím kole otevřená.“ a jen **Přepnout na tenhle úkol**.
  - S1: „Tenhle úkol už si měl.“ a žádná akce.
- [ ] **K1.9** · A — **S5 Kliky** → **Rezervovat na příští kolo**.
  - A: S5 má chip „Rezervováno“. Na Profilu je „Tvoje rezervace na příští kolo: S5 Kliky“.
    „Čeká na tebe“ i číslo u Nástěnky zmizely.
  - B, C: S5 má „Má zájemce“, ale bez jména. Na Hráčích má Adam „Má rezervaci“.
- [ ] **K1.10** · A — **S4 Schody** → **Rezervovat na příští kolo**. Na obrazovce nad tlačítkem
      stojí „Nahradí tvoji rezervaci: S5 Kliky“. Potvrď.
  - U B a C zájemce ze S5 zmizel a je teď na S4.
- [ ] **K1.11** · B, C — B rezervuje **S5 Kliky**, C **S6 Švihadlo**.
- [ ] **K1.12** · C — Ťukni na S6: v nabídce „Rezervováno na příští kolo“ a červené **Zrušit
      rezervaci**. Zvol ho a na obrazovce potvrď **Zrušit rezervaci**.
  - Cyril má „Nemá rezervaci“, S6 nemá zájemce. Pak S6 zase rezervuj.
- [ ] **K1.13** · C — Zkouška zámku: Nástěnka → **Vyhodnotit kolo**. Stránku nech otevřenou.
  - A ťukne na libovolný úkol: „Kolo je zamčené, teď to měnit nejde.“ a žádná akce.
  - B ťukne na libovolnou odměnu: „Kolo je zamčené, teď přihazovat nejde.“ a žádná akce.
  - B na Nástěnce výlet → **Zobrazit detail** → **Změnit hlas** → Voda → **Hlasovat**. Hlasovat
    jde i v zamčeném kole.
  - C se šipkou vrátí na Nástěnku bez vyhodnocení. U A se akce v otevřené nabídce úkolu vrátí.
- [ ] **K1.14** · C — **Vyhodnotit kolo**. Otevře se stránka „Vyhodnocení kola“, nahoře kroky
      „1. Úkoly“ (zvýrazněný), „2. Odměny“, „3. Rezervace“. Pod nimi nadpis „Kdo splnil svůj
      úkol?“ s odkazy **Všichni splnili** a **Zrušit výběr** (vypadají jako **Vybrat všechny** u
      mincí více hráčům) a karta s Adamem, Bárou a Cyrilem, každý s názvem svého úkolu.
  - Dokud nic nezaškrtneš, stojí u všech −50 a dole „0 splněno, 3 nesplněno, 0 bez úkolu“.
    Nezaškrtnutý hráč úkol nesplnil.
  - Šipka vpravo u Adama rozbalí popis S1 Dřepy, další ťuknutí ho zase schová.
  - Zaškrtni Adama a vrať se šipkou. Znovu **Vyhodnotit kolo**: Adam je pořád zaškrtnutý.
  - **Zrušit výběr** odškrtne všechny, **Všichni splnili** zaškrtne všechny tři. Adam +100, Bára
    +120, Cyril +140, dole „3 splněno, 0 nesplněno, 0 bez úkolu“ → **Pokračovat**.
  - „2. Odměny“: „Na žádnou odměnu nikdo nepřihodil.“ Systémové zpět vrátí na krok 1 se všemi
    zaškrtnutími → **Pokračovat** → **Pokračovat**.
  - „3. Rezervace“: „Úkoly na příští kolo“, pod tím „Seřazeno od nejmenšího zůstatku. O sporný úkol má
    přednost chudší.“ Adam 200 mincí „✓ S4 Schody“, Bára 220 „✓ S5 Kliky“, Cyril 240 „✓ S6
    Švihadlo“.
  - B si teď ťukne na libovolný úkol a nechá nabídku otevřenou.
  - **Dokončit** → stránka se zavře a C je zpátky na Nástěnce. Nikomu nic nevyskočí, ani B přes
    otevřenou nabídku. Všichni mají v „Čeká na tebe“ kartu „Výsledky minulého kola“.
- [ ] **K1.15** · všichni — Kontrola.
  - Nástěnka má u ikony 1 a v „Čeká na tebe“ kartu „Výsledky minulého kola“ s +100, bez popisu,
    jen **Zobrazit**.
  - Výsledky u A (**Zobrazit**): stránka „Výsledky minulého kola“ se šipkou zpět, nahoře
    „Zůstatek 200 mincí, před kolem 100 mincí“ a +100. Pod tím vnitřní karty jako ve
    Statistikách: „Tvůj úkol“ S1 Dřepy, +100, „✓ Splněno“; „Úkol na probíhající kolo“ S4 Schody,
    „✓ Vyšlo“. Číslo kola nikde není. Karta Dražba chybí, v Trestech „Nejsi terčem žádného
    trestu.“ U B a C to samé se S2 (+120) a S5, se S3 (+140) a S6.
  - Šipka zpět vrátí na Nástěnku, karta tam čeká dál. A zavře a znovu spustí aplikaci: výsledky
    pořád čekají a nic nevyskočí.
  - Všichni: **Zobrazit** → **Přijmout** dole na stránce. Stránka se zavře, karta zmizí i s
    číslem. Přijaté výsledky se mažou i z databáze: v konzoli u postavy v `roundResults` nic
    nezůstane.
  - Hráči: **200 / 220 / 240**. Každý má „Má úkol“ (S4 / S5 / S6) a „Nemá rezervaci“.
  - Profil, Statistiky: Splněné úkoly 1, Vydělané mince 100 / 120 / 140, zbytek 0.
  - Historie: „Splněno: S1 Dřepy“, „Kolo 1“, +100 a zůstatek 200. **Zobrazit více** otevře
    obrazovku „Historie transakcí“ se šipkou zpět (Profil v liště dál svítí), nahoře
    „Počáteční zůstatek“ 100. Šipka zpět vrátí na Profil.

## Kolo 2 — dvojice, bonus, přihozy, nesplněný úkol

- [ ] **K2.1** · A — Ťukni na jakýkoli úkol.
  - V nabídce chybí **Rezervovat na příští kolo** a stojí tam „Tahle kategorie není v příštím kole
    otevřená.“ S **Jen na příští kolo** je seznam prázdný:
    „Žádné úkoly neodpovídají filtru.“ Nabídka na příští kolo se po vyhodnocení vynulovala.
- [ ] **K2.2** · C — **Kategorie**.
  - Pro probíhající kolo je vybraný Pohyb, přešel z nabídky na příští kolo.
  - Pro příští kolo vyber **Dvojice** a **Hlava**, pak šipkou zpět.
- [ ] **K2.3** · A — **P1 Tichá dohoda** → **Rezervovat na příští kolo**. Obrazovka ukáže
      úkol a pod ním „Vyber parťáka“.
  - Pod nápisem jsou jména jako tlačítka: Bára a Cyril, ne Adam. **Rezervovat na příští kolo** je
    šedé, dokud nikoho nevybereš. Ťukni na Cyrila, jeho jméno zmodrá → **Rezervovat na příští
    kolo**.
  - A: na Profilu je na kartě postavy místo „Tvoje rezervace na příští kolo“ karta s modrými chipy
    „Pozvánka“ a „Rezervace na příští kolo“: „Cyril byl(a) pozván(a) na „P1 Tichá dohoda““, pod
    tím popis úkolu, „Čeká na odpověď“ a **Zrušit pro oba**. Stejnou kartu má A na Nástěnce v
    „Čeká na tebe“. Číslo u Nástěnky kvůli ní nepřibude.
  - C: nic nevyskočí. Na Nástěnce v „Čeká na tebe“ je pozvánka „Adam tě zve na úkol „P1 Tichá
    dohoda““ s popisem, **Odmítnout** a modrým **Přijmout**. Je tam i „Nemáš rezervaci na příští
    kolo“, kategorie jsou otevřené.
  - C zavře a znovu spustí aplikaci. Pozvánka na Nástěnce pořád čeká.
  - B z toho nevidí nic, jen „Má zájemce“ u P1.
- [ ] **K2.4** · C — Na Nástěnce u pozvánky **Odmítnout**.
  - U C pozvánka zmizí. Odmítnutí se nedá vzít zpět.
  - A: u Nástěnky je 1 a v „Čeká na tebe“ „Nemáš rezervaci na příští kolo“ s „Cyril odmítl(a)
    tvou pozvánku na „P1 Tichá dohoda“.“ Karta odeslané pozvánky z Nástěnky zmizela, odmítnutí
    říká už připomínka. Na Profilu je karta pozvánky s „✗ Odmítnuto“ a **Zrušit rezervaci**.
- [ ] **K2.5** · A — P1: v nabídce „Rezervováno na příští kolo“ → **Zrušit rezervaci**. Pak P1
      znovu, tentokrát s Bárou → **Rezervovat na příští kolo**.
  - Připomínka u A zmizí, na Nástěnce má A odeslanou pozvánku pro Báru s „Čeká na odpověď“. Bára
    má novou pozvánku v „Čeká na tebe“, nic nevyskočí.
- [ ] **K2.6** · B — Na Nástěnce u pozvánky **Přijmout**.
  - U B pozvánka z Nástěnky zmizí. Na Profilu na kartě postavy má „✓ Přijato“ a **Zrušit pro
    oba**.
  - A: odeslaná pozvánka na Nástěnce ukáže „✓ Přijato“, **Zrušit pro oba** a **Skrýt**. U
    Nástěnky je 1. A ťukne **Skrýt**: karta zmizí i s číslem. Na Profilu karta pozvánky s
    „✓ Přijato“ a **Zrušit pro oba** zůstane.
  - B: Profil ukazuje „Tvoje rezervace na příští kolo: P1 Tichá dohoda“, v seznamu má P1 chip
    „Rezervováno“.
  - C: P1 má „Má zájemce“ bez čísla, dvojice se počítá jako jeden zájemce. Adam i Bára mají „Má
    rezervaci“.
- [ ] **K2.7** · B — Na Profilu na kartě pozvánky ťukni **Zrušit pro oba**.
  - Dvojice se zruší oběma: pozvánka zmizí u A i B, oba mají „Nemá rezervaci“ a na Profilu „Zatím
    žádná“. U C zmizí zájemce z P1.
  - A: v „Čeká na tebe“ „Nemáš rezervaci na příští kolo“ s „Bára zrušil(a) dvojici na „P1 Tichá
    dohoda“.“ A ťukne **Skrýt**.
- [ ] **K2.8** · A, B — A znovu **P1** s Bárou → **Rezervovat na příští kolo**. Bára na
      Nástěnce u pozvánky **Přijmout**.
  - U A ukáže odeslaná pozvánka zase „✓ Přijato“, i když tu z K2.6 skryl, je to nová pozvánka. A
    ťukne **Skrýt**.
  - B ťukne na P1: v nabídce „Rezervováno na příští kolo“ a červené **Zrušit rezervaci**. Ta
    otevře obrazovku s červeným **Zrušit rezervaci** a pod ním „Dvojice se zruší i tvému
    parťákovi.“ Na to neťukej, vrať se šipkou.
- [ ] **K2.9** · B — **H1 Hádanka** → **Rezervovat na příští kolo**. Na obrazovce stojí „Nahradí
      tvoji rezervaci: P1 Tichá dohoda“, fialové **Rezervovat na příští kolo** a pod ním „Dvojice
      se zruší i tvému parťákovi.“ Ťukni na **Rezervovat na příští kolo**.
  - Kdo z dvojice si zarezervuje něco jiného, zruší ji oběma: A už nemá pozvánku na Profilu, má
    „Nemá rezervaci“ a na Profilu „Zatím žádná“. B má rezervaci H1.
  - A: připomínka „Nemáš rezervaci na příští kolo“ je zpátky, i když ji A v K2.7 skryl, protože
    tohle je nové zrušení: „Bára zrušil(a) dvojici na „P1 Tichá dohoda“.“
- [ ] **K2.10** · B, A — B: H1 → **Zrušit rezervaci**. A znovu **P1** s Bárou →
      **Rezervovat na příští kolo**, B na Nástěnce u pozvánky **Přijmout**.
  - Platí zase stav z K2.6: A i B mají rezervaci P1 a „✓ Přijato“. A odpověď na Nástěnce skryje.
- [ ] **K2.11** · C — Rezervuj **H2 Básnička**.
- [ ] **K2.12** · C — **Hráči** → ťukni na Adama.
  - Otevře se nabídka: nahoře „Adam“ a 200 mincí, pod tím **Přihlásit se k postavě**, **Přidat
    nebo odebrat mince**, **Historie mincí**, **Upravit postavu** a **Přístup k postavě**.
  - **Přidat nebo odebrat mince**: samostatná obrazovka „Mince: Adam“ se šipkou zpět a 200 mincemi
    vpravo, Hráči v liště svítí. Před polem „Změna“ je mínus a plus, plus je zapnuté. Rychlé
    částky ani předvyplněné důvody tu nejsou. Napiš 40: pod formulářem „Nový zůstatek: 240
    mincí“. Tlačítko „Přidat 40 mincí“ je zašedlé, dokud chybí důvod.
  - Důvod „Bonus za úklid“. Systémové zpět (nebo šipka, nebo Hráči v liště) vrátí na Hráče, ne
    do nabídky, a seznam je odrolovaný tam, kde byl. Otevři obrazovku znovu, vyplň totéž →
    **Přidat 40 mincí**.
  - Obrazovka se zavře a Adam má na Hráčích i na všech zařízeních 240. A má v Historii „Úprava
    organizátorem“, „Bonus za úklid“, +40.
  - A: do „Čeká na tebe“ nic nepřibude, úprava je jen v Historii.
  - Báře a Cyrilovi přidej totéž najednou: **Profil** → Organizátor → **Mince více hráčům**.
    Otevře se jako samostatná obrazovka. **Vybrat všechny** označí všechny tři (3/3), **Zrušit
    výběr** žádného. Ťukni na Báru a Cyrila, 40, důvod „Bonus za úklid“: „Přidá 40 mincí 2
    hráčům.“ → **Přidat 40 mincí**. Obrazovka se zavře, Bára má 260, Cyril 280 a každý má v
    Historii svůj záznam.
  - Vrácení úpravy: Bára → **Přidat nebo odebrat mince** → mínus, 30, důvod „Pokuta“. Náhled
    „Nový zůstatek: 230 mincí“ → **Odebrat 30 mincí**. Pak Bára → **Historie mincí** (obrazovka
    „Historie mincí: Bára“): u „Pokuta“ −30 je odkaz **Vrátit**, u bonusu taky. **Vrátit** u Pokuty → „Bára dostane zpátky
    30 mincí.“ → **Vrátit úpravu**. Bára má zase 260. V historii je „Pokuta“ s „Vráceno“ a pod ní
    „Vráceno: Pokuta“ +30, ani u jednoho už **Vrátit** není.
  - B vidí v Historii obě úpravy i „Vráceno“, odkaz **Vrátit** ne.
- [ ] **K2.13** · A — **R1 Dezert navíc** → **Přihodit**. Obrazovka ukáže odměnu, „Zájemců: 0“
      a pole s popiskem „Tvůj přihoz (min. 50)“, cena odpovídá úpravě z 3.11. Napiš 30 →
      **Přihodit**.
  - „Přihoz musí být aspoň 50.“
  - Se 50 → **Přihodit** má A u R1 chip „Máš přihoz“ a na Profilu „Tvoje přihozy na odměny: R1
    Dezert navíc 50“. B a C vidí u R1 „Má zájemce“.
- [ ] **K2.14** · A — Ťukni na **R2**.
  - „V tomto kole už jsi přihodil(a) na maximální počet odměn (1).“ Akce **Přihodit** v nabídce není. U R1
    nabídka ukazuje „Tvůj přihoz: 50“ a **Změnit přihoz**.
- [ ] **K2.15** · B — **R4 Úklid chatky** → **Přihodit** → „Vyber terč“.
  - Pod nápisem jsou jména jako tlačítka: Adam a Cyril, ne Bára. Ťukni na Cyrila, dej 100 →
    **Přihodit**.
  - R4 znovu → **Změnit přihoz**: pole má 100 a Cyril je vybraný. Dej 120 → **Změnit přihoz**.
  - C v nabídce R4 vidí „Zájemců: 1“ bez jména a bez částky.
  - C: na Profilu na kartě postavy „Míří na tebe“ a „Přihozy v dražbě, které z tebe dělají terč: 1.
    Kdo to je, prozradí až vyhodnocení, a jen když vyhraje.“
- [ ] **K2.16** · C — **R3 Výběr hudby** → 80 → **Přihodit**.
- [ ] **K2.17** · C — **Vyhodnotit kolo** → zaškrtni jen Adama a Báru. Cyril nesplnil.
  - Adam +100, Bára +120, Cyril −50, dole „2 splněno, 1 nesplněno, 0 bez úkolu“ → **Pokračovat**.
  - Odměny: R1 Dezert navíc „Adam“ −50, R3 Výběr hudby „Cyril“ −80, R4 Úklid chatky „Bára“ −120
    → **Pokračovat**.
  - Úkoly na příští kolo: Cyril 150 „✓ H2 Básnička“, Bára 260 a Adam 290, oba „✓ P1 Tichá dohoda“
    s „Ve dvojici s hráčem …“ (ten druhý).
  - **Dokončit**.
- [ ] **K2.18** · všichni — Kontrola.
  - Výsledky u A: „Úkol na probíhající kolo“ P1 Tichá dohoda „✓ Vyšlo“ a „Ve dvojici s hráčem
    Bára“. V Dražbě R1 Dezert navíc „✓ Vyhráno“ −50.
  - B: v Dražbě R4 Úklid chatky −120 a „Trest dostane: Cyril.“ Vpravo nahoře 0, zůstatek se
    nezměnil.
  - C: S6 Švihadlo „✗ Nesplněno“ −50, v Dražbě R3 Výběr hudby −80, v Trestech R4 Úklid chatky
    „Jsi terčem“ a „Od hráče Bára.“
  - Hráči: **290 / 260 / 150**.
  - Adam: úkol P1 „Ve dvojici s hráčem Bára“, chip „Má odměnu“, karta „Odměna“ R1 Dezert navíc.
  - Bára: P1 „Ve dvojici s hráčem Adam“, „Má odměnu“, R4 Úklid chatky „Terč je hráč Cyril“.
  - Cyril: úkol H2, „Má odměnu“ (R3), červený chip „Je terčem“ a karta „Terčem“: R4 Úklid chatky.
  - Nástěnka, „Kdo co získal“: Adam R1 Dezert navíc, Bára R4 Úklid chatky s „Terč je hráč
    Cyril“, Cyril R3 Výběr hudby.
  - Filtr na Hráčích: **Jen úkoly** nechá jen karty Úkol, **Jen odměny** jen Odměna a Terčem. Pak
    vrať **Vše**.
  - C, Historie na Profilu ukazuje poslední tři: Úprava +40, „Nesplněno: S6 Švihadlo“ −50,
    „Odměna: R3 Výběr hudby“ −80, nad nimi žádné tečky ani čára. **Zobrazit více** ukáže na
    začátku i Splněno S3 +140. Statistiky: 1 splněný úkol, 1 odměna, vydělané 140, utracené 80.
  - B, Historie: „Trest: R4 Úklid chatky“ −120.
  - Přihozy z Profilu zmizely a rezervace je „Zatím žádná“.
  - Po přijetí výsledků nemá nikdo „Čeká na tebe“. Připomínky ze zrušených dvojic patřily
    minulému kolu a už se neukážou.

## Kolo 3 — druhá pozvánka, všichni na jednu odměnu

- [ ] **K3.1** · C — **Kategorie** → pro příští kolo vyber **Dvojice**.
  - Pro probíhající kolo jsou vybrané Dvojice a Hlava.
- [ ] **K3.2** · C — **P2 Zrcadlo** → parťák Adam → **Rezervovat na příští kolo**. Pozor, ne
      **Vzít ve dvojici na probíhající kolo**, dvojice se teď dají brát i na probíhající kolo.
  - A na Nástěnce u pozvánky **Přijmout**. Na Profilu má A rezervaci P2 Zrcadlo.
  - C: odeslaná pozvánka na Nástěnce ukáže „✓ Přijato“ → **Skrýt**. Na Profilu zůstane karta
    pozvánky s „✓ Přijato“.
- [ ] **K3.3** · B — **P3 Tandem** (+150) → parťák Adam → **Rezervovat na příští kolo**.
  - Adamovi nic nevyskočí. Na Nástěnce v „Čeká na tebe“ čeká pozvánka od Báry, na Profilu je ta
    od Cyrila s „✓ Přijato“. Bára má na Nástěnce odeslanou pozvánku s „Čeká na odpověď“.
- [ ] **K3.4** · A — Na Nástěnce u pozvánky od Báry **Přijmout**.
  - Hráč nemůže být ve dvou dvojicích zároveň, takže přijetím druhé se ta první zruší, a to oběma.
    Pozvánka od Cyrila u A zmizí. C už nemá pozvánku na Profilu, má „Nemá rezervaci“ a na
    Profilu „Zatím žádná“.
  - C: v „Čeká na tebe“ „Nemáš rezervaci na příští kolo“ s „Adam zrušil(a) dvojici na „P2
    Zrcadlo“.“
  - A: Profil ukazuje rezervaci P3 Tandem. V seznamu je „Rezervováno“ u P3 a u P2 už ne.
  - C si schválně nic jiného nerezervuje.
- [ ] **K3.5** · všichni — Přihoďte na **R2 Přednost u jídla** (min. 60): A 80, B 100, C 60.
  - R2 má u všech „Máš přihoz“ a „Má zájemce (3)“, v nabídce je „Zájemců: 3“. Kdo kolik dal,
    nevidí nikdo.
- [ ] **K3.6** · C — **Vyhodnotit kolo** → **Všichni splnili**.
  - Adam a Bára stojí pod sebou bez čáry mezi sebou: „P1 Tichá dohoda, s hráčem Bára“ a „P1 Tichá
    dohoda, s hráčem Adam“. Pod nimi Cyril s H2 Básnička. Všichni +120 → **Pokračovat**.
  - Odměny: jen R2 Přednost u jídla, „Bára“ −100 (nejvyšší přihoz) → **Pokračovat**.
  - Úkoly na příští kolo: Cyril 270 „Bez rezervace“, Bára 280 a Adam 410, oba „✓ P3 Tandem“.
  - **Dokončit**.
- [ ] **K3.7** · všichni — Kontrola.
  - Výsledky u A: v Dražbě R2 Přednost u jídla „✗ Nevyhráno“ a „Odměna připadla hráči
    Bára za 100 mincí, chybělo ti 20 mincí.“ U C to samé s „chybělo ti 40 mincí.“
  - C: „Úkol na probíhající kolo“ je „Žádná rezervace“ a pod ní **Vybrat úkol na probíhající
    kolo**. Ťukni na něj: otevřou se Úkoly se zaškrtnutým **Jen na probíhající kolo** a vypnutým
    **Jen na příští kolo**. Výsledky na Nástěnce čekají dál, dokud je C nepřijme, a pod nimi
    „Nemáš úkol na probíhající kolo“.
  - Hráči: **410 / 280 / 270**. Adam a Cyril za prohranou dražbu nic nezaplatili.
  - Cyril má „Nemá úkol“, Adam a Bára mají P3 ve dvojici.
  - „Má odměnu“ má jen Bára (R2) a v „Kdo co získal“ na Nástěnce je jen ona. Odměny z minulého
    kola a Cyrilův chip „Je terčem“ z karet zmizely, v Historii ale zůstaly.

## Kolo 4 — úkol na probíhající kolo pro toho, komu nic nevyšlo, a skupina

- [ ] **K4.1** · C — Ťukni na **H4 Origami**.
  - **Vzít na probíhající kolo** v nabídce není, v probíhajícím kole jsou otevřené jen Dvojice.
    Stojí tam „Tahle kategorie není v příštím kole otevřená.“ a jen **Upravit úkol**.
- [ ] **K4.2** · C — **Kategorie** → pro probíhající kolo přidej **Jednotlivci**, pro příští
      kolo vyber **Skupiny**.
- [ ] **K4.3** · C — **H4 Origami** → **Vzít na probíhající kolo**.
  - Cyril má „Má úkol“ a úkolem je H4 z kroku 3.10. U A a B má H4 chip „Zabraný“.
- [ ] **K4.4** · A, B, C — Postupně **G1 Týmová stavba** („Skupina (3–4)“) → **Rezervovat na
      příští kolo**. Parťáka nevybíráte, ke skupině se každý hlásí sám.
  - Po rezervaci A vidí B u G1 „Má zájemce“. Po rezervaci A i B vidí C „Má zájemce (2)“.
- [ ] **K4.5** · C — **Vyhodnotit kolo** → **Všichni splnili**.
  - Adam a Bára pod sebou s P3 Tandem +150, Cyril s H4 Origami +120 (P3 má ruční mince, H4 je
    obtížnost 2) → **Pokračovat**.
  - Odměny: „Na žádnou odměnu nikdo nepřihodil.“ → **Pokračovat**.
  - Úkoly na příští kolo: Cyril 390, Bára 430, Adam 560, všichni „✓ G1 Týmová stavba“ a „Ve
    skupině s hráči …“ se zbylými dvěma.
  - **Dokončit**.
- [ ] **K4.6** · všichni — Kontrola.
  - Hráči: **560 / 430 / 390**. Každý má úkol G1 „Ve skupině s hráči …“ a jsou tam ti druzí dva.
  - Na Nástěnce v „Kdo co dělá“ je jeden řádek „Adam, Bára, Cyril“ s G1 Týmová stavba.
  - Nikdo nemá „Má odměnu“, Bářina R2 z karty zmizela a „Kdo co získal“ na Nástěnce není.

## Kolo 5 — skupina se nesejde, tresty a terče

- [ ] **K5.1** · C — **Kategorie** → pro příští kolo vyber **Skupiny**.
- [ ] **K5.2** · A, B, C — Rezervujte **G2 Velká výprava** („Skupina (4–6)“). Jste jen tři.
- [ ] **K5.3** · B — **R4 Úklid chatky** → terč Adam → 100 → **Přihodit**.
- [ ] **K5.4** · C — **R6 Nosič batohu** (z 3.12) → **Přihodit**.
  - „Vyber terče: 1 až 2“ a vpravo počítadlo 0/2. Adam je přeškrtnutý a nejde vybrat, pod jmény
    stojí „Na přeškrtnuté už míří tolik trestů, kolik pravidla dovolí.“ Adam je terčem jednoho
    přihozu a limit je 1.
  - B teď R4 → **Změnit přihoz** → **Zrušit přihoz**. U C se Adam odemkne, i bez opuštění
    obrazovky.
  - B přihodí na R4 znovu, na Adama za 100. U C je Adam zase přeškrtnutý.
  - C ťukne na Báru (1/2) → 90 → **Přihodit**.
- [ ] **K5.5** · A — **R5 Rozcvička pro všechny** → 150 → **Přihodit**. Terč se nevybírá.
- [ ] **K5.6** · C — **Vyhodnotit kolo** a nezaškrtávej nikoho.
  - Všichni tři stojí pod sebou s „G1 Týmová stavba, s hráči …“ a −50, dole „0 splněno, 3
    nesplněno, 0 bez úkolu“ → **Pokračovat**.
  - Odměny: R4 Úklid chatky „Bára“ −100, R5 Rozcvička pro všechny „Adam“ −150, R6 Nosič batohu
    „Cyril“ −90 → **Pokračovat**.
  - Úkoly na příští kolo: Cyril 250, Bára 280, Adam 360, u všech „✗ G2 Velká výprava“ a „Skupina
    se nesešla, přihlášených bylo 3 z potřebných 4.“
  - **Dokončit**.
- [ ] **K5.7** · všichni — Kontrola.
  - Výsledky u všech: „Úkol na probíhající kolo“ G2 Velká výprava „✗ Nevyšlo“ a „Skupina se
    nesešla, přihlášených bylo 3 z potřebných 4.“
  - A: v Dražbě R5 Rozcvička pro všechny −150 a „Trest postihne všechny ostatní.“ V Trestech R4
    Úklid chatky „Jsi terčem“ a „Od hráče Bára.“
  - B: v Dražbě R4 −100 a „Trest dostane: Adam.“ V Trestech R6 Nosič batohu („Od hráče Cyril.“)
    a R5 Rozcvička pro všechny „Trest pro všechny“ („Od hráče Adam.“).
  - C: v Dražbě R6 −90 a „Trest dostane: Bára.“ V Trestech jen R5.
  - Hráči: **360 / 280 / 250**. Všichni „Nemá úkol“.
  - Nástěnka, „Kdo co získal“: Adam R5 Rozcvička pro všechny „Terč: všichni“, Bára R4 Úklid
    chatky „Terč je hráč Adam“, Cyril R6 Nosič batohu „Terč je hráč Bára“.
  - Adam: Odměna R5 „Terč: všichni“, chip „Je terčem“ a karta „Terčem“: R4 Úklid chatky.
  - Bára: R4 „Terč je hráč Adam“, „Je terčem“ a karta „Terčem“: R6 Nosič batohu.
  - Cyril: R6 „Terč je hráč Bára“.
  - Historie: „Nesplněno: G1 Týmová stavba“ −50 a „Trest: …“.

## Kolo 6 — dvojice na probíhající kolo, souboj o úkol, přihoz nad poměry

- [ ] **K6.1** · C — **Kategorie** → pro probíhající kolo přidej **Dvojice**, pro příští kolo
      vyber **Hlava**.
- [ ] **K6.2** · A — **P4 Duet** → parťák Cyril → **Vzít ve dvojici na probíhající kolo**.
      Rezervace se nenabízí, protože Dvojice nejsou v příštím kole otevřené.
  - A má na Profilu kartu s chipy „Pozvánka“ a „Výběr na probíhající kolo“:
    „Cyril byl(a) pozván(a) na „P4 Duet““, pod tím popis úkolu, „Čeká na odpověď“ a **Zrušit pro
    oba**. Stejnou kartu má na Nástěnce místo „Nemáš úkol na probíhající kolo“: úkol je na cestě.
  - C: nic nevyskočí. Na Nástěnce je „Adam tě zve na úkol „P4 Duet““ s popisem, **Odmítnout** a
    modrým **Přijmout**.
  - B vidí u P4 chip „Zabraný“, dokud Cyril neodpoví.
- [ ] **K6.3** · C — **Odmítnout**.
  - U C pozvánka zmizí. A: na Profilu karta s „✗ Odmítnuto“ bez tlačítek, zůstane tam do konce
    kola. Na Nástěnce je místo ní zase „Nemáš úkol na probíhající kolo“, teď s „Cyril odmítl(a)
    tvou pozvánku na „P4 Duet“.“ P4 u B už „Zabraný“ nemá.
- [ ] **K6.4** · A — **P4 Duet** → parťák Bára → **Vzít ve dvojici na probíhající kolo**.
- [ ] **K6.5** · C — Než Bára odpoví, ťukni na **P4 Duet**.
  - P4 má chip „Zabraný“ a nabídka **Vzít ve dvojici na probíhající kolo** nemá, čekající pozvánka
    úkol drží. Kdyby C ťukl přesně ve chvíli, kdy A zve, dostane „Tenhle úkol už si v tomhle kole někdo
    vzal.“, ne „Jsi offline!“.
- [ ] **K6.6** · B — Na Nástěnce u pozvánky **Přijmout**.
  - Adam i Bára mají „Má úkol“ P4 Duet ve dvojici. Cyril si v tomhle kole schválně nic nebere.
  - A i B mají na Profilu kartu s „✓ Přijato“ a **Zrušit pro oba**. Neťukej na něj.
  - A má na Nástěnce odeslanou pozvánku s „✓ Přijato“ a **Skrýt**. A ji skryje.
- [ ] **K6.7** · rezervace — B a C rezervují **stejný** úkol **H3 Kvíz**, A rezervuje **H1
      Hádanka**.
  - B vidí u H3 „Má zájemce“, ale ne kdo.
- [ ] **K6.8** · přihozy — B dá na **R3 Výběr hudby** 500, víc, než má. Přihoz nad zůstatek je
      povolený. A dá na R3 80, C na **R1 Dezert navíc** 50.
- [ ] **K6.9** · C — **Vyhodnotit kolo** a stránku nech otevřenou.
  - A ťukne na H1: „Rezervováno na příští kolo“ a „Kolo je zamčené, teď to měnit nejde.“ a žádná
    akce. Zrušit to nejde.
  - B ťukne na R3: „Tvůj přihoz: 500“ a „Kolo je zamčené, teď přihazovat nejde.“ Akce **Změnit
    přihoz** tam není, zamčené kolo nepustí ani stažení přihozu.
- [ ] **K6.10** · C — Zaškrtni Adama a Báru.
  - Adam a Bára pod sebou s „P4 Duet, s hráčem …“, oba +100. Cyril je na konci bez zaškrtávátka,
    s „Bez úkolu“ a −30. Dole „2 splněno, 0 nesplněno, 1 bez úkolu“ → **Pokračovat**.
  - Odměny: R1 Dezert navíc „Cyril“ −50, R3 Výběr hudby „Adam“ −80 (Bára na svých 500 nemá) →
    **Pokračovat**.
  - Úkoly na příští kolo: Cyril 170 „✓ H3 Kvíz“, Adam 380 „✓ H1 Hádanka“, Bára 380 „✗ H3 Kvíz“,
    „Úkol připadl: Cyril.“ a „Rozhodl menší zůstatek (170 mincí).“ Když o úkol stojí víc hráčů,
    dostane ho chudší, a to podle zůstatku po celém vyhodnocení: Cyril má po zúčtování 220, v
    dražbě zaplatí 50 za R1 a zbude mu 170. Bára má 380.
  - Dvakrát šipka zpět (nebo systémové zpět): krok 1 se zaškrtnutím Adama a Báry. Pak dvakrát
    **Pokračovat**.
  - **Dokončit**.
- [ ] **K6.11** · všichni — Kontrola.
  - Výsledky u B: „Úkol na probíhající kolo“ H3 Kvíz „✗ Nevyšlo“, „Úkol připadl: Cyril.“ a „Rozhodl
    menší zůstatek (170 mincí, tvůj 380 mincí).“ Pod tím **Vybrat úkol na probíhající kolo**. V
    Dražbě R3 Výběr hudby „✗ Nevyhráno“, „Přihoz 500 mincí byl vyšší než tvůj zůstatek (380
    mincí).“ a „Odměna připadla hráči Adam za 80 mincí.“
  - C: „Tvůj úkol“ je „Žádný úkol“, −30 a „✗ Pokuta bez úkolu“. H3 Kvíz „✓ Vyšlo“ a „O úkol stáli
    i další zájemci: 1.“ V Dražbě R1 Dezert navíc −50.
  - Hráči: **380 / 380 / 170**.
  - Cyril má v Historii „Nevybraný úkol“ −30. Bára nemá úkol ani odměnu a nic nezaplatila.
  - Statistiky:

    | Hráč  | Splněné úkoly | Získané odměny | Vydělané mince | Utracené mince |
    | ----- | ------------: | -------------: | -------------: | -------------: |
    | Adam  |             5 |              3 |            570 |            280 |
    | Bára  |             5 |              3 |            610 |            320 |
    | Cyril |             3 |              3 |            380 |            220 |

---

## Závěr — doplňkové kontroly

- [ ] **Z.1** · C — **Nastavení skupiny**: do Pokuty za nesplnění napiš `-5` → **Uložit**.
  - „Zadej platné hodnoty.“ Nic se neuloží a obrazovka zůstane otevřená.
- [ ] **Z.2** · C — Test podlahy: v nastavení vypni **Povolit záporný zůstatek** → **Uložit**.
      Cyril → **Přidat nebo odebrat mince** → mínus, 1000, důvod „Test podlahy“.
  - Náhled: „Nový zůstatek: 0 mincí“ a „Pod nulu skupina nejde, odečte se jen 170 mincí.“ →
    **Odebrat 1000 mincí**. Cyril má **0**, ne −830. V Historii je „Úprava organizátorem“, „Test
    podlahy“, −170.
  - Vrácení s podlahou: plus, 50, důvod „Test vrácení“ → Cyril má 50. Mínus, 30, důvod „Pokuta“ →
    Cyril má 20. Cyril → **Historie mincí** → u „Test vrácení“ **Vrátit**: „Cyril má teď jen
    20 mincí a pod nulu skupina nejde. Odečte se jen 20 mincí.“ → **Vrátit úpravu**. Cyril má 0 a
    v historii přibylo „Vráceno: Test vrácení“ −20.
  - Záporný zůstatek zase povol.
- [ ] **Z.3** · C — Zapni **Veřejné profily** → **Uložit**.
  - Všichni mají na Profilu u Statistik **Zobrazit více**. Otevře obrazovku „Statistiky“ se
    šipkou zpět a s výběrem vpravo nahoře na Splněných úkolech: „1. Adam 5“, „1. Bára 5“, „3. Cyril 3“. Stejný výsledek dělí
    místo a vlastní řádek má chip „Ty“.
  - Získané odměny: všichni tři na 1. místě se 3. Vydělané mince: Bára 610, Adam 570, Cyril 380.
    Utracené mince: Bára 320, Adam 280, Cyril 220. Zvolenou statistiku si obrazovka pamatuje.
  - B: u Historie transakcí **Zobrazit více**. Vpravo nahoře je vybraná Bára. Přepni na Cyrila:
    jeho historie končí „Úprava organizátorem“, „Test podlahy“, −170 se zůstatkem 0.
  - A: Hráči → Cyril. Nabídka má vedle **Přihlásit se k postavě** i **Historii mincí** a ta ukáže
    stejnou historii jako u B.
  - C **Veřejné profily** vypne. U Statistik **Zobrazit více** zmizí a celá historie ukazuje zase
    jen vlastní, bez výběru hráče. Kdo měl Statistiky otevřené, toho obrazovka vrátí na Profil. U A zmizí **Historie mincí** z nabídky cizích postav.
- [ ] **Z.4** · C — Znovu naimportuj `tasks.tsv`.
  - „Náhled: 0 nových, 15 úprav“ → **Naimportovat**. Úkolů je pořád 16, H4 zůstal.
  - P3 má dál +150, ruční mince import nepřepíše. S4 má zpátky +140, obtížnost z tabulky přepsala
    úpravu z 3.8.
- [ ] **Z.5** · C, B, A — Dvojice se ruší oběma i v probíhajícím kole. C: **Kategorie** → pro
      probíhající kolo přidej **Dvojice**. B: **P2 Zrcadlo** → parťák Adam → **Vzít na
      probíhající kolo**.
  - Adam má pozvánku na Nástěnce, nic nevyskočí. C v nastavení odškrtne **Lze měnit probíhající
    úkoly**. V pozvánce u A se objeví „Úkol v probíhajícím kole teď měnit nejde.“ a **Přijmout**
    zešedne, protože už má H1. C nastavení zase zaškrtne.
  - A: **Přijmout**. Adam i Bára mají úkol P2 ve dvojici. Adam tím pustil H1 a nikomu jinému se nic nestalo, H1 je
    úkol pro jednoho.
  - B: **H4 Origami** → **Přepnout na tenhle úkol**. Na obrazovce je fialové **Přepnout na tenhle
    úkol** a pod ním „Tvůj parťák Adam tím o společný úkol taky přijde.“ Potvrď.
  - Bára má H4, Adam „Nemá úkol“ a P2 už u nikoho nemá „Zabraný“.
  - A: v „Čeká na tebe“ „Nemáš úkol na probíhající kolo“ s „Bára opustil(a) „P2 Zrcadlo“, takže
    ho nemáš ani ty. Vyber si jiný úkol.“
  - B znovu **P2 Zrcadlo** → parťák Adam → **Vzít ve dvojici na probíhající kolo**, A v pozvánce
    **Přijmout**.
    Oba mají na Profilu u P2 „✓ Přijato“ a **Zrušit pro oba**.
  - C v nastavení odškrtne **Lze měnit probíhající úkoly**. U A je místo tlačítka „Úkol v
    probíhajícím kole teď měnit nejde.“ C nastavení zase zaškrtne.
  - A: **Zrušit pro oba**. Adam i Bára mají „Nemá úkol“, P2 je volný a B má v „Čeká na tebe“
    „Nemáš úkol na probíhající kolo“ s „Adam opustil(a) „P2 Zrcadlo“, takže ho nemáš ani ty. Vyber
    si jiný úkol.“
- [ ] **Z.6** · kdokoli — Otevři aplikaci v prohlížeči na počítači, v okně širokém aspoň 1280 px.
  - Lišta záložek dole jde přes celou šířku, ikony stojí uprostřed. Na **Pravidlech** jsou sekce
    ve dvou sloupcích.
  - Vstup do skupiny hráčským kódem. Karty hráčů, úkolů a odměn jsou ve třech sloupcích. Nástěnka
    ve dvou: vlevo „Čeká na tebe“, „Současné kolo“ a Ankety, vpravo „Kdo co dělá“ a „Kdo co
    získal“. Profil taky ve dvou: vlevo karta postavy, Statistiky a Historie, vpravo „Postava“,
    „Organizátor“ (u organizátora), „Aplikace“ a pod nimi **Odejít ze skupiny**. Obrazovky akcí (třeba „Mince: Adam“ nebo „Nastavení skupiny“) mají užší sloupec
    uprostřed. Na telefonu se nic nezměnilo.
- [ ] **Z.7** · C — Bára → **Upravit postavu**. Jméno „Adam“ → **Uložit**: „Tohle jméno už má
      jiná postava.“ Prázdné jméno: „Zadej jméno.“ Pak „Barbora“ → **Uložit**.
  - Obrazovka se zavře a na Hráčích je „Barbora“. Změna se ukáže na všech zařízeních. Pak ji vrať.
- [ ] **Z.8** · C — **H2 Básnička** → **Upravit úkol**, odškrtni **Aktivní** → **Uložit**.
  - A a B úkol v seznamu nevidí. C ho vidí dál, zašedlý s chipem „Neaktivní“ na konci seznamu.
  - C: H2 → **Upravit úkol** → ✓ **Aktivní** → **Uložit**. Úkol se všem vrátí na své místo.
- [ ] **Z.9** · A — Druhý organizátor: 3 s drž nadpis „Nástěnka“ → kód organizátora.
  - C otevře **Vyhodnotit kolo** a nechá stránku otevřenou. U A je na Nástěnce **Vyhodnotit kolo**
    zašedlé a nad tlačítky „Kolo je zamčené. Jestli ho teď nevyhodnocuje jiný organizátor, můžeš
    ho odemknout.“ s **Odemknout kolo**. Neťukej na něj, C právě vyhodnocuje.
  - C se šipkou vrátí na Nástěnku. U A je **Vyhodnotit kolo** zase aktivní a upozornění zmizí.
  - A → Profil → **Rezignovat na organizátora**: zmizí sekce „Organizátor“, **Kategorie**,
    **Vyhodnotit kolo**, **Nová anketa**, kapsle s knihou a **+** i organizátorské akce v nabídkách
    karet. Na Úkolech a Odměnách má A místo kapsle kulatou žárovku.
- [ ] **Z.10** · B — Profil → Postava → **Změnit PIN**.
  - Otevře se samostatná obrazovka se šipkou zpět, ne dialog.
  - Současný `1111` a nový `2468` dvakrát → „Současný PIN nesedí.“ Současný `2222`, nový `2468` a
    `2469` → „Nové PINy se neshodují.“ Současný `2222` a dvakrát `2468` → „PIN je změněný…“.
    **Hotovo** vrátí na Profil.
  - **Odpojit postavu od tohoto zařízení** → potvrzení s Bárou → **Odpojit**. Profil ukazuje „Nemáš
    vybranou postavu“. **Přejít na hráče** → Bára → PIN 2222 je „Špatný PIN.“, 2468 projde.
    Karta, statistiky i historie jsou zpátky. PIN pak stejně vrať na 2222.
- [ ] **Z.11** · A — Profil → **Odejít ze skupiny**.
  - Lišta dole rychle zajede, otevře se úvodní stránka bez lišty a verze vpravo nahoře sedí s
    nasazenou. Stejnou verzi ukazuje Profil úplně dole.
  - Skupina má vlevo ikonu vstupu (šipku do dveří), ne zámek. Ťukni na ni. Pustí tě dovnitř bez
    kódu, rovnou na Nástěnku jako Adam.
- [ ] **Z.12** · A — Zapni režim letadlo.
  - Objeví se pruh „Offline! Změny se odešlou po připojení“.
  - Rezervace skončí hláškou „Jsi offline! Připoj se a zkus to znovu.“
  - Po vypnutí režimu letadlo pruh zmizí a data se načtou.
- [ ] **Z.13** · B — Přepni na **EN**, pak na **DE**.
  - Aplikace je anglicky: S1 je „S1 Squats“, R1 „R1 Extra dessert“, štítky „Movement“ / „Head“,
    tlačítko rezervace „Reserve for the next round“. Úkoly bez překladu zůstanou česky.
  - V DE je „S1 Kniebeugen“ a „Für die nächste Runde reservieren“. Pak zpět na CS.
- [ ] **Z.14** · C — Pád během vyhodnocení. **Vyhodnotit kolo**, zaškrtni Adama, stránku nech
      otevřenou a zavři celé okno aplikace. Pak ji znovu otevři.
  - Kolo zůstalo zamčené: **Vyhodnotit kolo** je zašedlé a nad tlačítky stojí „Kolo je zamčené.
    Jestli ho teď nevyhodnocuje jiný organizátor, můžeš ho odemknout.“
  - **Odemknout kolo** → upozornění zmizí, **Vyhodnotit kolo** je zase aktivní a hráči mohou
    rezervovat.
  - **Vyhodnotit kolo**: Adam je pořád zaškrtnutý, zaškrtnutí přežilo i pád.
  - Vypni na C síť a projdi **Pokračovat**, **Pokračovat**, **Dokončit**: „Jsi offline! Připoj se a zkus to
    znovu.“ Stránka zůstane otevřená a nic se nezapíše. Síť zapni a vrať se šipkou.
- [ ] **Z.15** · C, A — Konec anket.
  - C: večeře → **Upravit anketu** → Konec hlasování za 2 minuty → **Uložit**. Pod otázkou je
    „Hlasuje se do …“. Počkej 2 minuty: večeře sama zmizí z Nástěnky a vpravo od „Ankety“ je
    **Starší ankety (1)**. Ten odkaz otevře samostatnou obrazovku „Starší ankety“, kde má večeře
    chip „Ukončená“ a „Skončila …“. Její **Zobrazit detail** už **Změnit hlas** nenabízí.
  - C: výlet → **Upravit anketu** → **Ukončit hlasování**. Na Nástěnce zbude jen **Starší ankety
    (2)**. Úprava skončené ankety nemá konec hlasování ani **Ukončit hlasování**.
  - A: skončené ankety nikam nehlásí, obě jsou ve **Starších anketách (2)**. Detail výletu ukazuje
    výsledky: Hory 1, Voda 2, Les 0, „Hlasovali: 3 z 3“, bez jmen.
  - C: ve Starších anketách večeře → **Upravit anketu** → **Smazat anketu** → „Opravdu smazat?
    Smažou se i všechny hlasy.“ → **Ano, smazat**. Obrazovka se zavře, večeře zmizí všem a
    zbude **Starší ankety (1)**.
- [ ] **Z.16** · C, A — Přístup k postavě. C: Hráči → Adam → **Přístup k postavě**.
  - Obrazovka „Přístup k postavě: Adam“ ukazuje „Přihlášená zařízení: 1“. **Nastavit PIN** je zašedlé, dokud
    pole nemá 4 číslice. `1357` → **Nastavit PIN** → „Postava Adam má nový PIN. Řekni ho hráči.“
  - **Odpojit ze všech zařízení** → červené potvrzení → **Odpojit** → „Postava Adam je odpojená ze
    všech zařízení.“ A: Profil hned ukazuje „Nemáš vybranou postavu“. Adam s PINem 1111 je „Špatný
    PIN.“, s 1357 projde.
  - C vrátí Adamovi PIN 1111.
- [ ] **Z.17** · C, A, B — Nový kód skupiny. C: Profil → Organizátor → **Změnit kód skupiny**.
  - Pole má předvyplněný kód z šesti velkých písmen a číslic. Napiš `ab` (pole ho zvětší na `AB`)
    → „Kód musí mít aspoň 4 znaky.“ Pak `NOVY01` → **Změnit kód a odhlásit ostatní**.
  - Obrazovka ukáže velké `NOVY01`, **Hotovo** vrátí na Profil. C zůstává ve skupině, nic se mu
    nezměnilo.
  - A i B během chvilky skončí na úvodní stránce s kartou „Kód skupiny … se změnil“ a
    **Zadat nový kód**. Skupina má v seznamu vlevo zámek místo ikony vstupu. Dialog píše „Organizátor změnil kód skupiny…“. Starý kód je „Neplatný
    kód.“, `NOVY01` pustí dovnitř a Adam i Bára mají své postavy, mince a historii jako předtím.
  - Ťukni na skupinu i na zařízení, které jsi předtím nezavřel: bez nového kódu dovnitř nepustí.
- [ ] **Z.18** · C, A — Pozvánka organizátora. C: Profil → Organizátor → **Pozvat organizátora**.
  - Text „Pozvánka je jednorázový kód platný 24 hodin…“ → **Vytvořit pozvánku**: velký osmiznakový
    kód, „Platí do …“ (zítra ve stejnou dobu) a pod ním odkaz.
  - **Sdílet odkaz** otevře systémové sdílení (na PC bez něj **Zkopírovat odkaz** a „Zkopírováno“).
    Pošli odkaz na A (na iPhonu by se otevřel v Safari, který má jinou paměť než nainstalovaná
    aplikace).
  - A: odkaz otevře aplikaci s dialogem skupiny, kód je vyplněný a nad ním „Kód z pozvánky je už
    vyplněný…“ → **Vstoupit**. A je zpátky ve skupině jako Adam a na Nástěnce má **Kategorie** a
    **Vyhodnotit kolo**, na Profilu sekci „Organizátor“.
- [ ] **Z.19** · B — Stiskni a 3 s drž „Nástěnka“ a zadej stejný kód pozvánky.
  - „Kód neplatí. Pozvánka mohla vypršet nebo ji už někdo použil.“ B organizátorem není.
- [ ] **Z.20** · C — Profil → Organizátor → **Seznam organizátorů**.
  - Samostatná obrazovka: Cyril s chipem „Ty“ a bez **Odebrat**, Adam s „Organizátorem od …“ a
    **Odebrat**. Seznam má tmavší podklad než karta kolem, jako akce v nabídce karty. Pod seznamem
    žádná další věta. Sekce „Nepoužité pozvánky“ chybí.
  - Vrať se, vytvoř další pozvánku a znovu otevři **Seznam organizátorů**: v „Nepoužitých pozvánkách“ je s
    „Platí do …“. **Zrušit** ji odebere.
  - U Adama **Odebrat**: „Adam přijde o práva organizátora a ve skupině zůstane jako hráč…“ →
    **Odebrat organizátora**. Adam ze seznamu zmizí.
  - A během chvilky přijde o **Kategorie**, **Vyhodnotit kolo** i sekci „Organizátor“. Adam, jeho
    mince a historie zůstanou.
- [ ] **Z.21** · C, A, B — Návrhy hráčů. C: **Nastavení skupiny** → Mince za schválený návrh
      **20** → **Uložit**.
  - A: na Úkolech je vpravo vedle nadpisu kulatá žárovka **Navrhnout úkol**. Otevře samostatnou
    obrazovku „Navrhnout úkol“: Název, Popis, Kategorie (Hlava, Pohyb, Spolupráce, Tým),
    Obtížnost, Min. a Max. hráčů a „Podle obtížnosti: +140“. Bez názvu **Poslat návrh**
    ukáže „Napiš název.“
  - Název „N1 Ranní rozcvička“, Popis „Vedeš rozcvičku pro všechny.“, kategorie **Pohyb**,
    Obtížnost **2** (mince +120) → **Poslat návrh**. Na Úkolech je nad seznamem „Moje návrhy“ s
    kartou N1, chip „Pohyb“ a +120. B ji nevidí.
  - B: na Odměnách **Navrhnout odměnu**. Název „N2 Zpívání“, bez ceny **Poslat návrh** ukáže „Cena
    musí být celé číslo, aspoň 0.“ Cena **50**, Forma **Odměna** → **Poslat návrh**. Pak ještě
    dva návrhy „a“ a „b“ za 10. Nad seznamem je „Moje návrhy“ se třemi kartami a „Máš tři návrhy,
    které čekají…“. Žárovka otevře obrazovku jen s touto větou. Ťukni na „a“: „Čeká na rozhodnutí
    organizátora.“ a červené **Stáhnout návrh** → karta zmizí. Stejně stáhni „b“.
  - C: Nástěnka ukazuje v „Čeká na tebe“ „Návrhy čekají: 2“ a **Zobrazit návrhy**, které přepne
    na Úkoly. Nahoře je sekce „Návrhy“ s N1 a „Navrhl(a) Adam“. Ťukni na N1: „Návrh hráče Adam“,
    **Schválit** a červené **Zamítnout**.
  - **Schválit**: obrazovka „Schválit návrh“ s „Návrh hráče Adam“ a „Adam dostane za návrh: +20“,
    pod tím formulář úkolu vyplněný návrhem („Podle obtížnosti: +120“). Název přepiš na „N1 Ranní
    rozcvička|N1 Morning warm-up|N1 Morgengymnastik“ → **Uložit**. Sekce „Návrhy“ na Úkolech
    zmizí a N1 je mezi úkoly u všech. V nabídce N1 je „Úkol vytvořil(a) Adam.“
  - C: Odměny → „Návrhy“ → N2 → **Zamítnout** → obrazovka „Zamítnout návrh“. Tlačítko je
    zašedlé, dokud chybí důvod. Důvod „Zpívání už máme.“ → **Zamítnout návrh**. „Čeká na tebe“ u
    C zmizí.
  - A: „Čeká na tebe“ ukazuje „Návrh schválen: N1 Ranní rozcvička“ a „Organizátor ho přidal do
    hry. Mince za návrh: 20.“ **Zobrazit úkoly** otevře Úkoly, „Moje návrhy“ tam už nejsou a
    upozornění na Nástěnce zmizelo. Adam
    má **400**, v Historii je „Schválený návrh: N1 Ranní rozcvička“ +20 a ve Statistikách
    vydělané mince 590.
  - B: „Návrh zamítnut: N2 Zpívání“ a „Důvod: Zpívání už máme.“ → **Skrýt**. „Moje návrhy“ na
    Odměnách zmizely, Bára má pořád 380.
  - Odkliknutá upozornění se mažou i z databáze: v konzoli v `notices` Adama ani Báry nic není a
    po znovuspuštění aplikace se nevrátí.
- [ ] **Z.22** · C — Do knihovny. **N1 Ranní rozcvička** → nabídka má **Navrhnout do knihovny**.
      Obrazovka „Navrhnout do knihovny“ s „Správce aplikace ho může přidat do knihovny pro všechny
      skupiny.“ → **Navrhnout do knihovny**.
  - V nabídce N1 je teď „Navrženo do knihovny“ a akce zmizela. Stejně pošli **H4 Origami**.
  - S1 (kopie z knihovny) **Navrhnout do knihovny** nemá, v nabídce stojí „Úkol pochází z hlavní
    knihovny.“ S4 (obtížnost upravená v 3.8) má „Úkol pochází z hlavní knihovny, ale byl
    upraven.“ A ani B akci **Navrhnout do knihovny** nemají nikde.
  - Skupina z konzole: dál nic, o návrzích rozhoduje až správce.
- [ ] **Z.23** · C — Jen s účtem správce. Na Profilu v „Aplikaci“ **Správa aplikace** není. Profil
      → **Odejít ze skupiny** → na úvodní stránce v „Aplikaci“ poslední řádek **Správa aplikace**
      → testovací skupina.
  - „Organizátoři: 1“ a v seznamu Cyril. Správce u něj má **Odebrat**, jen když to není on sám.
  - **Vypnout kód organizátora** → potvrdit: řádek se změní na „Kód organizátora je vypnutý“.
    Skupina z konzole pak kód organizátora v „Přístupu organizátora“ nepřijme.
  - Šipka zpět vrátí na úvodní stránku. Skupina má ikonu vstupu, C se do ní vrátí bez kódu.
- [ ] **Z.24** · C — Jen s účtem správce. Na úvodní stránce **Správa aplikace** → Knihovna →
      **Úkoly** → S1 → **Upravit úkol**: stejný formulář jako ve skupině. Popis přepiš na „Udělej 25 dřepů.|Do 25
      squats.|Mach 25 Kniebeugen.“ → **Uložit**.
  - Zpátky v seznamu má S1 nový popis a v nabídce chip o verzi víc než předtím.
  - S4 → **Upravit úkol** → Obtížnost **4** → **Uložit**. S4 má +160.
  - Šipkou zpět: v Knihovně má **Návrhy do knihovny** vpravo 2. Obrazovka ukáže N1 a H4, obě se
    „Skupina: Test 26. 9.“. Nabídka N1: „Navrhl(a) Cyril“, „Nápad hráče: Adam“, **Přidat do
    knihovny** a červené **Zamítnout návrh**.
  - **Přidat do knihovny**: formulář knihovny s názvem i překlady z kroku Z.21 → **Uložit**. Zbude
    H4 → **Zamítnout návrh** → Důvod „Origami je moc místní.“ → **Zamítnout návrh**. „Žádný návrh
    nečeká.“ a v Knihovně u řádku číslo není. V Knihovně → **Úkoly** je N1 s +120.
- [ ] **Z.25** · C — Zpátky na úvodní stránce ťukni na testovací skupinu (ikona vstupu). Profil →
      Organizátor: **Aktualizace z knihovny** má vpravo 2.
  - Obrazovka „Aktualizace z knihovny“, sekce „Novější verze v knihovně“: karta S1 s chipem
    „Úkol“ a pod ní „Popis“, starý text
    přeškrtnutý a nový pod ním. Karta S4 má navíc chip „Upraveno ve skupině“ (obtížnost se měnila
    v 3.8) a změnu „Obtížnost“ 3 na 4 a „Mince“ 140 na 160. Dole **Převzít všechny (2)**.
  - Ťukni na S1: nabídka se stejnými změnami, „Žádná rezervace na příští kolo.“ a **Převzít
    aktualizaci** → S1 ze seznamu zmizí. Na Úkolech má S1 nový popis a pořád +100.
  - **Převzít všechny (1)**: dialog „Převzít všechny aktualizace“ s „Ve skupině upravené,
    aktualizace úpravy přepíše.“ a „Žádná rezervace na příští kolo.“ → **Převzít všechny (1)** →
    „Všechno z knihovny je aktuální.“ V Organizátoru už u řádku číslo není a S4 má +160.
  - A ani B na Profilu řádek nemají a na Úkolech nevidí ikonu knihy.
  - Nabídka N1 ukazuje „Úkol pochází z hlavní knihovny.“ a „Úkol vytvořil(a) Adam.“ a
    **Navrhnout do knihovny** nemá. H4 ukazuje „Úkol vytvořil(a) Cyril.“ (organizátor ho založil
    s postavou), „Zamítnuto: Origami je moc místní.“ a **Navrhnout do knihovny** zase nabízí.
  - Obnovit z knihovny: S4 → **Upravit úkol** → Obtížnost **3** → **Uložit**. Nabídka S4 má „Úkol
    pochází z hlavní knihovny, ale byl upraven.“ a nově **Obnovit z knihovny**. Úprava S4 od
    knihovny neodpojila.
  - Organizátor: u **Aktualizace z knihovny** číslo není (knihovna nemá nic novějšího), ale
    obrazovka má sekci „Upravené ve skupině“ s S4 a změnou „Obtížnost“ 4 na 3. Hromadné převzetí
    tu není.
  - S4 → **Obnovit z knihovny**: stránka se šipkou zpět, karta S4, změna Obtížnost 3 na 4,
    „Obnovení vrátí verzi z knihovny a úpravy skupiny přepíše.“ → **Obnovit z knihovny**. S4 má
    zase +160, „Úkol pochází z hlavní knihovny.“ a **Obnovit z knihovny** zmizí.
- [ ] **Z.26** · C — Mazání ve skupině. Na Úkolech **+** → „X Pokus“, obtížnost 1 → **Uložit**.
  - X Pokus → **Upravit úkol**: úplně dole pod kartou červené **Smazat úkol**. Ťukni: na místě se
    rozbalí „Úkol „X Pokus“ zmizí jen z této skupiny.“, „Vznikl přímo ve skupině, takže vrátit to
    nepůjde.“, **Zrušit** a červené **Smazat**. **Zrušit** to zase sbalí.
  - **Smazat úkol** → **Smazat**: obrazovka se vrátí na Úkoly a X Pokus zmizí u všech.
  - S1 → **Upravit úkol** → **Smazat úkol**: tady „Je z knihovny, takže ho z ní půjde přidat
    znovu.“ → **Smazat**. Na Úkolech S1 není. **Přidat z knihovny**: S1 už není zašedlý, vyber ho
    → přidej. S1 je zpátky s popisem z knihovny a +100. Ve skupině založené v konzoli je S1
    vlastní úkol skupiny bez knihovny, tuhle část vynech.
  - Na Odměnách **+** → „X Odměna“, cena 10 → **Uložit** → **Upravit odměnu** → **Smazat
    odměnu** → **Smazat**. Odměna zmizí.
  - Hráči: **+** je kulaté tlačítko vpravo vedle nadpisu, jako na Úkolech. Založ postavu
    „X Host“ (PIN 0000) a na Nástěnce ji schval. X Host → **Upravit postavu**: pod kartou
    **Smazat postavu** → „Postava X Host zmizí ze skupiny i s historií mincí a vrátit to
    nepůjde.“ → **Smazat**. X Host zmizí ze seznamu.
  - Adam → **Upravit postavu**: místo tlačítka jen „Smazat jde jen postavu, ke které není
    připojené žádné zařízení. Odpojíš je v Přístupu k postavě.“ Zůstatky se nezměnily.
- [ ] **Z.27** · C — Kopie skupiny. Profil → **Odejít ze skupiny** → Správa aplikace → **Nová
      skupina**: název „Test kopie“, adresa `test-20260926-kopie`, kód `KOPIE1` → **Pokračovat** →
      **Zkopírovat ze skupiny…**.
  - Kroky pod nadpisem jsou teď „1. Základ 2. Skupina 3. Shrnutí“. Seznam skupin bez rozpracovaných,
    **Pokračovat** je zašedlé, dokud žádnou nevybereš. Vyber „Test 26. 9.“ → **Pokračovat**.
  - Shrnutí: „Kopie skupiny Test 26. 9.“ a „Nastavení, úkoly i odměny se zkopírují, i ty vypnuté.
    Hráči, rezervace ani mince ne.“ → **Založit skupinu** → pozvánka. **Sdílet odkaz** (nebo
    **Zkopírovat odkaz**) si pošli na C → **Hotovo**.
  - Otevři odkaz: dialog skupiny „Test kopie“ s vyplněným kódem → **Vstoupit**. Úkolů
    je 17 (H4, N1 i úpravy jako S1 a P3 +150), odměn 6, Hráči prázdní. Nabídka N1 nemá „Návrh
    hráče Adam“, Adam do nové skupiny nepatří. **Nastavení skupiny** má stejné
    hodnoty jako testovací skupina. **Aktualizace z knihovny** nemá číslo a obrazovka říká
    „Všechno z knihovny je aktuální.“ **Přidat z knihovny** na Úkolech ukáže „0 / 0“ a všechno
    zašedlé.
  - Profil → **Odejít ze skupiny**.
- [ ] **Z.28** · Úklid — Ve Správě aplikace u testovací skupiny i „Test kopie“ **Archivovat** (nebo
      v konzoli `archived` = `true`).
  - Skupiny zmizí z výběru. Ve Správě aplikace zůstanou se štítkem „Skrytá“.
  - Knihovna → **Úkoly** → N1 → **Upravit úkol**: úplně dole **Smazat z knihovny** → „Položka
    „N1 Ranní rozcvička“ zmizí z knihovny natrvalo a vrátit to nepůjde.“ a „Skupiny, které ji
    mají, si svou kopii nechají.“ → **Smazat**. N1 z knihovny zmizí, ať příští průchod nabízí
    jen testovací data.

---

## Rychlá verze (smoke test)

Na drobná vydání, zhruba 15 minut na nové testovací skupině. Zůstatky nemusí přesně sedět s
tahákem.

0.1 (verze) → 1.2 → 2.1–2.2 → 3.1–3.4 → 3.6–3.7 → 3.14–3.15 (ankety) → K1.1 → K1.3–K1.4 → K1.9 → K1.11 → K1.14–K1.15
(výsledky kola) → K2.2
→ K2.3 + K2.6 (dvojice) → K2.9 (dvojice se zruší oběma) → K2.13 + K2.16 (přihozy) → K2.17–K2.18 →
Z.11 (návrat bez kódu).

## Co scénář nepokrývá

Pravidla, která se na třech lidech nedají pořádně vyvolat, hlídají automatické testy (`npm run
verify` a `npm run test:rules`). Patří sem ořezání přeplněné skupiny na nejchudší hráče,
automatické doplnění terčů při překročení limitu, shoda přihozů a pořadí dražby, vlastní řádek
v žebříčku místo pátého místa (se třemi hráči nikdo z první pětky nevypadne), vypršení pozvánky
organizátora po 24 hodinách, přihlášení účtem Google, který už patří jinému zařízení, zakládání
skupiny přerušené uprostřed (štítek „Rozpracovaná“, dokončení nebo smazání), propadnutí rezervace
na úkol nebo dvojice s parťákem, které organizátor mezitím smazal, a všechna oprávnění ve Firestore Rules. Tenhle scénář ověřuje, že celek drží pohromadě na skutečných
zařízeních a v reálných prohlížečích.

## Jak scénář rozšiřovat

- Nová funkce dostane krok tam, kde ji hráči přirozeně použijí, ne na konec. Čísla kroků klidně
  přečísluj.
- Každý krok říká, kdo, co udělat (přesný text tlačítka) a co ověřit (přesný text, který má
  aplikace ukázat).
- Když krok hýbe mincemi, přepočítej [tahák](#tahák-zůstatky-mincí) a kontroly v dalších kolech.
- Když potřebuje nová data, doplň je do `tasks.tsv` / `rewards.tsv` a oprav počty v krocích S.3,
  S.5, 3.6, 3.7, Z.4 a Z.27.

## Záznam z testování

| Datum | Verze | Testoval | Výsledek | Chyby (krok → popis) |
| ----- | ----- | -------- | -------- | -------------------- |
|       |       |          |          |                      |

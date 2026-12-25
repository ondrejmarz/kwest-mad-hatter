import type { RulesContent } from './types.ts';

/**
 * Czech is the source of truth for the rules too. Keep the text plain: no bold, no dashes as
 * punctuation, and name buttons and chips exactly as the app shows them.
 */
export const rulesCs: RulesContent = {
  title: 'Pravidla hry',
  intro: 'Všechna pravidla na jednom místě. Ťukni na pravidlo s otazníkem a dozvíš se podrobnosti.',
  contents: 'Obsah',
  related: 'Souvisí',
  checkedAt: 'Pravidla odpovídají hře ke dni {date}.',
  sections: {
    basics: { title: 'Jak se hraje', short: 'Jak se hraje' },
    character: { title: 'Skupina a postava', short: 'Postava' },
    tasks: { title: 'Úkoly', short: 'Úkoly' },
    reservations: { title: 'Rezervace na příští kolo', short: 'Rezervace' },
    currentRound: { title: 'Úkol na probíhající kolo', short: 'Probíhající kolo' },
    teams: { title: 'Dvojice a skupiny', short: 'Dvojice a skupiny' },
    auction: { title: 'Dražba odměn', short: 'Dražba' },
    punishments: { title: 'Tresty', short: 'Tresty' },
    evaluation: { title: 'Vyhodnocení kola', short: 'Vyhodnocení' },
    coins: { title: 'Mince', short: 'Mince' },
    visibility: { title: 'Co je veřejné a co tajné', short: 'Kdo co vidí' },
    settings: { title: 'Nastavení skupiny', short: 'Nastavení' },
  },
  rules: {
    goal: {
      summary:
        'Plníš úkoly, vyděláváš mince a utrácíš je v dražbě za odměny, nebo za tresty pro ostatní.',
      detail: {
        title: 'O co ve hře jde',
        blocks: [
          'KWEST hraje skupina lidí, kteří spolu tráví pár dní, třeba na výletě nebo na táboře. Každý hraje za svou postavu. Za splněné úkoly dostáváš mince, za nesplněné platíš pokutu. Mince pak utrácíš v dražbě: za odměnu pro sebe, nebo za trest pro někoho jiného.',
          'Úkoly, odměny i tresty se odehrávají ve skutečném světě. Aplikace hlídá pravidla, počítá mince a pamatuje si, kdo co má.',
        ],
      },
    },
    rounds: {
      summary:
        'Hra běží po kolech. V každém kole plníš jeden úkol a chystáš si úkol na příští kolo.',
      detail: {
        title: 'Kolo',
        blocks: [
          'Kolo trvá od jednoho vyhodnocení do dalšího. Obvykle je to jeden den, ale záleží na organizátorovi.',
          'Během kola:',
          [
            'plníš svůj úkol na probíhající kolo,',
            'rezervuješ si úkol na příští kolo,',
            'přihazuješ v dražbě na odměny.',
          ],
          'Na konci kola organizátor zapíše, kdo svůj úkol splnil. Aplikace rozdá mince, vyhodnotí dražbu, rozdělí úkoly na příští kolo a začne nové kolo.',
        ],
      },
    },
    inbox: {
      summary: 'Nahoře na Nástěnce je „Čeká na tebe“: co od tebe hra právě potřebuje.',
      detail: {
        title: 'Čeká na tebe',
        blocks: [
          'Nahoře na Nástěnce najdeš:',
          [
            'výsledky posledního kola, dokud je nepřijmeš,',
            'pozvánky do dvojic, které čekají na tvou odpověď,',
            'pozvánky, které jsi poslal(a): dokud parťák neodpoví a pak jeho odpověď,',
            'připomínku, když nemáš úkol na probíhající kolo nebo rezervaci na příští a to kolo už má otevřené kategorie. Když tě o ně připravil parťák, připomínka řekne proč,',
            'ankety, ve kterých jsi ještě nehlasoval,',
            'jak organizátor rozhodl o tvém návrhu.',
          ],
          'Organizátor tu navíc vidí postavy, které čekají na schválení, a návrhy hráčů.',
          'Kolik těchto položek je, ukazuje číslo na ikoně Nástěnky v dolní liště. Odeslaná pozvánka, která ještě čeká, se nepočítá. Nic z toho samo nevyskočí. Výsledky vyřídíš tlačítkem „Přijmout“ na jejich stránce, pozvánku odpovědí, odpověď na svou pozvánku tlačítkem „Skrýt“ a připomínku tím, že ji splníš, nebo taky tlačítkem „Skrýt“. Přijaté výsledky a skryté rozhodnutí o návrhu zmizí ze všech tvých zařízení, ostatní skryté připomínky si pamatuje každé zařízení zvlášť.',
        ],
      },
    },
    polls: {
      summary:
        'Organizátor může na Nástěnce vyhlásit anketu. Každá schválená postava hlasuje jednou.',
      detail: {
        title: 'Ankety',
        blocks: [
          'Ankety jsou na Nástěnce pod Současným kolem. Hlasuje se v detailu ankety (ťukni na anketu a zvol „Zobrazit detail“), kde najdeš i výsledky. Dokud anketa běží, můžeš svůj hlas změnit.',
          'Hlasuje postava, ne zařízení. Organizátor určí, jestli jde vybrat jednu možnost, nebo víc, jestli je anketa anonymní a jestli má konec hlasování.',
          'Výsledky uvidíš, až když sám hlasuješ, nebo když anketa skončí. Organizátor je vidí průběžně, v anonymní anketě ale ani on neví, kdo jak hlasoval.',
          'Ankety nehýbou mincemi a hlasovat jde i v zamčeném kole. Skončené ankety najdeš pod odkazem Starší ankety.',
        ],
      },
    },
    joinGroup: {
      summary:
        'Do skupiny vstoupíš kódem od organizátora. Aplikace si ji zapamatuje a příště tě pustí rovnou dovnitř.',
      detail: {
        title: 'Vstup do skupiny',
        blocks: [
          'Na úvodní obrazovce ťukni v sekci Skupiny na svou skupinu a zadej kód. Stačí to jednou, při dalším spuštění tě aplikace pustí rovnou dovnitř. Ze skupiny odejdeš na Profilu tlačítkem „Odejít ze skupiny“ a zpátky se vrátíš bez kódu.',
          'Když organizátor změní kód skupiny, odhlásí tím ze skupiny všechna zařízení. Aplikace ti řekne proč, zadáš nový kód a postava ti zůstane.',
          'Organizátorem se stane ten, komu organizátor dá jednorázovou pozvánku. Zadá ji místo kódu při vstupu do skupiny, nebo už ve skupině po dlouhém stisku nadpisu obrazovky. Pozvánka platí 24 hodin a jen jednou.',
          'Tip: Nainstaluj si aplikaci na plochu ještě před vstupem do skupiny. Na iPhonu má nainstalovaná aplikace vlastní paměť, oddělenou od Safari. Kdo vstoupí v Safari a teprve potom aplikaci nainstaluje, musí v ní zadat kód i PIN postavy znovu.',
        ],
      },
    },
    newCharacter: {
      summary:
        'Založ si postavu se jménem a čtyřmístným PINem. Hrát můžeš, až ji organizátor schválí.',
      detail: {
        title: 'Nová postava',
        blocks: [
          'Na záložce Hráči ťukni na +, zadej jméno a PIN. Dokud postavu organizátor neschválí, čeká šedě v sekci „Čeká na schválení“ a nejde si ji vzít. Schválením dostane postava počáteční mince.',
          'PIN si zapamatuj. Bez něj se ke své postavě na jiném zařízení nedostaneš. Na Profilu ho změníš, když znáš ten současný. Zapomenutý PIN ti nastaví organizátor.',
        ],
      },
    },
    claimCharacter: {
      summary:
        'Postavu si zabereš PINem. Jedno zařízení drží jednu postavu, jedna postava může být na víc zařízeních.',
      detail: {
        title: 'Tvoje postava',
        blocks: [
          'Ťukni na svou postavu na záložce Hráči a zaber si ji zadáním PINu. Ten je potřeba jen jednou, aby si nikdo omylem nevzal cizí postavu. Tvoje zařízení si pak přihlášení k postavě pamatuje.',
          [
            'Když si na zařízení zabereš jinou postavu, tu předchozí tím pustíš.',
            'Svou postavu můžeš mít zároveň na víc zařízeních, třeba na telefonu i na tabletu.',
            'Od postavy se odpojíš na Profilu nebo na její kartě tlačítkem „Odpojit postavu od tohoto zařízení“.',
            'Na Profilu vidíš, na kolika zařízeních je postava přihlášená. Je jich víc, než čekáš? Organizátor ji umí odpojit ze všech zařízení a dát jí nový PIN.',
          ],
        ],
      },
    },
    taskCoins: {
      summary:
        'V každém kole máš mít úkol. Splněný vynese mince, nesplněný stojí pokutu. Kolo bez úkolu taky.',
      detail: {
        title: 'Mince za úkoly',
        blocks: [
          'Každý úkol má obtížnost (pruh u pravého okraje karty, čím těžší, tím je plnější) a podle ní odměnu. Nejlehčí úkol vynese 100 mincí, nejtěžší 200. Kolik který úkol vynese, vidíš na jeho kartě.',
          [
            'Nesplněný úkol stojí pokutu za nesplnění. Je stejná pro všechny, ať byl úkol lehký nebo těžký.',
            'Kolo bez úkolu stojí pokutu bez úkolu.',
          ],
          'Kdo úkol splnil, rozhoduje organizátor při vyhodnocení. Mince se připisují i strhávají až tehdy.',
        ],
      },
    },
    taskTypes: {
      summary: 'Úkoly jsou pro jednotlivce, pro dvojice a pro skupiny.',
      detail: {
        title: 'Typy úkolů',
        blocks: [
          [
            'Jednotlivci: úkol děláš sám.',
            'Dvojice (chip „Dvojice“): přesně dva hráči. Parťáka si pozveš sám.',
            'Skupiny (chip „Skupina“ s počtem hráčů, třeba „Skupina (3–4)“): každý se hlásí sám a skupina se poskládá při vyhodnocení.',
          ],
          'Za splnění dostane každý člen dvojice nebo skupiny celou odměnu úkolu. Organizátor posuzuje každého zvlášť.',
        ],
      },
    },
    categories: {
      summary: 'Úkol si můžeš vzít jen z kategorie, kterou organizátor pro dané kolo otevřel.',
      detail: {
        title: 'Otevřené kategorie',
        blocks: [
          'Úkoly mají kategorie (štítky na kartě). Organizátor otevírá kategorie zvlášť pro probíhající kolo a zvlášť pro příští kolo. Jako kategorie fungují i typy úkolů: otevřít „Dvojice“ otevře všechny úkoly pro dvojice. Úkol je otevřený, když je otevřená aspoň jedna jeho kategorie nebo jeho typ.',
          'Při vyhodnocení se kategorie příštího kola stanou kategoriemi nového kola. Nabídka na další kolo je pak prázdná, dokud ji organizátor znovu neotevře.',
          'Tip: Filtry „Jen na probíhající kolo“ a „Jen na příští kolo“ ukážou, co si právě můžeš vzít.',
        ],
      },
    },
    onceOnly: {
      summary: 'Každý úkol uděláš nejvýš jednou za celou hru, i ten, který se ti nepovedl.',
      detail: {
        title: 'Úkol jen jednou',
        blocks: [
          'Úkol, který jsi splnil i nesplnil, už znovu nerezervuješ ani nevezmeš. Aplikace napíše „Tenhle úkol už si měl.“ Stejně tak nejde rezervovat úkol, který máš právě teď. Ostatní hráči ho dělat můžou.',
          'Na úkol, který už máš za sebou, tě nikdo nepozve ani do dvojice. Úkol, ze kterého ses během kola přepnul jinam, se nepočítá, ten jsi nedělal.',
        ],
      },
    },
    proposals: {
      summary:
        'Nový úkol nebo odměnu můžeš navrhnout organizátorovi. Najednou můžou čekat nejvýš tři tvoje návrhy.',
      detail: {
        title: 'Návrhy',
        blocks: [
          'Na kartě Úkoly nebo Odměny klepni na žárovku vedle nadpisu a popiš svůj nápad. Mince za úkol se řídí jeho obtížností, cenu odměny navrhneš ty. Návrh vidíš jen ty a organizátoři.',
          'Dokud organizátor nerozhodne, najdeš návrh v sekci „Moje návrhy“ a můžeš ho stáhnout. Čekat můžou tři najednou, další pošleš, až organizátor některý vyřídí.',
          'Organizátor návrh může upravit a schválit, nebo ho zamítne a napíše proč. Jak rozhodl, uvidíš na Nástěnce v „Čeká na tebe“. Schválený úkol nebo odměna je pak ve hře pro všechny a po klepnutí na kartu je vidět, čí to byl nápad.',
          'Když to organizátor nastaví, dostaneš za schválený návrh mince. Uvidíš je v historii a počítají se mezi vydělané.',
        ],
      },
    },
    reserve: {
      summary:
        'Úkol na příští kolo si rezervuješ. Mít můžeš jen jednu rezervaci, nová nahradí tu starou.',
      detail: {
        title: 'Rezervace',
        blocks: [
          'Otevři úkol a dej „Rezervovat na příští kolo“. Až do zamčení kola můžeš rezervaci zrušit nebo vyměnit za jinou. Svou rezervaci vidíš na Profilu. Přijatá pozvánka do dvojice je taky tvoje rezervace.',
          'Rezervace ještě neznamená, že úkol dostaneš. To se rozhodne až při vyhodnocení.',
          'Rezervace je tajná. Ostatní vidí jen, že nějakou máš („Má rezervaci“), a u úkolu počet zájemců („Má zájemce (2)“). Dvojice se počítá jako jeden zájemce. Kdo úkol dostal, uvidí všichni až po vyhodnocení.',
        ],
      },
    },
    poorerRule: {
      summary: 'Když o stejný úkol stojí víc hráčů, dostane ho chudší.',
      detail: {
        title: 'Pravidlo chudšího',
        blocks: [
          'Když si stejný úkol na příští kolo zarezervuje víc hráčů, dostane ho ten, kdo má méně mincí. Hra tak pomáhá těm, kterým se zatím tolik nedaří.',
          'Rozhoduje zůstatek po celém vyhodnocení, tedy už s mincemi za úkol z končícího kola a po zaplacení odměn vyhraných v dražbě.',
          {
            example:
              'Příklad: Po zúčtování má Adam 200 mincí a Bára 250. Bára pak v dražbě zaplatí 100 a zbude jí 150. Úkol dostane Bára.',
          },
          'Za dvojici se počítá zůstatek jejího chudšího člena. U skupinového úkolu dostanou místa nejchudší z přihlášených.',
          'Při stejném zůstatku vyhraje dřívější rezervace. U dvojice platí čas, kdy ji zakladatel zarezervoval. Kdo rezervaci zruší a zarezervuje znovu, dostane nový čas.',
        ],
      },
    },
    noTask: {
      summary:
        'Když ti rezervace nevyjde, zůstaneš bez úkolu. Vezmi si pak volný úkol na probíhající kolo.',
      detail: {
        title: 'Nevyšlo to',
        blocks: [
          'Kdo při vyhodnocení úkol nedostane, začne nové kolo s chipem „Nemá úkol“. Stane se to, když prohraje s chudším, když se jeho dvojice nebo skupina nesejde, když organizátor rezervovaný úkol nebo postavu parťáka mezitím smaže, nebo když si nic nezarezervoval. Proč to nevyšlo, uvidíš ve výsledcích kola.',
          'Náhradní úkol se nepřiděluje sám. Vezmi si některý volný úkol z kategorií otevřených pro probíhající kolo. Kdo do vyhodnocení žádný úkol mít nebude, zaplatí pokutu bez úkolu.',
        ],
      },
    },
    takeNow: {
      summary:
        'Volný úkol si můžeš vzít rovnou na probíhající kolo. Kdo dřív přijde, ten dřív bere.',
      detail: {
        title: 'Vzít na probíhající kolo',
        blocks: [
          'U úkolu dej „Vzít na probíhající kolo“. Jde to jen u úkolů z kategorií otevřených pro probíhající kolo, které si v tomhle kole ještě nikdo nevzal. Když ťuknete dva naráz, dostane ho jen jeden.',
          [
            'Úkol pro jednotlivce je tvůj hned.',
            'Dvojici založíš pozvánkou a úkol dostanete oba, až parťák přijme. Dokud pozvánka čeká, je úkol pro ostatní zabraný. Když parťák odmítne, úkol se uvolní.',
            'Skupinový úkol na probíhající kolo vzít nejde, jen rezervovat.',
          ],
        ],
      },
    },
    switchTask: {
      summary:
        'Úkol v probíhajícím kole můžeš vyměnit za jiný volný, pokud to organizátor povolil.',
      detail: {
        title: 'Výměna úkolu',
        blocks: [
          'Otevři jiný volný úkol a dej „Přepnout na tenhle“, u úkolu pro dvojici „Vzít na probíhající kolo“ a pozvi parťáka. Tvůj původní úkol se uvolní pro ostatní a nepočítá se ti jako použitý.',
          'Organizátor může výměny vypnout. Kdo už úkol má, ho pak nevymění a nemůže ani zakládat nebo přijímat dvojici na probíhající kolo. Kdo úkol nemá, si ho vzít může vždycky.',
          'Pozor: Když opustíš úkol pro dvojici, přijde o něj i tvůj parťák.',
        ],
      },
    },
    pairInvite: {
      summary: 'Dvojici založíš pozvánkou. Platí, až ji parťák přijme.',
      detail: {
        title: 'Pozvánka do dvojice',
        blocks: [
          'U úkolu pro dvojici vyber parťáka a dej „Rezervovat na příští kolo“ nebo „Vzít na probíhající kolo“. Pozvánka počká na parťáka v „Čeká na tebe“ s tlačítky „Přijmout“ a „Odmítnout“. Ty ji tam vidíš taky, nejdřív s „Čeká na odpověď“ a pak s odpovědí. Odpověď se nedá vzít zpět.',
          'Pozvánku, kterou jsi poslal, vidíš na Profilu na své kartě i s odpovědí parťáka. Parťák ji tam uvidí, až ji přijme.',
          [
            'Pozvánek můžeš dostat víc, přijmout ale jen jednu pro každé kolo. Přijetím další se ta předchozí zruší, a to oběma.',
            'Přijetím pozvánky na příští kolo se zruší tvoje vlastní rezervace.',
            'Pozvánka na příští kolo, kterou parťák do vyhodnocení nepřijme, propadne. Úkol pak nedostane nikdo z vás.',
          ],
        ],
      },
    },
    pairTogether: {
      summary: 'Dvojice se dělá spolu, nebo vůbec. Kdo z ní vycouvá, zruší ji oběma.',
      detail: {
        title: 'Spolu, nebo vůbec',
        blocks: [
          'Dvojice se zruší oběma, když kdokoli z vás:',
          [
            'ťukne na „Zrušit pro oba“ nebo zruší rezervaci,',
            'zarezervuje si jiný úkol,',
            'přijme jinou dvojici,',
            'se v probíhajícím kole přepne na jiný úkol.',
          ],
          'Než to potvrdíš, aplikace tě na to upozorní, přijetí jiné pozvánky ale dvojici zruší bez varování. Parťákovi pak „Čeká na tebe“ řekne, proč úkol nebo rezervaci nemá.',
          'Dvojici na probíhající kolo zrušíš na Profilu na své kartě tlačítkem „Zrušit pro oba“, pokud organizátor nevypnul výměny úkolů. U skupinových úkolů nic z toho neplatí: když jeden odejde, ostatním úkol zůstane.',
        ],
      },
    },
    groupTasks: {
      summary:
        'Ke skupinovému úkolu se hlásí každý sám. Skupina vznikne při vyhodnocení, když se sejde dost lidí.',
      detail: {
        title: 'Skupinové úkoly',
        blocks: [
          'Skupinový úkol má rozsah hráčů, třeba 3 až 4. Každý si ho rezervuje sám a karta úkolu ukazuje, kolik dalších se zatím přihlásilo.',
          'Když se při vyhodnocení sejde méně zájemců, než je minimum, skupina propadne a úkol nedostane nikdo. Když je jich víc, než je maximum, dostanou místa nejchudší a ostatní zůstanou bez úkolu.',
          {
            example:
              'Příklad: Úkol pro 3 až 4 hráče si zarezervuje pět lidí se 120, 90, 300, 90 a 200 mincemi. Úkol dostanou ti se 90, 90, 120 a 200. Hráč s 300 zůstane bez úkolu.',
          },
        ],
      },
    },
    blindAuction: {
      summary: 'Odměny se draží naslepo. Přihodíš aspoň vyvolávací cenu a nejvyšší přihoz vyhraje.',
      detail: {
        title: 'Dražba naslepo',
        blocks: [
          'Cena na kartě odměny je vyvolávací cena, tedy nejnižší možný přihoz. Přihodit můžeš víc a zvýšit si tak šanci. Kdo kolik přihodil, do vyhodnocení nevidí nikdo kromě organizátorů. U odměny je vidět jen počet zájemců. Po vyhodnocení ti výsledky kola řeknou, kdo odměnu vyhrál a za kolik.',
          'Až do zamčení kola můžeš přihoz změnit nebo stáhnout. Svoje přihozy vidíš na Profilu.',
          'Při stejném přihozu vyhraje ten dřívější. Změnou přihozu se jeho čas posune na okamžik změny.',
        ],
      },
    },
    paying: {
      summary:
        'Platíš až při vyhodnocení, a jen když vyhraješ. Když na svůj přihoz nemáš, jde odměna dalšímu.',
      detail: {
        title: 'Placení',
        blocks: [
          'Přihoz ti mince neblokuje. Prohraný přihoz tě nestojí nic. Přihodit smíš i víc, než zrovna máš, třeba když čekáš, že ti je vynese úkol z tohoto kola. Vítěz zaplatí celý svůj přihoz.',
          'Při vyhodnocení se ale počítá zůstatek po zúčtování úkolů, snížený o odměny, které jsi při stejném vyhodnocení už vyhrál. Když na svůj přihoz nemáš, odměna jde dalšímu nejvyššímu přihozu. Když nemá nikdo, zůstane neprodaná. Odměny se vyhodnocují jedna po druhé v pevném pořadí.',
        ],
      },
    },
    rewardLimit: {
      summary:
        'Přihazovat můžeš najednou jen na omezený počet odměn. Víc jich za kolo ani nevyhraješ.',
      detail: {
        title: 'Limit odměn',
        blocks: [
          'Limit určuje organizátor. Když ho dosáhneš, další přihoz nepůjde, dokud některý nestáhneš.',
          'Limit platí i pro výhry. Kdybys měl vyhrát víc odměn, než smíš, další připadnou dalšímu nejvyššímu přihozu. Počítají se všechny formy, odměny i tresty.',
        ],
      },
    },
    rewardWon: {
      summary: 'Vyhraná odměna platí v příštím kole. Odehraje se mimo aplikaci.',
      detail: {
        title: 'Vyhraná odměna',
        blocks: [
          'Kdo co vyhrál, uvidí po vyhodnocení všichni na Nástěnce v „Kdo co získal“. Na kartě výherce se objeví „Má odměnu“ a terč trestu pro někoho má chip „Je terčem“. Na kartách to zůstane do dalšího vyhodnocení, výherci zůstane odměna i v historii transakcí.',
          'Samotnou odměnu nebo trest zařídí organizátoři. Aplikace jen zaznamená, kdo co vyhrál.',
        ],
      },
    },
    rewardForms: {
      summary: 'Odměny mají tři formy: odměna pro tebe, trest pro někoho a trest pro všechny.',
      detail: {
        title: 'Formy odměn',
        blocks: [
          [
            'Odměna: výhoda pro tebe.',
            'Trest pro někoho: postihne hráče, které vybereš.',
            'Trest pro všechny: postihne všechny kromě tebe.',
          ],
          'Všechny formy se draží stejně.',
        ],
      },
    },
    pickTargets: {
      summary: 'U trestu pro někoho vybíráš terče už při přihozu. Sebe vybrat nemůžeš.',
      detail: {
        title: 'Výběr terčů',
        blocks: [
          'Kolik terčů vybrat, stojí u odměny, třeba 1 až 2. Terče můžeš měnit spolu s přihozem až do zamčení kola. Konečné terče se určí až při vyhodnocení, takže se od tvého výběru můžou lišit. Na koho trest nakonec dopadl, uvidíš ve výsledcích kola.',
        ],
      },
    },
    targetLimit: {
      summary:
        'Jeden hráč může být terčem jen omezeněkrát za kolo. Obsazený hráč je v nabídce přeškrtnutý.',
      detail: {
        title: 'Limit terčů',
        blocks: [
          'Limit určuje organizátor. Na trest pro všechny se nevztahuje.',
          'Když na hráče míří tolik přihozů, kolik povoluje limit, nové přihozy ho vybrat nemůžou. Uvolní se, jakmile některý z nich změní terč nebo se stáhne. Kdo už ho v přihozu má, o něj nepřijde.',
          'Při vyhodnocení se limit zkontroluje znovu, od nejvyššího vyhraného přihozu. Když vítězi kvůli němu chybí terč, doplní se z hráčů, kteří jsou terčem nejméně.',
        ],
      },
    },
    lockedRound: {
      summary:
        'Když organizátor kolo zamkne, úkoly, rezervace, pozvánky ani přihozy pak měnit nejde.',
      detail: {
        title: 'Zamčené kolo',
        blocks: [
          'Organizátor kolo zamkne, když ho začne vyhodnocovat, a zamčené zůstane jen do konce vyhodnocení. Mezitím nejde brát ani měnit úkoly, rezervovat, rušit rezervace, odpovídat na pozvánky, přihazovat ani stahovat přihozy. Hlasovat v anketách jde dál. Kolo tak zůstane přesně takové, jaké ho organizátor vyhodnocuje.',
        ],
      },
    },
    evaluationOrder: {
      summary: 'Vyhodnocení jde v pevném pořadí: zúčtování úkolů, dražba, rozdělení rezervací.',
      detail: {
        title: 'Průběh vyhodnocení',
        blocks: [
          {
            steps: [
              'Zúčtování: organizátor zaškrtne, kdo svůj úkol splnil. Splněný úkol vynese svou odměnu, nezaškrtnutý stojí pokutu za nesplnění. Kdo úkol neměl, zaplatí pokutu bez úkolu.',
              'Dražba: odměny dostanou nejvyšší přihozy, které na ně mají. Platí se ze zůstatku po zúčtování.',
              'Rezervace: úkoly na příští kolo se rozdělí podle pravidla chudšího, ze zůstatků po zúčtování i dražbě.',
              'Nové kolo: rezervace se stanou úkoly a vyhrané odměny začnou platit.',
            ],
          },
        ],
      },
    },
    roundResults: {
      summary:
        'Po vyhodnocení na tebe výsledky kola čekají na Nástěnce v „Čeká na tebe“: jak dopadl tvůj úkol, rezervace a přihozy.',
      detail: {
        title: 'Výsledky kola',
        blocks: [
          'Po vyhodnocení ti na Nástěnce v „Čeká na tebe“ přibude karta s výsledky. „Zobrazit“ ukáže, jak dopadl tvůj úkol, rezervace na příští kolo a každý přihoz, jestli tě postihne něčí trest a jak se změnil tvůj zůstatek. Když rezervace nevyšla, řekne i proč. Karta tam počká, dokud výsledky nepřijmeš.',
          'Když dražbu prohraješ, uvidíš, kdo odměnu vyhrál a za kolik. Když vyhraješ, nedozvíš se, kdo další přihazoval. U úkolů je to stejné: kdo úkol dostane, se dozví jen, kolik dalších o něj stálo.',
        ],
      },
    },
    newRound: {
      summary:
        'Po vyhodnocení začíná nové kolo. Rezervace se stanou úkoly a vyhrané odměny začnou platit.',
      detail: {
        title: 'Nové kolo',
        blocks: [
          [
            'Kdo rezervaci vyhrál, má úkol na nové kolo. U dvojic a skupin i se jmény parťáků.',
            'Kdo nevyhrál, má „Nemá úkol“ a může si vzít volný úkol.',
            'Kategorie příštího kola se stanou kategoriemi nového kola. Nabídku na další kolo otevře organizátor znovu.',
            'Rezervace a přihozy se smažou, na další kolo rezervuješ a přihazuješ znovu.',
            'Odměny a terče z předchozího kola z karet zmizí. Vyhraná odměna zůstane výherci v historii transakcí.',
          ],
        ],
      },
    },
    profile: {
      summary:
        'Na Profilu najdeš svoje statistiky a historii transakcí. Vidíš je jen ty a organizátoři, dokud organizátor nezapne veřejné profily.',
      detail: {
        title: 'Profil',
        blocks: [
          [
            'Tvoje karta: co máš v probíhajícím kole, co máš připravené na příští a tvoje přihozy.',
            'Statistiky: splněné úkoly, získané odměny, vydělané a utracené mince. Vydělané jsou mince za splněné úkoly a schválené návrhy, utracené jen mince za vyhrané odměny.',
            'Historie transakcí: každá změna mincí i se zůstatkem po ní.',
            'Veřejné profily: když je organizátor zapne, ukáže „Zobrazit více“ u Statistik nejlepší hráče a v celé historii si můžeš vybrat kteréhokoli hráče.',
          ],
        ],
      },
    },
    adjustments: {
      summary: 'Organizátor může mince ručně přidat nebo ubrat. Důvod vždycky uvidíš v historii.',
      detail: {
        title: 'Úpravy mincí',
        blocks: [
          'Organizátor může mince přidat nebo ubrat jednomu hráči, nebo stejnou částku víc hráčům najednou. Každá úprava se zapíše do historie i s důvodem.',
          'Když se organizátor splete, úpravu vrátí. Nic se nesmaže: původní úprava zůstane v historii s poznámkou „Vráceno“ a přibude k ní nová s opačnou částkou. Pokud jsi mince mezitím utratil a záporný zůstatek povolený není, vezme se ti zpátky jen tolik, kolik máš.',
        ],
      },
    },
    negativeBalance: {
      summary: 'Jestli může zůstatek klesnout pod nulu, určuje organizátor.',
      detail: {
        title: 'Záporný zůstatek',
        blocks: [
          'Když záporný zůstatek povolený není, zastaví se pokuty i úpravy na nule. Když povolený je, můžeš se dostat do dluhu. V pravidle chudšího se pak dluh počítá jako méně než nula.',
        ],
      },
    },
    whoSeesWhat: {
      summary:
        'Všichni vidí, kolik kdo má mincí, jaký má úkol a co vyhrál. Co kdo rezervuje a na co přihazuje, je tajné.',
      detail: {
        title: 'Kdo co vidí',
        blocks: [
          'Všichni vidí:',
          [
            'zůstatek mincí každého hráče,',
            'úkol na probíhající kolo (název, popis, parťáci),',
            'jestli má hráč rezervaci, ale ne na co,',
            'počet zájemců u úkolů a odměn,',
            'zabrané úkoly,',
            'vyhrané odměny a jejich terče.',
          ],
          'Jen ty a organizátoři:',
          [
            'na co máš rezervaci,',
            'kolik a na co přihazuješ a koho chceš potrestat,',
            'tvoje výsledky kola,',
            'tvoje návrhy, dokud čekají,',
            'tvoje statistiky a historie transakcí.',
          ],
          'Když organizátor zapne veřejné profily, vidí statistiky a historii transakcí všichni. Výsledky kola zůstanou tvoje.',
          'Kdo v dražbě prohraje, uvidí po vyhodnocení vítězný přihoz.',
          'Pozvánku do dvojice vidíte jen vy dva.',
          'V anonymní anketě nikdo nevidí, kdo jak hlasoval. Ve veřejné to organizátor vidí průběžně, ostatní, až sami hlasují, a po skončení ankety všichni.',
        ],
      },
    },
    groupSettings: {
      summary: 'Výši pokut, limity a další podrobnosti určuje organizátor.',
      detail: {
        title: 'Nastavení skupiny',
        blocks: [
          'Organizátor může nastavit:',
          [
            'počáteční mince, které dostane nová postava při schválení,',
            'pokutu za nesplnění úkolu,',
            'pokutu za kolo bez úkolu,',
            'kolik odměn může hráč za kolo přihazovat a vyhrát,',
            'kolikrát může být hráč za kolo terčem trestu,',
            'jestli může zůstatek klesnout pod nulu,',
            'jestli jde úkol v probíhajícím kole vyměnit,',
            'kolik mincí dostane hráč za schválený návrh,',
            'jestli jsou profily veřejné, tedy jestli všichni vidí statistiky a historii ostatních.',
          ],
        ],
      },
    },
  },
};

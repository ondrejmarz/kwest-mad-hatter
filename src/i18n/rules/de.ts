import type { RulesContent } from './types.ts';

export const rulesDe: RulesContent = {
  title: 'Spielregeln',
  intro:
    'Alle Regeln an einem Ort. Tippe auf eine Regel mit Fragezeichen, um die Details zu lesen.',
  contents: 'Inhalt',
  related: 'Siehe auch',
  checkedAt: 'Diese Regeln entsprechen dem Spiel mit Stand vom {date}.',
  sections: {
    basics: { title: 'So wird gespielt', short: 'So geht’s' },
    character: { title: 'Gruppe und Figur', short: 'Figur' },
    tasks: { title: 'Aufgaben', short: 'Aufgaben' },
    reservations: { title: 'Reservieren für die nächste Runde', short: 'Reservierung' },
    currentRound: { title: 'Eine Aufgabe für die laufende Runde', short: 'Laufende Runde' },
    teams: { title: 'Paare und Gruppenaufgaben', short: 'Paare und Gruppen' },
    auction: { title: 'Belohnungs-Auktion', short: 'Auktion' },
    punishments: { title: 'Strafen', short: 'Strafen' },
    evaluation: { title: 'Rundenabschluss', short: 'Abschluss' },
    coins: { title: 'Münzen', short: 'Münzen' },
    visibility: { title: 'Was öffentlich ist und was geheim', short: 'Wer sieht was' },
    settings: { title: 'Gruppen-Einstellungen', short: 'Einstellungen' },
  },
  rules: {
    goal: {
      summary:
        'Du erledigst Aufgaben, verdienst Münzen und gibst sie in einer Auktion für Belohnungen aus, oder für Strafen für die anderen.',
      detail: {
        title: 'Worum es geht',
        blocks: [
          'KWEST spielt eine Gruppe, die ein paar Tage zusammen verbringt, etwa auf einem Ausflug oder in einem Lager. Jeder spielt seine eigene Figur. Für erledigte Aufgaben bekommst du Münzen, für nicht geschaffte zahlst du eine Strafe. Die Münzen gibst du in der Auktion aus: für eine Belohnung für dich oder für eine Strafe für jemand anderen.',
          'Aufgaben, Belohnungen und Strafen passieren in der echten Welt. Die App achtet auf die Regeln, zählt die Münzen und merkt sich, wer was hat.',
        ],
      },
    },
    rounds: {
      summary:
        'Das Spiel läuft in Runden. In jeder Runde erledigst du eine Aufgabe und planst deine Aufgabe für die nächste Runde.',
      detail: {
        title: 'Runden',
        blocks: [
          'Eine Runde dauert von einem Rundenabschluss bis zum nächsten. Meist ist das ein Tag, aber das entscheidet der Organisator.',
          'Während einer Runde:',
          [
            'erledigst du deine Aufgabe für die laufende Runde,',
            'reservierst du eine Aufgabe für die nächste Runde,',
            'bietest du in der Auktion auf Belohnungen.',
          ],
          'Am Ende der Runde trägt der Organisator ein, wer seine Aufgabe erledigt hat. Die App verteilt die Münzen, wertet die Auktion aus, verteilt die Aufgaben für die nächste Runde und startet eine neue Runde.',
        ],
      },
    },
    inbox: {
      summary:
        'Oben auf der Pinnwand steht unter „Wartet auf dich“, was das Spiel gerade von dir braucht.',
      detail: {
        title: 'Wartet auf dich',
        blocks: [
          'Oben auf der Pinnwand findest du:',
          [
            'die Ergebnisse der letzten Runde, bis du sie annimmst,',
            'Paar-Einladungen, die auf deine Antwort warten,',
            'Einladungen, die du verschickt hast: bis dein Partner antwortet, und dann seine Antwort,',
            'eine Erinnerung, wenn du keine Aufgabe für die laufende Runde oder keine Reservierung für die nächste hast und diese Runde schon offene Kategorien hat. Hat dich dein Partner darum gebracht, sagt die Erinnerung warum,',
            'Umfragen, in denen du noch nicht abgestimmt hast,',
            'wie der Organisator über deinen Vorschlag entschieden hat.',
          ],
          'Der Organisator sieht hier außerdem Figuren, die auf Freigabe warten, und die Vorschläge der Spieler.',
          'Wie viele das sind, zeigt die Zahl auf dem Symbol der Pinnwand in der unteren Leiste. Eine verschickte Einladung, die noch wartet, zählt nicht mit. Nichts davon springt von selbst auf. Die Ergebnisse erledigst du mit „Annehmen“ auf ihrer Seite, eine Einladung mit deiner Antwort, die Antwort auf deine Einladung mit „Ausblenden“ und eine Erinnerung, indem du tust, worum sie bittet, oder ebenfalls mit „Ausblenden“. Angenommene Ergebnisse und eine ausgeblendete Entscheidung über deinen Vorschlag verschwinden von all deinen Geräten, andere ausgeblendete Erinnerungen merkt sich jedes Gerät für sich.',
        ],
      },
    },
    polls: {
      summary:
        'Der Organisator kann auf der Pinnwand eine Umfrage starten. Jede freigegebene Figur stimmt einmal ab.',
      detail: {
        title: 'Umfragen',
        blocks: [
          'Umfragen stehen auf der Pinnwand unter Aktuelle Runde. Abgestimmt wird in den Details der Umfrage (tippe auf die Umfrage und wähle „Details anzeigen“), wo du auch die Ergebnisse findest. Solange die Umfrage läuft, kannst du deine Stimme ändern.',
          'Es stimmt die Figur ab, nicht das Gerät. Der Organisator legt fest, ob man eine oder mehrere Antworten wählt, ob die Umfrage anonym ist und ob die Abstimmung ein Ende hat.',
          'Die Ergebnisse siehst du, sobald du selbst abgestimmt hast oder die Umfrage vorbei ist. Der Organisator sieht sie die ganze Zeit, in einer anonymen Umfrage weiß aber auch er nicht, wer wie gestimmt hat.',
          'Umfragen bewegen keine Münzen, und abstimmen kannst du auch in einer gesperrten Runde. Beendete Umfragen findest du unter dem Link Frühere Umfragen.',
        ],
      },
    },
    joinGroup: {
      summary:
        'Du trittst einer Gruppe mit einem Code vom Organisator bei. Die App merkt sie sich und lässt dich beim nächsten Mal direkt hinein.',
      detail: {
        title: 'Einer Gruppe beitreten',
        blocks: [
          'Tippe auf dem Startbildschirm unter Gruppen auf deine Gruppe und gib den Code ein. Das reicht einmal, beim nächsten Start lässt dich die App direkt hinein. Im Profil verlässt du die Gruppe mit „Gruppe verlassen“, und zurück kommst du ohne Code.',
          'Ändert der Organisator den Gruppencode, meldet das alle Geräte von der Gruppe ab. Die App sagt dir warum, du gibst den neuen Code ein und deine Figur bleibt dir.',
          'Organisator wird, wer von einem Organisator eine einmalige Einladung bekommt. Er gibt sie statt des Codes beim Beitritt ein, oder schon in der Gruppe nach langem Drücken auf eine Bildschirmüberschrift. Eine Einladung gilt 24 Stunden und nur einmal.',
          'Tipp: Installiere die App auf dem Startbildschirm, bevor du beitrittst. Auf dem iPhone hat die installierte App einen eigenen Speicher, getrennt von Safari. Wer in Safari beitritt und die App erst danach installiert, muss darin den Code und die PIN der Figur noch einmal eingeben.',
        ],
      },
    },
    newCharacter: {
      summary:
        'Lege eine Figur mit Namen und vierstelliger PIN an. Spielen kannst du, sobald der Organisator sie freigibt.',
      detail: {
        title: 'Eine neue Figur',
        blocks: [
          'Tippe im Reiter Spieler auf +, gib einen Namen und eine PIN ein. Bis der Organisator die Figur freigibt, wartet sie ausgegraut unter „Wartet auf Freigabe“ und niemand kann sie übernehmen. Mit der Freigabe bekommt sie die Start-Münzen.',
          'Merk dir deine PIN. Ohne sie kommst du von einem anderen Gerät nicht an deine Figur. Im Profil änderst du sie, wenn du die aktuelle kennst. Eine vergessene PIN setzt dir der Organisator neu.',
        ],
      },
    },
    claimCharacter: {
      summary:
        'Deine Figur übernimmst du mit ihrer PIN. Ein Gerät hält eine Figur, eine Figur kann auf mehreren Geräten sein.',
      detail: {
        title: 'Deine Figur',
        blocks: [
          'Tippe im Reiter Spieler auf deine Figur und übernimm sie mit ihrer PIN. Die PIN brauchst du nur einmal, damit niemand aus Versehen eine fremde Figur nimmt. Dein Gerät merkt sich danach, dass du als diese Figur angemeldet bist.',
          [
            'Übernimmst du auf einem Gerät eine andere Figur, gibst du die vorherige damit frei.',
            'Deine Figur kann gleichzeitig auf mehreren Geräten sein, etwa auf Handy und Tablet.',
            'Trennen kannst du sie im Profil oder auf ihrer Karte mit „Figur von diesem Gerät trennen“.',
            'Im Profil siehst du, auf wie vielen Geräten die Figur angemeldet ist. Mehr als gedacht? Der Organisator kann sie von allen Geräten trennen und ihr eine neue PIN geben.',
          ],
        ],
      },
    },
    taskCoins: {
      summary:
        'In jeder Runde solltest du eine Aufgabe haben. Eine erledigte bringt Münzen, eine nicht geschaffte kostet eine Strafe. Eine Runde ohne Aufgabe auch.',
      detail: {
        title: 'Münzen für Aufgaben',
        blocks: [
          'Jede Aufgabe hat eine Schwierigkeit (der Balken am rechten Rand der Karte, je schwerer, desto voller) und danach eine Belohnung. Die leichteste Aufgabe bringt 100 Münzen, die schwerste 200. Was eine Aufgabe bringt, siehst du auf ihrer Karte.',
          [
            'Eine nicht geschaffte Aufgabe kostet die Strafe bei Nichterfüllung. Sie ist für alle gleich, egal ob die Aufgabe leicht oder schwer war.',
            'Eine Runde ohne Aufgabe kostet die Strafe ohne Aufgabe.',
          ],
          'Wer seine Aufgabe erledigt hat, entscheidet der Organisator beim Rundenabschluss. Erst dann werden Münzen gutgeschrieben und abgezogen.',
        ],
      },
    },
    taskTypes: {
      summary: 'Es gibt Aufgaben für Einzelne, für Paare und für Gruppen.',
      detail: {
        title: 'Arten von Aufgaben',
        blocks: [
          [
            'Einzel: du erledigst die Aufgabe allein.',
            'Paare (Chip „Paar“): genau zwei Spieler. Deinen Partner lädst du selbst ein.',
            'Gruppen (Chip „Gruppe“ mit der Spielerzahl, etwa „Gruppe (3–4)“): jeder meldet sich selbst an, und die Gruppe wird beim Rundenabschluss zusammengestellt.',
          ],
          'Für das Erledigen bekommt jedes Mitglied eines Paars oder einer Gruppe die volle Belohnung. Der Organisator beurteilt jeden einzeln.',
        ],
      },
    },
    categories: {
      summary:
        'Du kannst nur eine Aufgabe aus einer Kategorie nehmen, die der Organisator für diese Runde geöffnet hat.',
      detail: {
        title: 'Offene Kategorien',
        blocks: [
          'Aufgaben haben Kategorien (die Tags auf der Karte). Der Organisator öffnet Kategorien getrennt für die laufende und für die nächste Runde. Auch die Arten von Aufgaben wirken wie Kategorien: „Paare“ zu öffnen öffnet alle Paar-Aufgaben. Eine Aufgabe ist offen, wenn mindestens eine ihrer Kategorien oder ihre Art offen ist.',
          'Beim Rundenabschluss werden die Kategorien der nächsten Runde zu denen der neuen Runde. Das Angebot für die Runde danach bleibt leer, bis der Organisator es wieder öffnet.',
          'Tipp: Die Filter „Nur laufende Runde“ und „Nur nächste Runde“ zeigen, was du gerade nehmen kannst.',
        ],
      },
    },
    onceOnly: {
      summary:
        'Jede Aufgabe machst du höchstens einmal im ganzen Spiel, auch eine, die nicht geklappt hat.',
      detail: {
        title: 'Jede Aufgabe nur einmal',
        blocks: [
          'Eine Aufgabe, die du schon hattest, ob erledigt oder nicht, kannst du weder erneut reservieren noch nehmen. Die App sagt „Diese Aufgabe hattest du schon.“ Auch die Aufgabe, die du gerade hast, kannst du nicht reservieren. Andere Spieler können sie trotzdem machen.',
          'Zu einer Aufgabe, die du schon hinter dir hast, lädt dich auch niemand ins Paar ein. Eine Aufgabe, von der du in einer Runde gewechselt bist, zählt nicht, die hast du nie gemacht.',
        ],
      },
    },
    proposals: {
      summary:
        'Du kannst dem Organisator eine neue Aufgabe oder Belohnung vorschlagen. Höchstens drei deiner Vorschläge können gleichzeitig warten.',
      detail: {
        title: 'Vorschläge',
        blocks: [
          'Tippe auf der Seite Aufgaben oder Belohnungen auf die Glühbirne neben der Überschrift und beschreibe deine Idee. Die Münzen einer Aufgabe richten sich nach ihrer Schwierigkeit, den Preis einer Belohnung schlägst du selbst vor. Den Vorschlag sehen nur du und die Organisatoren.',
          'Bis der Organisator entscheidet, findest du ihn unter „Meine Vorschläge“ und kannst ihn zurückziehen. Drei können gleichzeitig warten, den nächsten schickst du, sobald der Organisator einen erledigt hat.',
          'Der Organisator kann den Vorschlag bearbeiten und annehmen oder ihn mit einer Begründung ablehnen. Wie er entschieden hat, siehst du auf der Pinnwand unter „Wartet auf dich“. Eine angenommene Aufgabe oder Belohnung ist dann für alle im Spiel, und wenn du auf ihre Karte tippst, siehst du, wessen Idee es war.',
          'Wenn der Organisator es einstellt, bekommst du für einen angenommenen Vorschlag Münzen. Sie stehen in deinem Verlauf und zählen als verdient.',
        ],
      },
    },
    reserve: {
      summary:
        'Deine Aufgabe für die nächste Runde reservierst du. Du kannst nur eine Reservierung haben, eine neue ersetzt die alte.',
      detail: {
        title: 'Reservierungen',
        blocks: [
          'Öffne eine Aufgabe und tippe auf „Für die nächste Runde reservieren“. Bis die Runde gesperrt wird, kannst du die Reservierung stornieren oder gegen eine andere tauschen. Deine Reservierung siehst du in deinem Profil. Auch eine angenommene Paar-Einladung ist deine Reservierung.',
          'Eine Reservierung garantiert die Aufgabe noch nicht. Das entscheidet sich erst beim Rundenabschluss.',
          'Reservierungen sind geheim. Die anderen sehen nur, dass du eine hast („Hat eine Reservierung“), und bei der Aufgabe die Zahl der Interessenten („Gefragt (2)“). Ein Paar zählt als einer. Wer die Aufgabe bekommen hat, sehen alle erst nach dem Rundenabschluss.',
        ],
      },
    },
    poorerRule: {
      summary: 'Wollen mehrere Spieler dieselbe Aufgabe, bekommt sie der Ärmere.',
      detail: {
        title: 'Die Regel des Ärmeren',
        blocks: [
          'Reservieren mehrere Spieler dieselbe Aufgabe für die nächste Runde, bekommt sie der mit weniger Münzen. So hilft das Spiel denen, die bisher weniger Glück hatten.',
          'Es zählt der Stand nach dem ganzen Rundenabschluss, also schon mit den Münzen für die Aufgabe der endenden Runde und nach dem Bezahlen der in der Auktion gewonnenen Belohnungen.',
          {
            example:
              'Beispiel: Nach der Abrechnung hat Adam 200 Münzen und Bára 250. Bára zahlt dann in der Auktion 100, es bleiben ihr 150. Die Aufgabe bekommt Bára.',
          },
          'Für ein Paar zählt der Stand seines ärmeren Mitglieds. Bei einer Gruppenaufgabe bekommen die Ärmsten der Angemeldeten die Plätze.',
          'Bei gleichem Stand gewinnt die frühere Reservierung. Bei einem Paar zählt, wann der Initiator reserviert hat. Wer storniert und neu reserviert, bekommt eine neue Zeit.',
        ],
      },
    },
    noTask: {
      summary:
        'Klappt deine Reservierung nicht, bleibst du ohne Aufgabe. Nimm dir dann eine freie Aufgabe für die laufende Runde.',
      detail: {
        title: 'Wenn es nicht klappt',
        blocks: [
          'Wer beim Rundenabschluss keine Aufgabe bekommt, startet die neue Runde mit dem Chip „Keine Aufgabe“. Das passiert, wenn jemand gegen einen Ärmeren verliert, wenn sein Paar oder seine Gruppe nicht zustande kommt, wenn die Organisatoren die reservierte Aufgabe oder die Figur des Partners inzwischen gelöscht haben, oder wenn er nichts reserviert hat. Warum, zeigen dir die Rundenergebnisse.',
          'Eine Ersatzaufgabe wird nicht automatisch zugeteilt. Nimm dir eine freie Aufgabe aus den Kategorien, die für die laufende Runde offen sind. Wer bis zum Rundenabschluss keine Aufgabe hat, zahlt die Strafe ohne Aufgabe.',
        ],
      },
    },
    takeNow: {
      summary:
        'Eine freie Aufgabe kannst du sofort für die laufende Runde nehmen. Wer zuerst kommt, mahlt zuerst.',
      detail: {
        title: 'Für die laufende Runde nehmen',
        blocks: [
          'Tippe bei einer Aufgabe auf „Für die laufende Runde nehmen“. Das geht nur bei Aufgaben aus Kategorien, die für die laufende Runde offen sind und die in dieser Runde noch niemand genommen hat. Tippen zwei gleichzeitig, bekommt sie nur einer.',
          [
            'Eine Einzelaufgabe gehört sofort dir.',
            'Ein Paar startest du mit einer Einladung, und ihr bekommt die Aufgabe beide, sobald dein Partner annimmt. Solange die Einladung wartet, ist die Aufgabe für alle anderen vergeben. Lehnt dein Partner ab, wird sie wieder frei.',
            'Eine Gruppenaufgabe kann man nicht für die laufende Runde nehmen, nur reservieren.',
          ],
        ],
      },
    },
    switchTask: {
      summary:
        'Deine Aufgabe in der laufenden Runde kannst du gegen eine andere freie tauschen, wenn der Organisator das erlaubt.',
      detail: {
        title: 'Aufgabe tauschen',
        blocks: [
          'Öffne eine andere freie Aufgabe und tippe auf „Zu dieser wechseln“, bei einer Paar-Aufgabe auf „Für die laufende Runde nehmen“ und lade einen Partner ein. Deine bisherige Aufgabe wird für die anderen frei und zählt für dich nicht als erledigt.',
          'Der Organisator kann das Tauschen ausschalten. Wer schon eine Aufgabe hat, kann sie dann nicht tauschen und auch kein Paar für die laufende Runde starten oder annehmen. Wer keine Aufgabe hat, kann sich immer eine nehmen.',
          'Achtung: Verlässt du eine Paar-Aufgabe, verliert sie auch dein Partner.',
        ],
      },
    },
    pairInvite: {
      summary: 'Ein Paar startest du mit einer Einladung. Es gilt, sobald dein Partner annimmt.',
      detail: {
        title: 'Paar-Einladungen',
        blocks: [
          'Wähle bei einer Paar-Aufgabe einen Partner und tippe auf „Für die nächste Runde reservieren“ oder „Für die laufende Runde nehmen“. Die Einladung wartet auf deinen Partner in „Wartet auf dich“ mit „Annehmen“ und „Ablehnen“. Du siehst sie dort auch, zuerst mit „Wartet auf Antwort“ und dann mit der Antwort. Eine Antwort lässt sich nicht zurücknehmen.',
          'Eine Einladung, die du verschickt hast, siehst du auf deiner Karte im Profil samt Antwort deines Partners. Dein Partner sieht sie dort, sobald er sie angenommen hat.',
          [
            'Du kannst mehrere Einladungen bekommen, aber nur eine für jede Runde annehmen. Nimmst du eine weitere an, wird die frühere storniert, für euch beide.',
            'Nimmst du eine Einladung für die nächste Runde an, wird deine eigene Reservierung storniert.',
            'Eine Einladung für die nächste Runde, die dein Partner bis zum Rundenabschluss nicht annimmt, verfällt. Dann bekommt keiner von euch die Aufgabe.',
          ],
        ],
      },
    },
    pairTogether: {
      summary: 'Ein Paar macht man zusammen oder gar nicht. Wer aussteigt, bricht es für beide ab.',
      detail: {
        title: 'Zusammen oder gar nicht',
        blocks: [
          'Ein Paar wird für euch beide storniert, wenn einer von euch:',
          [
            'auf „Für beide abbrechen“ tippt oder die Reservierung storniert,',
            'eine andere Aufgabe reserviert,',
            'ein anderes Paar annimmt,',
            'in der laufenden Runde zu einer anderen Aufgabe wechselt.',
          ],
          'Bevor du es bestätigst, warnt dich die App, das Annehmen einer anderen Einladung storniert das Paar aber ohne Warnung. „Wartet auf dich“ sagt deinem Partner dann, warum er keine Aufgabe oder Reservierung hat.',
          'Ein Paar für die laufende Runde brichst du auf deiner Karte im Profil mit „Für beide abbrechen“ ab, außer der Organisator hat das Tauschen von Aufgaben ausgeschaltet. Für Gruppenaufgaben gilt nichts davon: Geht einer, behalten die anderen die Aufgabe.',
        ],
      },
    },
    groupTasks: {
      summary:
        'Für eine Gruppenaufgabe meldet sich jeder selbst an. Die Gruppe entsteht beim Rundenabschluss, wenn genug Leute zusammenkommen.',
      detail: {
        title: 'Gruppenaufgaben',
        blocks: [
          'Eine Gruppenaufgabe hat eine Spannweite an Spielern, etwa 3 bis 4. Jeder reserviert sie selbst, und die Karte der Aufgabe zeigt, wie viele andere sich bisher angemeldet haben.',
          'Kommen beim Rundenabschluss weniger als das Minimum zusammen, verfällt die Gruppe und niemand bekommt die Aufgabe. Sind es mehr als das Maximum, bekommen die Ärmsten die Plätze und die übrigen bleiben ohne Aufgabe.',
          {
            example:
              'Beispiel: Fünf Leute mit 120, 90, 300, 90 und 200 Münzen reservieren eine Aufgabe für 3 bis 4 Spieler. Die mit 90, 90, 120 und 200 bekommen sie. Der Spieler mit 300 bleibt ohne Aufgabe.',
          },
        ],
      },
    },
    blindAuction: {
      summary:
        'Belohnungen werden verdeckt versteigert. Du bietest mindestens den Startpreis, und das höchste Gebot gewinnt.',
      detail: {
        title: 'Verdeckte Auktion',
        blocks: [
          'Der Preis auf der Karte einer Belohnung ist der Startpreis, also das niedrigste mögliche Gebot. Du kannst mehr bieten und so deine Chancen erhöhen. Wer wie viel geboten hat, sieht bis zum Rundenabschluss niemand außer den Organisatoren. Bei einer Belohnung sieht man nur die Zahl der Interessenten. Danach zeigen dir die Rundenergebnisse, wer die Belohnung gewonnen hat und für wie viel.',
          'Bis die Runde gesperrt wird, kannst du dein Gebot ändern oder zurückziehen. Deine Gebote siehst du in deinem Profil.',
          'Bei gleichen Geboten gewinnt das frühere. Änderst du ein Gebot, rückt seine Zeit auf den Moment der Änderung.',
        ],
      },
    },
    paying: {
      summary:
        'Du zahlst erst beim Rundenabschluss und nur, wenn du gewinnst. Kannst du dein Gebot nicht bezahlen, geht die Belohnung an den Nächsten.',
      detail: {
        title: 'Bezahlen',
        blocks: [
          'Ein Gebot blockiert keine Münzen. Ein verlorenes Gebot kostet dich nichts. Du darfst sogar mehr bieten, als du gerade hast, etwa wenn du erwartest, dass dir deine Aufgabe in dieser Runde den Rest bringt. Der Gewinner zahlt sein volles Gebot.',
          'Beim Rundenabschluss zählt aber dein Stand nach der Abrechnung der Aufgaben, abzüglich der Belohnungen, die du beim selben Rundenabschluss schon gewonnen hast. Kannst du dein Gebot nicht bezahlen, geht die Belohnung an das nächsthöhere Gebot. Kann es niemand bezahlen, bleibt sie unverkauft. Die Belohnungen werden nacheinander in einer festen Reihenfolge ausgewertet.',
        ],
      },
    },
    rewardLimit: {
      summary:
        'Du kannst nur auf eine begrenzte Zahl von Belohnungen gleichzeitig bieten. Mehr gewinnst du in einer Runde auch nicht.',
      detail: {
        title: 'Limit für Belohnungen',
        blocks: [
          'Das Limit legt der Organisator fest. Hast du es erreicht, geht kein weiteres Gebot, bis du eines zurückziehst.',
          'Das Limit gilt auch für Gewinne. Würdest du mehr Belohnungen gewinnen als erlaubt, gehen die weiteren an das nächsthöhere Gebot. Alle Formen zählen, Belohnungen wie Strafen.',
        ],
      },
    },
    rewardWon: {
      summary:
        'Eine gewonnene Belohnung gilt in der nächsten Runde. Sie findet außerhalb der App statt.',
      detail: {
        title: 'Eine gewonnene Belohnung',
        blocks: [
          'Wer was gewonnen hat, sehen nach dem Rundenabschluss alle auf der Pinnwand unter „Wer hat was gewonnen“. Auf der Karte des Gewinners erscheint „Hat eine Belohnung“, und das Ziel einer Strafe für jemanden bekommt den Chip „Ist Ziel“. Auf den Karten bleibt das bis zum nächsten Rundenabschluss, die Belohnung bleibt dem Gewinner auch im Transaktionsverlauf.',
          'Um die Belohnung oder Strafe selbst kümmern sich die Organisatoren. Die App hält nur fest, wer was gewonnen hat.',
        ],
      },
    },
    rewardForms: {
      summary:
        'Belohnungen gibt es in drei Formen: eine Belohnung für dich, eine Strafe für jemanden und eine Strafe für alle.',
      detail: {
        title: 'Formen von Belohnungen',
        blocks: [
          [
            'Belohnung: ein Vorteil für dich.',
            'Strafe für jemanden: trifft die Spieler, die du wählst.',
            'Strafe für alle: trifft alle außer dir.',
          ],
          'Alle Formen werden gleich versteigert.',
        ],
      },
    },
    pickTargets: {
      summary:
        'Bei einer Strafe für jemanden wählst du die Ziele schon beim Bieten. Dich selbst kannst du nicht wählen.',
      detail: {
        title: 'Ziele wählen',
        blocks: [
          'Wie viele Ziele du wählst, steht bei der Belohnung, etwa 1 bis 2. Die Ziele kannst du zusammen mit dem Gebot ändern, bis die Runde gesperrt wird. Die endgültigen Ziele werden erst beim Rundenabschluss bestimmt und können daher von deiner Wahl abweichen. Wen die Strafe am Ende trifft, zeigen dir die Rundenergebnisse.',
        ],
      },
    },
    targetLimit: {
      summary:
        'Ein Spieler kann pro Runde nur begrenzt oft Ziel sein. Wer voll ist, ist in der Auswahl durchgestrichen.',
      detail: {
        title: 'Limit für Ziele',
        blocks: [
          'Das Limit legt der Organisator fest. Für eine Strafe für alle gilt es nicht.',
          'Zielen so viele Gebote auf einen Spieler, wie das Limit erlaubt, können neue Gebote ihn nicht wählen. Er wird frei, sobald eines dieser Gebote sein Ziel ändert oder zurückgezogen wird. Ein Gebot, das ihn schon hat, behält ihn.',
          'Beim Rundenabschluss wird das Limit erneut geprüft, beginnend beim höchsten gewinnenden Gebot. Fehlt einem Gewinner dadurch ein Ziel, wird es aus den Spielern ergänzt, die am seltensten Ziel sind.',
        ],
      },
    },
    lockedRound: {
      summary:
        'Sperrt der Organisator die Runde, lassen sich Aufgaben, Reservierungen, Einladungen und Gebote nicht mehr ändern.',
      detail: {
        title: 'Eine gesperrte Runde',
        blocks: [
          'Der Organisator sperrt die Runde, wenn er mit dem Abschluss beginnt, und sie bleibt nur bis zum Ende des Abschlusses gesperrt. In der Zeit kann niemand Aufgaben nehmen oder ändern, reservieren, Reservierungen stornieren, auf Einladungen antworten, bieten oder Gebote zurückziehen. Umfragen laufen weiter. Die Runde bleibt genau so, wie der Organisator sie abschließt.',
        ],
      },
    },
    evaluationOrder: {
      summary:
        'Der Rundenabschluss läuft in fester Reihenfolge: Abrechnung der Aufgaben, Auktion, Verteilung der Reservierungen.',
      detail: {
        title: 'Ablauf des Rundenabschlusses',
        blocks: [
          {
            steps: [
              'Abrechnung: der Organisator hakt ab, wer seine Aufgabe erledigt hat. Eine erledigte Aufgabe bringt ihre Belohnung, eine nicht abgehakte kostet die Strafe bei Nichterfüllung. Wer keine Aufgabe hatte, zahlt die Strafe ohne Aufgabe.',
              'Auktion: jede Belohnung geht an das höchste Gebot, das sie bezahlen kann, bezahlt vom Stand nach der Abrechnung.',
              'Reservierungen: die Aufgaben für die nächste Runde werden nach der Regel des Ärmeren verteilt, mit den Ständen nach Abrechnung und Auktion.',
              'Neue Runde: Reservierungen werden zu Aufgaben, und gewonnene Belohnungen gelten.',
            ],
          },
        ],
      },
    },
    roundResults: {
      summary:
        'Nach dem Rundenabschluss warten die Rundenergebnisse auf der Pinnwand in „Wartet auf dich“: wie deine Aufgabe, Reservierung und Gebote ausgegangen sind.',
      detail: {
        title: 'Rundenergebnisse',
        blocks: [
          'Nach dem Rundenabschluss erscheint auf der Pinnwand in „Wartet auf dich“ eine Karte mit den Ergebnissen. „Anzeigen“ zeigt dir, wie deine Aufgabe, deine Reservierung für die nächste Runde und jedes Gebot ausgegangen sind, ob dich jemandes Strafe trifft und wie sich dein Stand verändert hat. Hat die Reservierung nicht geklappt, sagt sie auch warum. Die Karte wartet dort, bis du die Ergebnisse annimmst.',
          'Verlierst du eine Auktion, siehst du, wer die Belohnung gewonnen hat und für wie viel. Gewinnst du, erfährst du nicht, wer sonst geboten hat. Bei Aufgaben ist es genauso: Wer eine Aufgabe bekommt, erfährt nur, wie viele andere sie wollten.',
        ],
      },
    },
    newRound: {
      summary:
        'Nach dem Rundenabschluss beginnt eine neue Runde. Reservierungen werden zu Aufgaben, und gewonnene Belohnungen gelten.',
      detail: {
        title: 'Eine neue Runde',
        blocks: [
          [
            'Wer seine Reservierung gewonnen hat, hat eine Aufgabe für die neue Runde, bei Paaren und Gruppen mit den Namen der Partner.',
            'Wer nicht, hat „Keine Aufgabe“ und kann sich eine freie Aufgabe nehmen.',
            'Die Kategorien der nächsten Runde werden zu den Kategorien der neuen Runde. Das Angebot für die nächste Runde öffnet der Organisator neu.',
            'Reservierungen und Gebote werden gelöscht, für die nächste Runde reservierst und bietest du neu.',
            'Belohnungen und Ziele der vorigen Runde verschwinden von den Karten. Die gewonnene Belohnung bleibt dem Gewinner im Transaktionsverlauf.',
          ],
        ],
      },
    },
    profile: {
      summary:
        'In deinem Profil findest du deine Statistiken und deinen Transaktionsverlauf. Sie sehen nur du und die Organisatoren, solange der Organisator keine öffentlichen Profile einschaltet.',
      detail: {
        title: 'Profil',
        blocks: [
          [
            'Deine Karte: was du in der laufenden Runde hast, was du für die nächste vorbereitet hast, und deine Gebote.',
            'Statistik: erledigte Aufgaben, gewonnene Belohnungen, verdiente und ausgegebene Münzen. Verdient zählt Münzen für erledigte Aufgaben und angenommene Vorschläge, ausgegeben nur Münzen für gewonnene Belohnungen.',
            'Transaktionsverlauf: jede Änderung deiner Münzen mit dem Stand danach.',
            'Öffentliche Profile: schaltet der Organisator sie ein, zeigt „Mehr anzeigen“ unter Statistik die besten Spieler, und im ganzen Verlauf kannst du jeden Spieler wählen.',
          ],
        ],
      },
    },
    adjustments: {
      summary:
        'Der Organisator kann Münzen von Hand hinzufügen oder abziehen. Den Grund siehst du immer im Verlauf.',
      detail: {
        title: 'Anpassungen der Münzen',
        blocks: [
          'Der Organisator kann einem Spieler Münzen geben oder abziehen, oder mehreren Spielern auf einmal denselben Betrag. Jede Anpassung steht mit ihrem Grund im Verlauf.',
          'Vertut sich der Organisator, macht er die Anpassung rückgängig. Gelöscht wird nichts: Die ursprüngliche bleibt im Verlauf, markiert mit „Rückgängig gemacht“, und eine neue mit dem umgekehrten Betrag kommt dazu. Hast du die Münzen inzwischen ausgegeben und ist ein negativer Stand nicht erlaubt, wird dir nur so viel zurückgenommen, wie du hast.',
        ],
      },
    },
    negativeBalance: {
      summary: 'Ob ein Stand unter null fallen kann, entscheidet der Organisator.',
      detail: {
        title: 'Negativer Stand',
        blocks: [
          'Ist ein negativer Stand nicht erlaubt, stoppen Strafen und Anpassungen bei null. Ist er erlaubt, kannst du Schulden machen, und bei der Regel des Ärmeren zählen Schulden dann als weniger als null.',
        ],
      },
    },
    whoSeesWhat: {
      summary:
        'Alle sehen, wie viele Münzen jeder hat, welche Aufgabe er hat und was er gewonnen hat. Was jemand reserviert oder worauf er bietet, ist geheim.',
      detail: {
        title: 'Wer sieht was',
        blocks: [
          'Alle sehen:',
          [
            'den Münzstand jedes Spielers,',
            'die Aufgabe jedes Spielers für die laufende Runde (Name, Beschreibung, Partner),',
            'ob ein Spieler eine Reservierung hat, aber nicht wofür,',
            'die Zahl der Interessenten bei Aufgaben und Belohnungen,',
            'welche Aufgaben vergeben sind,',
            'gewonnene Belohnungen und ihre Ziele.',
          ],
          'Nur du und die Organisatoren:',
          [
            'was du reserviert hast,',
            'worauf und wie viel du bietest und wen du bestrafen willst,',
            'deine Rundenergebnisse,',
            'deine Vorschläge, solange sie warten,',
            'deine Statistiken und dein Transaktionsverlauf.',
          ],
          'Schaltet der Organisator öffentliche Profile ein, sehen alle die Statistiken und den Transaktionsverlauf. Deine Rundenergebnisse bleiben deine.',
          'Wer eine Auktion verliert, sieht nach dem Rundenabschluss das Siegergebot.',
          'Eine Paar-Einladung seht nur ihr beide.',
          'In einer anonymen Umfrage sieht niemand, wer wie gestimmt hat. In einer öffentlichen sieht es der Organisator die ganze Zeit, die anderen, sobald sie abgestimmt haben, und nach dem Ende der Umfrage alle.',
        ],
      },
    },
    groupSettings: {
      summary:
        'Die Höhe der Strafen, die Limits und ein paar weitere Details legt der Organisator fest.',
      detail: {
        title: 'Gruppen-Einstellungen',
        blocks: [
          'Der Organisator kann festlegen:',
          [
            'die Start-Münzen, die eine neue Figur bei der Freigabe bekommt,',
            'die Strafe bei Nichterfüllung einer Aufgabe,',
            'die Strafe für eine Runde ohne Aufgabe,',
            'auf wie viele Belohnungen ein Spieler pro Runde bieten und wie viele er gewinnen kann,',
            'wie oft ein Spieler pro Runde Ziel einer Strafe sein kann,',
            'ob ein Stand unter null fallen kann,',
            'ob man eine Aufgabe in der laufenden Runde tauschen kann,',
            'wie viele Münzen ein Spieler für einen angenommenen Vorschlag bekommt,',
            'ob die Profile öffentlich sind, also alle die Statistiken und den Verlauf der anderen sehen.',
          ],
        ],
      },
    },
  },
};

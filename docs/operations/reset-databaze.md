# Vyčištění produkční databáze

Jednorázový úkon před ostrým použitím: zahodí všechny skupiny, hráče, kola i knihovnu úkolů a
odměn, které vznikly během vývoje. Zůstane jen dokument správce aplikace (`owners/{uid}`), takže
správce se do Správy aplikace dostane dál a nemusí se zakládat znovu.

Projekt: `kwest-mad-hatter`. Příkazy se spouštějí v kořeni repozitáře (`firebase-tools` je mezi
závislostmi, proto `npx firebase`).

## Co se smaže a co zůstane

| Kolekce          | Co v ní je                                                 | Osud   |
| ---------------- | ---------------------------------------------------------- | ------ |
| `turnuses`       | skupiny a všechno pod nimi: hráči, kola, rezervace, ankety | smazat |
| `catalogTasks`   | knihovna úkolů                                             | smazat |
| `catalogRewards` | knihovna odměn                                             | smazat |
| `owners`         | správce aplikace                                           | nechat |
| Authentication   | anonymní účty zařízení a Google účet správce               | nechat |

Úkoly a odměny jsou v tabulkách mimo aplikaci a po vyčištění se naimportují znovu.

## 1. Přihlášení a kontrola projektu

```
npx firebase login
npx firebase projects:list
```

V seznamu musí být `kwest-mad-hatter`. Všechny další příkazy ho uvádějí výslovně (`--project`),
aby se omylem nesmazal jiný projekt.

## 2. Záloha (volitelná)

Zálohu stačí udělat jednou z těchto cest:

- V konzoli Firebase: Firestore Database → Import/Export → Exportovat celou databázi do bucketu.
- Příkazem (potřebuje `gcloud` a bucket v Cloud Storage, export je zpoplatněný podle velikosti):

  ```
  gcloud firestore export gs://<bucket>/zaloha-<datum> --project kwest-mad-hatter
  ```

## 3. Smazání kolekcí

Každý příkaz se před smazáním zeptá na potvrzení. Smaže kolekci i všechny její podkolekce.

```
npx firebase firestore:delete turnuses --recursive --project kwest-mad-hatter
npx firebase firestore:delete catalogTasks --recursive --project kwest-mad-hatter
npx firebase firestore:delete catalogRewards --recursive --project kwest-mad-hatter
```

Nepoužívej `--all-collections`. Smazalo by i `owners` a dokument správce by se pak musel znovu
ručně založit v konzoli (README, „Firebase project setup“, bod 3).

Kontrola: v konzoli Firebase ve Firestore Database zbude jen kolekce `owners` s jedním dokumentem.

## 4. Authentication nech být

Anonymní účty v Authentication nemaž. Bez členství ve skupině nic nevidí a zařízení s nimi po
vstupu do nové skupiny normálně pokračují. Google účet správce musí zůstat, je propojený s jeho
dokumentem v `owners`.

## 5. Co uvidí zařízení

- Zařízení, které si pamatuje smazanou skupinu, skončí po spuštění na úvodní stránce. Nic nehlásí
  a nenačítá donekonečna.
- Dokud není založená nová skupina, úvodní stránka v sekci „Skupiny“ ukáže „Zatím tu není žádná
  skupina.“
- Nová skupina má u všech zařízení zámek: vstupuje se kódem skupiny, postavy se zakládají znovu.

## 6. Nový začátek

1. Na úvodní stránce dlouze stiskni název aplikace v hlavičce (nebo ťukni na **Správa aplikace**
   v sekci „Aplikace“) a přihlas se účtem správce.
2. **Nová skupina**: název, adresa, kód pro hráče a nastavení. Skupina je zatím skrytá.
3. Pozvánku organizátora pošli organizátorovi (platí 24 hodin a jen jednou). Organizátor ji zadá
   místo kódu při vstupu do skupiny.
4. Organizátor naimportuje úkoly a odměny: Profil → Organizátor → **Import z tabulky**. Až bude
   hotová knihovna úkolů a odměn ve Správě aplikace, dají se naimportovat i tam.
5. Ve Správě aplikace u skupiny **Otevřít hráčům** a hráčům rozešli kód skupiny.

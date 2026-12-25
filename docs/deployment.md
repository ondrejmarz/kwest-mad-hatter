# Vydávání na Firebase

Workflow [CI](../.github/workflows/ci.yml) musí být na výchozí větvi GitHubu (`main`) i na `develop`. Nejdřív nastav oba projekty a GitHub. Už první push s tímto workflow do main spustí produkční nasazení.

| Událost                                      | Po úspěšném lintování, typové kontrole, unit testech, testech pravidel a integrací a buildu |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Pull request                                 | Bez nasazení                                                                                |
| Push do develop                              | Automatické nasazení na staging                                                             |
| Actions → CI → Run workflow → vybrat develop | Nasazení na staging                                                                         |
| Push do main včetně sloučení PR              | Nasazení do produkce                                                                        |

Po úspěšném ověření aktuálního commitu na develop spustí job `trigger-staging` druhý běh CI přes `workflow_dispatch`. Tento typ události vyžaduje ověření identity pro staging v Google Cloud. Druhý běh znovu ověří vybranou větev a nasadí ji stejně jako při ručním spuštění. Výsledek nasazení hledej v tomto druhém běhu.

Ruční spuštění z jiné větve selže. Deploy sestaví stejný commit podruhé s webovou konfigurací vybraného prostředí. Publikuje Hosting, pravidla a indexy Firestore. Nekopíruje data ani uživatele.

## 1. Firebase

Ponech stávající produkční projekt a vytvoř samostatný projekt pro staging. V obou ověř následující nastavení.

1. V Project settings → General zaregistruj webovou aplikaci. Z konfigurace SDK si poznamenej čtyři hodnoty uvedené níže.
2. Založ výchozí databázi Firestore v režimu Native s uzavřenými pravidly a výchozí web Firebase Hosting. U existující produkce zachovej aktuální databázi i web.
3. V Authentication zapni Anonymous a Google. Do Authorized domains přidej používané domény včetně stagingové adresy.
4. Po prvním deployi na staging se ve Správě aplikace přihlas přes Google a v konzoli Firestore vytvoř dokument `owners/<uid>` s libovolným polem. Použij UID ze stagingu. Podrobnosti jsou v [README](../README.md).

## 2. Google Cloud Shell

V GitHub Settings → General zjisti číselné ID repozitáře, případně použij `gh api repos/ondrejmarz/kwest-mad-hatter --jq .id` v přihlášeném GitHub CLI.

Následující Bash blok spusť v [Cloud Shell](https://shell.cloud.google.com/) jednou pro každý projekt s účtem oprávněným spravovat IAM a aktivovat API. Doplň ID projektu, číselné ID repozitáře a prostředí. Pro produkci změň `ENVIRONMENT` na `production`. Skript vytváří nové prostředky, při opakování přeskoč již provedené příkazy create. Každý projekt má vlastní pool a účet.

```bash
(
set -eu
PROJECT='dopln-id-projektu'
REPO_ID='dopln-ciselne-id'
ENVIRONMENT=staging
case "$ENVIRONMENT" in
  staging) BRANCH=develop; EVENT=workflow_dispatch ;;
  production) BRANCH=main; EVENT=push ;;
  *) exit 1 ;;
esac
[[ "$REPO_ID" =~ ^[0-9]+$ ]]
NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
SA="github-deploy@$PROJECT.iam.gserviceaccount.com"
POOL="projects/$NUMBER/locations/global/workloadIdentityPools/github-release"
WORKFLOW="ondrejmarz/kwest-mad-hatter/.github/workflows/ci.yml@refs/heads/$BRANCH"

gcloud services enable --project="$PROJECT" iam.googleapis.com iamcredentials.googleapis.com \
  sts.googleapis.com firebase.googleapis.com firebasehosting.googleapis.com \
  firestore.googleapis.com firebaserules.googleapis.com
gcloud iam service-accounts create github-deploy --project="$PROJECT"
for role in firebasehosting.admin firebaserules.admin datastore.indexAdmin serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" \
    --role="roles/$role" --condition=None --quiet
done
gcloud iam workload-identity-pools create github-release --location=global --project="$PROJECT"
gcloud iam workload-identity-pools providers create-oidc github \
  --project="$PROJECT" --location=global --workload-identity-pool=github-release \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="assertion.repository_id=='$REPO_ID' && assertion.ref=='refs/heads/$BRANCH' && assertion.event_name=='$EVENT' && assertion.environment=='$ENVIRONMENT' && assertion.workflow_ref=='$WORKFLOW'"
gcloud iam service-accounts add-iam-policy-binding "$SA" --project="$PROJECT" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository_id/$REPO_ID"
echo "WIF_PROVIDER=$POOL/providers/github"
echo "DEPLOY_SERVICE_ACCOUNT=$SA"
)
```

Propagace IAM může trvat několik minut. Při změně názvu repozitáře, větve nebo souboru workflow aktualizuj podmínku provideru.

## 3. GitHub

Workflow očekává staging `kwest-test-mad-hatter` a produkci `kwest-mad-hatter`. Výchozí ID produkce lze změnit v Settings → Secrets and variables → Actions → Variables pomocí repository variable `PRODUCTION_PROJECT_ID`.

V Settings → Environments vytvoř `production` a `staging`. V Deployment branches and tags povol pouze větev `main` pro production a pouze `develop` pro staging. Pro automatickou produkci nech Required reviewers vypnuté. Chraň main pomocí pravidla vyžadujícího PR a úspěšný check verify. Omez také zápis do develop na důvěryhodné členy.

V každém prostředí založ těchto šest **Environment variables** z příslušného projektu.

| Název                     | Hodnota            |
| ------------------------- | ------------------ |
| VITE_FIREBASE_PROJECT_ID  | projectId          |
| VITE_FIREBASE_API_KEY     | apiKey             |
| VITE_FIREBASE_AUTH_DOMAIN | authDomain         |
| VITE_FIREBASE_APP_ID      | appId              |
| WIF_PROVIDER              | výstup Cloud Shell |
| DEPLOY_SERVICE_ACCOUNT    | výstup Cloud Shell |

Hodnoty VITE jsou veřejné v klientovi. Nevkládej do nich privátní klíče. Přihlášení používá krátkodobé tokeny přes [Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines). JSON klíč ani FIREBASE_TOKEN nejsou potřeba.

## 4. Ověření a návrat

V Actions zkontroluj výsledek deploye a adresu Hosting URL. Na stagingu ověř přihlášení, založení testovací skupiny a zápis do stagingové databáze. Při selhání ověř zvlášť stav Hostingu, pravidel a indexů, protože jejich nasazení není atomické. Vytvoření indexů může doběhnout později.

Pro návrat vytvoř revert PR do main. V nouzi lze v konzoli Hosting vrátit předchozí verzi webu, což nevrací pravidla, indexy ani data. Starý běh po posunu větve workflow odmítne. Běžící deploy se automaticky neruší.

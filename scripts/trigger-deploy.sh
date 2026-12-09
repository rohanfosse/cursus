#!/bin/bash
# ─── Declenchement du deploiement depuis GitHub Actions ──────────────────────
# Appelle /webhook/deploy, puis attend que le serveur ait vraiment redemarre
# sur la version de package.json. Utilise par test.yml (push sur main) et
# deploy-docker.yml (lancement manuel).
#
# Variables : SERVER_URL (ex. https://app.cursus.school), DEPLOY_SECRET.
# Le depot est public : ce script n'affiche jamais l'URL ni le secret.
#
# Chaine cote serveur : le webhook ecrit un fichier signal, le service
# cursus-deploy-watcher du VPS le voit et lance /opt/cursus/deploy.sh.
set -uo pipefail  # pas de -e : on lit nous-memes les codes de sortie de curl

: "${SERVER_URL:?SERVER_URL manquant}"
: "${DEPLOY_SECRET:?DEPLOY_SECRET manquant}"
SERVER_URL="${SERVER_URL%/}"

EXPECTED=$(node -p "require('./package.json').version")
RESP=$(mktemp)
trap 'rm -f "$RESP"' EXIT

explain() {
  case "$1" in
    0)  echo "ok" ;;
    6)  echo "nom de domaine introuvable" ;;
    7)  echo "connexion refusee" ;;
    28) echo "delai depasse, aucune reponse" ;;
    35) echo "echec de la negociation TLS" ;;
    52) echo "reponse vide" ;;
    56) echo "connexion coupee" ;;
    *)  echo "voir 'man curl', section EXIT CODES" ;;
  esac
}

network_diagnosis() {
  echo "::group::Diagnostic reseau"
  echo "IP publique du runner : $(curl -s --max-time 5 https://api.ipify.org || echo inconnue)"
  local host
  host=$(printf '%s' "$SERVER_URL" | sed -E 's#^[a-z]+://([^/:]+).*#\1#')
  if getent hosts "$host" >/dev/null; then echo "DNS du serveur : resolu"; else echo "DNS du serveur : echec"; fi
  if curl -s -o /dev/null --max-time 10 https://github.com; then echo "Internet sortant : ok"; else echo "Internet sortant : ko"; fi
  echo "::endgroup::"
}

# ── 1. Le serveur est-il joignable ? (jusqu'a ~5 min) ────────────────────────
# Le 2026-12-09, un runner n'a pas pu ouvrir de connexion TCP vers le VPS
# pendant 4 min 30 alors que les autres y arrivaient : on patiente donc plus
# longtemps et on dit pourquoi chaque essai echoue.
REACHABLE=0
for i in $(seq 1 15); do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' --connect-timeout 10 --max-time 15 "$SERVER_URL/health")
  RC=$?
  if [ "$RC" = 0 ] && [ "$CODE" = 200 ]; then
    echo "Serveur joignable (essai $i)."
    REACHABLE=1
    break
  fi
  echo "Essai $i/15 : HTTP $CODE, curl $RC ($(explain "$RC"))."
  sleep 10
done

if [ "$REACHABLE" != 1 ]; then
  network_diagnosis
  echo "::error::Serveur injoignable depuis ce runner pendant 5 min. Relancer le job (Re-run failed jobs). Si cela persiste : pare-feu du VPS, ou deploiement a la main avec 'ssh vps /opt/cursus/deploy.sh'."
  exit 1
fi

# ── 2. Appel du webhook ──────────────────────────────────────────────────────
# Le handler repond tout de suite (il ecrit un fichier signal). Rejouer un appel
# dont la reponse s'est perdue relance au pire le deploiement une seconde fois,
# ce qui est sans danger.
T0=$(date +%s)
SENT=0
for i in $(seq 1 5); do
  : > "$RESP"
  CODE=$(curl -s -o "$RESP" -w '%{http_code}' --connect-timeout 10 --max-time 30 \
    -X POST "$SERVER_URL/webhook/deploy" \
    -H "x-deploy-secret: $DEPLOY_SECRET" \
    -H 'Content-Type: application/json')
  RC=$?
  echo "Webhook, essai $i/5 : HTTP $CODE, curl $RC ($(explain "$RC"))."
  if [ -s "$RESP" ]; then head -c 300 "$RESP"; echo; fi
  if [ "$RC" = 0 ] && [ "$CODE" = 200 ]; then
    SENT=1
    break
  fi
  if [ "$CODE" = 403 ]; then
    echo "::error::Webhook refuse (403) : le secret DEPLOY_SECRET du depot ne correspond pas a celui du serveur."
    exit 1
  fi
  sleep 15
done

if [ "$SENT" != 1 ]; then
  network_diagnosis
  echo "::error::Le webhook n'a pas ete accepte apres 5 essais."
  exit 1
fi

# ── 3. Verification : le serveur a-t-il redemarre sur la bonne version ? ─────
# Un redemarrage se voit a l'uptime, plus petit que le temps ecoule depuis le
# premier appel ; la version doit etre celle de package.json.
echo "Webhook accepte, attente du redemarrage en v$EXPECTED..."
for i in $(seq 1 36); do
  sleep 10
  BODY=$(curl -s --connect-timeout 10 --max-time 15 "$SERVER_URL/health")
  VERSION=$(printf '%s' "$BODY" | jq -r '.version // empty' 2>/dev/null)
  UPTIME=$(printf '%s' "$BODY" | jq -r '.uptime // empty' 2>/dev/null)
  ELAPSED=$(( $(date +%s) - T0 ))
  if [ "$VERSION" = "$EXPECTED" ] && [[ "$UPTIME" =~ ^[0-9]+$ ]] && [ "$UPTIME" -le "$ELAPSED" ]; then
    echo "Deploiement verifie : v$VERSION, demarre il y a ${UPTIME} s."
    exit 0
  fi
  echo "Attente $i/36 : version ${VERSION:-?}, uptime ${UPTIME:-?} s, ${ELAPSED} s depuis le webhook."
done

echo "::error::Webhook accepte, mais le serveur n'a pas redemarre en v$EXPECTED en 6 min. Sur le VPS : 'journalctl -u cursus-deploy-watcher' et 'docker compose -f /opt/cursus/docker-compose.yml ps'."
exit 1

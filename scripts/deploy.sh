#!/bin/bash
# ─── Redeploiement de Cursus sur le VPS ──────────────────────────────────────
# Installe en /opt/cursus/deploy.sh. Lance par le service systemd
# cursus-deploy-watcher quand /webhook/deploy ecrit le fichier signal
# (volume docker cursus_deploy-signal), ou a la main : ssh vps /opt/cursus/deploy.sh
#
# Le job GitHub qui appelle le webhook (scripts/trigger-deploy.sh) verifie
# ensuite /health : version attendue et serveur redemarre.
#
# Ne touche qu'a Cursus : le VPS heberge d'autres services, donc pas de
# nettoyage global (conteneurs arretes, journald, apt). Les journaux du
# conteneur sont limites par docker-compose.yml (10 Mo x 3), journald par
# /etc/systemd/journald.conf.
set -euo pipefail

APP_DIR=/opt/cursus
CONTAINER=cursus-server
log() { echo "[Deploy] $(date '+%F %T') $*"; }

cd "$APP_DIR"

log "Recuperation de l'image..."
docker compose pull --quiet

log "Redemarrage du conteneur..."
docker compose up -d --force-recreate --remove-orphans

log "Attente du controle de sante..."
STATE=starting
for _ in $(seq 1 30); do
  STATE=$(docker inspect --format '{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null || echo absent)
  [ "$STATE" = healthy ] && break
  sleep 3
done
if [ "$STATE" != healthy ]; then
  log "ECHEC : conteneur '$STATE' apres 90 s. Derniers journaux :"
  docker logs --tail 30 "$CONTAINER" 2>&1 || true
  exit 1
fi
VERSION=$(docker exec "$CONTAINER" node -p "require('./package.json').version")
log "Serveur sain, v$VERSION."

log "Mise a jour de la page d'accueil..."
docker cp "$CONTAINER:/app/src/landing/." "$APP_DIR/landing/"
if nginx -t 2>/dev/null; then
  nginx -s reload
else
  log "nginx -t en echec : configuration non rechargee."
fi

log "Suppression des images sans tag..."
# L'ancienne image perd son tag au pull ; les tags de retour arriere restent
docker image prune -f >/dev/null

log "Termine (v$VERSION)."

# Backup & Resilience

Guide opérationnel du système de sauvegarde SQLite de Cursus : architecture, procédures de restauration, monitoring, et scénarios de recovery.

## Architecture

Cursus utilise **une seule base SQLite** (`cursus.db`) qui contient toutes les données : utilisateurs, promos, messages, devoirs, documents, Page vive, audit log, etc. La résilience repose sur trois mécanismes complémentaires :

### 1. Backup quotidien automatique

[server/services/backup.js](../server/services/backup.js) démarre à T+5 min après le boot du serveur, puis toutes les 24 h. Chaque backup :

- utilise `VACUUM INTO` (SQLite 3.27+) qui produit un fichier propre et déduit (pas de WAL en cours),
- nomme le fichier `cursus-YYYY-MM-DDTHH-MM-SS.db` dans le dossier `BACKUP_DIR` (défaut : `backups/` à côté de la base, soit `/data/db/backups` en Docker : les sauvegardes sont sur le volume de la base et survivent aux redéploiements),
- applique une rotation : on garde les **7 backups les plus récents**, les plus anciens sont supprimés automatiquement.

Le dossier est donné par `getBackupDir()` ([server/db/connection.js](../server/db/connection.js)), seule source de vérité pour le backup quotidien, le panneau admin et la restauration au démarrage.

### 2. Restauration automatique au démarrage

À chaque appel de `getDb()` ([server/db/connection.js](../server/db/connection.js)), le serveur :

1. Tente d'ouvrir le fichier DB,
2. Lance un `PRAGMA integrity_check`,
3. Si **l'ouverture throw** (fichier totalement corrompu) **ou** si `integrity_check` retourne autre chose que `ok`, on :
   - déplace le fichier corrompu en `.corrupted`,
   - copie le backup le plus récent à sa place,
   - rouvre la DB proprement.
4. Si **aucun backup n'est disponible**, on passe en **mode dégradé** : le fichier corrompu est mis en quarantaine et une DB vide est créée. Le schéma sera réappliqué au prochain appel de `initSchema()`.

Les événements sont loggués via [logger.js](../server/utils/logger.js) avec les codes `db_open_failed`, `db_restored_from_backup`, `db_no_backup_available`.

### 3. Restauration manuelle (opérateur)

Un script CLI [scripts/restore-db.js](../scripts/restore-db.js) permet à un opérateur de restaurer un backup spécifique hors d'un redémarrage automatique (par exemple pour rollback après un bug applicatif qui a corrompu des données logiques sans déclencher `integrity_check`).

## Procédure de restauration manuelle

**Le serveur doit être arrêté** pendant la restauration. Le script vérifie la sauvegarde (`PRAGMA integrity_check`) avant de toucher à quoi que ce soit, et garde la base actuelle sous `cursus.db.avant-restauration-<date>`.

### En production (Docker, sur le VPS)

```bash
cd /opt/cursus
docker compose run --rm --no-deps cursus node scripts/restore-db.js      # lister
docker compose stop cursus
docker compose run --rm --no-deps cursus node scripts/restore-db.js latest
docker compose up -d
```

Restaurer une sauvegarde précise : remplacer `latest` par son nom (`cursus-2026-12-09T03-00-00.db`).

Restaurer une sauvegarde quotidienne du VPS (`/opt/backups-cursus/auto-*.db.gz`, voir « Hors du serveur » plus bas), le script décompresse lui-même :

```bash
docker compose run --rm --no-deps -v /opt/backups-cursus:/restauration:ro cursus \
  node scripts/restore-db.js /restauration/auto-2026-12-09-0345.db.gz
```

### En développement

```bash
node scripts/restore-db.js            # lister
node scripts/restore-db.js latest     # ou un nom de fichier, ou un chemin .db / .db.gz
```

### Annuler une restauration

```bash
docker compose stop cursus
docker compose run --rm --no-deps cursus sh -c \
  'mv /data/db/cursus.db.avant-restauration-<date> /data/db/cursus.db'
docker compose up -d
```

### Variables d'environnement

| Variable | Défaut | Usage |
|---|---|---|
| `DB_PATH` | `<racine>/cursus.db` (`/data/db/cursus.db` dans l'image) | Base cible |
| `BACKUP_DIR` | `backups/` à côté de la base | Dossier des sauvegardes du serveur |

## Monitoring

### Endpoint admin

`GET /api/admin/backup-health` (admin système uniquement) renvoie :

```json
{
  "ok": true,
  "data": {
    "health": "ok",
    "count": 7,
    "latest": {
      "filename": "cursus-2026-04-08T03-00-00.db",
      "size": 4823040,
      "age_ms": 32145000
    },
    "staleThresholdMs": 172800000
  }
}
```

Valeurs possibles de `health` :
- **`ok`** : un backup existe et date de moins de 48 h
- **`stale`** : des backups existent mais le plus récent a plus de 48 h (le timer a probablement crashé — à investiguer)
- **`missing`** : aucun backup trouvé dans `BACKUP_DIR`

### Check externe (cron / uptime monitor)

```bash
curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://cursus.ecole.fr/api/admin/backup-health \
  | jq -e '.data.health == "ok"'
```

Return code 0 si `ok`, 1 sinon. À brancher dans UptimeRobot / Prometheus / cron.

### Déclencher un backup on-demand

`POST /api/admin/backup` (admin système) — utile avant une migration risquée ou un déploiement. Le backup est nommé selon le même pattern que les backups automatiques et entre dans la rotation.

## Scénarios de recovery

### DB corrompue au démarrage

→ Automatique. Le serveur restaure depuis le backup le plus récent au prochain boot. Vérifier les logs pour `db_restored_from_backup`.

### Perte totale du fichier DB et des backups

→ Mode dégradé : une DB vide est créée. Restaurer la dernière sauvegarde quotidienne du VPS, ou à défaut sa copie sur le serveur de la maison, avec la commande `.db.gz` ci-dessus.

### Rollback après bug applicatif (données supprimées par erreur)

→ `integrity_check` ne détectera pas ce type de corruption logique. Utiliser le script CLI pour restaurer un backup antérieur à l'incident :

```bash
cd /opt/cursus
docker compose run --rm --no-deps cursus node scripts/restore-db.js   # identifier le backup avant incident
docker compose stop cursus
docker compose run --rm --no-deps cursus node scripts/restore-db.js cursus-2026-04-07T03-00-00.db
docker compose up -d
```

**Attention** : toutes les données postérieures à ce backup seront perdues (messages, devoirs rendus, documents ajoutés). Vérifier avec l'équipe pédagogique avant de procéder.

## Limites connues

- **Granularité journalière** : en cas de perte, on peut perdre jusqu'à 24 h de données. Pour un pilote CESI, c'est acceptable ; en prod large échelle, envisager WAL streaming (Litestream) ou un backup plus fréquent.
- **Hors du serveur** : en plus des sauvegardes internes, le VPS fait chaque nuit une copie vérifiée de la base (`sauvegarde-cursus.timer`, 14 copies dans `/opt/backups-cursus/`), rapatriée sur le serveur de la maison puis copiée hors site (restic). Détails dans le guide du serveur de la maison, section « Cursus ».
- **Pas de chiffrement des backups** : les backups contiennent des données personnelles RGPD. Les restreindre à un volume chiffré (LUKS) et limiter les accès SSH.

## Tests

Les tests de régression couvrent :
- **Création** : [tests/backend/services/backup.test.js](../tests/backend/services/backup.test.js) — VACUUM INTO, rotation 7 fichiers, intégrité du backup produit, health states, CLI du service.
- **Restauration automatique** : [tests/backend/db/restore.test.js](../tests/backend/db/restore.test.js) — corruption totale, choix du backup le plus récent, mode dégradé, non-déclenchement sur DB saine.
- **Endpoints admin** : [tests/backend/routes/admin-maintenance.test.js](../tests/backend/routes/admin-maintenance.test.js) — POST /backup, GET /backups, GET /backup-health, DELETE /backups/:filename avec validation anti-traversal.

const { getDb } = require('../connection');

// ─── Travaux ──────────────────────────────────────────────────────────────────
//
// Note perf : les 3 subqueries correlees ci-dessous (depots_count + student
// totaux) pourraient etre reecrites en LEFT JOIN pre-agregees. Benchmark
// interne montre qu'a l'echelle actuelle (< 50 travaux/canal) les subqueries
// correlees utilisent les index covering idx_depots_travail / idx_students_promo
// / group_members PK et sont ~2x plus rapides que la version LEFT JOIN
// materialisee (overhead de hash + scan complet des agregats). Le break-even
// se situe autour de 50 travaux/canal. A refaire si la scale change.

function getTravaux(channelId) {
  return getDb().prepare(`
    SELECT t.*,
      g.name AS group_name,
      (SELECT COUNT(*) FROM depots d WHERE d.travail_id = t.id) AS depots_count,
      CASE
        WHEN t.group_id IS NOT NULL
          THEN (SELECT COUNT(*) FROM group_members WHERE group_id = t.group_id)
        ELSE
          (SELECT COUNT(*) FROM students WHERE promo_id = t.promo_id)
      END AS students_total
    FROM travaux t
    LEFT JOIN groups g ON t.group_id = g.id
    WHERE t.channel_id = ?
    ORDER BY t.deadline ASC
  `).all(channelId);
}

function getTravailById(travailId) {
  // students_total : rendus attendus (membres du groupe, sinon élèves de la
  // promo), comme dans getGanttData. Sans lui, la fenêtre du devoir comptait
  // les seuls dépôts reçus et affichait « Complet » dès le premier rendu.
  return getDb().prepare(`
    SELECT t.*, t.published AS is_published,
           CASE WHEN t.group_id IS NOT NULL
             THEN (SELECT COUNT(*) FROM group_members WHERE group_id = t.group_id)
             ELSE (SELECT COUNT(*) FROM students WHERE promo_id = t.promo_id)
           END AS students_total
    FROM travaux t WHERE t.id = ?
  `).get(travailId);
}

function deleteTravail(id) {
  return getDb().prepare('DELETE FROM travaux WHERE id = ?').run(id);
}

function updateTravail(id, fields) {
  const db = getDb()
  const sets = []
  const vals = []
  if (fields.title !== undefined)              { sets.push('title = ?');                vals.push(fields.title) }
  if (fields.deadline !== undefined)           { sets.push('deadline = ?');             vals.push(fields.deadline) }
  if (fields.description !== undefined)        { sets.push('description = ?');          vals.push(fields.description) }
  if (fields.room !== undefined)               { sets.push('room = ?');                 vals.push(fields.room) }
  if (fields.scheduledPublishAt !== undefined) { sets.push('scheduled_publish_at = ?'); vals.push(fields.scheduledPublishAt) }
  if (fields.requires_submission !== undefined) {
    sets.push('requires_submission = ?')
    vals.push(fields.requires_submission ? 1 : 0)
  }
  if (sets.length === 0) return { changes: 0 }
  vals.push(id)
  return db.prepare(`UPDATE travaux SET ${sets.join(', ')} WHERE id = ?`).run(...vals)
}

// Types evenement en salle (examens, soutenances) : pas de rendu par defaut.
// requires_submission est a 0 par defaut, mais le prof peut l'activer pour
// ouvrir un creneau de depot (slides soutenance, doc etude de cas).
const EVENT_TYPES = new Set(['cctl', 'soutenance', 'etude_de_cas']);

function createTravail(payload) {
  const {
    promoId, channelId, groupId, title, description, startDate, deadline,
    category, type, published, room, aavs, requiresSubmission, scheduledPublishAt,
  } = payload;
  // Le Zod accepte camel ET snake → on tente les deux ici aussi.
  const examMode    = payload.examMode    ?? payload.exam_mode    ?? false;
  const starterCode = payload.starterCode ?? payload.starter_code ?? null;
  const db = getDb();
  const isEvent = EVENT_TYPES.has(type);
  const reqSub = requiresSubmission != null
    ? (requiresSubmission ? 1 : 0)
    : (isEvent ? 0 : 1);
  return db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO travaux (promo_id, channel_id, group_id, title, description, start_date, deadline, category, type, published, room, aavs, requires_submission, scheduled_publish_at, exam_mode, starter_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      promoId, channelId ?? null, groupId ?? null, title, description, startDate ?? null,
      deadline, category ?? null, type ?? 'livrable',
      published != null ? (published ? 1 : 0) : 1,
      room ?? null, aavs ?? null, reqSub,
      scheduledPublishAt ?? null,
      examMode ? 1 : 0, starterCode
    );
    if (groupId) {
      const travailId = result.lastInsertRowid;
      const members   = db.prepare('SELECT student_id FROM group_members WHERE group_id = ?').all(groupId);
      const ins       = db.prepare('INSERT OR IGNORE INTO travail_group_members (travail_id, student_id, group_id) VALUES (?, ?, ?)');
      for (const m of members) ins.run(travailId, m.student_id, groupId);
    }
    return result;
  })();
}

function updateTravailPublished({ travailId, published }) {
  return getDb().prepare('UPDATE travaux SET published = ? WHERE id = ?').run(published ? 1 : 0, travailId);
}

// ─── Suivi (vue enseignant) ───────────────────────────────────────────────────

function getTravauxSuivi(travailId) {
  // Vue suivi cote prof : chaque etudiant voit son propre depot (travail solo)
  // OU le depot partage de son groupe (travail de groupe v2.199). Tous les
  // membres d'un groupe ayant rendu affichent le meme depot_id / note / feedback.
  return getDb().prepare(`
    SELECT
      s.id AS student_id, s.name AS student_name, s.avatar_initials, s.photo_data,
      d.id AS depot_id, d.file_name, d.file_path, d.link_url, d.deploy_url,
      d.note, d.feedback, d.submitted_at,
      d.student_id AS depot_author_id,
      tgm.group_id   AS travail_group_id,
      tg.name        AS travail_group_name
    FROM travaux t
    JOIN students s ON s.promo_id = t.promo_id
    LEFT JOIN depots d ON d.travail_id = t.id AND (
      d.student_id = s.id
      OR (t.group_id IS NOT NULL AND d.group_id = t.group_id)
    )
    LEFT JOIN travail_group_members tgm ON tgm.travail_id = t.id AND tgm.student_id = s.id
    LEFT JOIN groups tg  ON tg.id = tgm.group_id
    WHERE t.id = ?
      AND (
        t.group_id IS NULL
        OR EXISTS (SELECT 1 FROM travail_group_members WHERE travail_id = t.id AND student_id = s.id)
        OR EXISTS (SELECT 1 FROM group_members WHERE group_id = t.group_id AND student_id = s.id)
      )
    ORDER BY tg.name NULLS LAST, s.name ASC
  `).all(travailId);
}

// ─── Vue étudiant ─────────────────────────────────────────────────────────────

/** Liens Page vive d'un devoir (ressources de categorie « pagevive »), JSON -> tableau. */
function liensPagevive(json) {
  try {
    const liens = JSON.parse(json ?? '[]')
    return Array.isArray(liens) ? liens.filter((l) => l && l.nom && l.url) : []
  } catch {
    return []
  }
}

function getStudentTravaux(studentId) {
  // Modele "un depot = toute l'equipe" v2.199 : pour un travail de groupe,
  // l'etudiant voit le depot du groupe (peu importe qui l'a soumis). Le JOIN
  // matche soit son propre depot (travail individuel), soit le depot partage
  // du groupe auquel il appartient (travail de groupe).
  // pagevive_liens : chapitres et exercices de Page vive rattaches au devoir
  // (etape C7 du pont), affiches en liens sur la carte. Les ressources vivent
  // dans channel_documents (addRessource) ; ressources garde les anciennes.
  const rows = getDb().prepare(`
    SELECT
      t.id, t.title, t.description, t.deadline, t.group_id, t.category, t.type,
      t.room, t.aavs, t.requires_submission,
      (SELECT json_group_array(json_object('nom', r.name, 'url', r.path_or_url))
         FROM (SELECT name, path_or_url, created_at, id FROM channel_documents
                WHERE travail_id = t.id AND category = 'pagevive' AND type = 'link'
               UNION ALL
               SELECT name, path_or_url, created_at, id FROM ressources
                WHERE travail_id = t.id AND category = 'pagevive' AND type = 'link'
               ORDER BY created_at, id) r) AS pagevive_liens,
      tgm_g.name AS group_name,
      d.id    AS depot_id, d.file_name, d.link_url, d.deploy_url, d.note, d.feedback, d.submitted_at,
      d.student_id AS depot_author_id, ds.name AS depot_author_name
    FROM students s
    JOIN travaux t ON t.promo_id = s.promo_id
    LEFT JOIN travail_group_members tgm ON tgm.travail_id = t.id AND tgm.student_id = s.id
    LEFT JOIN groups tgm_g ON tgm_g.id = tgm.group_id
    LEFT JOIN depots d ON d.travail_id = t.id AND (
      d.student_id = s.id
      OR (t.group_id IS NOT NULL AND d.group_id = t.group_id)
    )
    LEFT JOIN students ds ON ds.id = d.student_id
    WHERE s.id = ?
      AND t.published = 1
      AND (
        t.group_id IS NULL
        OR EXISTS (SELECT 1 FROM travail_group_members WHERE travail_id = t.id AND student_id = s.id)
        OR EXISTS (SELECT 1 FROM group_members WHERE group_id = t.group_id AND student_id = s.id)
      )
    ORDER BY t.deadline ASC
  `).all(studentId);
  return rows.map((r) => ({ ...r, pagevive_liens: liensPagevive(r.pagevive_liens) }))
}

// ─── Groupes par projet ───────────────────────────────────────────────────────

function getTravailGroupMembers(travailId) {
  return getDb().prepare(`
    SELECT tgm.*, s.name AS student_name, s.avatar_initials, g.name AS group_name
    FROM travail_group_members tgm
    JOIN students s ON tgm.student_id = s.id
    JOIN groups   g ON tgm.group_id   = g.id
    WHERE tgm.travail_id = ?
    ORDER BY g.name, s.name
  `).all(travailId);
}

function setTravailGroupMember({ travailId, studentId, groupId }) {
  if (groupId === null) {
    return getDb().prepare(
      'DELETE FROM travail_group_members WHERE travail_id = ? AND student_id = ?'
    ).run(travailId, studentId);
  }
  return getDb().prepare(`
    INSERT INTO travail_group_members (travail_id, student_id, group_id)
    VALUES (?, ?, ?)
    ON CONFLICT(travail_id, student_id) DO UPDATE SET group_id = excluded.group_id
  `).run(travailId, studentId, groupId);
}

// ─── Gantt ────────────────────────────────────────────────────────────────────

function getGanttData(promoId, channelId) {
  const db = getDb();
  const base = `
    SELECT t.id, t.title, t.category, t.type, t.published, t.published AS is_published,
           t.start_date, t.deadline, t.group_id,
           t.room, t.aavs, t.requires_submission,
           g.name AS group_name,
           ch.name AS channel_name, ch.id AS channel_id,
           p.name AS promo_name, p.color AS promo_color, p.id AS promo_id,
           (SELECT COUNT(*) FROM depots d WHERE d.travail_id = t.id) AS depots_count,
           (SELECT COUNT(*) FROM depots d WHERE d.travail_id = t.id AND d.note IS NULL) AS ungraded_count,
           CASE WHEN t.group_id IS NOT NULL
             THEN (SELECT COUNT(*) FROM group_members WHERE group_id = t.group_id)
             ELSE (SELECT COUNT(*) FROM students WHERE promo_id = t.promo_id)
           END AS students_total
    FROM travaux t
    JOIN promotions p ON p.id = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
    LEFT JOIN groups g ON g.id = t.group_id
  `;
  if (channelId) {
    return db.prepare(`${base} WHERE t.channel_id = ? ORDER BY t.deadline ASC`).all(channelId);
  }
  if (promoId) {
    return db.prepare(`${base} WHERE t.promo_id = ? ORDER BY t.deadline ASC`).all(promoId);
  }
  return db.prepare(`${base} ORDER BY p.name ASC, t.deadline ASC`).all();
}

// ─── Tous les rendus (vue professeur) ─────────────────────────────────────────

function getAllRendus(promoId) {
  const db   = getDb();
  const base = `
    SELECT d.id, d.file_name, d.file_path, d.note, d.feedback, d.submitted_at,
           s.id AS student_id, s.name AS student_name, s.avatar_initials, s.photo_data,
           t.id AS travail_id, t.title AS travail_title, t.category, t.deadline,
           ch.name AS channel_name,
           p.name AS promo_name, p.color AS promo_color
    FROM depots d
    JOIN students s   ON s.id  = d.student_id
    JOIN travaux t    ON t.id  = d.travail_id
    JOIN promotions p ON p.id  = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
  `;
  if (promoId) {
    return db.prepare(`${base} WHERE p.id = ? ORDER BY d.submitted_at DESC`).all(promoId);
  }
  return db.prepare(`${base} ORDER BY d.submitted_at DESC`).all();
}

// ─── Échéancier professeur ────────────────────────────────────────────────────

function getTeacherSchedule() {
  const db = getDb();

  const aNoter = db.prepare(`
    SELECT d.id AS depot_id, d.file_name, d.submitted_at,
           s.name AS student_name, s.avatar_initials,
           t.id AS travail_id, t.title AS travail_title, t.deadline, t.category,
           ch.name AS channel_name,
           p.name  AS promo_name, p.color AS promo_color
    FROM depots d
    JOIN students s   ON s.id  = d.student_id
    JOIN travaux t    ON t.id  = d.travail_id
    JOIN promotions p ON p.id  = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
    WHERE d.note IS NULL
    ORDER BY d.submitted_at ASC
  `).all();

  const jalons = db.prepare(`
    SELECT t.id, t.title, t.deadline, t.description, t.category, t.room, t.aavs,
           ch.name AS channel_name,
           p.name  AS promo_name, p.color AS promo_color
    FROM travaux t
    JOIN promotions p ON p.id = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
    WHERE t.requires_submission = 0
      AND t.published = 1
      AND t.deadline >= datetime('now')
      AND t.deadline <= datetime('now', '+30 days')
    ORDER BY t.deadline ASC
  `).all();

  const brouillons = db.prepare(`
    SELECT t.id, t.title, t.deadline, t.category, t.type,
           ch.name AS channel_name,
           p.name  AS promo_name, p.color AS promo_color
    FROM travaux t
    JOIN promotions p ON p.id = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
    WHERE t.published = 0
    ORDER BY t.deadline ASC
  `).all();

  const urgents = db.prepare(`
    SELECT t.id, t.title, t.deadline, t.category,
           ch.name AS channel_name,
           p.name  AS promo_name, p.color AS promo_color,
           (SELECT COUNT(*) FROM depots d WHERE d.travail_id = t.id) AS depots_count,
           CASE WHEN t.group_id IS NOT NULL
             THEN (SELECT COUNT(*) FROM group_members WHERE group_id = t.group_id)
             ELSE (SELECT COUNT(*) FROM students WHERE promo_id = t.promo_id)
           END AS students_total
    FROM travaux t
    JOIN promotions p ON p.id = t.promo_id
    LEFT JOIN channels ch ON ch.id = t.channel_id
    WHERE t.type IN ('livrable', 'etude_de_cas', 'memoire', 'autre')
      AND t.published = 1
      AND t.deadline >= datetime('now')
      AND t.deadline <= datetime('now', '+7 days')
    ORDER BY t.deadline ASC
  `).all();

  return { aNoter, jalons, brouillons, urgents };
}

// ─── Action de masse : marquer les non-rendus comme D ────────────────────────

function markNonSubmittedAsD(travailId) {
  const db      = getDb();
  const travail = db.prepare('SELECT promo_id, requires_submission, group_id FROM travaux WHERE id = ?').get(travailId);
  if (!travail) return 0;
  // Ne pas marquer les événements sans soumission requise
  if (!travail.requires_submission) return 0;

  // ── Devoir de groupe : tout repose sur le depot du groupe (v2.199) ──────
  // Un membre dont l'equipe a rendu ne doit PAS etre marque D. On marque D
  // sur le "groupe entier" si aucun depot group_id n'existe. On materialise
  // ce D avec un seul insert bidon (student_id = 1er membre du groupe, le
  // frontend lira ce depot partage comme la note de l'equipe).
  if (travail.group_id) {
    const existing = db.prepare(
      'SELECT 1 FROM depots WHERE travail_id = ? AND group_id = ?'
    ).get(travailId, travail.group_id);
    if (existing) return 0;
    const firstMember = db.prepare(
      'SELECT student_id FROM group_members WHERE group_id = ? ORDER BY student_id ASC LIMIT 1'
    ).get(travail.group_id);
    if (!firstMember) return 0;
    db.prepare(`
      INSERT INTO depots (travail_id, student_id, group_id, file_name, file_path, note)
      VALUES (?, ?, ?, '-', '', 'D')
    `).run(travailId, firstMember.student_id, travail.group_id);
    return 1;
  }

  // ── Devoir individuel : un D par etudiant non-rendu (comportement v1) ───
  //
  // SELECT + INSERT doivent etre atomiques : sans transaction globale, un
  // etudiant qui submit entre les deux echapperait au D (ou pire,
  // son vrai depot serait ecrase par un INSERT OR IGNORE qui succede).
  const selectMissing = db.prepare(`
    SELECT s.id FROM students s
    LEFT JOIN depots d ON d.travail_id = ? AND d.student_id = s.id
    WHERE s.promo_id = ? AND d.id IS NULL
  `);
  const ins = db.prepare(
    `INSERT OR IGNORE INTO depots (travail_id, student_id, file_name, file_path, note) VALUES (?, ?, '-', '', 'D')`
  );
  return db.transaction(() => {
    const students = selectMissing.all(travailId, travail.promo_id);
    if (!students.length) return 0;
    for (const s of students) ins.run(travailId, s.id);
    return students.length;
  })();
}

// ─── Projets (catégories distinctes) ─────────────────────────────────────────

function getTravailCategories(promoId) {
  const rows = getDb().prepare(`
    SELECT DISTINCT t.category
    FROM travaux t
    WHERE t.promo_id = ? AND t.category IS NOT NULL AND t.category != ''
    ORDER BY t.category ASC
  `).all(promoId);
  return rows.map(r => r.category);
}

// ─── Publication programmee ────────────────────────────────────────────────────

function getDueScheduledDevoirs() {
  return getDb().prepare(`
    SELECT t.*, c.name AS channel_name, p.name AS promo_name
    FROM travaux t
    LEFT JOIN channels c ON t.channel_id = c.id
    LEFT JOIN promotions p ON t.promo_id = p.id
    WHERE t.scheduled_publish_at IS NOT NULL
      AND t.scheduled_publish_at <= datetime('now')
      AND t.published = 0
  `).all();
}

function publishScheduledDevoir(id) {
  return getDb().prepare(
    'UPDATE travaux SET published = 1, scheduled_publish_at = NULL WHERE id = ?'
  ).run(id);
}

// ─── Notifications ────────────────────────────────────────────────────────────
// Renvoie les travaux dont l'échéance tombe dans les prochaines 25h (fenêtre J-1).
function getUpcomingNotifications() {
  return getDb().prepare(`
    SELECT t.id, t.title, t.deadline, t.type, p.name AS promo_name
    FROM travaux t
    JOIN promotions p ON t.promo_id = p.id
    WHERE t.published = 1
      AND t.type NOT IN ('soutenance', 'cctl')
      AND datetime(t.deadline) > datetime('now')
      AND datetime(t.deadline) <= datetime('now', '+25 hours')
    ORDER BY t.deadline ASC
  `).all();
}

module.exports = {
  getTravaux, getTravailById, createTravail, updateTravailPublished, deleteTravail, updateTravail,
  getTravauxSuivi, getStudentTravaux,
  getTravailGroupMembers, setTravailGroupMember,
  getGanttData, getAllRendus, getTeacherSchedule, markNonSubmittedAsD,
  getTravailCategories, getUpcomingNotifications,
  getDueScheduledDevoirs, publishScheduledDevoir,
};

const { getDb }  = require('../connection');
const bcrypt     = require('bcryptjs');

const crypto = require('crypto');
const { generateTempPassword } = require('../../utils/tempPassword');

const BCRYPT_ROUNDS = 10;

// ── Utilitaires ───────────────────────────────────────────────────────────────

function hashPassword(plain) {
  return bcrypt.hashSync(plain, BCRYPT_ROUNDS);
}

/** Valide la robustesse d'un mot de passe (>= 8 chars, 1 majuscule, 1 chiffre, 1 spécial). */
function validatePasswordStrength(pwd) {
  if (!pwd || pwd.length < 8)       throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  if (!/[A-Z]/.test(pwd))           throw new Error('Le mot de passe doit contenir au moins une majuscule.');
  if (!/[0-9]/.test(pwd))           throw new Error('Le mot de passe doit contenir au moins un chiffre.');
  if (!/[^A-Za-z0-9]/.test(pwd))    throw new Error('Le mot de passe doit contenir au moins un caractère spécial.');
}

/** Compare un mot de passe avec un hash stocké.
 *  Gère la migration transparente des mots de passe en clair (héritage).
 *  Retourne { match: bool, needsRehash: bool }
 */
function checkPassword(plain, stored) {
  if (!plain || !stored) return { match: false, needsRehash: false };
  if (stored.startsWith('$2')) {
    // Hash bcrypt - comparaison sécurisée
    return { match: bcrypt.compareSync(plain, stored), needsRehash: false };
  }
  // Mot de passe en clair hérité - comparaison timing-safe + migration automatique
  const a = Buffer.from(plain);
  const b = Buffer.from(stored);
  if (a.length !== b.length) return { match: false, needsRehash: false };
  return { match: crypto.timingSafeEqual(a, b), needsRehash: true };
}

// ── Lecture ───────────────────────────────────────────────────────────────────

function getStudents(promoId) {
  return getDb().prepare(
    'SELECT id, promo_id, name, email, avatar_initials, photo_data FROM students WHERE promo_id = ? ORDER BY name'
  ).all(promoId);
}

function getAllStudents() {
  return getDb().prepare(`
    SELECT s.id, s.promo_id, s.name, s.email, s.avatar_initials, s.photo_data,
           p.name AS promo_name, p.color AS promo_color
    FROM students s JOIN promotions p ON s.promo_id = p.id
    ORDER BY p.name, s.name
  `).all();
}

function getStudentProfile(studentId) {
  const db = getDb();
  const student = db.prepare(`
    SELECT s.id, s.name, s.email, s.avatar_initials, s.photo_data,
           p.name AS promo_name, p.color AS promo_color
    FROM students s JOIN promotions p ON s.promo_id = p.id
    WHERE s.id = ?
  `).get(studentId);

  const travaux = db.prepare(`
    SELECT t.id, t.title, t.deadline, t.type, t.published, t.category,
      ch.name AS channel_name,
      d.id AS depot_id, d.file_name, d.note, d.feedback, d.submitted_at
    FROM channels ch
    JOIN students s ON s.promo_id = ch.promo_id
    JOIN travaux t ON t.channel_id = ch.id
    LEFT JOIN depots d ON d.travail_id = t.id AND d.student_id = s.id
    WHERE s.id = ? AND t.published = 1
    ORDER BY t.deadline DESC
  `).all(studentId);

  return { student, travaux };
}

function getStudentByEmail(email) {
  // Ne retourne pas le mot de passe
  return getDb().prepare(`
    SELECT s.id, s.name, s.email, s.avatar_initials, s.photo_data, s.promo_id,
           p.name AS promo_name
    FROM students s JOIN promotions p ON s.promo_id = p.id
    WHERE s.email = ?
  `).get(email);
}

// ── Authentification ──────────────────────────────────────────────────────────

function loginWithCredentials(email, password) {
  const db = getDb();

  // 1. Chercher dans teachers
  const teacher = db.prepare(
    'SELECT * FROM teachers WHERE LOWER(email) = LOWER(?)'
  ).get(email.trim());

  if (teacher) {
    const { match, needsRehash } = checkPassword(password, teacher.password);
    if (!match) return null;
    if (needsRehash) {
      db.prepare('UPDATE teachers SET password = ? WHERE id = ?')
        .run(hashPassword(password), teacher.id);
    }
    const initials = teacher.name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
    return {
      id:                  -(teacher.id),
      name:                teacher.name,
      email:               teacher.email,
      avatar_initials:     initials,
      photo_data:          teacher.photo_data ?? null,
      type:                teacher.role,
      promo_name:          null,
      promo_id:            null,
      must_change_password: teacher.must_change_password ?? 1,
    };
  }

  // 2. Chercher dans students (alias explicite pour éviter que p.name écrase s.name).
  // `deleted_at IS NULL` bloque les comptes anonymises (RGPD). Defense en
  // profondeur : le hash impossible empeche deja le match, mais ce filtre
  // rend l'intention explicite et evite un appel bcrypt inutile.
  const student = db.prepare(
    'SELECT s.*, p.name AS promo_name FROM students s JOIN promotions p ON s.promo_id = p.id WHERE LOWER(s.email) = LOWER(?) AND s.deleted_at IS NULL'
  ).get(email.trim());

  if (!student) return null;
  const { match, needsRehash } = checkPassword(password, student.password);
  if (!match) return null;
  if (needsRehash) {
    db.prepare('UPDATE students SET password = ? WHERE id = ?')
      .run(hashPassword(password), student.id);
  }

  return {
    id:                  student.id,
    name:                student.name,
    email:               student.email,
    avatar_initials:     student.avatar_initials,
    photo_data:          student.photo_data,
    type:                'student',
    promo_name:          student.promo_name ?? null,
    promo_id:            student.promo_id,
    must_change_password: student.must_change_password ?? 1,
    onboarding_done:     student.onboarding_done ?? 0,
  };
}

// ── Inscription ───────────────────────────────────────────────────────────────

function registerStudent({ name, email, promoId, photoData, password }) {
  const db       = getDb();
  if (!email || !email.trim()) {
    throw new Error("L'adresse email est requise.");
  }
  const existing = db.prepare('SELECT id FROM students WHERE LOWER(email) = LOWER(?)').get(email);
  if (existing) throw new Error('Cette adresse email est déjà utilisée.');

  const initials = name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const plain    = (password ?? '').trim() || generateTempPassword();
  validatePasswordStrength(plain);
  const hashed   = hashPassword(plain);

  return db.prepare(`
    INSERT INTO students (promo_id, name, email, avatar_initials, photo_data, password, must_change_password)
    VALUES (?, ?, ?, ?, ?, ?, 0)
  `).run(promoId, name.trim(), email.trim().toLowerCase(), initials, photoData ?? null, hashed);
}

// ── Changement de mot de passe ────────────────────────────────────────────────

function changePassword(userId, isTeacher, currentPassword, newPassword) {
  validatePasswordStrength(newPassword);

  const db = getDb();

  if (isTeacher) {
    const realId  = Math.abs(userId);
    const teacher = db.prepare('SELECT * FROM teachers WHERE id = ?').get(realId);
    if (!teacher) throw new Error('Utilisateur introuvable.');
    const { match } = checkPassword(currentPassword, teacher.password);
    if (!match) throw new Error('Mot de passe actuel incorrect.');
    db.prepare('UPDATE teachers SET password = ?, must_change_password = 0 WHERE id = ?')
      .run(hashPassword(newPassword), realId);
  } else {
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(userId);
    if (!student) throw new Error('Utilisateur introuvable.');
    const { match } = checkPassword(currentPassword, student.password);
    if (!match) throw new Error('Mot de passe actuel incorrect.');
    db.prepare('UPDATE students SET password = ?, must_change_password = 0 WHERE id = ?')
      .run(hashPassword(newPassword), userId);
  }

  return true;
}

// ── Export données personnelles (RGPD art. 20) ────────────────────────────────

function exportStudentData(studentId) {
  const db = getDb();

  const profile = db.prepare(`
    SELECT s.id, s.name, s.email, s.avatar_initials,
           p.name AS promo_name
    FROM students s JOIN promotions p ON s.promo_id = p.id
    WHERE s.id = ?
  `).get(studentId);

  if (!profile) throw new Error('Étudiant introuvable.');

  const messages = db.prepare(`
    SELECT id, channel_id, dm_student_id, content, created_at, edited
    FROM messages WHERE author_id = ?
    ORDER BY created_at ASC
  `).all(studentId);

  const submissions = db.prepare(`
    SELECT d.id, d.submitted_at, d.note, d.feedback,
           t.title AS travail_title, t.deadline, t.type
    FROM depots d
    JOIN travaux t ON t.id = d.travail_id
    WHERE d.student_id = ?
    ORDER BY d.submitted_at ASC
  `).all(studentId);

  return {
    exportedAt: new Date().toISOString(),
    profile,
    messages,
    submissions,
  };
}

// ── Identités (écran de connexion rapide) ────────────────────────────────────

function getIdentities() {
  const db       = getDb();
  const students = db.prepare(`
    SELECT s.id, s.name, s.email, s.avatar_initials, s.photo_data, 'student' AS type,
           p.name AS promo_name, p.id AS promo_id
    FROM students s JOIN promotions p ON s.promo_id = p.id
    ORDER BY p.name, s.name
  `).all();

  const teachers = db.prepare('SELECT * FROM teachers ORDER BY id ASC').all().map(t => ({
    id:              -(t.id),
    name:            t.name,
    email:           t.email,
    avatar_initials: t.name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2),
    photo_data:      t.photo_data ?? null,
    type:            t.role,
    promo_name:      null,
    promo_id:        null,
  }));

  return [...teachers, ...students];
}

// ── Import CSV ────────────────────────────────────────────────────────────────

/**
 * Importe des etudiants dans une promo. Les lignes sans mot de passe en
 * recoivent un temporaire, renvoye en clair dans `credentials` : c'est la seule
 * fois ou il existe hors hash, l'enseignant doit le transmettre a l'etudiant
 * (sans lui, l'etudiant ne pouvait pas se connecter). Les mots de passe fournis
 * par l'enseignant ne sont pas renvoyes, il les connait deja.
 */
function bulkImportStudents(promoId, rows) {
  const badRequest = (message) => {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
  };
  if (!Array.isArray(rows)) throw badRequest('Liste d\'étudiants manquante.');
  const db  = getDb();
  const pid = Number(promoId);
  if (!pid || !db.prepare('SELECT 1 FROM promotions WHERE id = ?').get(pid)) {
    throw badRequest('Promotion introuvable.');
  }
  const ins = db.prepare(`
    INSERT OR IGNORE INTO students (promo_id, name, email, avatar_initials, photo_data, password, must_change_password)
    VALUES (?, ?, ?, ?, NULL, ?, 1)
  `);
  let imported = 0;
  const errors = [];
  const credentials = [];

  db.transaction(() => {
    for (const row of rows) {
      const name  = String(row?.name  || row?.nom  || '').trim();
      const email = String(row?.email || row?.mail || '').trim().toLowerCase();
      if (!name || !email) continue;
      const initials = name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
      const given    = String(row.password || row.mdp || '').trim();
      const plain    = given || generateTempPassword();
      try {
        const res = ins.run(pid, name, email, initials, hashPassword(plain));
        if (res.changes) {
          imported++;
          if (!given) credentials.push({ name, email, password: plain });
        } else {
          errors.push(`${email} : déjà existant (ignoré)`);
        }
      } catch (e) {
        errors.push(`${email} : ${e.message}`);
      }
    }
  })();

  return { imported, errors, credentials };
}

// ── Stats classe ──────────────────────────────────────────────────────────────

function getClasseStats(promoId) {
  return getDb().prepare(`
    SELECT
      s.id, s.name, s.avatar_initials, s.photo_data,
      (SELECT COUNT(*) FROM depots d WHERE d.student_id = s.id) AS submitted_count,
      (SELECT COUNT(*) FROM travaux t
       WHERE t.promo_id = s.promo_id AND t.published = 1
         AND t.type NOT IN ('soutenance', 'cctl')) AS total_count,
      (SELECT COUNT(*) FROM depots d WHERE d.student_id = s.id
       AND d.note IS NOT NULL AND d.note != '') AS graded_count,
      (SELECT AVG(CAST(d.note AS REAL)) FROM depots d WHERE d.student_id = s.id
       AND d.note IS NOT NULL AND d.note != '') AS avg_grade,
      (SELECT MAX(m.created_at) FROM messages m
       WHERE m.author_id = s.id AND m.channel_id IS NOT NULL) AS last_message_at
    FROM students s
    WHERE s.promo_id = ?
    ORDER BY s.name
  `).all(promoId);
}

function updateStudentPhoto(studentId, photoData) {
  return getDb().prepare('UPDATE students SET photo_data = ? WHERE id = ?')
    .run(photoData, studentId).changes;
}

function updateTeacherPhoto(teacherId, photoData) {
  return getDb().prepare('UPDATE teachers SET photo_data = ? WHERE id = ?')
    .run(photoData, Math.abs(teacherId)).changes;
}

/**
 * Recherche un utilisateur (étudiant ou enseignant) par nom.
 * Retourne un objet avec id (négatif pour les profs), name, type, promo_id, avatar_initials.
 */
function findUserByName(name) {
  const db = getDb();
  // Chercher dans les étudiants
  const student = db.prepare(`
    SELECT s.id, s.name, s.promo_id, s.avatar_initials, s.photo_data, 'student' AS type
    FROM students s WHERE s.name = ?
  `).get(name);
  if (student) return student;

  // Chercher dans les enseignants
  const teacher = db.prepare('SELECT * FROM teachers WHERE name = ?').get(name);
  if (teacher) {
    return {
      id: -(teacher.id),
      name: teacher.name,
      promo_id: null,
      avatar_initials: teacher.name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2),
      photo_data: teacher.photo_data ?? null,
      type: teacher.role,
    };
  }
  return null;
}

// ── Onboarding ───────────────────────────────────────────────────────────────

function getOnboardingStatus(studentId) {
  const row = getDb().prepare('SELECT onboarding_done FROM students WHERE id = ?').get(studentId)
  return row ? row.onboarding_done === 1 : false
}

function completeOnboarding(studentId) {
  return getDb().prepare('UPDATE students SET onboarding_done = 1 WHERE id = ?').run(studentId)
}

/**
 * RGPD droit a l'effacement — anonymise le compte au lieu de hard delete.
 *
 * Garde la row student (preserve les FK : depots, audit_log, messages) mais
 * efface les PII (name, email, photo) et bloque toute reconnexion (password
 * remplace par un hash impossible a deviner). `deleted_at` permet de filtrer
 * dans les listings.
 *
 * Le caller doit avoir verifie le mot de passe avant d'appeler cette fonction.
 *
 * @param {number} studentId
 * @returns {{ ok: true, name: string }} le nom anonymise (pour logging)
 */
function anonymizeStudentAccount(studentId) {
  const db = getDb();
  const id = Number(studentId);
  if (!id) throw new Error('ID étudiant invalide.');
  const existing = db.prepare('SELECT id FROM students WHERE id = ?').get(id);
  if (!existing) throw new Error('Compte introuvable.');
  const anonName = `Compte supprime #${id}`;
  // students.email est NOT NULL UNIQUE — on ne peut pas mettre NULL. On
  // ecrit un placeholder unique et non routable (.invalid est RFC 6761
  // garanti non delivrable) qui empeche aussi toute reconnexion ulterieure
  // via /auth/login (l'email reel a ete reattribuable a personne).
  const anonEmail = `compte-supprime-${id}@anonyme.invalid`;
  // Password rendu impossible a matcher (hash random hex 60 char). Pas un
  // bcrypt valide, donc bcrypt.compareSync renverra false sans crash.
  const impossibleHash = require('crypto').randomBytes(30).toString('hex');
  db.prepare(`
    UPDATE students
    SET name = ?,
        email = ?,
        photo_data = NULL,
        password = ?,
        avatar_initials = '??',
        deleted_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(anonName, anonEmail, impossibleHash, id);
  return { ok: true, name: anonName };
}

/**
 * Re-resolve un utilisateur pour /api/auth/refresh.
 *
 * Le JWT sortant doit refleter l'etat actuel en base, pas l'etat fige au
 * moment de l'emission du token precedent :
 * - student supprime (RGPD, deleted_at set)        -> null (401)
 * - student qui a change de promo                   -> nouveau promo_id
 * - teacher dont le role a change (admin -> ta...) -> nouveau role
 * - utilisateur dont la row a disparu              -> null (401)
 *
 * Convention id : students.id > 0, teachers stockes en negatif dans le JWT
 * (-teachers.id) cf. loginWithCredentials.
 *
 * @param {number} tokenId - req.user.id (peut etre negatif pour teachers)
 * @returns {{ id: number, name: string, type: string, promo_id: number|null } | null}
 */
function getActiveUserForRefresh(tokenId) {
  const db = getDb();
  const id = Number(tokenId);
  if (!Number.isFinite(id) || id === 0) return null;
  if (id > 0) {
    // Student : on filtre les comptes anonymises (deleted_at) pour empecher
    // qu'un token vole d'un compte supprime soit reconduit indefiniment.
    const row = db.prepare(
      'SELECT id, name, promo_id FROM students WHERE id = ? AND deleted_at IS NULL'
    ).get(id);
    if (!row) return null;
    return { id: row.id, name: row.name, type: 'student', promo_id: row.promo_id };
  }
  // Teacher / admin / TA : id stocke negatif dans le JWT.
  const row = db.prepare(
    'SELECT id, name, role FROM teachers WHERE id = ?'
  ).get(-id);
  if (!row) return null;
  return { id: -row.id, name: row.name, type: row.role, promo_id: null };
}

module.exports = {
  getStudents, getAllStudents, getStudentProfile,
  getStudentByEmail, loginWithCredentials, registerStudent,
  changePassword, exportStudentData,
  getIdentities, bulkImportStudents, getClasseStats, updateStudentPhoto, updateTeacherPhoto,
  findUserByName, getOnboardingStatus, completeOnboarding,
  anonymizeStudentAccount, getActiveUserForRefresh,
};

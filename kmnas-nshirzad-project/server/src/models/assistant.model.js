// server/src/models/assistant.model.js
import db from "../db.js";
import bcrypt from "bcrypt";

/**
 * Hitta en assistent utifrån namn.
 * Returnerar { id, name, password } eller undefined.
 */
export function findAssistantByName(name) {
  return new Promise((resolve, reject) => {
    const sql = `SELECT id, name, password, usertype, groupnummer, maxBookings, groupmember FROM assistants WHERE name = ?`;
    db.get(sql, [name], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

/**
 * Hitta en assistent utifrån id.
 */
export function findAssistantById(id) {
  return new Promise((resolve, reject) => {
    const sql = `SELECT id, name, password, usertype, groupnummer, maxBookings, groupmember FROM assistants WHERE id = ?`;
    db.get(sql, [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

/**
 * Skapa en ny assistent med hashat lösenord.
 * @param {string} name
 * @param {string} plainPassword
 * @returns {Promise<number>}  // den nya assistentens id
 */
export async function createAssistant(name, plainPassword) {
  // 1. Generera salt och hasha password.
  const SALT_ROUNDS = 10;
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(plainPassword, salt);
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO assistants (name, password) VALUES (?, ?)`;
    db.run(sql, [name, hashedPassword], function (err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
  });
}

/**
 * Validera ett inloggningsförsök: returnerar true/false.
 */
export async function verifyPassword(name, plainPassword) {
  // 1. Hämta assistenten
  const assistant = await findAssistantByName(name);
  if (!assistant) return false;

  // 2. Jämför inmatat lösenord med hash
  const match = await bcrypt.compare(plainPassword, assistant.password);
  return match;
}

export async function findGroupMembers(groupnummer) {
  return new Promise((resolve, reject) => {
    // Query the assistants table to find all members of the specified groupnummer
    db.all("SELECT id, name FROM assistants WHERE groupnummer = ?", [groupnummer], (err, rows) => {
      if (err) {
        // If there's a database error, reject the promise
        reject(err);
      } else {
        // Otherwise, resolve with the array of group members (id and name)
        resolve(rows);
      }
    });
  });
}


/**
 * Sets student and coStudent in the same group by assigning each others id as groupmember and assign them the given group.
 * @param {*} studentId
 * @param {*} coStudentId
 * @param {*} groupNumber
 * @returns
 */
export function pairStudentsInGroup(studentId, coStudentId, groupNumber) {
  return new Promise((resolve, reject) => {
    // 1. Check if the groupNumber is already taken by another student not involved in this pairing
    const checkGroupSql = `SELECT id FROM assistants WHERE groupnummer = ? AND (id != ? AND id != ?)`;
    db.get(checkGroupSql, [groupNumber, studentId, coStudentId], (err, row) => {
      if (err) {
        console.error("Database error during group number check:", err);
        return reject(err);
      }
      if (row) {
        return reject(new Error("Group number taken, please choose a different group number."));
      }

      // 2. Check if students exist and retrieve their current group information
      // Also checks if they are already part of any pairing (groupnummer IS NOT NULL)
      const selectSql = `SELECT id, name, groupnummer, groupmember FROM assistants WHERE id = ? OR id = ?`;
      db.all(selectSql, [studentId, coStudentId], (err, rows) => {
        if (err) {
          console.error("Database error during student retrieval:", err);
          return reject(err);
        }

        if (rows.length !== 2) {
          return reject(new Error("One or both student IDs not found."));
        }

        const student1 = rows.find((s) => s.id === studentId);
        const student2 = rows.find((s) => s.id === coStudentId);

        if (!student1 || !student2) {
          return reject(new Error("Internal error: Could not find both student records after retrieval."));
        }

        // Check if student1 is already paired with anyone
        if (student1.groupnummer !== null && student1.groupmember !== null) {
          // If student1 is already paired AND not with coStudentId in the same groupNumber
          if (!(student1.groupmember === coStudentId && student1.groupnummer === groupNumber)) {
            return reject(new Error(`Student ${student1.name} is already paired with someone else. Please choose a different student.`));
          }
        }

        // Check if student2 is already paired with anyone
        if (student2.groupnummer !== null && student2.groupmember !== null) {
          // If student2 is already paired AND not with studentId in the same groupNumber
          if (!(student2.groupmember === studentId && student2.groupnummer === groupNumber)) {
            return reject(new Error(`Student ${student2.name} already is paired with someone else. Please choose a different student.`));
          }
        }

        // Check if they are ALREADY paired with each other in the exact same group
        if (
          student1.groupnummer === groupNumber &&
          student1.groupmember === coStudentId &&
          student2.groupnummer === groupNumber &&
          student2.groupmember === studentId
        ) {
          return resolve({
            message: `Students ${student1.name} and ${student2.name} are already paired in group ${groupNumber}.`,
          });
        }

        // Then pair them and set the given group number for both.

        const updateSql = `
          UPDATE assistants
          SET groupnummer = ?, groupmember = ?
          WHERE id = ?;
        `;

        db.serialize(() => {
          db.run("BEGIN TRANSACTION;");

          // Update studentId
          db.run(updateSql, [groupNumber, coStudentId, studentId], function (err) {
            if (err) {
              db.run("ROLLBACK;");
              console.error("Database error updating student1:", err);
              return reject(err);
            }

            // Update coStudentId
            db.run(
              updateSql,
              [groupNumber, studentId, coStudentId],
              function (err) {
                if (err) {
                  db.run("ROLLBACK;");
                  console.error("Database error updating student2:", err);
                  return reject(err);
                }
                db.run("COMMIT;");
                resolve({
                  message: `Students ${student1.name} and ${student2.name} successfully paired in group ${groupNumber}.`,
                });
              }
            );
          });
        });
      });
    });
  });
}

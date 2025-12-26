// Ändra server/src/db.js så att den använder ESM-syntax och exporterar default:

import sqlite3 from "sqlite3";
import { resolvePath } from "./util.js"; // Återanvänd util för att hitta rätt sökväg
import bcrypt from "bcrypt";

const dbFile = resolvePath("database.sqlite");

const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error("Kunde inte öppna databasfilen:", err.message);
    process.exit(1);
  }
});

db.serialize(() => {
  db.run("PRAGMA foreign_keys = ON;");
  // db.run("DROP TABLE IF EXISTS assistants");
  db.run(
    `CREATE TABLE IF NOT EXISTS assistants (
       id       INTEGER PRIMARY KEY AUTOINCREMENT,
       name     TEXT NOT NULL UNIQUE,
       password TEXT NOT NULL,
       usertype TEXT,
       groupnummer INTEGER,
       maxBookings INTEGER,
       groupmember INTEGER
     );`,
    (err) => {
      if (err) console.error('Fel vid skapande av tabell "assistants":', err.message);
    }
  );

  // (async () => {
  //   const assistants = [
  //     { username: "Max01", password: "Max01",   usertype: "admin"},
  //     { username: "Alex02", password: "Alex02", usertype: "admin"},
  //     { username: "Lorem01", password: "Lorem01", usertype: "admin" },
  //     { username: "Liam01", password: "Liam01", usertype: null },
  //     { username: "Lisa01", password: "Lisa01", usertype: null },
  //   ];

  //   const saltRounds = 10;
  //   // Adding some initial data to the "Assistants" table.
  //   const stmt = db.prepare("INSERT INTO assistants (name, password, usertype) VALUES (?, ?, ?)");

  //   for (const assistant of assistants) {
  //     const salt = await bcrypt.genSalt(saltRounds);
  //     const hashedPassword = await bcrypt.hash(assistant.password, salt);

  //     // console.log("Salt:", salt);
  //     // console.log("Hashat lösenord:", hashedPassword);

  //     stmt.run(assistant.username, hashedPassword, assistant.usertype);
  //   }

  //   stmt.finalize();

  //   db.each("SELECT * FROM assistants", (err, row) => {
  //     if (err) {
  //       throw new Error(err);
  //     }
  //     console.log(row);
  //   });

  // })();

  // db.run("DROP TABLE IF EXISTS timeslots");  
  db.run(
    `CREATE TABLE IF NOT EXISTS timeslots (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      assistant_id     INTEGER NOT NULL,
      booking_list_id  INTEGER NOT NULL,
      time             TEXT NOT NULL,
      status           TEXT NOT NULL CHECK (status IN ('free', 'reserved', 'booked')),
      booked_by        TEXT,
      unbooked_by      TEXT,
      reserved_until   INTEGER,
      location        TEXT NOT NULL,
      adminMessage    TEXT,
      FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE CASCADE,
      FOREIGN KEY (booking_list_id) REFERENCES bookinglists(id) ON DELETE CASCADE
    );`,
    (err) => {
      if (err) console.error('Fel vid skapande av tabell "timeslots":', err.message);
    }
  );

  // db.run("DROP TABLE IF EXISTS bookinglists");
  db.run(
    `CREATE TABLE IF NOT EXISTS bookinglists (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      assistant_id    INTEGER NOT NULL,
      name            TEXT NOT NULL,
      date            TEXT NOT NULL,
      location        TEXT NOT NULL,
      start_time      TEXT NOT NULL,
      end_time        TEXT NOT NULL,
      duration        INTEGER NOT NULL,
      booking_start   TEXT NOT NULL,
      booking_end     TEXT NOT NULL,
      visible_start   TEXT NOT NULL,
      visible_end     TEXT NOT NULL,
      cancel_deadline TEXT NOT NULL,
      exam_type       TEXT NOT NULL,
      FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE CASCADE
    );`,
    (err) => {
      if (err) console.error('Fel vid skapande av tabell "booking_lists":', err.message);
    }
  );
});

export default db;
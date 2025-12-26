// server/src/models/timeslot.model.js

import db from "../db.js";
import model from "../model.js";


/**
 * Hämta en enskild timeslot baserat på ID.
 * @param {number} id
 * @returns {Promise<Object|undefined>}
 */
export function getTimeslotById(id) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT 
        t.id,
        t.assistant_id,
        a.name AS assistant_name,
        t.time,
        t.status,
        t.booked_by,
        t.unbooked_by,
        t.reserved_until,
        t.location,
        t.adminMessage
      FROM timeslots t
      JOIN assistants a ON t.assistant_id = a.id
      WHERE t.id = ?
    `;
    db.get(sql, [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

/**
 * Kolla om den angiven tid av inloggade assistanten redan finns.
 * @param {Integer} assistantId 
 * @param {String} time 
 * @returns 
 */
export function checkExistingTimeslot(assistantId,bookinglistID,time,location) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT 
        t.id,
        t.assistant_id,
        a.name AS assistant_name,
        t.booking_list_id,
        t.time,
        t.status,
        t.booked_by,
        t.unbooked_by,
        t.reserved_until,
        t.location,
        t.adminMessage
      FROM timeslots t
      JOIN assistants a ON t.assistant_id = a.id
      WHERE t.assistant_id =? AND t.booking_list_id=? AND t.time = ? AND t.location =?
    `;
    db.get(sql, [assistantId,bookinglistID,time,location], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}


/**
 * Hämta alla timeslots som tillhör en viss assistent, inklusive namn.
 * @param {number} assistantId
 * @returns {Promise<Array>}
 */
export function getTimeslotsByAssistant(assistantId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT 
        t.id,
        t.assistant_id,
        a.name AS assistant_name,
        t.time,
        t.status,
        t.booked_by,
        t.unbooked_by,
        t.reserved_until,
        t.location,
        t.adminMessage
      FROM timeslots t
      JOIN assistants a ON t.assistant_id = a.id
      WHERE t.assistant_id = ?
      ORDER BY t.time ASC
    `;
    db.all(sql, [assistantId], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

//Ok!
/**
 * Skapa en ny timeslot för en assistent (status="free").
 * @param {number} assistantId
 * @param {number} bookingListId
 * @param {string} time     // Exempel: "12:30"
 * @returns {Promise<Object>}  // Returnerar den nyinlagda raden
 */
export function createTimeslot(assistantId,bookingListId, time,location) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO timeslots (assistant_id, booking_list_id, time, status, booked_by, unbooked_by,reserved_until,location,adminMessage)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.run(sql, [assistantId, bookingListId, time,'free',null,null,null,location,null], function (err) {
      if (err) return reject(err);

      // Hämta tillbaka den infogade raden, inklusive assistentens namn
      db.get(
        `
        SELECT 
          t.id,
          t.assistant_id,
          a.name AS assistant_name,
          t.booking_list_id,
          t.time,
          t.status,
          t.booked_by,
          t.unbooked_by,
          t.reserved_until,
          t.location,
          t.adminMessage
        FROM timeslots t
        JOIN assistants a ON t.assistant_id = a.id
        WHERE t.id = ?
        `,
        [this.lastID],
        (err2, row) => {
          if (err2) return reject(err2);
          resolve(row);
        }
      );
    });
  });
}


// Helper to add duration to a "HH:mm" string
function addDuration(timeStr, durationToAdd) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  let totalMinutes = hours * 60 + minutes + durationToAdd;
  const newHours = Math.floor(totalMinutes / 60) % 24;
  const newMinutes = totalMinutes % 60;
  return `${newHours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
}


/**
 * Skapa en ny bookningslista för en assistent.
 * @param {number} assistantId
 * @returns {Promise<Object>}  // Returnerar den nyinlagda raden
 */
export function createBookingList(assistantId,name,date,location,startTime,endTime,duration,bookingStart,bookingEnd,visibleStart,       visibleEnd,cancelDeadline,examType
    ){
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO bookinglists (assistant_id,name,date,location,start_time,end_time,duration,booking_start,booking_end,visible_start,
      visible_end,cancel_deadline,exam_type)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    `;
    db.run(sql, [assistantId,name,date,location,startTime,endTime,duration,bookingStart,bookingEnd,visibleStart,visibleEnd,cancelDeadline,examType], async function (err) {
      if (err) return reject(err);

      const bookingListId = this.lastID;

      // Calculate number of slots
        const startMins = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
        const endMins = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
        const numberOfSlot = Math.round((endMins - startMins) / duration);
    
        try{
          // Insert timeslots one by one, starting from startTime + duration
          let currentTime = startTime;
          for (let i = 0; i < numberOfSlot; i++) {
            await createTimeslot(assistantId, bookingListId, currentTime,location);
            currentTime = addDuration(currentTime, duration);
          }
          // Get the bookinglist and all its timeslots
          db.get(
            `SELECT * FROM bookinglists WHERE id = ?`,
            [bookingListId],
            (err2, bookinglistRow) => {
              if (err2) return reject(err2);

              db.all(
                `SELECT * FROM timeslots WHERE booking_list_id = ? ORDER BY time ASC`,
                [bookingListId],
                (err3, timeslotRows) => {
                  if (err3) return reject(err3);

                  resolve({
                    bookinglist: bookinglistRow,
                    timeslots: timeslotRows
                  });
                }
              );
            }
          );

        }catch (error) {
          reject(error);
        }
    });
  });
}


/**
 * Get all booking lists and their timeslots for a given assistant ID
 * @param {Number} assistantId
 * @returns {Promise<Array>}
 */
export function getAllBookingListsWithTimeslots(assistantId) {
  return new Promise((resolve, reject) => {
    const bookingListSql = `
      SELECT * FROM bookinglists
      WHERE assistant_id = ?
      ORDER BY date ASC
    `;

    db.all(bookingListSql, [assistantId], (err, bookingLists) => {
      if (err) return reject(err);

      if (bookingLists.length === 0) return resolve([]); // no booking lists

      //Get all timeslots associated with the booking_list_id
      const bookingListIds = bookingLists.map(b => b.id);
      const placeholders = bookingListIds.map(() => '?').join(',');
      const timeslotSql = `
        SELECT * FROM timeslots
        WHERE booking_list_id IN (${placeholders})
        ORDER BY time ASC
      `;

      db.all(timeslotSql, bookingListIds, (err, timeslots) => {
        if (err) return reject(err);

        // Group timeslots by booking_list_id
        const grouped = {};
        for (const t of timeslots) {
          if (!grouped[t.booking_list_id]) grouped[t.booking_list_id] = [];
          grouped[t.booking_list_id].push(t);
        }

        // Attach timeslots to each bookinglist
        for (const bl of bookingLists) {
          bl.timeslots = grouped[bl.id] || [];
        }

        resolve(bookingLists);
      });
    });
  });
}

/**
 * Hämta alla bokningslistor i systemet med hänsyn till synlig från och synlig till.
 * @returns {Promise<Array>}
 */
export function getAllBookinglists() {
  return new Promise((resolve, reject) => {

    const bookinglistsSQL =`
      SELECT bl.*, a.name AS assistant_name
      FROM bookinglists bl
      JOIN assistants a ON bl.assistant_id = a.id
      ORDER BY bl.date ASC
    `;

    const timeslotSQL = `
      SELECT t.*, a.name AS assistant_name
      FROM timeslots t
      JOIN assistants a ON t.assistant_id = a.id
      ORDER BY t.time ASC
    `;

    db.all(bookinglistsSQL, [], (err, bookinglists) => {
      if (err) return reject(err);
      db.all(timeslotSQL,[],(err2,timeslots)=>{
        if (err2) return reject(err2);

        // Grouping timeslots by booking_list_id
        const groupedTimeslots = {};
        for (const slot of timeslots){
          if(!groupedTimeslots[slot.booking_list_id]){
            groupedTimeslots[slot.booking_list_id]=[];
          }
          groupedTimeslots[slot.booking_list_id].push(slot);
        }

        const now = new Date(); // Get current server time

        // Filter and enrich bookinglists with time-based flags
        const processedBookinglists = bookinglists.map(list => {
          // Visibility calculations
          const visibleStartDateTime = `${list.date} ${list.visible_start}`;
          const visibleEndDateTime = `${list.date} ${list.visible_end}`;
          const visibleStart = new Date(visibleStartDateTime);
          const visibleEnd = new Date(visibleEndDateTime);

          // Booking activity calculations
          const bookingStartDateTime = `${list.date} ${list.booking_start}`;
          const bookingEndDateTime = `${list.date} ${list.booking_end}`;
          const bookingStart = new Date(bookingStartDateTime);
          const bookingEnd = new Date(bookingEndDateTime);

          // Cancellation deadline calculation
          const cancelDeadlineDateTime = `${list.date} ${list.cancel_deadline}`;
          const cancelDeadline = new Date(cancelDeadlineDateTime);

          return {
            ...list,
            timeslots: groupedTimeslots[list.id] || [],
            // Add backend-computed status flags
            isVisible: now >= visibleStart && now <= visibleEnd, 
            isBookingActive: now >= bookingStart && now <= bookingEnd,
            isCancellationPastDeadline: now > cancelDeadline
          };
        }).filter(list => list.isVisible); // Only return lists that are currently visible

        resolve(processedBookinglists);
      });
    });
  });
}


/**
 * Hämta alla bokningslistor i systemet som tillhör studenten själv och dess gruppmedlem.
 * @param {string} studentname - Namnet på studenten.
 * @returns {Promise<Array>} En Promise som löses med en array av bokningslistor,
 * varje lista innehåller sina associerade tider.
 */
export function getStudentsBookinglists(studentname) {
  return new Promise((resolve, reject) => {
    // Steg 1: Hämta id för groupmember kopplad till den angivna studenten.
    const getGroupMemberSQL = `
      SELECT a2.name AS groupmember_name
      FROM assistants a1
      JOIN assistants a2 ON a1.groupmember = a2.id
      WHERE a1.name = ?;
    `;

    db.get(getGroupMemberSQL, [studentname], (err, row) => {
      if (err) {
        console.error("Error fetching group member:", err.message);
        return reject(err);
      }

      // Förbered en lista med namn att söka tider för.
      const namesToFetchTimeslotsFor = [studentname];

      // Om en gruppmedlem hittades, lägg till dennes namn i listan.
      if (row && row.groupmember_name) {
        namesToFetchTimeslotsFor.push(row.groupmember_name);
      }

      // Steg 2: Hämta alla bokningslistor med assistentens namn.
      const bookinglistsSQL = `
        SELECT bl.*, a.name AS assistant_name
        FROM bookinglists bl
        JOIN assistants a ON bl.assistant_id = a.id
        ORDER BY bl.date ASC
      `;

      // Steg 3: Hämta tider för både studenten och gruppmedlemmen.
      const timeslotSQL = `
        SELECT t.*, a.name AS assistant_name
        FROM timeslots t
        JOIN assistants a ON t.assistant_id = a.id
        WHERE t.booked_by IN (${namesToFetchTimeslotsFor.map(() => '?').join(', ')})
        ORDER BY t.time ASC
      `;

      // Utför den första databasfrågan för bokningslistor.
      db.all(bookinglistsSQL, [], (err, bookinglists) => {
        if (err) {
          console.error("Error fetching booking lists:", err.message);
          return reject(err);
        }

        // Utför den andra databasfrågan för tider, med de samlade namnen.
        db.all(timeslotSQL, namesToFetchTimeslotsFor, (err2, timeslots) => {
          if (err2) {
            console.error("Error fetching timeslots:", err2.message);
            return reject(err2);
          }

          // Steg 4: Gruppera tider efter booking_list_id.
          const groupedTimeslots = {};
          for (const slot of timeslots) {
            if (!groupedTimeslots[slot.booking_list_id]) {
              groupedTimeslots[slot.booking_list_id] = [];
            }
            groupedTimeslots[slot.booking_list_id].push(slot);
          }

          const now = new Date(); // Get current server time

          // Filter and enrich bookinglists with time-based flags
          const processedBookinglists = bookinglists.map(list => {
            // Visibility calculations
            const visibleStartDateTime = `${list.date} ${list.visible_start}`;
            const visibleEndDateTime = `${list.date} ${list.visible_end}`;
            const visibleStart = new Date(visibleStartDateTime);
            const visibleEnd = new Date(visibleEndDateTime);

            // Booking activity calculations
            const bookingStartDateTime = `${list.date} ${list.booking_start}`;
            const bookingEndDateTime = `${list.date} ${list.booking_end}`;
            const bookingStart = new Date(bookingStartDateTime);
            const bookingEnd = new Date(bookingEndDateTime);

            // Cancellation deadline calculation
            const cancelDeadlineDateTime = `${list.date} ${list.cancel_deadline}`;
            const cancelDeadline = new Date(cancelDeadlineDateTime);

            return {
              ...list,
              timeslots: groupedTimeslots[list.id] || [],
              // Add backend-computed status flags
              isVisible: now >= visibleStart && now <= visibleEnd, // This will be used for filtering later
              isBookingActive: now >= bookingStart && now <= bookingEnd,
              isCancellationPastDeadline: now > cancelDeadline
            };
          }).filter(list => list.isVisible);

          resolve(processedBookinglists); 
        });
      });
    });
  });
}


/**
 * Reservera en ledig timeslot: sätt status="reserved" och reserved_until = nu + 10 sek.
 * Startar en timeout som automatisk avreserverar om bokning inte sker inom 10 sek.
 * @param {number} slotId
 * @param {string} socketID  // Socket.IO‐ID för klienten som reserverar
 * @returns {Promise<Object>}  // Returnerar den uppdaterade raden
 */
export function reserveTimeslot(slotId, socketID) {
  return new Promise((resolve, reject) => {
    const reservedUntil = Math.floor(Date.now() / 1000) + 10; //10 seconds
    const sql = `
      UPDATE timeslots
      SET status = ?, reserved_until = ?
      WHERE id = ? AND status = ?
    `;
    db.run(sql, ["reserved",reservedUntil, slotId,"free"], function (err) {
      if (err) return reject(err);
      if (this.changes === 0) {
        return reject(new Error("Timeslot var inte fri eller finns inte"));
      }

      // Hämta den uppdaterade raden med assistentens namn
      getTimeslotById(slotId)
        .then((row) => {
          // Starta en timeout för automatisk avreservation
          setTimeout(async () => {
            try {
              const latest = await getTimeslotById(slotId);
              if (
                latest &&
                latest.status === "reserved" &&
                latest.reserved_until <= Math.floor(Date.now() / 1000)
              ) {
                await model.unreserveTimeslot(slotId);
              }
            } catch (e) {
              console.error("Fel vid automatisk avreservation:", e);
            }
          }, 10 * 1000); // Timeout 10 sekunder.

          resolve(row);
        })
        .catch(reject);
    });
  });
}


/**
 * Boka en redan reserverad timeslot: sätt status="booked", booked_by = studentName och ta bort reserved_until.
 * Inkrementerar maxBookings för studenter i samma grupp om bokningen lyckas och maxBookings =< 2.
 * @param {number} slotId
 * @param {string} studentName
 * @returns {Promise<Object>}  // Returnerar den uppdaterade raden
 */
export function bookTimeslot(slotId, studentName) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run("BEGIN TRANSACTION;"); // Start a transaction

      // 1. Get current status of the timeslot
      db.get(
        "SELECT status FROM timeslots WHERE id = ?",
        [slotId],
        (err, timeslotRow) => {
          if (err) {
            db.run("ROLLBACK;"); // Rollback on error
            return reject(err);
          }
          if (!timeslotRow) {
            db.run("ROLLBACK;");
            return reject(new Error("Timeslot hittades inte."));
          }
          if (timeslotRow.status !== 'reserved') {
            db.run("ROLLBACK;");
            return reject(new Error("Timeslot var inte reserverad."));
          }

          // Fetch student/assistant details *inside* this callback
          const sql = `SELECT id, name, password, usertype, groupnummer, maxBookings, groupmember FROM assistants WHERE name = ?`;
          db.get(sql, [studentName], (err, student1) => { // 'student1' now holds its related data
            if (err) {
              db.run("ROLLBACK;"); // Rollback on error
              return reject(err);
            }
            if (!student1) { // Check if student was found
              db.run("ROLLBACK;");
              return reject(new Error("Studenten hittades inte i assistants-tabellen."));
            }

            console.log("Student1:", studentName);
            console.log("Student1 hämtad:", student1);

            let student2 = null;
            let currentMaxBookings1 = student1.maxBookings || 0;
            let currentMaxBookings2 = 0; // Initialize for student2

            db.get(
              "SELECT id, name, maxBookings FROM assistants WHERE id = ?",
              [student1.groupmember],
              (err, s2) => {
                if (err) {
                  db.run("ROLLBACK;");
                  return reject(err);
                }
                if (!s2) {
                  db.run("ROLLBACK;");
                  return reject(new Error("Student2 hittades inte."));
                }
                student2 = s2;
                currentMaxBookings2 = student2.maxBookings || 0;

                // Check combined maxBookings for the group
                if ((currentMaxBookings1 || currentMaxBookings2) >=2) {
                  db.run("ROLLBACK;");
                  return reject({
                    message: "Gruppen kan inte boka fler än två tider. Avboka en tidslucka första för att boka tidsluckan!"
                  });
                }

                // 3. Proceed with booking and increment maxBookings
                db.run(
                  `
                  UPDATE timeslots
                  SET status = ?, booked_by = ?, unbooked_by = ?,reserved_until = ?
                  WHERE id = ? AND status = ?
                  `,
                  ["booked", studentName,null, null, slotId, "reserved"],
                  function (err) {
                    if (err) {
                      db.run("ROLLBACK;");
                      return reject(err);
                    }
                    if (this.changes === 0) {
                      db.run("ROLLBACK;");
                      return reject(new Error("Timeslot var inte reserverad eller finns inte (konkurrensfel)."));
                    }

                    // Increment maxBookings for student1
                    db.run(
                      "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                      [currentMaxBookings1 + 1, student1.id],
                      (err) => {
                        if (err) {
                          db.run("ROLLBACK;");
                          return reject(err);
                        }

                        // Increment maxBookings for student2 as well
                        db.run(
                          "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                          [currentMaxBookings2 + 1, student2.id],
                          (err) => {
                            if (err) {
                              db.run("ROLLBACK;");
                              return reject(err);
                            }

                            // Commit the transaction
                            db.run("COMMIT;", (err) => {
                              if (err) {
                                return reject(err);
                              }
                              // Hämta tillbaka den uppdaterade raden
                              getTimeslotById(slotId)
                                .then((row) => resolve(row))
                                .catch(reject);
                            });
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          });
        }
      );
    });
  });
}


/**
 * Avboka en redan bokat timeslot: sätt status="free", booked_by = null och ta bort reserved_until.
 * Dekrementerar maxBookings för studenterna i samma grupp om avbokningen lyckas.
 * @param {number} slotId
 * @returns {Promise<Object>}  // Returnerar den uppdaterade raden
 */
export function unbookTimeslotBySlotID(slotId,studname) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run("BEGIN TRANSACTION;"); // Start a transaction

      // First, get the booked_by student's name from the timeslot
      db.get(
        "SELECT booked_by FROM timeslots WHERE id = ? AND status = 'booked'",
        [slotId],
        (err, timeslotRow) => {
          if (err) {
            db.run("ROLLBACK;");
            return reject(err);
          }
          if (!timeslotRow || !timeslotRow.booked_by) {
            db.run("ROLLBACK;");
            return reject(new Error("Timeslot hittades inte eller var inte bokad."));
          }

          const studentName = timeslotRow.booked_by;

          // Fetch student1 details
          db.get(
            "SELECT id, name, maxBookings, groupmember FROM assistants WHERE name = ?",
            [studentName],
            (err, student1) => {
              if (err) {
                db.run("ROLLBACK;");
                return reject(err);
              }
              if (!student1) {
                db.run("ROLLBACK;");
                return reject(new Error("Studenten som bokade hittades inte."));
              }

              let student2 = null;
              let currentMaxBookings1 = student1.maxBookings || 0;
              let currentMaxBookings2 = 0;

              // Fetch student2 details
              db.get(
                "SELECT id, name, maxBookings FROM assistants WHERE id = ?",
                [student1.groupmember],
                (err, s2) => {
                  if (err) {
                    db.run("ROLLBACK;");
                    return reject(err);
                  }
                  if (!s2) {
                    db.run("ROLLBACK;");
                    return reject(new Error("Gruppmedlemmen (student2) hittades inte."));
                  }
                  student2 = s2;
                  currentMaxBookings2 = student2.maxBookings || 0;

                  // Update the timeslot status
                  db.run(
                    `
                    UPDATE timeslots
                    SET status = ?, booked_by = ?, unbooked_by =? ,reserved_until = ?
                    WHERE id = ? AND status = ?
                    `,
                    ['free', null, studname,null, slotId, 'booked'],
                    function (err) {
                      if (err) {
                        db.run("ROLLBACK;");
                        return reject(err);
                      }
                      if (this.changes === 0) {
                        db.run("ROLLBACK;");
                        return reject(new Error("Timeslot var inte bokad eller finns inte."));
                      }

                      // Decrement maxBookings for student1
                      db.run(
                        "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                        [Math.max(0, currentMaxBookings1 - 1), student1.id], // Ensure maxBookings doesn't go below 0
                        (err) => {
                          if (err) {
                            db.run("ROLLBACK;");
                            return reject(err);
                          }

                          // Decrement maxBookings for student2
                          db.run(
                            "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                            [Math.max(0, currentMaxBookings2 - 1), student2.id], // Ensure maxBookings doesn't go below 0
                            (err) => {
                              if (err) {
                                db.run("ROLLBACK;");
                                return reject(err);
                              }

                              // Commit the transaction
                              db.run("COMMIT;", (err) => {
                                if (err) {
                                  return reject(err);
                                }
                                // Return the updated timeslot
                                getTimeslotById(slotId)
                                  .then((row) => resolve(row))
                                  .catch(reject);
                              });
                            }
                          );
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    });
  });
}


/**
 * Ta bort en befintlig timeslot baserat på ID.
 * Dekrementerar maxBookings för studenterna i samma grupp om tidsluckan var bokad.
 * @param {number} slotId
 * @returns {Promise<void>}
 */
export function deleteTimeslot(slotId) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run("BEGIN TRANSACTION;"); // Start a transaction

      // Get the timeslot details
      db.get(
        "SELECT booked_by FROM timeslots WHERE id = ?",
        [slotId],
        async (err, timeslot) => {
          if (err) {
            db.run("ROLLBACK;");
            return reject(err);
          }
          if (!timeslot) {
            db.run("ROLLBACK;");
            return reject(new Error("Timeslot hittades inte."));
          }

          if (timeslot.booked_by) {
            // If booked, decrement maxBookings for the group
            const studentName = timeslot.booked_by;

            db.get(
              "SELECT id, name, maxBookings, groupmember FROM assistants WHERE name = ?",
              [studentName],
              (err, student1) => {
                if (err) {
                  db.run("ROLLBACK;");
                  return reject(err);
                }
                if (!student1) {
                  db.run("ROLLBACK;");
                  return reject(new Error("Studenten som bokade hittades inte."));
                }

                db.get(
                  "SELECT id, name, maxBookings FROM assistants WHERE id = ?",
                  [student1.groupmember],
                  (err, student2) => {
                    if (err) {
                      db.run("ROLLBACK;");
                      return reject(err);
                    }
                    if (!student2) {
                      db.run("ROLLBACK;");
                      return reject(new Error("Gruppmedlemmen (student2) hittades inte."));
                    }

                    const newMaxBookings1 = Math.max(0, (student1.maxBookings || 0) - 1);
                    const newMaxBookings2 = Math.max(0, (student2.maxBookings || 0) - 1);

                    db.run(
                      "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                      [newMaxBookings1, student1.id],
                      (err) => {
                        if (err) {
                          db.run("ROLLBACK;");
                          return reject(err);
                        }
                        db.run(
                          "UPDATE assistants SET maxBookings = ? WHERE id = ?",
                          [newMaxBookings2, student2.id],
                          (err) => {
                            if (err) {
                              db.run("ROLLBACK;");
                              return reject(err);
                            }
                            // Proceed to delete timeslot after updating maxBookings
                            deleteTheTimeslot(slotId, resolve, reject);
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          } else {
            // If not booked, just delete the timeslot
            deleteTheTimeslot(slotId, resolve, reject);
          }
        }
      );
    });

    // Helper function to handle the actual timeslot deletion and transaction commit
    function deleteTheTimeslot(slotId, resolve, reject) {
      const sql = `
        DELETE FROM timeslots
        WHERE id = ?
      `;
      db.run(sql, [slotId], function (err) {
        if (err) {
          db.run("ROLLBACK;");
          return reject(err);
        }
        if (this.changes === 0) {
            db.run("ROLLBACK;");
            return reject(new Error("Failed to delete timeslot or timeslot did not exist."));
        }
        db.run("COMMIT;", (err) => {
          if (err) {
            return reject(err);
          }
          resolve();
        });
      });
    }
  });
}

/**
 * Avreservera en reserved timeslot manuellt: sätt status="free" och ta bort reserved_until.
 * @param {number} slotId
 * @returns {Promise<Object>}  // Returnerar den uppdaterade raden
 */
export function unreserveTimeslot(slotId) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE timeslots
      SET status = ?, reserved_until = ?
      WHERE id = ? AND status = ?
    `;
    db.run(sql, ['free',null,slotId,'reserved'], function (err) {
      if (err) return reject(err);
      if (this.changes === 0) {
        return reject(new Error("Timeslot var inte reserverad eller finns inte"));
      }

      // Hämta tillbaka den uppdaterade raden med assistentens namn
      getTimeslotById(slotId)
        .then((row) => resolve(row))
        .catch(reject);
    });
  });
}

/**
 *  Uppdaterar en tidslucka i dabasen med id och redigerat tid och/eller plats samt 
 *  returnerar den uppdaterade raden. 
 * @param {number} timeslotID 
 * @param {String} time 
 * @param {String} location
 * @returns {Promise<Object>}  // Returnerar den uppdaterade raden
 */
export function updateEditedTimeslot(timeslotID, time, location) {
  return new Promise((resolve, reject) => {
    let sql, params;

    if (location && location.trim() !== "") {
      sql = `
        UPDATE timeslots 
        SET time = ?, location = ?
        WHERE id = ?
      `;
      params = [time, location, timeslotID];
    } else {
      sql = `
        UPDATE timeslots 
        SET time = ?
        WHERE id = ?
      `;
      params = [time, timeslotID];
    }

    db.run(sql, params, function (err) {
      if (err) return reject(err);
      if (this.changes === 0) {
        return reject(new Error("Timeslot hittades inte!"));
      }

      // Hämta tillbaka den uppdaterade raden med timeslotID
      getTimeslotById(timeslotID)
        .then((row) => resolve(row))
        .catch(reject);
    });
  });
}
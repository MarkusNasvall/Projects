import { Router } from "express";
import model from "../model.js";
import db from "../db.js";


const router = Router();

// GET /api/student/fetchStudentsBookingLists
router.get("/student/fetchStudentsBookingLists", async (req, res) => {
  try {
    const student = await model.findAssistantById(req.session.assistantId);
    // console.log("Hämtade studenten:",student.name);
    const allBookinglists = await model.fetchStudentsBookingLists(student.name);
    // console.log("Studentens bookningslistor: ",allBookinglists);
    res.status(200).json(allBookinglists);
  } catch (err) {
    console.error("Fel vid hämtning av alla bokningslistor:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// GET /api/student/fetchGroupInfo
router.get("/student/fetchGroupInfo", async (req, res) => {
  try {
    const student = await model.findAssistantById(req.session.assistantId);
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    let groupInfo = null;
    if (student.groupnummer) { // Check if the student belongs to a group
      const groupMembers = await model.findGroupMembers(student.groupnummer);
      groupInfo = {
        groupnummer: student.groupnummer,
        members: groupMembers
      };
    }
    res.status(200).json(groupInfo);
  } catch (err) {
    console.error("Fel vid hämtning av gruppinformation:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// Used in Booking.vue
// GET /api/student/getAllStudents
router.get("/student/getAllStudents", (req, res) => {
    const studentId = req.session.assistantId;
    db.all("SELECT * FROM assistants WHERE usertype IS NULL AND id!=? ", [studentId], (err, rows) => {
        if (err) {
        console.error("Database error:", err.message);
        res.status(500).json({ message: "Internal server error" });
        } else {
        res.json(rows);
        }
    });
});


export default { router };
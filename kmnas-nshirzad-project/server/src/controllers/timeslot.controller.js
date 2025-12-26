// server/src/controllers/timeslot.controller.js

import { Router } from "express";
import model from "../model.js";


const router = Router();

// GET /api/timeslots/fetchAllBookingLists 
router.get("/fetchAllBookingLists", async (req, res) => {
  try {
    const allBookinglists = await model.fetchAllBookinglists();
    res.status(200).json(allBookinglists);
  } catch (err) {
    console.error("Fel vid hämtning av alla bokningslistor:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// GET /api/timeslots/:id
router.get("/:id", async (req, res) => {
  try {
    const slotId = Number(req.params.id);
    const slot = await model.getTimeslotById(slotId);
    if (!slot) {
      return res.status(404).json({ message: "Tid ej funnen" });
    }
    res.status(200).json(slot);
  } catch (err) {
    console.error("Fel vid hämtning av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// POST /api/timeslots/reserve/:id
router.post("/reserve/:id", async (req, res) => {
  try {
    const slotId = Number(req.params.id);
    const slot = await model.getTimeslotById(slotId);
    if (!slot) return res.status(404).json({ message: "Tid ej funnen" });
    if (slot.status !== "free") {
      return res.status(403).json({ message: "Tiden är inte ledig" });
    }
    const reservedSlot = await model.reserveTimeslot(slotId, req.session.socketID);
    res.status(200).json(reservedSlot);
  } catch (err) {
    console.error("Fel vid reservation av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// POST /api/timeslots/:id/book
router.post("/:id/book", async (req, res) => {
  try {
    const studentId = req.session.assistantId;
    const student = await model.findAssistantById(studentId);
    const { groupNumber, selectedStudent } = req.body;

    // console.log("StudentId: ", studentId);
    // console.log("Found student:", student);

    const slotId = Number(req.params.id);
    const slot = await model.getTimeslotById(slotId);
    if (!slot) return res.status(404).json({ message: "Tid ej funnen" });
    if (slot.status !== "reserved") {
      return res.status(403).json({ message: "Tiden är inte reserverad" });
    }

    const coStudent = await model.findAssistantById(selectedStudent);
    // console.log("coStudent:",coStudent);
    if (!coStudent) {
      return res.status(404).json({ message: "Co-student not found." });
    }
    const coStudentId = coStudent.id;

    // Attempt to pair students
    try {
      const pairStudentInGroup = await model.pairStudentsInGroup(
        studentId,
        coStudentId,
        groupNumber
      );
      console.log(pairStudentInGroup.message);
    } catch (pairError) {
      console.error("Fel vid parning av studenter i grupp:", pairError);
      return res.status(400).json({ message: pairError.message });
    }

    try{
      const bookedSlot = await model.bookTimeslot(slotId, student.name);
      res.status(200).json(bookedSlot);
    }catch(bookingerr){
      console.error("Fel vid bokning av timeslot:", bookingerr);
      return res.status(400).json({ message: bookingerr.message });
    }

  } catch (err) {
    console.error("Fel vid bokning av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// PUT api/timeslots/cancelBooking/:id
router.put("/cancelBooking/:id", async (req,res)=>{
  try{
    const studentId = req.session.assistantId;
    const student = await model.findAssistantById(studentId);

    const slotId = Number(req.params.id);
    const slot = await model.getTimeslotById(slotId);
    if (!slot) return res.status(404).json({ message: "Tid ej funnen" });
    if (slot.status !== "booked") {
      return res.status(403).json({ message: "Tiden är inte bookad!" });
    }
    const unbookedSlot = await model.unbookTimeslotBySlotID(slotId,student.name);
    console.log("Avbokade tidsluckan: ", unbookedSlot);
    res.status(200).json(unbookedSlot);
  }catch(err){
    console.error("Fel vid avbokning av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

// POST /api/timeslots/:id/unreserve
router.post("/:id/unreserve", async (req, res) => {
  try {
    const slotId = Number(req.params.id);
    const slot = await model.getTimeslotById(slotId);
    if (!slot) return res.status(404).json({ message: "Tid ej funnen" });
    if (slot.status !== "reserved") {
      return res.status(403).json({ message: "Tiden är inte reserverad" });
    }
    const freedSlot = await model.unreserveTimeslot(slotId);
    res.status(200).json(freedSlot);
  } catch (err) {
    console.error("Fel vid avreservation av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

export default {router};

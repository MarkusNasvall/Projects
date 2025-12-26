// server/src/controllers/admin.controller.js

import { Router } from "express";
import model from "../model.js";


const router = Router();

/**
 * requireAuth is a middleware function that limit access to an endpoint to authenticated users.
 * @param {Request} req
 * @param {Response} res
 * @param {Function} next
 * @returns {void}
 */
const requireAuth = (req, res, next) => {
   // Use an unique session identifier to access information about the user (i.e. assistant) making the request
  const assistantId = req.session.assistantId;
  if (!assistantId) {
    // Choose the appropriate HTTP response status code and send an HTTP response, if any, back to the client
    res.status(401).end();
    console.log("\nAssistant not found!\n");
    return;
  }
  next();
};


/**
 * GET /api/admin/timeslots
 * Hämtar alla timeslots som tillhör den inloggade assistenten.
 */
router.get("/timeslots", async (req, res) => {
  try {
    const assistantId = req.session.assistantId;
    const slots = await model.getTimeslotsByAssistant(assistantId);
    res.status(200).json(slots);
  } catch (err) {
    console.error("Fel vid hämtning av assistentens tider:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

/**
 * GET /api/admin/getBookingLists 
 * Hämtar alla bokningslistor som tillhörs den inloggade assistanten.
 */
router.get("/getBookingLists",async(req, res)=>{
  try{
    const assistantId = req.session.assistantId;
    const bookinglists = await model.getAllBookingListsWithTimeslots(assistantId);
    // console.log("Fetched Bookinglists: ",bookinglists);
    return res.status(200).json(bookinglists);
  }catch(err){
    console.error("Fel vid hämtning av assistentens bokningslistor:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});


/**
 * POST /api/admin/addTimeToBookinglist
 * Skapar en ny timeslot för den inloggade assistenten.
 * Förväntar { time, bookinglistID } i req.body
 */
router.post("/addTimeToBookinglist", async (req, res) => {
  try {
    // DEBUG: logga session och request-body
    console.debug(
      "DEBUG: skapa timeslot – assistantId:",
      req.session.assistantId,
      "body:",
      req.body
    );

    const assistantId = req.session.assistantId;
    const { time, bookinglistID,location} = req.body;

    if (typeof time !== "string" || time.trim() === "") {
      return res.status(400).json({ message: "Ogiltig tid" });
    }

    const existingSlot = await model.checkExistingTimeslot(assistantId,bookinglistID,time,location);
    console.log("Existing timeslot:", existingSlot);

    if (!existingSlot) {
      const newSlot = await model.createTimeslot(assistantId,bookinglistID,time,location);
      console.log("Timeslot", time, "added!");
      return res.status(201).json(newSlot);
    } else {
      console.log("Timeslot", time, "already exists!");
      return res.status(409).json({ message: "Timeslot already exists!" });
    }
  } catch (err) {
    // DEBUG: logga felmeddelande och stacktrace
    console.error("Fel vid skapande av timeslot:", err, err.message, err.stack);
    res.status(500).json({ message: "Internt serverfel" });
  }
});


/**
 * Skapar en ny bookningslista för den inloggade assistenten.
 * POST /api/admin/createBookinglist
 */
router.post("/createBookinglist", async (req, res) => {
  try {
    // DEBUG: logga session och request-body
    console.debug(
      "DEBUG: skapa bookinglist – assistantId:",
      req.session.assistantId,
      "body:",
      req.body
    );

    const assistantId = req.session.assistantId;
    const {
      name,
      date,
      location,
      startTime,
      endTime,
      duration,
      bookingStart,
      bookingEnd,
      visibleStart,
      visibleEnd,
      cancelDeadline,
      examType
    } = req.body;

    if (
    !name || !date || !location || !startTime || !endTime ||
    !duration || !bookingStart || !bookingEnd || !visibleStart ||
    !visibleEnd || !cancelDeadline || !examType
    ) {
      return res.status(400).json({ message: 'Alla fält måste fyllas i' });
    }

    const newBookinglist = await model.createBookingList(
      assistantId,
      name,
      date,
      location,
      startTime,
      endTime,
      duration,
      bookingStart,
      bookingEnd,
      visibleStart,
      visibleEnd,
      cancelDeadline,
      examType
    );
    // console.log("Ny bookinglista ", newBookinglist, " skapades!");
    return res.status(200).json(newBookinglist);

  } catch (err) {
    // DEBUG: logga felmeddelande och stacktrace
    console.error("Fel vid skapande av bookningslista:", err, err.message, err.stack);
    res.status(500).json({ message: "Internt serverfel" });
  }
});


/**
 * DELETE /api/admin/removeTimeFromBookinglist/${slotId}
 * Tar bort en befintlig timeslot som tillhör den inloggade assistenten.
 */
router.delete("/removeTimeFromBookinglist/:id", async (req, res) => {
  try {
    const assistantId = req.session.assistantId;
    const slotId = Number(req.params.id);

    // Kontrollera att timesloten tillhör denna assistent
    const slot = await model.getTimeslotById(slotId);
    if (!slot || slot.assistant_id !== assistantId) {
      return res.status(403).json({ message: "Ej åtkomst eller tid ej funnen" });
    }

    await model.deleteTimeslot(slotId,slot.time,slot.booked_by);
    res.status(204).end();
  } catch (err) {
    console.error("Fel vid borttagning av timeslot:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});

//PUT /api/admin/editTimeslot/${slotId}
router.put("/editTimeslot/:id", async (req, res)=>{
  const assistantId = req.session.assistantId;
  const slotId = Number(req.params.id);
  const {time,location,listID} = req.body;
  
  if (!time || !/^\d{2}:\d{2}$/.test(time)) {
    return res.status(400).json({ message: "Ogiltigt tidsformat (måste vara HH:MM)"});
  }

  try{
    // Kontrollera att timesloten tillhör denna assistent
    const slot = await model.updateEditedTimeslot(slotId,time,location);
    if (!slot || (slot.assistant_id !== assistantId && slot.booking_list_id !==listID)) {
      return res.status(403).json({ message: "Ej åtkomst eller tid ej funnen" });
    }
    res.status(200).json({slot});
  }catch(err){
    console.error("Fel vid uppdatering av timeslot:", err);
    res.status(500).json({ message: "Serverfel vid uppdatering" });
  }
});


/**
 * DELETE /api/admin/logout
 * Logga ut genom att förstöra sessionen.
 */
router.delete("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ message: "Logout failed" });
    }
    res.clearCookie("connect.sid");
    res.status(200).json({ message: "Logged out" });
    console.log("Logged out successfully!");
  });
});

export default { router,requireAuth };

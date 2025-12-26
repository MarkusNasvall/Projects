// server/src/controllers/login.controller.js

import { Router } from "express";
import model from "../model.js";
import bcrypt from "bcrypt";

const router = Router();

/**
 * GET /api/users/me
 * Returnerar om användaren är autentiserad.
 */
router.get("/users/me", async(req, res) => {
  const assistantId = req.session.assistantId;
  const assistant = await model.findAssistantById(assistantId);
    if (!assistant) {
      return res
        .status(401)
        .json({ authenticated: false, message: "Felaktigt användarnamn eller lösenord" });
    }
  // console.log("user type app.vue: ",assistant.usertype);
  res.status(200).json({ authenticated:true,usertype:assistant.usertype,username:assistant.name });
});

/**
 * POST /api/login
 * Logga in som assistent. Förväntar { username, password } i body.
 */
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    // 1. Hämta assistent efter namn
    const assistant = await model.findAssistantByName(username);
    if (!assistant) {
      return res
        .status(401)
        .json({ authenticated: false, message: "Felaktigt användarnamn eller lösenord" });
    }

    // 2. Jämför lösenord mot det hashade värdet
    const match = await bcrypt.compare(password, assistant.password);
    if (!match) {
      return res
        .status(401)
        .json({ authenticated: false, message: "Felaktigt användarnamn eller lösenord" });
    }

    const userType = assistant.usertype;
    console.log("User type: ",userType);
    // 3. Lyckad inloggning
    req.session.assistantId = assistant.id;
    req.session.save((err) => {
      if (err) console.error(err);
      else console.debug(`Inloggad assistent: ${assistant.name} (id=${assistant.id})`);
    });

    res.status(200).json({ authenticated: true,usertype:userType });
  } catch (err) {
    console.error("Fel vid inloggning:", err);
    res.status(500).json({ message: "Internt serverfel" });
  }
});
export default { router };
// server/src/controllers/login.controller.js

import { Router } from "express";
import model from "../model.js";

const router = Router();

router.post("/register", async (req, res)=>{
    const {username,password,confirm} = req.body;

    //Input validation
    const registerRegex= /^(?=.*[A-Za-z])(?=.*\d).{3,}$/;
    if (!registerRegex.test(username) || !registerRegex.test(password) || !registerRegex.test(confirm)) {
        return res.status(400).json({message:"Användarnamnet och lösenordet måste vara minst 3 tecken långt samt innehålla minst en bokstav och en siffra."});
    }
    
    if(password !== confirm) return res.status(400).json({message: "Lösenorden matchar inte!"});

    //Check if the user is already taken.
    const existingUsername = await model.findAssistantByName(username);
    if(existingUsername) return res.status(400).json({message:"Username already exist! Please choose another username."});
    
    await model.createAssistant(username,password);
    const student = await model.findAssistantByName(username);
    req.session.assistantId = student.id;
    return res.status(200).json({ authenticated: true,usertype:null,username:student.name});
});

export default { router };
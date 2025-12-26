// server/src/util.js

import fs from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";                             // **ADDED** för lösenordshantering

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const resolvePath = (...path) => join(root, ...path);

const readFile = (path) =>
  new Promise((resolve, reject) => {
    fs.readFile(path, "utf8", (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });

// **ADDED** Funktion för att skapa en hash av klartext‐lösenord
export const hashPassword = async (plainPassword) => {
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
};

// **ADDED** Funktion för att jämföra klartext‐lösenord mot hash
export const comparePassword = async (plainPassword, hash) => {
  return await bcrypt.compare(plainPassword, hash);
};

export { readFile, resolvePath };

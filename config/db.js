import mysql2 from 'mysql2/promise.js';
import dotenv from "dotenv";
dotenv.config();

const db = await mysql2.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD,
    database: "library"
});

export default db;
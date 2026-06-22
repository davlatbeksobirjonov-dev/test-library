import express from "express";
import bcrypt from "bcrypt";
import db from "./../config/db.js";
import { registerValidation, loginValidation } from "./../validation/auth.js";
import jwt from "jsonwebtoken";

const router = express.Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Ro'yxatdan o'tish
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ali Valiyev
 *               email:
 *                 type: string
 *                 example: ali@gmail.com
 *               password:
 *                 type: string
 *                 example: parol123
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli ro'yxatdan o'tildi
 *       400:
 *         description: Validatsiya xatosi yoki email allaqachon mavjud
 *       500:
 *         description: Server xatosi
 */

router.post("/register", async (req, res) => {
  try {
    let { error, value } = registerValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { name, email, password } = value;

    let [existingUser] = await db.query("select * from users where email = ?", [
      email,
    ]);

    if (existingUser.length > 0) {
      return res.status(400).send("email already exists");
    }

    let hashedPassword = bcrypt.hashSync(password, 10);

    let [user] = await db.query(
      "insert into users (name, email, password) values (?, ?, ?)",
      [name, email, hashedPassword],
    );

    if (user.affectedRows == 0) {
      return res.status(400).send("not register");
    }

    res.json({
      message: "Ma'lumot saqlandi",
      data: {
        id: user.insertId,
        name,
        email,
      },
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Tizimga kirish
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: ali@gmail.com
 *               password:
 *                 type: string
 *                 example: parol123
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli kirildi, token qaytariladi
 *       400:
 *         description: Email yoki parol noto'g'ri
 *       500:
 *         description: Server xatosi
 */

router.post("/login", async (req, res) => {
  try {
    let { error, value } = loginValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { email, password } = value;

    let [rows] = await db.query("select * from users where email = ?", [email]);

    let user = rows[0];

    if (!user) {
      return res.status(400).json({ message: "Bunday user topilmadi" });
    }

    let correct = await bcrypt.compare(password, user.password);

    if (!correct) {
      return res.status(400).json({ message: "Paro'l noto'g'ri" });
    }

    const secret_key = process.env.JWT_SECRET;

    if (!secret_key) {
      throw new Error("JWT_SECRET is not defined");
    }

    let token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      secret_key,
      {
        expiresIn: "1d",
      },
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;

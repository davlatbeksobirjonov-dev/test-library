import express from "express";
import db from "./../config/db.js";
import authMiddleware from "./../middleware/auth.js";
import { isAdmin } from "./../middleware/adminMiddleware.js";
import {
  commentValidation,
  patchCommentValidation,
} from "../validation/comment.js";
const router = express.Router();

/**
 * @swagger
 * /comment:
 *   get:
 *     summary: Barcha commentlarni olish (filter bilan)
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: book_id
 *         schema:
 *           type: integer
 *         description: Kitob ID si bo'yicha filtrlash
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *         description: User ID si bo'yicha filtrlash
 *       - in: query
 *         name: text
 *         schema:
 *           type: string
 *         description: Matn bo'yicha qidirish
 *     responses:
 *       200:
 *         description: Commentlar ro'yxati
 *       500:
 *         description: Server xatosi
 */

router.get("/", authMiddleware, async (req, res) => {
  try {
    let { book_id, user_id, text } = req.query;

    let query =
      "SELECT comments.id, comments.text, comments.book_id, users.name AS user_name FROM comments JOIN users ON comments.user_id = users.id ";
    let params = [];
    let conditions = [];

    if (book_id) {
      conditions.push("comments.book_id = ?");
      params.push(book_id);
    }

    if (user_id) {
      conditions.push("comments.user_id = ?");
      params.push(user_id);
    }

    if (text) {
      conditions.push("comments.text LIKE ?");
      params.push(`%${text}%`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    let [comments] = await db.query(query, params);

    res.status(200).json({
      count: comments.length,
      data: comments,
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/**
 * @swagger
 * /comment/my:
 *   get:
 *     summary: Mening commentlarim
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Foydalanuvchining o'z commentlari
 *       500:
 *         description: Server xatosi
 */

router.get("/my", authMiddleware, async (req, res) => {
  let [comments] = await db.query("SELECT * FROM comments WHERE user_id = ?", [
    req.user.id,
  ]);
  res.status(200).json({ data: comments });
});

/**
 * @swagger
 * /comment/{id}:
 *   get:
 *     summary: ID bo'yicha commentni olish
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Comment ID si
 *     responses:
 *       200:
 *         description: Comment ma'lumotlari
 *       404:
 *         description: Comment topilmadi
 */

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;

    let [comment] = await db.query("SELECT * from comments where id = ?", [id]);

    if (comment.length === 0) {
      return res.status(404).json({ message: "comment topilmadi" });
    }

    res.status(200).json(comment);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /comment:
 *   post:
 *     summary: Yangi comment yozish
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text, book_id]
 *             properties:
 *               text:
 *                 type: string
 *                 example: Juda zo'r kitob!
 *               book_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Comment yaratildi
 *       400:
 *         description: Validatsiya xatosi
 */

router.post("/", authMiddleware, async (req, res) => {
  try {
    let { error, value } = commentValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { text, book_id } = value;

    let [result] = await db.query(
      "INSERT INTO comments (text, user_id, book_id) VALUES (?, ?, ?)",
      [text, req.user.id, book_id],
    );

    res.status(201).json({
      id: result.insertId,
      text,
      user_id: req.user.id,
      book_id,
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /comment/{id}:
 *   patch:
 *     summary: Commentni tahrirlash (o'z commenti yoki admin)
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *                 example: Yangilangan comment
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli yangilandi
 *       403:
 *         description: Ruxsat yo'q
 *       404:
 *         description: Comment topilmadi
 */

router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    let { error, value } = patchCommentValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { text } = value;
    let { id } = req.params;

    let [comment] = await db.query("SELECT * FROM comments where id = ?", [id]);

    if (comment.length === 0) {
      return res.status(404).json({ message: "comment topilmadi" });
    }

    if (req.user.role !== "admin" && comment[0].user_id !== req.user.id) {
      return res.status(403).json({ message: "Ruxsat yo'q" });
    }

    await db.query("UPDATE comments set text = ? where id = ?", [text, id]);

    res.status(200).json({
      message: "Malumot o'zgartirildi",
      id,
      text,
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /comment/{id}:
 *   delete:
 *     summary: Commentni o'chirish (o'z commenti yoki admin)
 *     tags: [Comment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli o'chirildi
 *       403:
 *         description: Ruxsat yo'q
 *       404:
 *         description: Comment topilmadi
 */

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;

    let [comment] = await db.query("SELECT * FROM comments where id = ?", [id]);

    if (comment.length === 0) {
      return res.status(404).json({ message: "comment topilmadi" });
    }

    if (req.user.role !== "admin" && comment[0].user_id !== req.user.id) {
      return res.status(403).json({ message: "Ruxsat yo'q" });
    }

    await db.query("DELETE from comments where id = ?", [id]);

    res.status(200).json({ message: "malumot o'chirildi" });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

export default router;

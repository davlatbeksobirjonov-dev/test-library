import express from "express";
import db from "./../config/db.js";
import { bookValidation, patchBookValidation } from "../validation/book.js";
import authMiddleware from "./../middleware/auth.js";
import { isAdmin } from "./../middleware/adminMiddleware.js";

const router = express.Router();

/**
 * @swagger
 * /book:
 *   get:
 *     summary: Barcha kitoblarni olish (filter bilan)
 *     tags: [Book]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: title
 *         schema:
 *           type: string
 *         description: Kitob nomi bo'yicha qidirish
 *       - in: query
 *         name: genre
 *         schema:
 *           type: string
 *         description: Janr bo'yicha filtrlash
 *       - in: query
 *         name: author_id
 *         schema:
 *           type: integer
 *         description: Author ID si bo'yicha filtrlash
 *       - in: query
 *         name: published_year
 *         schema:
 *           type: integer
 *         description: Nashr yili bo'yicha filtrlash
 *       - in: query
 *         name: min_year
 *         schema:
 *           type: integer
 *         description: Minimum nashr yili
 *       - in: query
 *         name: max_year
 *         schema:
 *           type: integer
 *         description: Maksimum nashr yili
 *     responses:
 *       200:
 *         description: Kitoblar ro'yxati
 *       500:
 *         description: Server xatosi
 */

router.get("/", authMiddleware, async (req, res) => {
  try {
    let {
      title,
      description,
      genre,
      published_year,
      min_year,
      max_year,
      author_id,
    } = req.query;

    let query =
      "SELECT id, title, description, genre, published_year, author_id FROM books";
    let conditions = [];
    let params = [];

    if (title) {
      conditions.push("title like ?");
      params.push(`%${title}%`);
    }

    if (description) {
      conditions.push("description like ?");
      params.push(`%${description}%`);
    }

    if (genre) {
      conditions.push("genre = ?");
      params.push(genre);
    }

    if (author_id) {
      conditions.push("author_id = ?");
      params.push(author_id);
    }

    if (published_year) {
      conditions.push("published_year = ?");
      params.push(published_year);
    } else {
      if (min_year && max_year) {
        conditions.push("published_year BETWEEN ? AND ?");
        params.push(min_year, max_year);
      } else {
        if (min_year) {
          conditions.push("published_year >= ?");
          params.push(min_year);
        }

        if (max_year) {
          conditions.push("published_year <= ?");
          params.push(max_year);
        }
      }
    }

    if (conditions.length > 0) {
      query += " where " + conditions.join(" AND ");
    }

    let [data] = await db.query(query, params);
    res.status(200).json(data);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /book/{id}/comments:
 *   get:
 *     summary: Kitobga yozilgan commentlarni olish
 *     tags: [Book]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Kitob ID si
 *     responses:
 *       200:
 *         description: Commentlar ro'yxati
 *       404:
 *         description: Kitob topilmadi
 */

router.get("/:id/comments", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;

    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    let [book] = await db.query("SELECT id FROM books where id = ?", [id]);

    if (book.length === 0) {
      return res.status(404).json({ message: "Kitob topilmadi" });
    }

    let [comments] = await db.query(
      "SELECT * FROM  comments where book_id = ?",
      [id],
    );

    res.status(200).json({ data: comments });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /book/{id}:
 *   get:
 *     summary: ID bo'yicha kitobni olish
 *     tags: [Book]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Kitob ID si
 *     responses:
 *       200:
 *         description: Kitob ma'lumotlari
 *       404:
 *         description: Kitob topilmadi
 */

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;
    let [book] = await db.query("SELECT * FROM books where id = ?", [id]);

    if (book.length === 0) {
      return res.status(404).json({ message: "book topilmadi" });
    }

    res.json(book[0]);
  } catch (err) {
    console.log(err.message);
    res.status(500).send({ message: "error" });
  }
});

/**
 * @swagger
 * /book:
 *   post:
 *     summary: Yangi kitob qo'shish (faqat admin)
 *     tags: [Book]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, description, genre, published_year, author_id]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Urush va Tinchlik
 *               description:
 *                 type: string
 *                 example: Mashhur roman
 *               genre:
 *                 type: string
 *                 example: Roman
 *               published_year:
 *                 type: integer
 *                 example: 1869
 *               author_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Kitob yaratildi
 *       400:
 *         description: Validatsiya xatosi
 *       403:
 *         description: Faqat admin uchun
 */

router.post("/", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = bookValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { title, description, genre, published_year, author_id } = value;

    let [newBook] = await db.query(
      "INSERT INTO books (title, description, genre, published_year, author_id) values (?, ?, ?, ?, ?)",
      [title, description, genre, published_year, author_id],
    );

    if (newBook.affectedRows == 0) {
      return res.status(400).json({ message: "Book yaratilmadi" });
    }

    res.status(201).json({
      message: "Book yaratildi",
      id: newBook.insertId,
      title,
      description,
      genre,
      published_year,
      author_id,
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /book/{id}:
 *   put:
 *     summary: Kitobni to'liq yangilash (faqat admin)
 *     tags: [Book]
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
 *             required: [title, description, genre, published_year, author_id]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               genre:
 *                 type: string
 *               published_year:
 *                 type: integer
 *               author_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli yangilandi
 *       400:
 *         description: Xato
 */

router.put("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = bookValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { title, description, genre, published_year, author_id } = value;
    let {id} = req.params;

    let [updated] = await db.query(
      "UPDATE books set title = ?, description = ?, genre = ?, published_year = ?, author_id = ? where id = ?",
      [title, description, genre, published_year, author_id, id],
    );

    if (updated.affectedRows == 0) {
      return res.status(400).json({ message: "not updated" });
    }

    res.status(200).json({
      message: "Malumot yangilandi",
      id,
      title,
      description,
      genre,
      published_year,
      author_id,
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /book/{id}:
 *   patch:
 *     summary: Kitobni qisman yangilash (faqat admin)
 *     tags: [Book]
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               genre:
 *                 type: string
 *               published_year:
 *                 type: integer
 *               author_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli yangilandi
 *       400:
 *         description: Xato
 */

router.patch("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = patchBookValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let keys = Object.keys(value);
    let values = Object.values(value);
    let { id } = req.params;

    if (keys.length === 0) {
      return res.status(400).json({
        message: "Kamida 1 ta field yuboring",
      });
    }

    let queryKey = keys.map((k) => `${k} = ?`);

    let [updated] = await db.query(
      `UPDATE books set ${queryKey.join(", ")} where id = ?`,
      [...values, id],
    );

    if (updated.affectedRows == 0) {
      return res.status(400).json({ message: "not updated" });
    }

    let [updatedBook] = await db.query("SELECT * FROM books where id = ? ", [
      id,
    ]);
    res.status(200).json({
      message: "malumot yangilandi",
      updated: updatedBook[0],
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /book/{id}:
 *   delete:
 *     summary: Kitobni o'chirish (faqat admin)
 *     tags: [Book]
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
 *       400:
 *         description: Kitob topilmadi
 */

router.delete("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { id } = req.params;
    let [deleted] = await db.query("DELETE FROM books where id = ?", [id]);

    if (deleted.affectedRows == 0) {
      return res.status(400).json({message: "Book topilmadi"});
    }

    res.status(200).json({
      message: "Malumot o'chirildi",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

export default router;

import express from "express";
import db from "./../config/db.js";
import authMiddleware from "./../middleware/auth.js";
import { isAdmin } from "./../middleware/adminMiddleware.js";
import {
  authorValidation,
  patchAuthorValidation,
} from "./../validation/author.js";

const router = express.Router();

/**
 * @swagger
 * /author:
 *   get:
 *     summary: Barcha authorlarni olish (filter bilan)
 *     tags: [Author]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: name
 *         schema:
 *           type: string
 *         description: Author ismi bo'yicha qidirish
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *         description: Mamlakat bo'yicha filtrlash
 *       - in: query
 *         name: birth_year
 *         schema:
 *           type: integer
 *         description: Tug'ilgan yil bo'yicha filtrlash
 *       - in: query
 *         name: min_year
 *         schema:
 *           type: integer
 *         description: Minimum tug'ilgan yil
 *       - in: query
 *         name: max_year
 *         schema:
 *           type: integer
 *         description: Maksimum tug'ilgan yil
 *     responses:
 *       200:
 *         description: Authorlar ro'yxati
 *       500:
 *         description: Server xatosi
 */

router.get("/", authMiddleware, async (req, res) => {
  try {
    let { name, country, birth_year, min_year, max_year } = req.query;

    let sql = "SELECT * FROM authors";
    let params = [];
    let conditions = [];

    if (name) {
      conditions.push(`name LIKE ?`);
      params.push(`%${name}%`);
    }

    if (country) {
      conditions.push("country = ?");
      params.push(country);
    }
    if (birth_year) {
      conditions.push("birth_year = ?");
      params.push(birth_year);
    } else {
      if (min_year && max_year) {
        conditions.push("birth_year BETWEEN ? AND ?");
        params.push(min_year, max_year);
      } else {
        if (min_year) {
          conditions.push("birth_year >= ?");
          params.push(min_year);
        }

        if (max_year) {
          conditions.push("birth_year <= ?");
          params.push(max_year);
        }
      }
    }

    if (conditions.length > 0) {
      sql += " WHERE " + conditions.join(" AND ");
    }

    let [authors] = await db.query(sql, params);

    res.status(200).json(authors);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /author/{id}:
 *   get:
 *     summary: ID bo'yicha authorni olish
 *     tags: [Author]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Author ID si
 *     responses:
 *       200:
 *         description: Author ma'lumotlari
 *       404:
 *         description: Author topilmadi
 */

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;

    const [data] = await db.query("SELECT * FROM authors where id = ?", [id]);

    if (data.length === 0) {
      return res.status(404).json({
        message: "Author topilmadi",
      });
    }

    res.status(200).json(data[0]);
  } catch (err) {
    console.log(err.message);
    res.status(400).json({ message: "error" });
  }
});

/**
 * @swagger
 * /author/{id}/books:
 *   get:
 *     summary: Author yozgan kitoblarni olish
 *     tags: [Author]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Author ID si
 *     responses:
 *       200:
 *         description: Kitoblar ro'yxati
 *       404:
 *         description: Author yoki kitob topilmadi
 */

router.get("/:id/books", authMiddleware, async (req, res) => {
  try {
    let { id } = req.params;

    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    let [author] = await db.query("SELECT * FROM authors WHERE id = ?", [id]);

    if (author.length === 0) {
      return res.status(404).json({
        message: "Author topilmadi",
      });
    }

    let [books] = await db.query("SELECT * FROM books WHERE author_id = ?", [
      id,
    ]);

    if (books.length === 0) {
      return res.status(404).json({ message: "Kitob topilmadi" });
    }

    res.status(200).json(books);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "error" });
  }
});

/**
 * @swagger
 * /author:
 *   post:
 *     summary: Yangi author qo'shish (faqat admin)
 *     tags: [Author]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, birth_year, country]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Leo Tolstoy
 *               birth_year:
 *                 type: integer
 *                 example: 1828
 *               country:
 *                 type: string
 *                 example: Russia
 *     responses:
 *       201:
 *         description: Author yaratildi
 *       400:
 *         description: Validatsiya xatosi
 *       403:
 *         description: Faqat admin uchun
 */

router.post("/", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = authorValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { name, birth_year, country } = value;

    let [newAuthor] = await db.query(
      "INSERT INTO authors (name, birth_year, country) VALUES (?, ?, ?)",
      [name, birth_year, country],
    );

    res.status(201).json({
      message: "Author created successfully",
      data: {
        id: newAuthor.insertId,
        name,
        birth_year,
        country,
      },
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).send({ message: "error" });
  }
});

/**
 * @swagger
 * /author/{id}:
 *   put:
 *     summary: Authorni to'liq yangilash (faqat admin)
 *     tags: [Author]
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
 *             required: [name, birth_year, country]
 *             properties:
 *               name:
 *                 type: string
 *               birth_year:
 *                 type: integer
 *               country:
 *                 type: string
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli yangilandi
 *       404:
 *         description: Author topilmadi
 */

router.put("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = authorValidation.validate(req.body);

    if (error) {
      return res.status(400).send(error.details[0].message);
    }

    let { name, birth_year, country } = value;
    let { id } = req.params;

    const [updated] = await db.query(
      "UPDATE authors set name = ?, birth_year = ?, country = ? where id = ?",
      [name, birth_year, country, id],
    );

    if (updated.affectedRows == 0) {
      return res.status(404).send("not updated");
    }

    const [author] = await db.query("SELECT * FROM authors where id = ?", [id]);

    res.status(200).json({
      message: "Malumot o'zgartirildi",
      data: author[0],
    });
  } catch (err) {
    console.log(err.message);
    res.status(400).json({ message: "error" });
  }
});

/**
 * @swagger
 * /author/{id}:
 *   patch:
 *     summary: Authorni qisman yangilash (faqat admin)
 *     tags: [Author]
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
 *               name:
 *                 type: string
 *               birth_year:
 *                 type: integer
 *               country:
 *                 type: string
 *     responses:
 *       200:
 *         description: Muvaffaqiyatli yangilandi
 *       400:
 *         description: Xato
 */

router.patch("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { error, value } = patchAuthorValidation.validate(req.body);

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

    const [updated] = await db.query(
      `UPDATE authors set ${queryKey.join(", ")} where id = ?`,
      [...values, id],
    );

    if (updated.affectedRows == 0) {
      return res.status(400).send({ message: "not updated" });
    }

    let [updatedData] = await db.query("SELECT * FROM authors where id = ?", [
      id,
    ]);

    console.log(updatedData);
    res.status(200).send({
      message: "Malumot yangilandi",
      updatedData: updatedData[0],
    });
  } catch (err) {
    console.log(err.message);
    res.status(400).send({ message: "error" });
  }
});

/**
 * @swagger
 * /author/{id}:
 *   delete:
 *     summary: Authorni o'chirish (faqat admin)
 *     tags: [Author]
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
 *         description: Author topilmadi
 */

router.delete("/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    let { id } = req.params;

    let [deleted] = await db.query("DELETE from authors where id = ?", [id]);

    if (deleted.affectedRows == 0) {
      return res.status(400).send("Author not found");
    }

    res.status(200).json({ message: "Malumot o'chirildi" });
  } catch (err) {
    console.log(err.message);
    res.status(404).json({ message: "error" });
  }
});

export default router;

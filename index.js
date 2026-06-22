import dotenv from "dotenv";
dotenv.config();

import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';

import express from 'express';
import authRoute from "./routes/auth.js";
import authorRoute from "./routes/author.js";
import bookRoute from "./routes/book.js"
import commentRoute from "./routes/comment.js"


const port = process.env.PORT;
const app = express();

app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/auth", authRoute);
app.use("/author", authorRoute);
app.use("/book", bookRoute);
app.use("/comment", commentRoute);


app.listen(port, () => {
    console.log(`server started on port ${port}`);
    console.log(`Swagger docs: http://localhost:${port}/api-docs`);
});


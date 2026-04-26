import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import draftRoutes from "./routes/draftRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/", healthRoutes);
app.use("/", draftRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

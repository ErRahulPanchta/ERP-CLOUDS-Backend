import express from "express";
import multer from "multer";
import { authMiddleware } from "../middleware/auth.middleware.js";
import {
  uploadFile,
  uploadFolder,
  listFiles,
  renameFile,
  deleteFile,
  shareFile
} from "../controllers/file.controller.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authMiddleware);

router.get('/', listFiles);
router.post('/upload', upload.single('file'), uploadFile);
router.post("/upload-folder",upload.array("files"),uploadFolder);
router.patch("/:id", renameFile);
router.delete("/:id", deleteFile);
router.get("/:id/share", shareFile);

export default router;

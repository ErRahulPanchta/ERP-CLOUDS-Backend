import express from "express";
import { createFolder, listFolders, deleteFolder, renameFolder, shareFolder } from "../controllers/folder.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", createFolder);
router.get("/", listFolders);
router.patch("/:id", renameFolder);
router.delete("/:id", deleteFolder);
router.get("/:id/share", shareFolder);

export default router;


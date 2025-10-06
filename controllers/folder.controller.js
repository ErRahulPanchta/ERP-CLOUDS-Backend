import { supabase } from "../config/supabaseClient.js";
import { v4 as uuidv4 } from "uuid";

// Create Folder
export async function createFolder(req, res) {
  try {
    const ownerId = req.userId;
    const { name, parentId } = req.body;

    const folderId = uuidv4();
    const { data, error } = await supabase
      .from("folders")
      .insert([{
        id: folderId,
        owner_id: ownerId,
        parent_id: parentId || null,
        name,
      }])
      .select("*");

    if (error) throw error;
    res.json(data[0]);
  } catch (err) {
    console.error("createFolder error:", err);
    res.status(500).json({ error: err.message });
  }
}

// List Folders (with optional parentId)
export async function listFolders(req, res) {
  try {
    const ownerId = req.user.id; // use user from authMiddleware
    let parentId = req.query.parentId;

    // Normalize query param — ensure it's actual null
    if (!parentId || parentId.toLowerCase() === "null" || parentId.toLowerCase() === "undefined") {
      parentId = null;
    }

    let query = supabase
      .from("folders")
      .select("*")
      .eq("owner_id", ownerId);

    if (parentId === null) {
      query = query.is("parent_id", null); // ✅ use `.is()` for null
    } else {
      query = query.eq("parent_id", parentId); // ✅ only for valid UUID
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json(data);
  } catch (err) {
    console.error("listFolders error:", err);
    res.status(500).json({ error: err.message });
  }
}


// Rename Folder
export async function renameFolder(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const { error } = await supabase
      .from("folders")
      .update({ name })
      .eq("id", id);

    if (error) throw error;
    res.json({ message: "Folder renamed" });
  } catch (err) {
    console.error("renameFolder error:", err);
    res.status(500).json({ error: err.message });
  }
}

// Delete Folder (soft delete)
export async function deleteFolder(req, res) {
  try {
    const { id } = req.params;

    // Soft delete folder
    const { error } = await supabase
      .from("folders")
      .update({ is_deleted: true })
      .eq("id", id);

    if (error) throw error;
    res.json({ message: "Folder deleted" });
  } catch (err) {
    console.error("deleteFolder error:", err);
    res.status(500).json({ error: err.message });
  }
}

// Share Folder
export async function shareFolder(req, res) {
  try {
    const { id } = req.params;
    const token = uuidv4();

    const { error } = await supabase
      .from("share_links")
      .insert([{ folder_id: id, link_token: token, item_type: "folder" }]);

    if (error) throw error;
    res.json({ url: `${process.env.FRONTEND_URL}/share/${token}` });
  } catch (err) {
    console.error("shareFolder error:", err);
    res.status(500).json({ error: err.message });
  }
}

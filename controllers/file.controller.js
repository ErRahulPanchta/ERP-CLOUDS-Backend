import { supabase } from "../config/supabaseClient.js";
import { v4 as uuidv4 } from "uuid";

// List Files
export async function listFiles(req, res) {
  try {
    const ownerId = req.userId;
    let parentId = req.query.parentId;

    if (!parentId || parentId === "undefined") parentId = null;

    let query = supabase
      .from("files")
      .select("*")
      .eq("owner_id", ownerId)
      .eq("is_deleted", false);

    if (parentId) query = query.eq("parent_id", parentId);
    else query = query.is("parent_id", null);

    const { data, error } = await query;
    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error("listFiles error:", err);
    res.status(500).json({ error: err.message });
  }
}

//single
export async function uploadFile(req, res) {
  try {
    const ownerId = req.userId;
    const { parentId } = req.body;
    const file = req.file;

    const storageKey = `${ownerId}/${parentId || "root"}/${file.originalname}`;

    // Upload using service role key
    const { error: uploadError } = await supabase.storage
      .from('filehaven-files')
      .upload(storageKey, file.buffer, { contentType: file.mimetype, upsert: true });

    if (uploadError) throw uploadError;

    // Insert file metadata
    const { data, error } = await supabase
      .from('files')
      .insert([{
        id: uuidv4(),
        owner_id: ownerId,
        parent_id: parentId || null,
        name: file.originalname,
        storage_key: storageKey,
        mime_type: file.mimetype,
        size_bytes: file.size
      }])
      .select('*');

    if (error) throw error;
    res.json(data[0]);
  } catch (err) {
    console.error("uploadFile error:", err);
    res.status(500).json({ error: err.message });
  }
}


// Upload Complete Folder
export async function uploadFolder(req, res) {
  try {
    const ownerId = req.userId;
    const { parentId, folderName } = req.body;  // 👈 frontend sends folderName
    const files = req.files;

    if (!files || files.length === 0)
      return res.status(400).json({ error: "No files uploaded" });

    if (!folderName) {
      return res.status(400).json({ error: "Folder name required" });
    }

    // 1️⃣ Create a new folder in DB
    const { data: folderData, error: folderError } = await supabase
      .from("folders")
      .insert([
        {
          id: uuidv4(),
          name: folderName,
          owner_id: ownerId,
          parent_id: parentId || null,
        },
      ])
      .select("*")
      .single();

    if (folderError) throw folderError;

    const results = [];

    // 2️⃣ Upload each file to Supabase Storage + DB
    for (const file of files) {
      const storageKey = `${ownerId}/${folderData.id}/${file.originalname}`;

      const { error: uploadError } = await supabase.storage
        .from("filehaven-files")
        .upload(storageKey, file.buffer, {
          contentType: file.mimetype,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data, error } = await supabase
        .from("files")
        .insert([
          {
            id: uuidv4(),
            owner_id: ownerId,
            parent_id: folderData.id, // 👈 attach to new folder
            name: file.originalname,
            storage_key: storageKey,
            mime_type: file.mimetype,
            size_bytes: file.size,
          },
        ])
        .select("*");

      if (error) throw error;

      results.push(data[0]);
    }

    res.json({ folder: folderData, files: results });
  } catch (err) {
    console.error("uploadFolder error:", err);
    res.status(500).json({ error: err.message });
  }
}




// Rename File
export async function renameFile(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const { error } = await supabase.from("files").update({ name }).eq("id", id);
    if (error) throw error;
    res.json({ message: "File renamed" });
  } catch (err) {
    console.error("renameFile error:", err);
    res.status(500).json({ error: err.message });
  }
}

// Delete File
export async function deleteFile(req, res) {
  try {
    const { id } = req.params;

    const { error } = await supabase.from("files").update({ is_deleted: true }).eq("id", id);
    if (error) throw error;
    res.json({ message: "File deleted" });
  } catch (err) {
    console.error("deleteFile error:", err);
    res.status(500).json({ error: err.message });
  }
}

// Share File
export async function shareFile(req, res) {
  try {
    const { id } = req.params;       // file ID
    const token = uuidv4();          // unique share token
    const ownerId = req.userId;      // logged-in user ID

    // Insert share link into share_links table
    const { data, error } = await supabase
      .from("share_links")
      .insert([{
        item_id: id,                 // reference to file
        item_type: "file",           // type is file
        link_token: token,           // unique token
        created_by: ownerId,         // user creating the link
        permission_type: 'view'      // default permission
      }])
      .select("*");

    if (error) throw error;

    // Return shareable URL
    res.json({
      url: `${process.env.FRONTEND_BASE_URL}/share/${token}`,
      link: data[0]                   // optional: return inserted row
    });
  } catch (err) {
    console.error("shareFile error:", err);
    res.status(500).json({ error: err.message });
  }
}

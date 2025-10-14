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

    const { error: uploadError } = await supabase.storage
      .from('filehaven-files')
      .upload(storageKey, file.buffer, { contentType: file.mimetype, upsert: true });

    if (uploadError) throw uploadError;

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


export async function uploadFolder(req, res) {
  try {
    const ownerId = req.userId;
    const { parentId, folderName } = req.body;  
    const files = req.files;

    if (!files || files.length === 0)
      return res.status(400).json({ error: "No files uploaded" });

    if (!folderName) {
      return res.status(400).json({ error: "Folder name required" });
    }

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
            parent_id: folderData.id, 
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

export async function shareFile(req, res) {
  try {
    const { id } = req.params;
    const token = uuidv4();         
    const ownerId = req.userId;      

    const { data, error } = await supabase
      .from("share_links")
      .insert([{
        item_id: id,            
        item_type: "file", 
        link_token: token, 
        created_by: ownerId,         
        permission_type: 'view'  
      }])
      .select("*");

    if (error) throw error;

    res.json({
      url: `${process.env.FRONTEND_BASE_URL}/share/${token}`,
      link: data[0]                   
    });
  } catch (err) {
    console.error("shareFile error:", err);
    res.status(500).json({ error: err.message });
  }
}

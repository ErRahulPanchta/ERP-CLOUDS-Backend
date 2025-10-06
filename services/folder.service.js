import { supabase } from '../config/supabaseClient.js';

export async function findOrCreateFolder(ownerId, folderName, parentId = null) {
  // normalize parentId
  if (parentId === undefined || parentId === 'null' || parentId === '') parentId = null;

  let q = supabase
    .from('folders')
    .select('id')
    .eq('owner_id', ownerId)
    .eq('name', folderName)
    .eq('is_deleted', false)
    .limit(1);

  if (parentId === null) q = q.is('parent_id', null); else q = q.eq('parent_id', parentId);

  const { data, error } = await q.maybeSingle ? await q.maybeSingle() : await q.single().catch(() => ({data:null, error:{code:'PGRST116'}}));

  // handle "maybeSingle" outcome robustly
  if (error && error.code !== 'PGRST116') throw error;
  if (data && data.id) return data.id;

  // insert new folder
  const { data: inserted, error: insertErr } = await supabase
    .from('folders')
    .insert({
      owner_id: ownerId,
      name: folderName,
      parent_id: parentId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select('id')
    .single();

  if (insertErr) throw insertErr;
  return inserted.id;
}

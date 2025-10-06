import crypto from 'crypto';
import { supabase } from '../config/supabaseClient.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Share an item with another user (internal permission)
 */
export const shareItem = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { item_id, item_type, target_email, permission } = req.body;
    if (!item_id || !item_type || !target_email || !permission) return res.status(400).json({ error: 'Missing fields' });

    const { data: targetUser } = await supabase.from('users').select('id').eq('email', target_email).maybeSingle();
    if (!targetUser) return res.status(404).json({ error: 'Target user not found' });

    const { data, error } = await supabase.from('shares').upsert([{
      owner_id: ownerId,
      target_id: targetUser.id,
      item_id,
      item_type,
      permission
    }], { onConflict: ['target_id','item_id','item_type'], returning: 'representation' }).select();

    if (error) throw error;
    res.json({ message: 'Item shared', shares: data });
  } catch (err) {
    console.error('shareItem', err);
    res.status(500).json({ error: 'Failed to share' });
  }
};

/**
 * Create a public share link for a file
 */
export const createShareLink = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const {
      item_id,
      item_type, // "file" or "folder"
      permission_type = 'view',
      expires_at = null
    } = req.body;

    if (!item_id || !['file', 'folder'].includes(item_type)) {
      return res.status(400).json({ error: 'Missing or invalid item_id/item_type' });
    }

    // 1. Validate ownership
    const { data: item, error: fetchError } = await supabase
      .from(item_type === 'file' ? 'files' : 'folders')
      .select('id')
      .eq('id', item_id)
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (!item || fetchError) {
      return res.status(403).json({ error: 'Not allowed or item not found' });
    }

    // 2. Generate token & insert share link
    const token = crypto.randomBytes(24).toString('hex');
    const { data, error } = await supabase
      .from('share_links')
      .insert({
        item_id,
        item_type,
        link_token: token,
        permission_type,
        expires_at,
        created_by: ownerId
      })
      .select()
      .single();

    if (error) throw error;

    const link = `${process.env.FRONTEND_BASE_URL}/s/${token}`;
    res.json({ url: link, token });
  } catch (err) {
    console.error('createShareLink error:', err);
    res.status(500).json({ error: 'Failed to create share link' });
  }
};


import { supabase } from '../config/supabaseClient.js';

export const checkPermission = (itemType, requiredPermission = 'read') => {
  return async (req, res, next) => {
    try {
      const userId = req.user.id;
      const itemId = req.params.id || req.body.item_id;
      if (!itemId) return res.status(400).json({ error: 'Missing item id' });

      const table = itemType === 'file' ? 'files' : 'folders';
      const { data: item, error: itemErr } = await supabase
        .from(table)
        .select('id, owner_id')
        .eq('id', itemId)
        .maybeSingle();

      if (itemErr) return res.status(500).json({ error: itemErr.message });
      if (!item) return res.status(404).json({ error: `${itemType} not found` });

      if (item.owner_id === userId) { req.item = item; return next(); }

      const { data: share, error: shareErr } = await supabase
        .from('shares')
        .select('permission')
        .eq('item_id', itemId)
        .eq('item_type', itemType)
        .eq('target_id', userId)
        .maybeSingle();

      if (shareErr) return res.status(500).json({ error: shareErr.message });
      if (!share) return res.status(403).json({ error: 'Access denied' });

      if (requiredPermission === 'read') { req.item = item; return next(); }
      if (requiredPermission === 'write' && share.permission === 'write') { req.item = item; return next(); }

      return res.status(403).json({ error: 'Write access denied' });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Server error' });
    }
  };
};

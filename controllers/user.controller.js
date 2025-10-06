// controllers/user.controller.js
import { supabase } from '../config/supabaseClient.js';

// Get current user
export const me = async (req, res) => {
  try {
    const { id } = req.user; // authMiddleware must set req.user
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, name, phone, avatar_url, provider, created_at')
      .eq('id', id)
      .single();

    if (error || !user) return res.status(404).json({ error: 'User not found' });

    res.json({ user });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};


// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { id } = req.user;
    const { name, phone, avatar_url } = req.body;

    const { data, error } = await supabase
      .from('users')
      .update({ name, phone, avatar_url })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    res.json({ user: data });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

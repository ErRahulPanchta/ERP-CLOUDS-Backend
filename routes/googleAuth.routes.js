import { Router } from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabaseClient.js';
import '../config/passport.js';

const router = Router();

router.get('/google', passport.authenticate('google', { scope: ['profile','email'], session: false }));
router.get('/google/callback', passport.authenticate('google', { session:false, failureRedirect:'/api/auth/failure' }), async (req, res) => {
  try {
    const profile = req.user;
    const { email, name, picture, provider, provider_id } = profile;
    // merge logic: existing provider or email
    let { data: user } = await supabase.from('users').select('id,email,name').eq('provider', provider).eq('provider_id', provider_id).maybeSingle();
    if (!user) {
      let { data: byEmail } = await supabase.from('users').select('id,email,name').eq('email', email).maybeSingle();
      if (byEmail) {
        await supabase.from('users').update({ provider, provider_id, avatar_url: picture }).eq('id', byEmail.id);
        user = byEmail;
      } else {
        const { data: inserted } = await supabase.from('users').insert({ email, name, password: null, provider, provider_id, avatar_url: picture }).select('id,email,name').single();
        user = inserted;
      }
    }
    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const redirectURL = new URL('/oauth/callback', process.env.FRONTEND_BASE_URL);
    redirectURL.searchParams.set('token', token);
    return res.redirect(redirectURL.toString());
  } catch (err) {
    console.error(err);
    return res.redirect('/api/auth/failure');
  }
});

router.get('/failure', (_req,res) => res.status(401).send('Google auth failed'));
export default router;

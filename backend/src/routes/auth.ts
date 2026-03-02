import type { FastifyInstance } from 'fastify';
import { supabaseAdmin } from '../lib/supabaseClient.js';

export async function authRoutes(app: FastifyInstance) {
    app.post('/login', async (request, reply) => {
        const { email, password } = request.body as { email: string; password: string };

        if (!email || !password) {
            return reply.status(400).send({ error: 'Email and password required' });
        }

        const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });

        if (error) {
            return reply.status(401).send({ error: error.message });
        }

        // Update last login
        if (data.user) {
            await supabaseAdmin
                .from('admin_users')
                .update({ last_login_at: new Date().toISOString() })
                .eq('id', data.user.id);
        }

        return reply.send({
            access_token: data.session?.access_token,
            user: {
                id: data.user?.id,
                email: data.user?.email,
            },
        });
    });
}

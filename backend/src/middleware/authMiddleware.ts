import type { FastifyRequest, FastifyReply } from 'fastify';
import { supabaseAdmin } from '../lib/supabaseClient.js';

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.slice(7);

    try {
        const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

        if (error || !user) {
            return reply.status(401).send({ error: 'Invalid or expired token' });
        }

        // Check if user is active
        const { data: adminUser } = await supabaseAdmin
            .from('admin_users')
            .select('is_active')
            .eq('id', user.id)
            .single();

        if (!adminUser || !adminUser.is_active) {
            return reply.status(403).send({ error: 'Account deactivated' });
        }

        // Attach user to request
        (request as any).userId = user.id;
        (request as any).userEmail = user.email;
    } catch (err) {
        return reply.status(401).send({ error: 'Authentication failed' });
    }
}

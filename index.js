import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { StreamChat } from 'stream-chat';

const { STREAM_API_KEY, STREAM_API_SECRET, PORT, CLIENT_ORIGIN } = process.env;

if (!STREAM_API_KEY || !STREAM_API_SECRET) {
  console.error('❌ STREAM_API_KEY et STREAM_API_SECRET doivent être définis dans .env');
  process.exit(1);
}

// Client "serveur" — utilise la clé Secret, ne doit JAMAIS être exposé au front
const serverClient = StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET);

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

/**
 * POST /token
 * Body: { userId: string, name?: string, image?: string }
 *
 * Crée/actualise l'utilisateur côté Stream et renvoie un token signé
 * que le front peut utiliser pour se connecter en toute sécurité.
 */
app.post('/token', async (req, res) => {
  try {
    const { userId, name, image } = req.body;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'userId requis (string)' });
    }

    // upsert = crée l'utilisateur s'il n'existe pas, ou met à jour ses infos
    await serverClient.upsertUser({
      id: userId,
      name: name || userId,
      image: image || undefined,
    });

    const token = serverClient.createToken(userId);

    res.json({ token, apiKey: STREAM_API_KEY, userId });
  } catch (err) {
    console.error('Erreur génération token :', err);
    res.status(500).json({ error: 'Erreur serveur lors de la génération du token' });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const port = PORT || 4000;
app.listen(port, () => {
  console.log(`✅ Serveur de tokens Stream Chat lancé sur http://localhost:${port}`);
});

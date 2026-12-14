/* EchoVoice deployment configuration.
 *
 * Leave this empty when the frontend and backend run on the same machine
 * (the app then uses http://<current-host>:8000, e.g. the local setup).
 *
 * When deploying the static frontend to Vercel and the API to Render, put the
 * backend's public URL here after Render gives you one, for example:
 *
 *   window.ECHOVOICE_BACKEND_URL = 'https://echovoice-api.onrender.com';
 *
 * No trailing slash. This file is served as-is, so a redeploy of the frontend
 * is only needed after you change it.
 */
window.ECHOVOICE_BACKEND_URL = '';

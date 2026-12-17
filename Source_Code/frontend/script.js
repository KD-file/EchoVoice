/* EchoVoice — entry point: register every page, then boot the app. */
/* Keep this version in sync with the import map + script tag in index.html. */
import './login_page.js?v=20261214-13';
import './signup_page.js?v=20261214-13';
import './forgot_password_page.js?v=20261214-13';
import './home_page.js?v=20261214-13';
import './settings_page.js?v=20261214-13';
import './profile_page.js?v=20261214-13';
import './exit_page.js?v=20261214-13';
import './summary_report_page.js?v=20261214-13';
import './session_history_page.js?v=20261214-13';
import './animals_page.js?v=20261214-13';
import './word_detail_page.js?v=20261214-13';
import './feedback_page.js?v=20261214-13';
import { boot } from './core.js';

boot();

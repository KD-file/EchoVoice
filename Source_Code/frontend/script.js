/* EchoVoice — entry point: register every page, then boot the app. */
/* Keep this version in sync with the import map + script tag in index.html. */
import './login_page.js?v=20261214-10';
import './signup_page.js?v=20261214-10';
import './forgot_password_page.js?v=20261214-10';
import './home_page.js?v=20261214-10';
import './settings_page.js?v=20261214-10';
import './profile_page.js?v=20261214-10';
import './exit_page.js?v=20261214-10';
import './summary_report_page.js?v=20261214-10';
import './session_history_page.js?v=20261214-10';
import './animals_page.js?v=20261214-10';
import './word_detail_page.js?v=20261214-10';
import './feedback_page.js?v=20261214-10';
import { boot } from './core.js';

boot();

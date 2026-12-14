/* EchoVoice — entry point: register every page, then boot the app. */
/* Keep this version in sync with the import map + script tag in index.html. */
import './login_page.js?v=20261214-2';
import './signup_page.js?v=20261214-2';
import './home_page.js?v=20261214-2';
import './settings_page.js?v=20261214-2';
import './profile_page.js?v=20261214-2';
import './exit_page.js?v=20261214-2';
import './summary_report_page.js?v=20261214-2';
import './session_history_page.js?v=20261214-2';
import './animals_page.js?v=20261214-2';
import './word_detail_page.js?v=20261214-2';
import './feedback_page.js?v=20261214-2';
import { boot } from './core.js';

boot();

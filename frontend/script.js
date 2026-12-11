/* EchoVoice — entry point: register every page, then boot the app. */
import './login_page.js';
import './signup_page.js';
import './home_page.js';
import './settings_page.js';
import './profile_page.js';
import './exit_page.js';
import './summary_report_page.js';
import './session_history_page.js';
import './animals_page.js';
import './word_detail_page.js';
import './feedback_page.js';
import { boot } from './core.js';

boot();

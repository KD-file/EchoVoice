/* EchoVoice — entry point: register every page, then boot the app. */
import './login_page/login_page.js';
import './signup_page/signup_page.js';
import './home_page/home_page.js';
import './settings_page/settings_page.js';
import './profile_page/profile_page.js';
import './exit_page/exit_page.js';
import './summary_report_page/summary_report_page.js';
import './session_history_page/session_history_page.js';
import './animals_page/animals_page.js';
import './word_detail_page/word_detail_page.js';
import './feedback_page/feedback_page.js';
import { boot } from './core.js';

boot();

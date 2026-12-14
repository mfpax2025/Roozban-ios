import core from './strings/fa/core';
import archive from './strings/fa/archive';
import finance from './strings/fa/finance';
import onboarding from './strings/fa/onboarding';
import photos from './strings/fa/photos';
import settings from './strings/fa/settings';
import snooze from './strings/fa/snooze';
import sound from './strings/fa/sound';
import report from './strings/fa/report';
import summary from './strings/fa/summary';
import ios from './strings/fa/ios';
import notify from './strings/fa/notify';

const fa: Record<string, string> = { ...core, ...archive, ...finance, ...onboarding, ...photos, ...settings, ...snooze, ...sound, ...summary, ...report, ...notify, ...ios };
export default fa;

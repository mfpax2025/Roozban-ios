import core from './strings/en/core';
import archive from './strings/en/archive';
import finance from './strings/en/finance';
import onboarding from './strings/en/onboarding';
import photos from './strings/en/photos';
import settings from './strings/en/settings';
import snooze from './strings/en/snooze';
import sound from './strings/en/sound';
import report from './strings/en/report';
import summary from './strings/en/summary';
import ios from './strings/en/ios';
import notify from './strings/en/notify';

const en: Record<string, string> = { ...core, ...archive, ...finance, ...onboarding, ...photos, ...settings, ...snooze, ...sound, ...summary, ...report, ...notify, ...ios };
export default en;

import {getServerUrl, getUserId, getServerType, userRoutes} from '@moonfin/app/src/services/jellyfinApi';
import {withoutBlockedItems} from '../../services/parentalControls';
import {appHidden, onBrowseRefresh} from '../../state/browseCache';
import * as settings from '../../state/settings';
import {cardOf, handover, stoppedAt} from '../../utils/couchCards';
import {onHomeReady} from '../../utils/homeReady';
import {isKidsMode} from '../../utils/kidsMode';
import {onPlaybackStarted, whenPlaybackStopped} from '../../utils/playbackStarts';
import {apiRequest, getTileImageUrl} from './smarthub';

const SERVICE = 'http://127.0.0.1:8787/keep';
const PORT = 'couchtv.keep';
const WATCH = 'CouchTVApp.Watch';
const FIELDS = 'Fields=OfficialRating&ImageTypeLimit=1&EnableImageTypes=Primary,Backdrop,Thumb';
// Home's own rows and pictures go first.
const SETTLE_MS = 1500;
const CARD = {fillHeight: 182, fillWidth: 324, quality: 90};

let list = null;
let owner = null;
let playing = null;
let timer = null;
let run = 0;

const account = () => `${getServerUrl()} ${getUserId()}`;
const allowed = () => Boolean(getUserId() && getServerUrl()) && ['jellyfin', 'emby'].indexOf(getServerType()) >= 0 && !isKidsMode(settings.all());
const imageOf = (item) => getTileImageUrl(item, CARD);

const byPort = (text) => {
	try {
		tizen.messageport.requestRemoteMessagePort(WATCH, PORT).sendMessage([{key: 'list', value: text}]);
	} catch (e) {
		// Not running, or not installed.
	}
};

// A TV where one app can't reach another's address gets the list by message port.
const send = () => {
	const text = JSON.stringify(list);
	fetch(SERVICE, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: text}).catch(() => byPort(text));
};

// Script stops the moment another app is in front, so this one goes out before the handler returns.
const sendNow = () => {
	const text = JSON.stringify(list);
	byPort(text);
	navigator.sendBeacon(SERVICE, text);
};

const read = async () => {
	await whenPlaybackStopped();
	if (!allowed()) return;
	const mine = ++run;
	const who = account();
	const was = playing;
	try {
		const [resume, recent] = await Promise.all([
			apiRequest(`${userRoutes.resume()}Limit=10&MediaTypes=Video&${FIELDS}&EnableTotalRecordCount=false&Recursive=true`),
			apiRequest(`${userRoutes.latest()}Limit=10&IncludeItemTypes=Movie,Episode&GroupItems=true&${FIELDS}`)
		]);
		if (mine !== run || who !== account() || !allowed()) return;
		list = handover(withoutBlockedItems(resume.Items || []), withoutBlockedItems(recent || []), imageOf, Date.now());
		owner = who;
		if (playing === was && !(was && was.readSession())) playing = null;
		send();
	} catch (e) {
		console.warn('[CouchTv] Couldn\'t read the list:', e.message);
	}
};

const readSoon = () => {
	clearTimeout(timer);
	timer = setTimeout(read, SETTLE_MS);
};

const notePlaying = (readSession) => {
	const now = readSession();
	const server = now && now.serverCredentials && now.serverCredentials.serverUrl;
	if (!now || !allowed() || (server && server !== getServerUrl())) return;
	if (playing && playing.id === now.itemId) {
		playing.last = now;
		return;
	}
	const mine = playing = {id: now.itemId, readSession, last: now, card: null, length: 0};
	setTimeout(() => {
		if (playing !== mine) return;
		apiRequest(`${userRoutes.item(mine.id)}${FIELDS}`).then((item) => {
			if (!withoutBlockedItems([item]).length) return;
			mine.card = cardOf(item, imageOf(item));
			mine.length = item.RunTimeTicks || 0;
		}).catch(() => {});
	}, SETTLE_MS);
};

const leave = () => {
	if (!list || owner !== account() || !allowed()) return;
	const now = playing && playing.readSession();
	const at = now && now.itemId === playing.id ? now : playing && playing.last;
	if (playing && playing.card && at && at.positionTicks) list = stoppedAt(list, playing.card, at.positionTicks, playing.length, Date.now());
	sendNow();
};

export const initCouchTv = () => {
	if (typeof tizen === 'undefined') return;
	onHomeReady(readSoon);
	onBrowseRefresh(readSoon);
	onPlaybackStarted(notePlaying);
	window.addEventListener('visibilitychange', () => (appHidden() ? leave() : readSoon()));
	window.addEventListener('pagehide', leave);
};

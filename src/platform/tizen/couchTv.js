// Tells Couch TV, the family's home screen on this TV, what is part way through, for the row it shows.
// The list goes to Couch TV's own background service on this TV (samsung/watch/watch.js there), which hands it
// to the home when that comes up. A TV where one app can't reach another's address gets it by message port.
/* global tizen */
import {getServerUrl, getUserId, getServerType, userRoutes} from '@moonfin/app/src/services/jellyfinApi';
import {withoutBlockedItems} from '../../services/parentalControls';
import {onBrowseRefresh, watchAppVisible} from '../../state/browseCache';
import * as settings from '../../state/settings';
import {cardOf, handover, stoppedAt} from '../../utils/couchCards';
import {onHomeReady} from '../../utils/homeReady';
import {isKidsMode} from '../../utils/kidsMode';
import {onPlaybackStarted} from '../../utils/playbackStarts';
import {apiRequest, getTileImageUrl} from './smarthub';

const SERVICE = 'http://127.0.0.1:8787/keep';
const PORT = 'couchtv.keep';
const RECEIVERS = ['CouchTVApp.Watch', 'CouchTVApp.Home'];
const FIELDS = 'Fields=OfficialRating&ImageTypeLimit=1&EnableImageTypes=Primary,Backdrop,Thumb';
// Home's own rows and pictures go first, and a stop gets this long to reach the server.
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

const byPort = (text) => RECEIVERS.forEach((app) => {
	try {
		tizen.messageport.requestRemoteMessagePort(app, PORT).sendMessage([{key: 'list', value: text}]);
	} catch (e) {
		// Not running, or not installed.
	}
});

const send = () => {
	const text = JSON.stringify(list);
	fetch(SERVICE, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: text})
		.then((r) => r.ok || byPort(text))
		.catch(() => byPort(text));
};

// Script stops the moment another app is in front, so this one goes out before the handler returns.
const sendNow = () => {
	const text = JSON.stringify(list);
	byPort(text);
	try {
		if (navigator.sendBeacon && navigator.sendBeacon(SERVICE, text)) return;
	} catch (e) {
		// Falls through to the blocking request.
	}
	try {
		const xhr = new window.XMLHttpRequest();
		xhr.open('POST', SERVICE, false);
		xhr.send(text);
	} catch (e) {
		// No Couch TV on this TV.
	}
};

const read = async () => {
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
		if (playing === was && !(was && was.session())) playing = null;
		send();
	} catch (e) {
		console.warn('[CouchTv] Couldn\'t read the list:', e.message);
	}
};

const readSoon = () => {
	clearTimeout(timer);
	timer = setTimeout(read, SETTLE_MS);
};

// The title being played, read while there is time, so that leaving in the middle of it can put it in the row.
const notePlaying = (session) => {
	const now = session();
	const server = now && now.serverCredentials && now.serverCredentials.serverUrl;
	if (!now || !allowed() || (server && server !== getServerUrl())) return;
	if (playing && playing.id === now.itemId) {
		playing.last = now;
		return;
	}
	const mine = playing = {id: now.itemId, session, last: now, card: null, length: 0};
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
	const now = playing && playing.session();
	const at = now && now.itemId === playing.id ? now : playing && playing.last;
	if (playing && playing.card && at && at.positionTicks) list = stoppedAt(list, playing.card, at.positionTicks, playing.length, Date.now());
	sendNow();
};

export const initCouchTv = () => {
	if (typeof tizen === 'undefined') return;
	onHomeReady(readSoon);
	onBrowseRefresh(readSoon);
	onPlaybackStarted(notePlaying);
	watchAppVisible((hidden) => (hidden ? leave() : readSoon()));
	window.addEventListener('pagehide', leave);
};

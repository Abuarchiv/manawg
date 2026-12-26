// Copy that is read without a message provider: the global error page, the string formatters
// and the service worker. The catalogs spread it in, so each sentence is written once.
export default {
	errorPage: {
		somethingWrong: 'Etwas ist schiefgelaufen',
		tryAgain: 'Erneut versuchen',
		toHome: 'Zur Startseite',
		report: 'Fehler per E-Mail melden',
	},
	time: {
		unknownDate: 'Datum unbekannt',
		unknownTime: 'Zeit unbekannt',
		rangeTo: 'bis',
	},
	story: {
		replyBody: '@{name} zu „{subject}“: {reply}',
	},
	push: {
		unreadable: 'Benachrichtigung konnte nicht gelesen werden.',
	},
};

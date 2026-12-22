/** Texts only the native app needs; everything else comes from the web app's catalogs. */
const de = {
	switchFlat: 'WG wechseln',
	openWeb: 'Weitere Einstellungen im Browser',
	openWebHint: 'Mitglieder, Benachrichtigungen, Export und Konto löschen',
	noChores: 'Noch keine Putzaufgaben',
	noChoresHint: 'Lege die erste Aufgabe im Browser an.',
	each: '{amount} pro Person',
	remove: 'Entfernen',
};

type NativeMessages = Record<keyof typeof de, string>;

const en: NativeMessages = {
	switchFlat: 'Switch flat',
	openWeb: 'More settings in the browser',
	openWebHint: 'Members, notifications, export and account deletion',
	noChores: 'No chores yet',
	noChoresHint: 'Add the first one in the browser.',
	each: '{amount} per person',
	remove: 'Remove',
};

const es: NativeMessages = {
	switchFlat: 'Cambiar de piso',
	openWeb: 'Más ajustes en el navegador',
	openWebHint: 'Miembros, notificaciones, exportación y eliminar la cuenta',
	noChores: 'Aún no hay tareas',
	noChoresHint: 'Crea la primera en el navegador.',
	each: '{amount} por persona',
	remove: 'Eliminar',
};

export default { de, en, es };

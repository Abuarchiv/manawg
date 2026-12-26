const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const webSource = path.resolve(__dirname, '../web/src');
const webThings = path.resolve(__dirname, '../web/public/things');

// The app imports pure logic and the message catalogs from the web app, and the photos of things.
// Those files live outside this package, so Metro has to watch them, and their npm imports resolve
// from this package: apps/web has its own React, and two copies in one bundle break hooks.
config.watchFolders = [...(config.watchFolders ?? []), webSource, webThings];
config.resolver.resolveRequest = (context, moduleName, platform) => {
	const fromWeb = [webSource, webThings].some((dir) =>
		context.originModulePath.startsWith(dir + path.sep),
	);
	const isPackage = !moduleName.startsWith('.') && !moduleName.startsWith('@/');
	return context.resolveRequest(
		fromWeb && isPackage
			? { ...context, originModulePath: path.join(__dirname, 'package.json') }
			: context,
		moduleName,
		platform,
	);
};

module.exports = config;

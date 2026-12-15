import path from 'path';
import { promises as fs } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import getConfig from './getConfig.js';

export default async function resolveApiRoute({
	site,
	route,
	infoOnly = false,
}) {

	const {
		siteDir__URL,
		commonApiDir__URL,
		apiSiteFallback,
	} = getConfig();

	if(!(siteDir__URL instanceof URL) || !(commonApiDir__URL instanceof URL)){

		throw new Error('Config must provide siteDir__URL and commonApiDir__URL as file: URLs');

	}

	const siteRoot = fileURLToPath(siteDir__URL);
	const siteDir = path.join(siteRoot, site, 'api', 'routes', route);
	const genericDir = path.join(fileURLToPath(commonApiDir__URL), 'routes', route);
	const fallbackSite = apiSiteFallback && Object.hasOwn(apiSiteFallback, site) ? apiSiteFallback[site] : null;

	const found = {
		site,
		index: null,
		indexPath: null,
		info: null,
		specific: false,
		siteSpecificRoute: path.join(siteDir, 'index.js'),
		genericRoute: path.join(genericDir, 'index.js'),
	};

	const candidates = [
		{
			dir: siteDir,
			site,
			specific: true,
			message: 'Site specific route import error',
			routeKey: 'siteSpecificRoute',
			infoKey: 'siteSpecificInfo',
		},
		{
			dir: genericDir,
			site,
			specific: false,
			message: 'Generic route import error',
			routeKey: 'genericRoute',
			infoKey: 'genericInfo',
		},
	];

	if(fallbackSite && fallbackSite !== site){

		// another site's route, served only when its _info.publishDocs lists that site
		candidates.splice(1, 0, {
			dir: path.join(siteRoot, fallbackSite, 'api', 'routes', route),
			site: fallbackSite,
			specific: true,
			publishedTo: fallbackSite,
			message: 'Fallback site route import error',
			routeKey: 'fallbackSiteRoute',
			infoKey: 'fallbackSiteInfo',
		});

	}

	for(const candidate of candidates){

		const indexPath = path.join(candidate.dir, 'index.js');
		const infoPath = path.join(candidate.dir, '_info.js');

		const exists = await Promise.all([ fs.access(indexPath), fs.access(infoPath) ]).then(() => true, () => false);

		if(!exists){

			continue;

		}

		try {

			const info = (await import(pathToFileURL(infoPath).href)).default;

			if(candidate.publishedTo && !(Array.isArray(info?.publishDocs) && info.publishDocs.includes(candidate.publishedTo))){

				continue;

			}

			found.indexPath = indexPath;
			found.index = infoOnly ? null : await import(pathToFileURL(indexPath).href);
			found.info = info;
			found.site = candidate.site;
			found.specific = candidate.specific;

		} catch(error){

			throw {
				message: candidate.message,
				error,
				[candidate.routeKey]: indexPath,
				[candidate.infoKey]: infoPath,
			};

		}

		return found;

	}

	return found;

}

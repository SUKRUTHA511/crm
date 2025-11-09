export const API_BASE_URL = 'http://localhost:5000';
/**
 * Return a full URL to download/preview a file from the server.
 * Uses the /files route which sets proper Content-Type and Content-Disposition.
 */
export const getFileUrl = (filename) => {
	if (!filename) return null;
	// strip any leading slashes so we don't end up with // in the URL
	const f = filename.startsWith('/') ? filename.slice(1) : filename;
	return `${API_BASE_URL}/files/${encodeURIComponent(f)}`;
};
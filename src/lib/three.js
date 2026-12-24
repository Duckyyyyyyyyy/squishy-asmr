// The one place that names the 3D library.
// Opened as plain files, the game uses the copy in this folder. Built with Vite, it uses the package in
// node_modules instead (see vite.config.js). After changing the version in package.json, run: npm run three
import { ColorManagement } from './three.min.js';

// The game converts its colours to linear light itself (see C in util.js). This sits here, and not in main.js,
// so that it always runs before any colour is made, however the files are bundled.
ColorManagement.enabled = false;

export * from './three.min.js';

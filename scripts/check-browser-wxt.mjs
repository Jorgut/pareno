import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const m=JSON.parse(await readFile('browser-wxt/.output/chrome-mv3/manifest.json','utf8'));
assert.equal(m.manifest_version,3);assert.equal(m.action.default_popup,'popup.html');assert.equal(m.side_panel.default_path,'sidepanel.html');
assert.deepEqual([...new Set(m.permissions)].sort(),['activeTab','scripting','sidePanel','storage'].sort());assert.equal(m.host_permissions?.length??0,0);assert.deepEqual(m.optional_host_permissions,['https://*/*']);assert.equal(m.content_scripts?.length??0,0);
console.log('WXT build manifest permission parity verified');

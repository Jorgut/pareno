import {defineConfig} from 'wxt';
export default defineConfig({manifest:{name:'PARENO Browser (Development)',description:'Local reading assistance',permissions:['activeTab','scripting','storage','sidePanel'],content_security_policy:{extension_pages:"script-src 'self'; object-src 'none'"}}});

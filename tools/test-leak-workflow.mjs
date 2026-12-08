// Successor regression: actual intake and condition routes, preserving independent draft/evidence/restart and focus checks.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const result=spawnSync(process.execPath,[fileURLToPath(new URL('./guided-experience/annex-browser.cjs',import.meta.url))],{stdio:'inherit',env:process.env});
if(result.status!==0)process.exitCode=1;

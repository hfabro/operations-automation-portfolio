// Compatibility entry for the maintained native scenario contracts.
// The retired fixture arithmetic remains in the historical Git revision,
// not as an active dependency of the current independent applications.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const suites=['annex-workflows','learning-assurance','electrical-assurance','fleet-assurance']
  .map(name=>fileURLToPath(new URL('./guided-experience/'+name+'.test.mjs',import.meta.url)));
const result=spawnSync(process.execPath,['--test',...suites],{stdio:'inherit'});
if(result.error)throw result.error;
if(result.signal)throw new Error('Native scenario tests terminated: '+result.signal);
process.exitCode=result.status??1;
